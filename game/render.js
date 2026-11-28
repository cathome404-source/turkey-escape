// render.js — every picture in the game is drawn with canvas shapes:
// the autumn sky, the farmyard, the kitchen, the turkey, the farmer,
// the oven, the knives and the forest gate. Nothing is loaded from a file.
var TE = window.TE || (window.TE = {});

TE.render = (function () {
  const C = TE.config.COLORS;

  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSky(ctx, camX) {
    // Clean golden hour: light clear blue at the top, warm amber in
    // the middle, pale cream-gold at the horizon.
    const g = ctx.createLinearGradient(0, 0, 0, TE.config.H);
    g.addColorStop(0, C.skyTop);
    g.addColorStop(0.45, C.skyMid);
    g.addColorStop(0.62, C.skyBottom);
    g.addColorStop(0.621, C.hillFar);
    g.addColorStop(1, C.hillFar);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TE.config.W, TE.config.H);
    // Bright sun with a warm halo.
    const sunX = 1080 - (camX * 0.02) % 200;
    ctx.fillStyle = "rgba(255,243,160,0.45)";
    ellipse(ctx, sunX, 90, 78, 78);
    ctx.fillStyle = C.sun;
    ellipse(ctx, sunX, 90, 48, 48);
    ctx.strokeStyle = "rgba(255,243,160,0.9)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 56, 90 + Math.sin(a) * 56);
      ctx.lineTo(sunX + Math.cos(a) * 72, 90 + Math.sin(a) * 72);
      ctx.stroke();
    }
    // Birds: small dark "v" marks drifting across the sky. Their
    // fixed spots keep clear of the title text on the title screen.
    ctx.strokeStyle = "rgba(70,45,20,0.75)";
    ctx.lineWidth = 3;
    const birdSpots = [
      [90, 60], [280, 130], [520, 56], [1010, 80], [1150, 170],
    ];
    for (const [bx0, by] of birdSpots) {
      const bx = ((bx0 - camX * 0.12) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by);
      ctx.quadraticCurveTo(bx - 4, by - 8, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 8, bx + 12, by);
      ctx.stroke();
    }
  }

  function drawClouds(ctx, world, camX) {
    ctx.fillStyle = "rgba(255,250,235,0.9)";
    for (const cl of world.clouds) {
      const sx = cl.x - camX * 0.3;
      if (sx < -160 || sx > TE.config.W + 160) continue;
      ellipse(ctx, sx, cl.y, 52 * cl.s, 20 * cl.s);
      ellipse(ctx, sx + 34 * cl.s, cl.y + 6 * cl.s, 38 * cl.s, 16 * cl.s);
      ellipse(ctx, sx - 36 * cl.s, cl.y + 8 * cl.s, 34 * cl.s, 14 * cl.s);
    }
  }

  function drawBackground(ctx, world, camX) {
    // Rolling hills.
    ctx.fillStyle = C.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let sx = 0; sx <= TE.config.W; sx += 40) {
      const wx = sx + camX;
      ctx.lineTo(sx, 520 + Math.sin(wx * 0.004) * 26 - 40);
    }
    ctx.lineTo(TE.config.W, TE.config.H);
    ctx.lineTo(0, TE.config.H);
    ctx.closePath();
    ctx.fill();
    // Barn silhouette in the farmyard, trees everywhere.
    const barnX = 420 - camX;
    if (barnX > -260 && barnX < TE.config.W + 260) {
      ctx.fillStyle = C.barn;
      ctx.fillRect(barnX, 420, 200, 150);
      ctx.fillStyle = C.barnRoof;
      ctx.beginPath();
      ctx.moveTo(barnX - 14, 424);
      ctx.lineTo(barnX + 100, 350);
      ctx.lineTo(barnX + 214, 424);
      ctx.closePath();
      ctx.fill();
      // Readable roof ridge + trim.
      ctx.strokeStyle = "#5d2018";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(barnX - 14, 424);
      ctx.lineTo(barnX + 100, 350);
      ctx.lineTo(barnX + 214, 424);
      ctx.stroke();
      // Big double door with a cross brace.
      ctx.fillStyle = "#5d2018";
      ctx.fillRect(barnX + 82, 470, 36, 100);
      ctx.strokeStyle = "#3d140e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(barnX + 82, 470);
      ctx.lineTo(barnX + 118, 570);
      ctx.moveTo(barnX + 118, 470);
      ctx.lineTo(barnX + 82, 570);
      ctx.stroke();
      // One warm lit window so the barn reads as a farm building.
      ctx.fillStyle = "#ffd23e";
      ctx.fillRect(barnX + 18, 450, 30, 30);
      ctx.fillStyle = "#5d2018";
      ctx.fillRect(barnX + 31, 450, 4, 30);
      ctx.fillRect(barnX + 18, 463, 30, 4);
      ctx.fillStyle = "#ffd23e";
      ctx.fillRect(barnX + 152, 450, 30, 30);
      ctx.fillStyle = "#5d2018";
      ctx.fillRect(barnX + 165, 450, 4, 30);
      ctx.fillRect(barnX + 152, 463, 30, 4);
    }
    for (const t of world.trees) {
      const sx = t.x - camX;
      if (sx < -60 || sx > TE.config.W + 60) continue;
      const gy = TE.config.GROUND_Y + 4;
      ctx.fillStyle = "#5d3a1a";
      ctx.fillRect(sx - 5 * t.s, gy - 46 * t.s, 10 * t.s, 46 * t.s);
      ctx.fillStyle = t.s > 1 ? C.treeDark : C.tree;
      ellipse(ctx, sx, gy - 62 * t.s, 34 * t.s, 40 * t.s);
      ellipse(ctx, sx - 20 * t.s, gy - 40 * t.s, 22 * t.s, 24 * t.s);
      ellipse(ctx, sx + 20 * t.s, gy - 40 * t.s, 22 * t.s, 24 * t.s);
    }
  }

  function drawGround(ctx, world, camX) {
    const cfg = TE.config;
    const gy = cfg.GROUND_Y;
    const zone = TE.zoneAt(world, camX + cfg.W / 2);
    if (zone === "kitchen") {
      // Kitchen interior: warm wall above, tiled floor below.
      ctx.fillStyle = C.wallKitchen;
      ctx.fillRect(0, 0, cfg.W, gy);
      ctx.fillStyle = "#d8b98a";
      for (let x = -((camX % 140) + 140) % 140; x < cfg.W; x += 140) {
        ctx.fillRect(x, 120, 3, gy - 120);
      }
      // Tiled backsplash band behind the stove line.
      ctx.fillStyle = "#e8b06a";
      ctx.fillRect(0, 400, cfg.W, 200);
      ctx.strokeStyle = "#b57e3e";
      ctx.lineWidth = 2;
      for (let x = -((camX % 46) + 46) % 46; x < cfg.W; x += 46) {
        ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x, 600); ctx.stroke();
      }
      for (let y = 400; y <= 600; y += 50) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cfg.W, y); ctx.stroke();
      }
      // Readable KITCHEN sign on the wall (below the HUD bar and
      // the mute pill, clear of the shelf).
      ctx.fillStyle = "rgba(46,28,10,0.85)";
      ctx.fillRect(36, 140, 250, 56);
      ctx.strokeStyle = "#ffd23e";
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 140, 250, 56);
      ctx.fillStyle = "#ffd23e";
      ctx.font = "bold 34px sans-serif";
      ctx.fillText("KITCHEN", 52, 180);
      // Shelf with jars (fixed to the camera so the kitchen always
      // reads dense, wherever the turkey is).
      ctx.fillStyle = "#6e4a2f";
      ctx.fillRect(340, 190, 320, 12);
      const jarCols = ["#c94f3d", "#7da23c", "#e8a91c", "#c96a2e"];
      for (let i = 0; i < 4; i++) {
        const jx = 356 + i * 76;
        ctx.fillStyle = jarCols[i];
        ctx.fillRect(jx, 140, 52, 50);
        ctx.fillStyle = "#5d3a1a";
        ctx.fillRect(jx - 2, 132, 56, 12);
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(jx + 8, 148, 8, 34);
      }
      // Hanging pans and ladles from hooks along the wall.
      for (let i = 0; i < 3; i++) {
        const px = 700 + i * 70;
        ctx.strokeStyle = "#3d2c17";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px, 130); ctx.lineTo(px, 158); ctx.stroke();
        ctx.fillStyle = "#4a4a4a";
        ctx.beginPath(); ctx.arc(px, 186, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#2c2c2c";
        ctx.beginPath(); ctx.arc(px, 186, 18, 0, Math.PI * 2); ctx.fill();
      }
      // A ladle: long handle, round bowl.
      ctx.strokeStyle = "#8a6a2f";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(1120, 130); ctx.lineTo(1120, 210); ctx.stroke();
      ctx.fillStyle = "#b98a3d";
      ctx.beginPath(); ctx.arc(1120, 222, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8a5a2b";
      ctx.beginPath(); ctx.arc(1120, 222, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.floorKitchen;
      ctx.fillRect(0, gy, cfg.W, cfg.H - gy);
      ctx.fillStyle = "#a3743f";
      for (let x = -((camX % 90) + 90) % 90; x < cfg.W; x += 90) {
        ctx.fillRect(x, gy, 4, cfg.H - gy);
      }
      // A table with a platter (fixed to the camera, right side).
      ctx.fillStyle = "#5d3a1a";
      ctx.fillRect(1080, 500, 16, 100);
      ctx.fillRect(1180, 500, 16, 100);
      ctx.fillStyle = "#7a4a22";
      ctx.fillRect(1060, 478, 160, 22);
      ctx.fillStyle = "#f5f0e6";
      ellipse(ctx, 1140, 474, 52, 12);
      ctx.fillStyle = "#c0c0c0";
      ctx.beginPath(); ctx.arc(1140, 462, 30, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#8a8a8a";
      ctx.fillRect(1136, 428, 8, 10);
      // A window with sky, sun and a tree outside.
      const wg = ctx.createLinearGradient(0, 180, 0, 330);
      wg.addColorStop(0, "#8fcdf2");
      wg.addColorStop(0.6, "#ffd98a");
      wg.addColorStop(1, "#ffedb5");
      ctx.fillStyle = wg;
      ctx.fillRect(880, 180, 180, 150);
      ctx.fillStyle = "#fff3a0";
      ellipse(ctx, 1020, 210, 18, 18);
      ctx.fillStyle = "#5d3a1a";
      ctx.fillRect(912, 290, 8, 40);
      ctx.fillStyle = C.tree;
      ellipse(ctx, 916, 282, 30, 26);
      ellipse(ctx, 892, 296, 18, 16);
      ellipse(ctx, 940, 296, 18, 16);
      ctx.strokeStyle = "#5d3a1a";
      ctx.lineWidth = 6;
      ctx.strokeRect(880, 180, 180, 150);
      ctx.fillStyle = "#5d3a1a";
      ctx.fillRect(965, 180, 8, 150);
      ctx.fillRect(880, 250, 180, 8);
    } else {
      // Farmyard / forest: grass strip over brown earth.
      ctx.fillStyle = C.grassFarm;
      ctx.fillRect(0, gy, cfg.W, 26);
      ctx.fillStyle = C.groundFarm;
      ctx.fillRect(0, gy + 26, cfg.W, cfg.H - gy - 26);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (let x = -((camX % 130) + 130) % 130; x < cfg.W; x += 130) {
        ellipse(ctx, x, gy + 70, 46, 7);
      }
    }
    // Zone signposts: a painted line where the kitchen starts, trees
    // thicken where the forest starts. The lines carry no text — the
    // kitchen already has its plaque (v3 nit: KITCHEN printed twice).
    const kLine = world.farmEndX - camX;
    if (kLine > 0 && kLine < cfg.W) {
      ctx.fillStyle = "#3d2c17";
      ctx.fillRect(kLine, gy - 210, 10, 210);
    }
    const fLine = world.kitchenEndX - camX;
    if (fLine > 0 && fLine < cfg.W) {
      ctx.fillStyle = "#2e4a1e";
      ctx.fillRect(fLine, gy - 210, 10, 210);
      ctx.fillStyle = "#fde6a8";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("FOREST", fLine - 76, gy - 220);
    }
  }

  function drawHaystack(ctx, h, camX) {
    const sx = h.x - camX;
    if (sx < -160 || sx > TE.config.W + 160) return;
    const gy = TE.config.GROUND_Y;
    ctx.fillStyle = C.hay;
    ctx.beginPath();
    ctx.moveTo(sx - h.w / 2, gy);
    ctx.quadraticCurveTo(sx - h.w / 2, gy - 120, sx, gy - 128);
    ctx.quadraticCurveTo(sx + h.w / 2, gy - 120, sx + h.w / 2, gy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#b8902a";
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 18, gy - 118);
      ctx.lineTo(sx + i * 26, gy - 30);
      ctx.stroke();
    }
  }

  function drawFence(ctx, f, camX) {
    const sx = f.x - camX;
    if (sx < -60 || sx > TE.config.W + 60) return;
    const gy = TE.config.GROUND_Y;
    ctx.fillStyle = C.fence;
    ctx.fillRect(sx - f.w / 2, gy - f.h, 8, f.h);
    ctx.fillRect(sx + f.w / 2 - 8, gy - f.h, 8, f.h);
    ctx.fillRect(sx - f.w / 2 - 6, gy - f.h + 8, f.w + 12, 10);
    ctx.fillRect(sx - f.w / 2 - 6, gy - f.h + 44, f.w + 12, 10);
  }

  function drawPuddle(ctx, p, camX) {
    const sx = p.x - camX;
    if (sx < -120 || sx > TE.config.W + 120) return;
    const gy = TE.config.GROUND_Y;
    ctx.fillStyle = C.puddle;
    ellipse(ctx, sx, gy + 6, p.w / 2, 12);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ellipse(ctx, sx - p.w / 5, gy + 3, p.w / 6, 4);
  }

  function drawCorn(ctx, c, camX, time) {
    if (c.taken) return;
    const sx = c.x - camX;
    if (sx < -40 || sx > TE.config.W + 40) return;
    const bob = Math.sin(time * 3 + c.x) * 3;
    const y = c.y + bob;
    ctx.fillStyle = C.corn;
    ellipse(ctx, sx, y, 13, 20);
    ctx.fillStyle = "#e8a91c";
    ctx.fillRect(sx - 9, y - 14, 18, 3);
    ctx.fillRect(sx - 9, y - 4, 18, 3);
    ctx.fillRect(sx - 9, y + 6, 18, 3);
    ctx.fillStyle = "#5d8a2e";
    ctx.beginPath();
    ctx.moveTo(sx, y - 20);
    ctx.lineTo(sx - 8, y - 34);
    ctx.lineTo(sx + 2, y - 18);
    ctx.closePath();
    ctx.fill();
  }

  function drawFeather(ctx, f, camX, time) {
    if (f.taken) return;
    const sx = f.x - camX;
    if (sx < -40 || sx > TE.config.W + 40) return;
    // Golden feather, floating higher than corn, gentle bob + sway.
    const bob = Math.sin(time * 2 + f.x) * 5;
    const sway = Math.sin(time * 1.5 + f.x) * 0.18;
    const y = f.y + bob;
    ctx.save();
    ctx.translate(sx, y);
    ctx.rotate(-0.5 + sway);
    // Soft glow so it reads as special at a glance.
    ctx.fillStyle = "rgba(255,210,62,0.35)";
    ellipse(ctx, 0, 0, 22, 26);
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8a91c";
    ctx.beginPath();
    ctx.ellipse(0, -12, 5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shaft + barbs.
    ctx.strokeStyle = "#b8902a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 30);
    ctx.stroke();
    ctx.restore();
  }

  function drawEgg(ctx, e, camX, time) {
    if (e.taken) return;
    const sx = e.x - camX;
    if (sx < -40 || sx > TE.config.W + 40) return;
    // Golden egg: egg-shaped, gold, with a pulsing glow — nothing
    // like a corn cob.
    const pulse = 0.5 + Math.sin(time * 4 + e.x) * 0.25;
    const bob = Math.sin(time * 3 + e.x) * 3;
    const y = e.y + bob;
    ctx.fillStyle = `rgba(255,210,62,${0.4 * pulse})`;
    ellipse(ctx, sx, y, 26, 30);
    const grad = ctx.createLinearGradient(sx - 14, y - 20, sx + 14, y + 20);
    grad.addColorStop(0, "#ffe98a");
    grad.addColorStop(0.5, "#ffd23e");
    grad.addColorStop(1, "#c98a1b");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(sx, y, 14, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shine + speckles.
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ellipse(ctx, sx - 5, y - 8, 4, 7);
    ctx.fillStyle = "#a86a12";
    ellipse(ctx, sx + 5, y + 6, 2, 2);
    ellipse(ctx, sx - 6, y + 8, 2, 2);
    ellipse(ctx, sx + 3, y - 2, 1.5, 1.5);
  }

  function drawOven(ctx, o, camX, time) {
    const sx = o.x - camX;
    if (sx < -220 || sx > TE.config.W + 220) return;
    const gy = TE.config.GROUND_Y;
    const top = gy - o.h;
    // Heat shimmer glow.
    const glow = 0.5 + Math.sin(time * 5) * 0.2;
    ctx.fillStyle = `rgba(255,122,26,${0.25 * glow})`;
    ellipse(ctx, sx, gy - 60, 130, 90);
    ctx.fillStyle = C.ovenBody;
    ctx.fillRect(sx - o.w / 2, top, o.w, o.h);
    ctx.fillStyle = "#555";
    ctx.fillRect(sx - o.w / 2, top, o.w, 14);
    // The glowing mouth.
    ctx.fillStyle = C.ovenGlow;
    ctx.fillRect(sx - 52, top + 62, 104, 74);
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.moveTo(sx - 40, top + 130);
    ctx.quadraticCurveTo(sx - 20, top + 88, sx, top + 126);
    ctx.quadraticCurveTo(sx + 22, top + 90, sx + 40, top + 130);
    ctx.closePath();
    ctx.fill();
    // Chimney.
    ctx.fillStyle = "#2c2c2c";
    ctx.fillRect(sx + 30, top - 46, 34, 46);
    ctx.fillStyle = "rgba(200,200,200,0.5)";
    ellipse(ctx, sx + 47, top - 58 - Math.sin(time * 2) * 6, 16, 10);
  }

  function drawKnife(ctx, k, camX, time) {
    const sx = k.x - camX;
    if (sx < -260 || sx > TE.config.W + 260) return;
    const tip = TE.hazards.knifeTip({ ...k, x: sx }, time);
    // The cord from the ceiling.
    ctx.strokeStyle = "#3d2c17";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, k.pivotY);
    ctx.stroke();
    // The blade: a big glinting carving knife from pivot to tip,
    // with a wide dark-wood handle and rivets so it reads as a
    // knife, not a stick.
    const ang = Math.atan2(tip.y - k.pivotY, tip.x - sx);
    ctx.save();
    ctx.translate(sx, k.pivotY);
    ctx.rotate(ang + Math.PI / 2);
    const grad = ctx.createLinearGradient(-15, 0, 15, 0);
    grad.addColorStop(0, "#9aa5b1");
    grad.addColorStop(0.5, "#ffffff");
    grad.addColorStop(1, "#9aa5b1");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.lineTo(0, k.len);
    ctx.closePath();
    ctx.fill();
    // Glint down the middle of the blade.
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, k.len - 14);
    ctx.stroke();
    // Wide handle at the pivot end, with a brass rivet.
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(-17, -52, 34, 52);
    ctx.strokeStyle = "#3d2410";
    ctx.lineWidth = 2;
    ctx.strokeRect(-17, -52, 34, 52);
    ctx.fillStyle = "#e8c96a";
    ctx.beginPath();
    ctx.arc(0, -38, 4, 0, Math.PI * 2);
    ctx.arc(0, -16, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGate(ctx, world, camX) {
    const sx = world.gateX - camX;
    if (sx < -260 || sx > TE.config.W + 260) return;
    const gy = TE.config.GROUND_Y;
    ctx.fillStyle = C.gateWood;
    ctx.fillRect(sx - 14, gy - 260, 28, 260);
    ctx.fillRect(sx + 130, gy - 260, 28, 260);
    ctx.fillRect(sx - 30, gy - 276, 204, 26);
    ctx.fillStyle = "#fde6a8";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FOREST GATE", sx + 72, gy - 286);
    ctx.textAlign = "left";
    // Dense trees beyond the gate.
    ctx.fillStyle = C.treeDark;
    for (let i = 0; i < 6; i++) {
      ellipse(ctx, sx + 220 + i * 46, gy - 120 - (i % 2) * 40, 40, 70);
    }
  }

  function drawTurkey(ctx, t, camX, time) {
    const sx = t.x - camX;
    const feetY = t.y;
    const blink = t.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const legSwing = Math.sin(t.runPhase) * 14;
    const airborne = !t.grounded;
    ctx.save();
    ctx.translate(sx, feetY);
    // Dash burst presentation (v6): the burst is a real in-game
    // moment, so it gets real in-game dressing — ghost afterimages
    // trailing behind, and a big "DASH!" burst callout above the
    // turkey, in the game's existing popup language ("+10",
    // "MISSION COMPLETE"). Shown while dashPopT runs, i.e. the
    // 0.33 s burst plus a short linger so a screenshot can catch
    // it; fades out in the last 0.25 s. Drawn before the turkey
    // body, so the turkey itself always stays on top.
    if (t.dashPopT > 0) {
      const popA = t.dashPopT > 0.25 ? 1 : Math.max(0, t.dashPopT / 0.25);
      ctx.save();
      ctx.globalAlpha = popA;
      // Ghost afterimages: simplified turkey silhouettes trailing
      // behind at increasing offsets, fading out — visible shapes
      // at 144p, not thin lines. Gold fill with a dark outline so
      // they read on the brown ground AND on the gold haystack;
      // the nearer ghost sits in the open gap ahead of the
      // haystack, the farther one is fainter.
      const ghosts = [[-90, 0.5], [-180, 0.3]];
      ctx.fillStyle = "#ffd23e";
      ctx.strokeStyle = "rgba(46,28,10,0.9)";
      ctx.lineWidth = 3;
      for (const [dx, alpha] of ghosts) {
        ctx.save();
        ctx.globalAlpha = alpha * popA;
        // Tail fan: fill only — stroked fan feathers tangled into
        // scribble in take 2. Three feathers merge into one fan blob.
        for (let i = -1; i <= 1; i++) {
          ctx.save();
          ctx.translate(dx, 0);
          ctx.rotate(i * 0.38);
          ctx.beginPath();
          ctx.ellipse(-30, -62, 11, 34, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(dx, 0);
        ctx.beginPath();
        ctx.ellipse(0, -46, 34, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.rect(18, -92, 12, 44);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(26, -96, 15, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.restore();
      }
      // "DASH!" burst callout: a dark starburst with gold rim,
      // gold letters with a dark outline, ~96 px tall at 720p so
      // the word still reads ~19 px tall at 144p. Centred above
      // and ahead of the turkey — clear of the farmer, his "!"
      // and bark (all far left), the "[H] HIDE" tag (drawn last,
      // after this, and sitting left of here), and the banners
      // above (top edge y ~315, zone banner bottom is 312).
      const ccx = 185, ccy = -180;
      ctx.beginPath();
      const spikes = 12;
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 1 : 0.62;
        const px = ccx + Math.cos(a) * 165 * r;
        const py = ccy + Math.sin(a) * 88 * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(46,28,10,0.92)";
      ctx.fill();
      ctx.strokeStyle = "#ffd23e";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.font = "bold 96px sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 12;
      ctx.strokeStyle = "#2e1c0a";
      ctx.strokeText("DASH!", ccx, ccy + 34);
      ctx.fillStyle = "#ffd23e";
      ctx.fillText("DASH!", ccx, ccy + 34);
      ctx.textAlign = "left";
      ctx.restore();
      ctx.fillStyle = "rgba(255,210,62,0.35)";
      ellipse(ctx, -10, -46, 72, 62);
    }
    // Hidden in the hay: duck down so the haystack covers the turkey.
    if (t.hidden) ctx.translate(0, 18);
    // Legs.
    ctx.strokeStyle = "#e8a13c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(-8 + (airborne ? 6 : legSwing), 0);
    ctx.moveTo(8, -26);
    ctx.lineTo(8 + (airborne ? -6 : -legSwing), 0);
    ctx.stroke();
    // Fanned tail behind: brown feathers with warm gold tips and a
    // dark eye-spot on each — feather markings, not leaves.
    ctx.fillStyle = C.turkeyTail;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.beginPath();
      ctx.ellipse(-30, -62, 11, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = C.turkeyTailTip;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.beginPath();
      ctx.ellipse(-30, -90, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = C.turkeyTailEye;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.beginPath();
      ctx.ellipse(-30, -92, 3.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = C.turkeyBody;
    ellipse(ctx, 0, -46, 34, 34);
    ctx.fillStyle = C.turkeyDark;
    ellipse(ctx, -6, -36, 22, 20);
    // Wing.
    const wingFlap = airborne ? -14 : Math.sin(t.runPhase) * 4;
    ctx.fillStyle = C.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(-4, -50 + wingFlap, 20, 13, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Neck + head.
    ctx.fillStyle = C.turkeyBody;
    ctx.fillRect(18, -92, 12, 44);
    ellipse(ctx, 26, -96, 15, 15);
    // Beak + wattle + eye.
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(38, -100);
    ctx.lineTo(54, -94);
    ctx.lineTo(38, -88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.wattle;
    ellipse(ctx, 36, -82, 5, 9);
    ctx.fillStyle = "#1a1a1a";
    ellipse(ctx, 30, -100, 3, 3);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFarmer(ctx, f, camX, time) {
    const sx = f.x - camX;
    const feetY = f.y;
    const legSwing = Math.sin(f.walkPhase) * 12;
    ctx.save();
    ctx.translate(sx, feetY);
    // Legs (overalls).
    ctx.strokeStyle = C.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Body: shirt + apron.
    ctx.fillStyle = C.farmerShirt;
    ctx.fillRect(-22, -104, 44, 56);
    ctx.fillStyle = "#f5f0e6";
    ctx.fillRect(-16, -92, 32, 44);
    // Arms reaching forward.
    ctx.strokeStyle = C.farmerShirt;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(16, -96);
    ctx.lineTo(38, -70);
    ctx.moveTo(14, -88);
    ctx.lineTo(36, -58);
    ctx.stroke();
    // Head + hat.
    ctx.fillStyle = C.farmerSkin;
    ellipse(ctx, 0, -118, 17, 17);
    ctx.fillStyle = C.farmerHat;
    ellipse(ctx, 0, -130, 26, 8);
    ctx.fillRect(-16, -152, 32, 24);
    ctx.fillStyle = "#8a6a2f";
    ctx.fillRect(-16, -132, 32, 5);
    // Moustache + eye.
    ctx.fillStyle = "#4a2f14";
    ctx.fillRect(-10, -110, 20, 5);
    ctx.fillStyle = "#1a1a1a";
    ellipse(ctx, 8, -120, 3, 3);
    ctx.restore();
    // Farmer Gus barks (v3 F): a small speech bubble above him when
    // a chase starts — never covering the turkey ahead of him.
    if (f.barkT > 0 && f.barkText) {
      const bob = Math.sin(time * 5) * 3;
      ctx.font = "bold 20px sans-serif";
      const tw = ctx.measureText(f.barkText).width;
      // Clamp the bubble on-screen; the tail still points at Gus.
      const bx = Math.max(8, Math.min(sx - tw / 2 - 12, TE.config.W - tw - 32));
      const bcx = bx + tw / 2 + 12;
      const by = feetY - 248 + bob;
      ctx.fillStyle = "rgba(255,250,235,0.96)";
      ctx.beginPath();
      ctx.roundRect(bx, by, tw + 24, 34, 10);
      ctx.fill();
      ctx.strokeStyle = "#5d3a1a";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Little tail pointing down at him.
      const tx = Math.max(bx + 12, Math.min(sx, bx + tw + 12));
      ctx.fillStyle = "rgba(255,250,235,0.96)";
      ctx.beginPath();
      ctx.moveTo(tx - 8, by + 32);
      ctx.lineTo(tx + 8, by + 32);
      ctx.lineTo(tx, by + 46);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2e1c0a";
      ctx.textAlign = "center";
      ctx.fillText(f.barkText, bcx, by + 24);
      ctx.textAlign = "left";
    }
    // Warning icon when he starts chasing: a pulsing red "!".
    if (f.chasing) {
      const bob = Math.sin(time * 6) * 4;
      if (f.chaseFlash > 0) {
        ctx.strokeStyle = `rgba(217,43,43,${f.chaseFlash})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, feetY - 168 + bob, 26 + Math.sin(time * 10) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#d92b2b";
      ctx.beginPath();
      ctx.arc(sx, feetY - 168 + bob, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", sx, feetY - 158 + bob);
      ctx.textAlign = "left";
    } else if (f.state === "search") {
      // Searching: a puzzled amber "?" — he lost the trail.
      const bob = Math.sin(time * 4) * 3;
      ctx.fillStyle = "#e8a91c";
      ctx.beginPath();
      ctx.arc(sx, feetY - 168 + bob, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2e1c0a";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("?", sx, feetY - 159 + bob);
      ctx.textAlign = "left";
    }
  }

  // Zone transitions: the kitchen glows warm under a wooden beam with
  // hanging pots; the forest darkens under a tree canopy. The tint
  // ramps in over 500 px either side of each boundary so the change
  // reads as walking through a doorway, not a cut.
  function zoneTint(ctx, world, camX) {
    const cfg = TE.config;
    const cx = camX + cfg.W / 2;
    const k0 = world.farmEndX;
    const k1 = world.kitchenEndX;
    const ramp = (a, b) => Math.max(0, Math.min(1, (cx - a) / (b - a)));
    let kitchenA = 0;
    let forestA = 0;
    if (cx >= k0 && cx < k1) kitchenA = 1;
    if (cx >= k0 - 500 && cx < k0) kitchenA = ramp(k0 - 500, k0) * 0.6;
    if (cx >= k1 - 500 && cx < k1) kitchenA = 1 - ramp(k1 - 500, k1);
    if (cx >= k1) forestA = 1;
    else if (cx >= k1 - 500) forestA = ramp(k1 - 500, k1);
    if (kitchenA > 0) {
      const g = ctx.createLinearGradient(0, 0, 0, cfg.H);
      g.addColorStop(0, `rgba(255,120,30,${0.16 * kitchenA})`);
      g.addColorStop(0.5, `rgba(255,120,30,${0.05 * kitchenA})`);
      g.addColorStop(1, `rgba(255,120,30,${0.10 * kitchenA})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cfg.W, cfg.H);
      // Ceiling beam with hanging pots.
      ctx.fillStyle = `rgba(93,58,26,${0.9 * kitchenA})`;
      ctx.fillRect(0, 0, cfg.W, 26);
      ctx.fillStyle = `rgba(61,61,61,${0.85 * kitchenA})`;
      for (let x = 120; x < cfg.W; x += 260) {
        ctx.beginPath();
        ctx.arc(x, 62, 26, 0, Math.PI);
        ctx.fill();
        ctx.fillRect(x - 3, 26, 6, 38);
      }
    }
    if (forestA > 0) {
      // Tree canopy across the top, scalloped edge, fireflies below it.
      ctx.fillStyle = `rgba(38,74,26,${0.85 * forestA})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cfg.W, 0);
      ctx.lineTo(cfg.W, 70);
      for (let x = cfg.W; x >= 0; x -= 60) {
        ctx.quadraticCurveTo(x - 30, 118, x - 60, 70);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(255,223,107,${0.8 * forestA})`;
      for (let i = 0; i < 8; i++) {
        const fx = (i * 173 + 60) % cfg.W;
        const fy = 150 + ((i * 97) % 90) + Math.sin(world.seed + i * 3) * 8;
        ellipse(ctx, fx, fy, 3, 3);
      }
      ctx.fillStyle = `rgba(20,60,20,${0.10 * forestA})`;
      ctx.fillRect(0, 0, cfg.W, cfg.H);
    }
  }

  // The kitchen door: a wooden frame the turkey runs through at the
  // farmyard's end — the spot where the farmer starts cornering.
  // No label on it: the kitchen plaque already says KITCHEN (v3 nit).
  function drawKitchenDoor(ctx, world, camX) {
    const sx = world.farmEndX - camX;
    if (sx < -80 || sx > TE.config.W + 80) return;
    const gy = TE.config.GROUND_Y;
    ctx.fillStyle = "#5d3a1a";
    ctx.fillRect(sx - 8, gy - 300, 16, 300);
    ctx.fillRect(sx + 200 - 8, gy - 300, 16, 300);
    ctx.fillRect(sx - 8, gy - 312, 216, 18);
  }

  // Dash streaks (v6): wide high-contrast horizontal bands that
  // span most of the frame while the burst presentation is up.
  // Drawn here — before the haystacks, the farmer and the turkey —
  // so they pass BEHIND every character and can never cover one
  // (the v5 first attempt's barcode-over-the-farmer failure).
  // The sky bands span ~70-78% of the frame width; the two
  // body-height bands trail behind the turkey only, ending at its
  // beak. All fade out with the burst presentation timer.
  function drawDashStreaks(ctx, turkey, camX) {
    if (!turkey.dashPopT || turkey.dashPopT <= 0) return;
    const popA = turkey.dashPopT > 0.25 ? 1 : Math.max(0, turkey.dashPopT / 0.25);
    const sx = turkey.x - camX;
    const band = (y, x1, x2, color) => {
      ctx.strokeStyle = "rgba(46,28,10,0.55)";
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    };
    ctx.save();
    ctx.globalAlpha = popA;
    // Sky bands: open sky, clear of the HUD (y < 106), the mission
    // banner (196-242), the zone banner (268-312) and the bark
    // bubble (~350-390) — and the banners/HUD are drawn after this
    // anyway, so they always win any overlap.
    band(150, -40, 960, "#ffd23e");
    band(205, -40, 840, "#ffffff");
    band(255, -40, 920, "#ffd23e");
    band(335, -40, 880, "#ffffff");
    // Body-height bands: trail behind the turkey at its own height,
    // ending just past its beak — never ahead of it, never over the
    // farmer or the haystack (both are drawn after this, on top).
    band(505, -40, sx + 20, "#ffd23e");
    band(560, -40, sx + 20, "#ffffff");
    ctx.restore();
  }

  function drawWorld(ctx, world, camX, turkey, farmer, time) {
    drawSky(ctx, camX);
    drawClouds(ctx, world, camX);
    drawBackground(ctx, world, camX);
    drawGround(ctx, world, camX);
    zoneTint(ctx, world, camX);
    drawDashStreaks(ctx, turkey, camX);
    drawKitchenDoor(ctx, world, camX);
    for (const h of world.haystacks) drawHaystack(ctx, h, camX);
    for (const f of world.fences) drawFence(ctx, f, camX);
    for (const p of world.puddles) drawPuddle(ctx, p, camX);
    for (const c of world.corn) drawCorn(ctx, c, camX, time);
    for (const f of world.feathers || []) drawFeather(ctx, f, camX, time);
    for (const e of world.eggs || []) drawEgg(ctx, e, camX, time);
    for (const o of world.ovens) drawOven(ctx, o, camX, time);
    for (const k of world.knives) drawKnife(ctx, k, camX, time);
    drawGate(ctx, world, camX);
    drawFarmer(ctx, farmer, camX, time);
    drawTurkey(ctx, turkey, camX, time);
    // Hidden: the haystack is drawn over the ducked turkey so it
    // really looks buried in the hay.
    if (turkey.hidden) {
      const hay = TE.nearHaystack(turkey, world, 200);
      if (hay) drawHaystack(ctx, hay, camX);
    }
    // "[H] HIDE" prompt (v5): a small tag above the nearest
    // haystack while the turkey is close enough to duck into it.
    // Drawn LAST (after the farmer and the turkey) so nothing can
    // cover it, and shifted to the side away from the farmer — in
    // the v4 chase pose the farmer stood exactly on the haystack
    // and his hat + "!" clipped the tag to "[H] H…". Clamped
    // on-screen.
    if (!turkey.hidden) {
      const hay = TE.nearHaystack(turkey, world, TE.config.HIDE_PROMPT_RANGE);
      if (hay) {
        ctx.font = "bold 19px sans-serif";
        const label = "[H] HIDE";
        const tw = ctx.measureText(label).width;
        // The tag sits on the turkey's side of the haystack, in the
        // open gap — never on the farmer, whose hat and "!" sit on
        // the other side.
        const away = (turkey.x >= hay.x ? 1 : -1) * 130;
        const hx = Math.max(tw / 2 + 14, Math.min(hay.x - camX + away, TE.config.W - tw / 2 - 14));
        const hy = TE.config.GROUND_Y - 150;
        ctx.fillStyle = "rgba(46,28,10,0.85)";
        ctx.beginPath();
        ctx.roundRect(hx - tw / 2 - 10, hy - 24, tw + 20, 30, 8);
        ctx.fill();
        ctx.strokeStyle = "#ffd23e";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#ffd23e";
        ctx.textAlign = "center";
        ctx.fillText(label, hx, hy - 3);
        ctx.textAlign = "left";
      }
    }
  }

  return { drawWorld, drawTurkey, drawFarmer };
})();
