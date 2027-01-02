/* art.js — Road Blitz v3.0 Scenic Top-Down Highway Renderer + 2x Retina WebP + PixelFX */
(function (global) {
  'use strict';

  var ASSET_LIST = {
    player_cars:  'assets/player_cars.webp',
    traffic_cars: 'assets/traffic_cars.webp',
    trucks:       'assets/trucks.webp',
    props:        'assets/props.webp'
  };

  var FX_SPECS = {
    fx_fuel:    { src: 'fx/fx_fuel.webp',    frames: 10, fw: 112, fh: 108 },
    fx_gate_ok: { src: 'fx/fx_gate_ok.webp', frames: 10, fw: 80,  fh: 104 },
    fx_hit:     { src: 'fx/fx_hit.webp',     frames: 8,  fw: 144, fh: 112 },
    fx_crash:   { src: 'fx/fx_crash.webp',   frames: 12, fw: 224, fh: 200 },
    fx_nitro:   { src: 'fx/fx_nitro.webp',   frames: 8,  fw: 100, fh: 56 }
  };

  function RoadArt() {
    this.images = {};
    this.timer = 0;
    this.effects = [];
    this.popups = [];
    this.lasers = [];
    this.flashTimes = [];
    this.borderTint = null;
    this.reducedMotion = false;
    try {
      this.reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
  }

  RoadArt.prototype.loadAll = function () {
    var self = this;
    var entries = Object.keys(ASSET_LIST).map(function (k) { return [k, ASSET_LIST[k]]; });
    Object.keys(FX_SPECS).forEach(function (k) { entries.push([k, FX_SPECS[k].src]); });
    return Promise.all(entries.map(function (pair) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.decoding = 'async';
        img.onload = function () { self.images[pair[0]] = img; resolve(); };
        img.onerror = function () { resolve(); };
        img.src = pair[1];
      });
    }));
  };

  RoadArt.prototype.reset = function () {
    this.effects = [];
    this.popups = [];
    this.lasers = [];
    this.borderTint = null;
  };

  RoadArt.prototype.shouldReduceFlash = function () {
    try {
      if (this.reducedMotion) return true;
      if (localStorage.getItem('kampai_reduce_flash') === '1') return true;
    } catch (e) {}
    return false;
  };

  RoadArt.prototype.triggerFlash = function (color) {
    var now = performance.now();
    this.flashTimes = this.flashTimes.filter(function (t) { return now - t < 1000; });
    if (this.shouldReduceFlash() || this.flashTimes.length >= 3) {
      this.borderTint = { color: color, t: 0, life: 0.34, full: false };
      return;
    }
    this.flashTimes.push(now);
    this.borderTint = { color: color, t: 0, life: 0.22, full: true };
  };

  RoadArt.prototype.spawnFx = function (key, x, y, scale, life) {
    if (!FX_SPECS[key]) return;
    if (this.effects.length > 130) this.effects.shift();
    this.effects.push({ kind: 'sheet', key: key, x: x, y: y, scale: scale || 1.25, t: 0, life: life || 0.42 });
  };

  RoadArt.prototype.burst = function (x, y, color, count, speed) {
    var n = this.reducedMotion ? Math.min(3, count) : count;
    var spd = speed || 240;
    for (var i = 0; i < n; i++) {
      if (this.effects.length > 150) this.effects.shift();
      var a = (Math.PI * 2 * i) / Math.max(1, n) + Math.random() * 0.45;
      var s = (0.3 + Math.random() * 0.9) * spd;
      this.effects.push({
        kind: 'spark',
        x: x, y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 3 + Math.random() * 5,
        color: color,
        t: 0,
        life: 0.28 + Math.random() * 0.3
      });
    }
  };

  RoadArt.prototype.addExhaust = function (x, y, isNitro) {
    if (this.reducedMotion || this.effects.length > 150) return;
    this.effects.push({
      kind: 'exhaust',
      x: x + (Math.random() - 0.5) * 6,
      y: y,
      vx: (Math.random() - 0.5) * 28,
      vy: 140 + Math.random() * 90,
      size: isNitro ? (7 + Math.random() * 6) : (4 + Math.random() * 4),
      color: isNitro ? '#38bdf8' : 'rgba(226, 232, 240, 0.5)',
      t: 0,
      life: isNitro ? 0.22 : 0.32
    });
  };

  RoadArt.prototype.addPopup = function (x, y, text, color, size) {
    if (this.popups.length > 18) this.popups.shift();
    this.popups.push({ x: x, y: y, text: text, color: color || '#fef08a', size: size || 26, t: 0, life: 0.92 });
  };

  RoadArt.prototype.addLaser = function (x1, y1, x2, y2, color) {
    this.lasers.push({ x1: x1, y1: y1, x2: x2, y2: y2, color: color || '#38bdf8', t: 0, life: 0.32 });
  };

  RoadArt.prototype.update = function (dt) {
    this.timer += dt;
    for (var i = this.effects.length - 1; i >= 0; i--) {
      var e = this.effects[i];
      e.t += dt;
      if (e.kind === 'spark' || e.kind === 'exhaust') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.kind === 'exhaust') e.size += dt * 18;
      }
      if (e.t >= e.life) this.effects.splice(i, 1);
    }
    for (var j = this.popups.length - 1; j >= 0; j--) {
      var p = this.popups[j];
      p.t += dt;
      p.y -= 64 * dt;
      if (p.t >= p.life) this.popups.splice(j, 1);
    }
    for (var k = this.lasers.length - 1; k >= 0; k--) {
      this.lasers[k].t += dt;
      if (this.lasers[k].t >= this.lasers[k].life) this.lasers.splice(k, 1);
    }
    if (this.borderTint) {
      this.borderTint.t += dt;
      if (this.borderTint.t >= this.borderTint.life) this.borderTint = null;
    }
  };

  RoadArt.prototype.drawWorld = function (ctx, W, H, state, cfg) {
    var stage = state.stage;
    var roadW = cfg.roadWidth;
    var roadLeft = (W - roadW) * 0.5;
    var roadRight = roadLeft + roadW;
    var scroll = state.scrollPx;

    // 1. Scenic Roadsides (Stage 1: Tech Town, Stage 2: Sunset Ocean Viaduct, Stage 3: Cyber Neon Grid)
    if (stage.sceneryType === 'town') {
      var gGrad = ctx.createLinearGradient(0, 0, W, 0);
      gGrad.addColorStop(0, '#15803d');
      gGrad.addColorStop(0.25, '#22c55e');
      gGrad.addColorStop(0.75, '#22c55e');
      gGrad.addColorStop(1, '#15803d');
      ctx.fillStyle = gGrad;
      ctx.fillRect(0, 0, W, H);
      // Alternating sunlit meadow bands
      var bandH = 96;
      var startB = -(bandH) + (scroll % (bandH * 2));
      ctx.fillStyle = 'rgba(134, 239, 172, 0.16)';
      for (var by = startB - bandH * 2; by < H + bandH; by += bandH * 2) {
        ctx.fillRect(0, by, roadLeft, bandH);
        ctx.fillRect(roadRight, by, W - roadRight, bandH);
      }
      // Subtle riverside canal strip on far edge when wide enough
      if (roadLeft > 110) {
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(0, 0, 34, H);
        ctx.fillRect(W - 34, 0, 34, H);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
        for (var wy = -60 + (scroll * 0.7 % 90); wy < H + 60; wy += 90) {
          ctx.fillRect(8, wy, 14, 26);
          ctx.fillRect(W - 22, wy + 35, 14, 26);
        }
      }
    } else if (stage.sceneryType === 'bridge') {
      // Sunset Andaman Ocean shimmering on both flanks of coastal viaduct!
      var seaGrad = ctx.createLinearGradient(0, 0, 0, H);
      seaGrad.addColorStop(0, '#7c2d73');
      seaGrad.addColorStop(0.45, '#be185d');
      seaGrad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, W, H);
      // Animated golden wave ripples
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      var waveStep = 64;
      for (var oy = -waveStep + (scroll * 0.55 % waveStep); oy < H + waveStep; oy += waveStep) {
        var sway = Math.sin(this.timer * 3 + oy * 0.04) * 10;
        ctx.fillRect(24 + sway, oy, Math.max(20, roadLeft - 72), 4);
        ctx.fillRect(roadRight + 32 - sway, oy + 28, Math.max(20, W - roadRight - 64), 4);
      }
      // Suspension bridge support piers flanking asphalt
      var pierStep = 220;
      for (var py = -pierStep + (scroll % pierStep); py < H + pierStep; py += pierStep) {
        ctx.fillStyle = '#4c1d95';
        ctx.fillRect(roadLeft - 38, py, 32, 34);
        ctx.fillRect(roadRight + 6, py, 32, 34);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(roadLeft - 22, py + 17, 6, 0, Math.PI * 2);
        ctx.arc(roadRight + 22, py + 17, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Stage 3: Cyber Night Highway with synthwave perspective grid + neon towers!
      var nGrad = ctx.createLinearGradient(0, 0, 0, H);
      nGrad.addColorStop(0, '#020617');
      nGrad.addColorStop(0.5, '#0f172a');
      nGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = nGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1.5;
      var gridStep = 54;
      for (var gy = -gridStep + (scroll % gridStep); gy < H + gridStep; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy); ctx.lineTo(roadLeft, gy);
        ctx.moveTo(roadRight, gy); ctx.lineTo(W, gy);
        ctx.stroke();
      }
      for (var gx = 36; gx < roadLeft; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      for (var gx2 = roadRight + 48; gx2 < W; gx2 += 48) {
        ctx.beginPath(); ctx.moveTo(gx2, 0); ctx.lineTo(gx2, H); ctx.stroke();
      }
      // Glowing cyan/magenta neon roadside lamps
      var lampStep = 190;
      for (var ly = -lampStep + (scroll % lampStep); ly < H + lampStep; ly += lampStep) {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.beginPath();
        ctx.arc(roadLeft - 18, ly, 26, 0, Math.PI * 2);
        ctx.arc(roadRight + 18, ly, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(roadLeft - 18, ly, 5, 0, Math.PI * 2);
        ctx.arc(roadRight + 18, ly, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Roadside Props (Clean non-overlapping spacing in Stage 1)
    var propsImg = this.images.props;
    if (stage.sceneryType === 'town' && propsImg && roadLeft > 56) {
      var propStep = 176;
      var baseIdx = Math.floor(scroll / propStep);
      var offsetY = scroll - baseIdx * propStep;
      var rows = Math.ceil(H / propStep) + 2;
      for (var r = -1; r < rows; r++) {
        var worldRow = baseIdx - r;
        var sy = r * propStep + offsetY;
        var isHouseL = (((worldRow * 7) % 4) + 4) % 4 === 0;
        var isHouseR = (((worldRow * 11 + 2) % 4) + 4) % 4 === 0;
        var cellL = isHouseL ? 3 : 2;
        var cellR = isHouseR ? 3 : 2;
        var szL = isHouseL ? 94 : 84;
        var szR = isHouseR ? 94 : 84;
        var jitterL = (((worldRow * 29) % 42) + 42) % 42;
        var jitterR = (((worldRow * 37) % 42) + 42) % 42;
        var lx = Math.max(44, roadLeft - szL - 26 - jitterL);
        var rx = Math.min(W - szR - 44, roadRight + 26 + jitterR);
        ctx.drawImage(propsImg, cellL * 160, 0, 160, 160, lx, sy - szL * 0.5, szL, szL);
        ctx.drawImage(propsImg, cellR * 160, 0, 160, 160, rx, sy + propStep * 0.48 - szR * 0.5, szR, szR);
      }
    }

    // 3. Highway Embankment Shadow + Asphalt Deck
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.fillRect(roadLeft - 14, 0, roadW + 28, H);

    var aspGrad = ctx.createLinearGradient(roadLeft, 0, roadRight, 0);
    aspGrad.addColorStop(0, stage.asphaltEdge);
    aspGrad.addColorStop(0.12, stage.asphalt);
    aspGrad.addColorStop(0.5, stage.asphalt);
    aspGrad.addColorStop(0.88, stage.asphalt);
    aspGrad.addColorStop(1, stage.asphaltEdge);
    ctx.fillStyle = aspGrad;
    ctx.fillRect(roadLeft, 0, roadW, H);

    // Subtle sculpted tire grip wear bands per lane
    var innerLeft = roadLeft + cfg.shoulderWidth;
    var innerW = roadW - cfg.shoulderWidth * 2;
    var laneW = innerW / cfg.laneCount;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.14)';
    for (var l = 0; l < cfg.laneCount; l++) {
      var lxCenter = innerLeft + (l + 0.5) * laneW;
      ctx.fillRect(lxCenter - 26, 0, 12, H);
      ctx.fillRect(lxCenter + 14, 0, 12, H);
    }

    // 4. FIA Racing Curbs on Left & Right Shoulders
    var curbLen = 40;
    var curbOff = scroll % (curbLen * 2);
    for (var cy = -curbLen * 2 + curbOff; cy < H + curbLen; cy += curbLen) {
      var seg = Math.floor((cy - curbOff) / curbLen);
      ctx.fillStyle = (seg % 2 === 0) ? stage.curbA : stage.curbB;
      ctx.fillRect(roadLeft + 4, cy, 14, curbLen);
      ctx.fillRect(roadRight - 18, cy, 14, curbLen);
    }

    // Crisp Metallic Guardrail Edges
    ctx.fillStyle = stage.guardrail;
    ctx.fillRect(roadLeft - 4, 0, 6, H);
    ctx.fillRect(roadRight - 2, 0, 6, H);

    // 5. Crisp Dashed Lane Dividers
    var dashPeriod = cfg.stripeLength + cfg.stripeGap;
    var dashOff = scroll % dashPeriod;
    ctx.fillStyle = stage.stripe;
    for (var dl = 1; dl < cfg.laneCount; dl++) {
      var dx = innerLeft + dl * laneW - 3;
      for (var dy = -dashPeriod + dashOff; dy < H + dashPeriod; dy += dashPeriod) {
        ctx.beginPath();
        ctx.roundRect(dx, dy, 6, cfg.stripeLength, 3);
        ctx.fill();
      }
    }
  };

  RoadArt.prototype.drawKnowledgeGate = function (ctx, gate, W, cfg) {
    if (!gate || !gate.active) return;
    var roadLeft = (W - cfg.roadWidth) * 0.5;
    var innerLeft = roadLeft + cfg.shoulderWidth;
    var laneW = (cfg.roadWidth - cfg.shoulderWidth * 2) / cfg.laneCount;
    var y = gate.y;

    ctx.save();
    // Overhead Cyber Gantry Arch Bar spanning all 3 lanes
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(roadLeft - 12, y - 34, cfg.roadWidth + 24, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(roadLeft - 12, y - 34, cfg.roadWidth + 24, 4);

    // 3 Equal-Style Holo Choice Gates (ZERO answer color spoiler!)
    for (var i = 0; i < 3; i++) {
      var cx = innerLeft + (i + 0.5) * laneW;
      var boxW = laneW - 14;
      var boxH = 54;
      var resolved = gate.resolved;
      var borderCol = '#38bdf8';
      var bgTop = 'rgba(14, 165, 233, 0.88)';
      var bgBot = 'rgba(30, 58, 138, 0.94)';

      if (resolved) {
        if (i === gate.correctLane) {
          borderCol = '#4ade80';
          bgTop = 'rgba(34, 197, 94, 0.94)';
          bgBot = 'rgba(20, 83, 45, 0.96)';
        } else if (i === gate.pickedLane) {
          borderCol = '#fb7185';
          bgTop = 'rgba(239, 68, 68, 0.92)';
          bgBot = 'rgba(127, 29, 29, 0.96)';
        } else {
          bgTop = 'rgba(30, 41, 59, 0.55)';
          bgBot = 'rgba(15, 23, 42, 0.65)';
        }
      }

      // Subtle glowing lane laser curtain underneath arch
      ctx.fillStyle = resolved && i === gate.correctLane ? 'rgba(74, 222, 128, 0.22)' : 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(cx - boxW * 0.48, y + 20, boxW * 0.96, 22);

      // Choice card
      var grad = ctx.createLinearGradient(cx, y - 22, cx, y + 32);
      grad.addColorStop(0, bgTop);
      grad.addColorStop(1, bgBot);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(cx - boxW * 0.5, y - 22, boxW, boxH, 12);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      // Choice label — auto-fit bold Kanit >= 4.5:1 contrast
      var txt = gate.choices[i] || '';
      var fSize = txt.length > 12 ? 14 : (txt.length > 9 ? 16 : 18);
      ctx.font = '800 ' + fSize + 'px Kanit, "Leelawadee UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(txt, cx, y + 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(txt, cx, y + 5);
    }
    ctx.restore();
  };

  RoadArt.prototype.drawHeadlightBeam = function (ctx, x, y, w, h, strong) {
    ctx.save();
    ctx.translate(x, y);
    var beamLen = strong ? 220 : 150;
    var g = ctx.createLinearGradient(0, -h * 0.45, 0, -h * 0.45 - beamLen);
    g.addColorStop(0, strong ? 'rgba(254, 249, 195, 0.55)' : 'rgba(254, 240, 138, 0.34)');
    g.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.44);
    ctx.lineTo(-w * 0.95, -h * 0.44 - beamLen);
    ctx.lineTo(w * 0.95, -h * 0.44 - beamLen);
    ctx.lineTo(w * 0.42, -h * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  RoadArt.prototype.drawHazard = function (ctx, h) {
    var img = this.images.props;
    if (img) {
      ctx.drawImage(img, 160, 0, 160, 160, h.x - h.width * 0.62, h.y - h.height * 0.68, h.width * 1.24, h.height * 1.36);
    } else {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.width * 0.5, h.height * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  RoadArt.prototype.drawFuelCan = function (ctx, p) {
    var img = this.images.props;
    var pulse = this.reducedMotion ? 1 : (1 + Math.sin(this.timer * 7 + p.phase) * 0.08);
    var s = p.size * 1.25 * pulse;
    if (img) {
      ctx.drawImage(img, 0, 0, 160, 160, p.x - s * 0.5, p.y - s * 0.5, s, s);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p.x - 16, p.y - 16, 32, 32);
    }
  };

  RoadArt.prototype.drawTraffic = function (ctx, t, headlightsOn) {
    if (headlightsOn) {
      this.drawHeadlightBeam(ctx, t.x, t.y, t.type.width, t.type.height, false);
    }
    ctx.save();
    ctx.translate(t.x, t.y);
    if (t.tilt) ctx.rotate(t.tilt);
    if (t.type.id === 'cargo_truck') {
      var tImg = this.images.trucks;
      if (tImg) ctx.drawImage(tImg, 0, 0, 256, 320, -t.type.width * 0.68, -t.type.height * 0.56, t.type.width * 1.36, t.type.height * 1.12);
    } else {
      var cImg = this.images.traffic_cars;
      if (cImg) ctx.drawImage(cImg, t.type.spriteIdx * 192, 0, 192, 224, -t.type.width * 0.64, -t.type.height * 0.56, t.type.width * 1.28, t.type.height * 1.12);
    }

    // Fair turn-signal telegraph blink before weaving!
    if (t.signalDir && Math.floor(this.timer * 10) % 2 === 0) {
      var sx = t.signalDir > 0 ? (t.type.width * 0.42) : (-t.type.width * 0.42);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sx, -t.type.height * 0.34, 7, 0, Math.PI * 2);
      ctx.arc(sx, t.type.height * 0.34, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  RoadArt.prototype.drawBoss = function (ctx, boss) {
    if (!boss || !boss.active) return;
    var tImg = this.images.trucks;
    var bob = this.reducedMotion ? 0 : Math.sin(this.timer * 10) * 3;
    ctx.save();
    ctx.translate(boss.x, boss.y + bob);

    // Pulsing Cyber Firewall Shield Dome
    if (boss.shieldHp > 0) {
      ctx.strokeStyle = boss.hitFlash > 0 ? '#ffffff' : '#f97316';
      ctx.lineWidth = 4.5;
      ctx.fillStyle = boss.hitFlash > 0 ? 'rgba(255,255,255,0.28)' : 'rgba(249, 115, 22, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 92, 118, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (tImg) {
      ctx.drawImage(tImg, 256, 0, 256, 320, -76, -98, 152, 196);
    }

    // Boss Firewall HP Bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(-84, -132, 168, 30, 10);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '800 13px Kanit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('🛡️ ไฟร์วอลล์บอส ' + boss.shieldHp + '/' + boss.maxShield, 0, -112);
    ctx.restore();
  };

  RoadArt.prototype.drawPlayer = function (ctx, player, state) {
    if (state.stage.headlights) {
      this.drawHeadlightBeam(ctx, player.x, player.y, player.width, player.height, true);
    }
    var pImg = this.images.player_cars;
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.isSpinning) ctx.rotate(player.spinAngle);
    else ctx.rotate(player.tilt);

    // Invincible Nitro / Fever Energy Bumper Aura
    if (state.nitroTimer > 0 || state.fever) {
      var col = state.nitroTimer > 0 ? '#38bdf8' : '#facc15';
      ctx.fillStyle = state.nitroTimer > 0 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(250, 204, 21, 0.24)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Twin Nitro / Boost Exhaust Flames
    if (state.nitroTimer > 0 || state.boosting) {
      var fl = state.nitroTimer > 0 ? (44 + Math.sin(this.timer * 45) * 10) : (22 + Math.sin(this.timer * 35) * 5);
      var c1 = state.nitroTimer > 0 ? '#38bdf8' : '#f97316';
      var c2 = state.nitroTimer > 0 ? '#e0f2fe' : '#fef08a';
      [-12, 12].forEach(function (ex) {
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(ex - 6, 52); ctx.lineTo(ex, 52 + fl); ctx.lineTo(ex + 6, 52);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.moveTo(ex - 3, 52); ctx.lineTo(ex, 52 + fl * 0.6); ctx.lineTo(ex + 3, 52);
        ctx.closePath(); ctx.fill();
      });
    }

    if (player.invulnTimer > 0 && Math.floor(this.timer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.52;
    }

    if (pImg) {
      var idx = state.skinIdx || 0;
      ctx.drawImage(pImg, idx * 192, 0, 192, 224, -player.width * 0.68, -player.height * 0.56, player.width * 1.36, player.height * 1.12);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-30, -50, 60, 100);
    }
    ctx.restore();
  };

  RoadArt.prototype.drawOverlayEffects = function (ctx, W, H, state) {
    // Subtle twilight atmospheric tint on Night/Sunset stages (leaving headlight cones vivid!)
    if (state.stage.darkness > 0) {
      ctx.fillStyle = 'rgba(2, 6, 23, ' + state.stage.darkness + ')';
      ctx.fillRect(0, 0, W, H);
    }

    // Hyper-speed edge lines during Nitro or Fever
    if ((state.nitroTimer > 0 || state.fever) && !this.reducedMotion) {
      ctx.save();
      ctx.strokeStyle = state.nitroTimer > 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(250, 204, 21, 0.32)';
      ctx.lineWidth = 3;
      for (var s = 0; s < 12; s++) {
        var lx = (s % 2 === 0) ? (18 + (s * 29) % 130) : (W - 18 - (s * 29) % 130);
        var ly = ((this.timer * 1700 + s * 170) % (H + 220)) - 140;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 110);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Data-Laser beams attacking Boss Firewall!
    for (var l = 0; l < this.lasers.length; l++) {
      var lz = this.lasers[l];
      var la = Math.max(0, 1 - lz.t / lz.life);
      ctx.save();
      ctx.globalAlpha = la;
      ctx.strokeStyle = lz.color;
      ctx.lineWidth = 14 * la;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lz.x1, lz.y1); ctx.lineTo(lz.x2, lz.y2); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5 * la;
      ctx.beginPath(); ctx.moveTo(lz.x1, lz.y1); ctx.lineTo(lz.x2, lz.y2); ctx.stroke();
      ctx.restore();
    }

    // PixelFX strips + particles
    for (var i = 0; i < this.effects.length; i++) {
      var e = this.effects[i];
      var p = Math.min(1, e.t / e.life);
      if (e.kind === 'sheet') {
        var spec = FX_SPECS[e.key];
        var img = this.images[e.key];
        if (!spec || !img) continue;
        var fi = Math.min(spec.frames - 1, Math.floor(p * spec.frames));
        var dw = spec.fw * e.scale;
        var dh = spec.fh * e.scale;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
        ctx.drawImage(img, fi * spec.fw, 0, spec.fw, spec.fh, e.x - dw * 0.5, e.y - dh * 0.5, dw, dh);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - p) * (e.kind === 'exhaust' ? 0.52 : 1));
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (e.kind === 'exhaust' ? 1 : (1 - p * 0.4)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Floating score / Near-Miss popups
    for (var j = 0; j < this.popups.length; j++) {
      var pop = this.popups[j];
      var pa = Math.max(0, 1 - pop.t / pop.life);
      ctx.save();
      ctx.globalAlpha = pa;
      ctx.font = '900 ' + pop.size + 'px Kanit, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // WCAG 2.3.1 Flash-safe Border Tint
    if (this.borderTint) {
      var bt = this.borderTint;
      var ba = Math.max(0, 1 - bt.t / bt.life);
      ctx.save();
      if (bt.full) {
        ctx.fillStyle = bt.color;
        ctx.globalAlpha = ba * 0.14;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = bt.color;
      ctx.globalAlpha = ba * 0.72;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
      ctx.restore();
    }
  };

  global.RoadArt = RoadArt;
})(typeof window !== 'undefined' ? window : globalThis);
