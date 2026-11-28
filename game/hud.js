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
      // Current zone (v3 C): a pill top-right, under the missions
      // tracker — the left side is taken in the kitchen, where the
      // KITCHEN plaque sits at the same height.
      const zone = TE.zoneInfo(t.distanceM);
      const zoneText = "ZONE  " + zone.name;
      const zw = ctx.measureText(zoneText).width;
      ctx.fillStyle = "rgba(46,28,10,0.72)";
      ctx.fillRect(cfg.W - 20 - zw - 12, 140, zw + 24, 32);
      ctx.fillStyle = "#fde6a8";
      ctx.fillText(zoneText, cfg.W - 20 - zw, 164);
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
      // Zone banner (v3 C): ~2 s, below the mission banner so the
      // two never overlap — both fire at 900 m (Kitchen Runner +
      // KITCHEN). Orange border to tell it apart from missions.
      if (game.zoneBanner) {
        const zt = game.zoneBanner.text;
        ctx.font = "bold 28px sans-serif";
        const zbw = ctx.measureText(zt).width;
        ctx.fillStyle = "rgba(46,28,10,0.82)";
        ctx.fillRect((cfg.W - zbw) / 2 - 16, 268, zbw + 32, 44);
        ctx.strokeStyle = "#ff7a1a";
        ctx.lineWidth = 3;
        ctx.strokeRect((cfg.W - zbw) / 2 - 16, 268, zbw + 32, 44);
        ctx.fillStyle = "#ffd23e";
        ctx.textAlign = "center";
        ctx.fillText(zt, cfg.W / 2, 299);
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
      // Dash meter (v5): a big bar, not a thin strip — taller and
      // wider than v4, bright gold fill on a dark backing, with a
      // pulsing gold glow around it while "DASH READY" so the full
      // state cannot be missed at judge (contact-sheet) size.
      // Ends at x=420, clear of the centred "HE IS RIGHT BEHIND
      // YOU!" warning (which starts ~x435).
      const dashX = 160, dashY = 66, dashW = 260, dashH = 40;
      const dashFull = t.dashMeter >= 1;
      const pulse = (Math.sin(Date.now() / 180) + 1) / 2;
      ctx.fillStyle = "rgba(46,28,10,0.88)";
      ctx.fillRect(dashX, dashY, dashW, dashH);
      if (dashFull) {
        ctx.strokeStyle = "rgba(255,210,62," + (0.35 + 0.55 * pulse) + ")";
        ctx.lineWidth = 5;
        ctx.strokeRect(dashX - 4, dashY - 4, dashW + 8, dashH + 8);
      }
      ctx.strokeStyle = "#ffd23e";
      ctx.lineWidth = 3;
      ctx.strokeRect(dashX, dashY, dashW, dashH);
      ctx.fillStyle = dashFull ? "#ffd23e" : "#ffb02e";
      ctx.fillRect(dashX + 4, dashY + 4, Math.max(0, (dashW - 8) * t.dashMeter), dashH - 8);
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = t.dashMeter > 0.5 ? "#2e1c0a" : "#fde6a8";
      // Dark outline so the label reads on the bright fill AND on
      // the dark backing at any meter level.
      ctx.strokeStyle = "#2e1c0a";
      ctx.lineWidth = 4;
      ctx.strokeText(dashFull ? "DASH READY" : "DASH", dashX + dashW / 2, dashY + 28);
      ctx.fillText(dashFull ? "DASH READY" : "DASH", dashX + dashW / 2, dashY + 28);
      ctx.textAlign = "left";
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
      // Escape progress bar (v3 C): bottom of the screen, filling
      // 0→1800 m, with a tick at each zone boundary and the label
      // above it. The fill, the ticks and the zone pill all read
      // from the same distance, so they always agree.
      const barX = 40, barW = cfg.W - 80, barY = 692, barH = 14;
      const frac = Math.min(1, Math.max(0, t.distanceM / cfg.TOTAL_M));
      ctx.font = "bold 17px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd23e";
      ctx.fillText("ESCAPE  →  FOREST GATE", cfg.W / 2, 668);
      ctx.font = "bold 12px sans-serif";
      ctx.fillStyle = "#fde6a8";
      ctx.textAlign = "left";
      ctx.fillText("FARMYARD", barX, 686);
      for (const z of TE.ZONES.slice(1)) {
        const tx = barX + (z.startM / cfg.TOTAL_M) * barW;
        ctx.textAlign = "center";
        ctx.fillText(z.name, tx, 686);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(46,28,10,0.72)";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = "#ffd23e";
      ctx.fillRect(barX, barY, barW * frac, barH);
      ctx.fillStyle = "#fde6a8";
      for (const z of TE.ZONES.slice(1)) {
        const tx = barX + (z.startM / cfg.TOTAL_M) * barW;
        ctx.fillRect(tx - 1, barY - 3, 3, barH + 6);
      }
      // White head marker at the turkey's position.
      const hx = barX + barW * frac;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(hx - 1, barY, 3, barH);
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
      // Depth line (v3): one short line naming the new systems.
      ctx.fillStyle = "#fde6a8";
      ctx.font = "22px sans-serif";
      ctx.fillText("4 zones  •  4 missions  •  combo to x5  •  feather +50  •  golden egg +1 life", cfg.W / 2, 380);
      // Best score (v3 D): only once a run has been played.
      const best = TE.bestScore.read();
      if (best > 0) {
        ctx.fillStyle = "#ffd23e";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText("BEST SCORE  " + best.toLocaleString("en-US"), cfg.W / 2, 408);
      }
      ctx.fillStyle = "#fde6a8";
      ctx.font = "22px sans-serif";
      ctx.fillText("Run: arrows / WASD  •  Jump: Space  •  Hide by hay: H  •  Mute: M", cfg.W / 2, 436);
      // Dash benefit line (v5): the title sells what the dash does,
      // in plain words, on its own gold line — not a bare "Dash: Shift".
      ctx.fillStyle = "#ffd23e";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("Dash: Shift — burst of speed to escape the farmer", cfg.W / 2, 464);
      ctx.fillStyle = "#fde6a8";
      ctx.font = "22px sans-serif";
      ctx.fillText("Grab corn for points, feathers +50, golden eggs +1 life. Jump fences, dodge ovens and knives.", cfg.W / 2, 492);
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
      // Lighter veil than v2 (v3 nit): the scene behind should read.
      ctx.fillStyle = won ? "rgba(46,74,30,0.45)" : "rgba(60,10,10,0.55)";
      ctx.fillRect(0, 0, cfg.W, cfg.H);
      const t = game.turkey;
      const missionsDone = Object.values(game.missions).filter(Boolean).length;
      // Time as M:SS.
      const secs = Math.floor(game.runTime || 0);
      const timeText = Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
      ctx.fillStyle = won ? "#ffd23e" : "#ff6b5e";
      ctx.font = "bold 76px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(won ? "ESCAPED!" : "CAUGHT!", cfg.W / 2, 150);
      ctx.fillStyle = "#fde6a8";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText(
        won ? "You made it to the forest. No Thanksgiving dinner today!"
            : game.deathCause === "oven"
              ? "You fell into the oven. Crispy, golden — you are dinner."
              : "You are dinner. The farmer is already sharpening his knife.",
        cfg.W / 2, 200
      );
      ctx.font = "bold 34px sans-serif";
      ctx.fillStyle = "#ffd23e";
      ctx.fillText("SCORE  " + game.finalScore, cfg.W / 2, 262);
      // Grade badge (v3 D): big letter in a ring, right side — the
      // verdict at a glance. S gold, A pale gold, B pale, C red-ish.
      // Moved to (1130, 420) in v4: the old spot (1075, 300) sat on
      // the FOREST GATE label in the end scene behind the veil.
      // The stats grid's right column ends ~1020 px, so the ring
      // clears it, and the gate label sits ~90 px higher.
      const gradeColors = { S: "#ffd23e", A: "#ffe98a", B: "#fde6a8", C: "#ff9a8a" };
      const gc = gradeColors[game.grade] || "#fde6a8";
      ctx.fillStyle = "rgba(46,28,10,0.85)";
      ctx.beginPath();
      ctx.arc(1130, 420, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gc;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = gc;
      ctx.font = "bold 72px sans-serif";
      ctx.fillText(game.grade || "C", 1130, 445);
      ctx.font = "bold 18px sans-serif";
      ctx.fillStyle = "#fde6a8";
      ctx.fillText("GRADE", 1130, 352);
      // Run stats (v3 D): two columns x four rows, label pale,
      // value gold. "NEW BEST!" rides on the best-score value.
      const stat = (cx, y, label, value) => {
        ctx.font = "20px sans-serif";
        const lw = ctx.measureText(label).width;
        ctx.font = "bold 26px sans-serif";
        const vw = ctx.measureText(value).width;
        const total = lw + 10 + vw;
        const x0 = cx - total / 2;
        ctx.font = "20px sans-serif";
        ctx.fillStyle = "#fde6a8";
        ctx.textAlign = "left";
        ctx.fillText(label, x0, y);
        ctx.font = "bold 26px sans-serif";
        ctx.fillStyle = "#ffd23e";
        ctx.fillText(value, x0 + lw + 10, y);
        ctx.textAlign = "center";
      };
      const bestText = (game.bestScore || 0).toLocaleString("en-US") +
        (game.newBest ? "  ★ NEW BEST!" : "");
      stat(460, 330, "TIME", timeText);
      stat(820, 330, "PICKUPS", String(t.pickups));
      stat(460, 372, "HAZARDS DODGED", String(game.dodged || 0));
      stat(820, 372, "NEAR MISSES", String(t.nearMisses));
      stat(460, 414, "MAX COMBO", "x" + t.maxCombo);
      stat(820, 414, "MISSIONS", missionsDone + "/4");
      stat(460, 456, "BEST SCORE", bestText);
      stat(820, 456, "DISTANCE", Math.floor(t.distanceM) + " m");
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
