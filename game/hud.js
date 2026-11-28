// hud.js — the HUD (score, distance to the gate, hearts) and the
// title / end screens, all drawn on the canvas. Buttons are plain
// rectangles; game.js asks hud for the button under a click.
var TE = window.TE || (window.TE = {});

TE.hud = (function () {
  const C = TE.config.COLORS;

  function button(ctx, rect, label, hover) {
    ctx.fillStyle = hover ? "#e8a91c" : "#c98a3d";
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = "#5d3a1a";
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = "#2e1c0a";
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 9);
    ctx.textAlign = "left";
  }

  function heart(ctx, x, y, filled, s) {
    s = s || 1;
    ctx.fillStyle = filled ? "#d92b2b" : "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(x, y + 12 * s);
    ctx.bezierCurveTo(x - 16 * s, y - 2 * s, x - 8 * s, y - 14 * s, x, y - 5 * s);
    ctx.bezierCurveTo(x + 8 * s, y - 14 * s, x + 16 * s, y - 2 * s, x, y + 12 * s);
    ctx.closePath();
    ctx.fill();
  }

  function inside(rect, m) {
    return m.x >= rect.x && m.x <= rect.x + rect.w && m.y >= rect.y && m.y <= rect.y + rect.h;
  }

  return {
    startButton: { x: 490, y: 520, w: 300, h: 64 },
    restartButton: { x: 490, y: 500, w: 300, h: 64 },

    drawHUD(ctx, game) {
      const cfg = TE.config;
      const t = game.turkey;
      // Top bar — taller, dark-backed, big numbers that still read
      // when the screenshot is shrunk small.
      ctx.fillStyle = "rgba(46,28,10,0.78)";
      ctx.fillRect(0, 0, cfg.W, 64);
      ctx.fillStyle = "#fde6a8";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText("SCORE  " + TE.turkeyScore(t), 20, 44);
      const remain = Math.max(0, Math.ceil(cfg.TOTAL_M - t.distanceM));
      const distText = "GATE  " + remain + " m";
      const dw = ctx.measureText(distText).width;
      ctx.fillText(distText, (cfg.W - dw) / 2, 44);
      // Hearts, bigger.
      for (let i = 0; i < cfg.MAX_LIVES; i++) {
        heart(ctx, cfg.W - 44 - i * 52, 20, i < t.lives, 1.35);
      }
      // Combo (v3 A) + missions tracker (v3 B), one row under the
      // top bar: combo only shows while it is above x1, the tracker
      // always shows. Far left / far right, clear of the centred
      // hide pill.
      ctx.font = "bold 24px sans-serif";
      const mult = TE.comboMultiplier(t.streak);
      if (mult > 1) {
        const comboText = "COMBO x" + mult;
        const ctw = ctx.measureText(comboText).width;
        ctx.fillStyle = "rgba(46,28,10,0.72)";
        ctx.fillRect(8, 100, ctw + 24, 32);
        ctx.fillStyle = "#ffd23e";
        ctx.fillText(comboText, 20, 124);
      }
      const doneCount = Object.values(game.missions).filter(Boolean).length;
      const missText = "MISSIONS " + doneCount + "/4";
      const mtw = ctx.measureText(missText).width;
      ctx.fillStyle = "rgba(46,28,10,0.72)";
      ctx.fillRect(cfg.W - 20 - mtw - 12, 100, mtw + 24, 32);
      ctx.fillStyle = "#fde6a8";
      ctx.fillText(missText, cfg.W - 20 - mtw, 124);
      // Mission banner (v3 B): ~2 s, big and centred.
      if (game.missionBanner) {
        const bt = game.missionBanner.text;
        ctx.font = "bold 30px sans-serif";
        const bw = ctx.measureText(bt).width;
        ctx.fillStyle = "rgba(46,28,10,0.82)";
        ctx.fillRect((cfg.W - bw) / 2 - 16, 196, bw + 32, 46);
        ctx.strokeStyle = "#ffd23e";
        ctx.lineWidth = 3;
        ctx.strokeRect((cfg.W - bw) / 2 - 16, 196, bw + 32, 46);
        ctx.fillStyle = "#ffd23e";
        ctx.textAlign = "center";
        ctx.fillText(bt, cfg.W / 2, 228);
        ctx.textAlign = "left";
      }
      // Mute state, on a dark pill so it reads against the bright sky.
      ctx.font = "bold 18px sans-serif";
      const muteText = TE.audio.isMuted() ? "MUTED (M)" : "SOUND ON (M)";
      const mw = ctx.measureText(muteText).width;
      ctx.fillStyle = "rgba(46,28,10,0.72)";
      ctx.fillRect(14, 72, mw + 16, 28);
      ctx.fillStyle = "#fde6a8";
      ctx.fillText(muteText, 22, 92);
      // "Almost caught" warning when the farmer is right behind —
      // not while hidden in the hay, where he cannot see the turkey.
      const gap = t.x - game.farmer.x;
      if (gap < 220 && !t.hidden) {
        ctx.fillStyle = "#d92b2b";
        ctx.font = "bold 30px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("HE IS RIGHT BEHIND YOU!", cfg.W / 2, 110);
        ctx.textAlign = "left";
      }
      // Hiding prompts: a haystack is near, the turkey is hidden,
      // or hiding was just refused at close range. On a dark pill so
      // the pale text reads against the bright sky.
      const nearHay = TE.nearHaystack(t, game.world);
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      let hideText = null;
      let hideColor = "#fde6a8";
      if (t.hidden) {
        hideText = "HIDDEN IN THE HAY — press H or move to slip out";
        hideColor = "#ffd23e";
      } else if (t.hideBlocked > 0) {
        hideText = "TOO CLOSE TO HIDE!";
        hideColor = "#ff6b5e";
      } else if (nearHay && game.farmer.state !== "chase") {
        hideText = "Press H to hide in the hay!";
      }
      if (hideText) {
        const tw = ctx.measureText(hideText).width;
        ctx.fillStyle = "rgba(46,28,10,0.72)";
        ctx.fillRect((cfg.W - tw) / 2 - 12, 126, tw + 24, 32);
        ctx.fillStyle = hideColor;
        ctx.fillText(hideText, cfg.W / 2, 150);
      }
      ctx.textAlign = "left";
    },

    drawTitle(ctx, mouse) {
      const cfg = TE.config;
      // Lighter veil than v1 so the golden-hour sky shows through.
      ctx.fillStyle = "rgba(46,28,10,0.38)";
      ctx.fillRect(0, 0, cfg.W, cfg.H);
      ctx.fillStyle = "#ffd23e";
      ctx.font = "bold 84px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TURKEY ESCAPE", cfg.W / 2, 150);
      ctx.fillStyle = "#fde6a8";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText("Thanksgiving morning. The farmer wants you for dinner.", cfg.W / 2, 198);
      // KPI strip: the whole game in one line of big specific numbers.
      const cards = [
        { big: "1800 m", label: "TO THE FOREST GATE" },
        { big: "3", label: "LIVES" },
        { big: "CORN", label: "= POINTS" },
        { big: "1", label: "FARMER HUNTING YOU" },
      ];
      const cw = 288, ch = 92, gap = 16;
      const x0 = (cfg.W - (cw * 4 + gap * 3)) / 2;
      const cy = 228;
      for (let i = 0; i < cards.length; i++) {
        const x = x0 + i * (cw + gap);
        ctx.fillStyle = "rgba(46,28,10,0.78)";
        ctx.fillRect(x, cy, cw, ch);
        ctx.strokeStyle = "#ff7a1a";
        ctx.lineWidth = 3;
        ctx.strokeRect(x, cy, cw, ch);
        ctx.fillStyle = "#ffd23e";
        ctx.font = "bold 42px sans-serif";
        ctx.fillText(cards[i].big, x + cw / 2, cy + 48);
        ctx.fillStyle = "#fde6a8";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText(cards[i].label, x + cw / 2, cy + 76);
      }
      // The turkey, big and fully visible, standing clear of the
      // bushes at the left of the title scene.
      ctx.save();
      ctx.translate(200, 600);
      ctx.scale(1.7, 1.7);
      TE.render.drawTurkey(ctx, {
        x: 0, y: 0, invuln: 0, runPhase: 0.6,
        hidden: false, grounded: true,
      }, 0, 0.6);
      ctx.restore();
      // Missions (v3 B): the 4 missions in one short line, under the
      // KPI strip, so the depth reads before playing.
      ctx.fillStyle = "#ffd23e";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("MISSIONS: Corn Collector  •  Close Shave  •  Hay Ghost  •  Kitchen Runner  —  each +100", cfg.W / 2, 352);
      ctx.fillStyle = "#fde6a8";
      ctx.font = "22px sans-serif";
      ctx.fillText("Run: arrows / WASD  •  Jump: Space  •  Hide by hay: H  •  Mute: M", cfg.W / 2, 380);
      ctx.fillText("Grab corn for points, feathers +50, golden eggs +1 life. Jump fences, dodge ovens and knives.", cfg.W / 2, 412);
      ctx.textAlign = "left";
      button(ctx, this.startButton, "START  ▶", inside(this.startButton, mouse));
      ctx.fillStyle = "#fde6a8";
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("or press Enter", cfg.W / 2, 620);
      ctx.textAlign = "left";
    },

    drawEnd(ctx, game, mouse) {
      const cfg = TE.config;
      const won = game.state === "escaped";
      ctx.fillStyle = won ? "rgba(46,74,30,0.60)" : "rgba(60,10,10,0.72)";
      ctx.fillRect(0, 0, cfg.W, cfg.H);
      ctx.fillStyle = won ? "#ffd23e" : "#ff6b5e";
      ctx.font = "bold 76px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(won ? "ESCAPED!" : "CAUGHT!", cfg.W / 2, 190);
      ctx.fillStyle = "#fde6a8";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText(
        won ? "You made it to the forest. No Thanksgiving dinner today!"
            : game.deathCause === "oven"
              ? "You fell into the oven. Crispy, golden — you are dinner."
              : "You are dinner. The farmer is already sharpening his knife.",
        cfg.W / 2, 250
      );
      ctx.font = "bold 34px sans-serif";
      ctx.fillText("SCORE  " + game.finalScore, cfg.W / 2, 330);
      ctx.font = "26px sans-serif";
      ctx.fillText(
        "Distance run: " + Math.floor(game.turkey.distanceM) + " m   •   Corn: " + game.turkey.corn,
        cfg.W / 2, 380
      );
      ctx.textAlign = "left";
      button(ctx, this.restartButton, "RESTART  ↻", inside(this.restartButton, mouse));
      ctx.fillStyle = "#fde6a8";
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("or press R", cfg.W / 2, 600);
      ctx.textAlign = "left";
    },

    buttonAt(mouse, which) {
      const rect = which === "start" ? this.startButton : this.restartButton;
      return inside(rect, mouse);
    },
  };
})();
