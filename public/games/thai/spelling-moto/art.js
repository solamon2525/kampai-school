/* art.js — SKYBOUND-Grade Layered Scenic Renderer + 2x Retina WebP + PixelFX Strips */
(function (global) {
  'use strict';

  var FX_SPECS = {
    fx_collect:    { src: 'fx/fx_collect.webp',    frames: 10, fw: 112, fh: 108 },
    fx_wrong:      { src: 'fx/fx_wrong.webp',      frames: 8,  fw: 144, fh: 112 },
    fx_boss_break: { src: 'fx/fx_boss_break.webp', frames: 12, fw: 224, fh: 200 },
    fx_mission:    { src: 'fx/fx_mission.webp',    frames: 10, fw: 80,  fh: 104 },
    fx_nitro:      { src: 'fx/fx_nitro.webp',      frames: 8,  fw: 100, fh: 56 }
  };

  var ASSET_LIST = {
    bg_dawn:           'assets/bg_dawn.webp',
    bg_sunset:         'assets/bg_sunset.webp',
    bg_night:          'assets/bg_night.webp',
    hero_moto_red:     'assets/hero_moto_red.webp',
    hero_moto_aqua:    'assets/hero_moto_aqua.webp',
    hero_moto_emerald: 'assets/hero_moto_emerald.webp',
    boss_truck:        'assets/boss_truck.webp'
  };

  // Decorative jewel orb palettes — cycled purely by spawn order (ZERO answer spoiler!)
  var ORB_PALETTES = [
    { top: '#bbf7d0', mid: '#22c55e', dark: '#15803d', glow: 'rgba(34,197,94,0.42)' },
    { top: '#bae6fd', mid: '#0ea5e9', dark: '#0369a1', glow: 'rgba(14,165,233,0.42)' },
    { top: '#fed7aa', mid: '#f97316', dark: '#c2410c', glow: 'rgba(249,115,22,0.42)' },
    { top: '#f5d0fe', mid: '#d946ef', dark: '#86198f', glow: 'rgba(217,70,239,0.42)' },
    { top: '#fef08a', mid: '#eab308', dark: '#a16207', glow: 'rgba(234,179,8,0.42)' }
  ];

  function MotoArt() {
    this.images = {};
    this.ready = false;
    this.timer = 0;
    this.effects = [];
    this.popups = [];
    this.flashTimes = []; // WCAG 2.3.1 rolling 1000ms flash guard (<= 3/sec)
    this.borderTint = null;
    this.reducedMotion = false;
    try {
      this.reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
  }

  MotoArt.prototype.loadAll = function () {
    var self = this;
    var entries = Object.keys(ASSET_LIST).map(function (k) { return [k, ASSET_LIST[k]]; });
    Object.keys(FX_SPECS).forEach(function (k) { entries.push([k, FX_SPECS[k].src]); });
    var promises = entries.map(function (pair) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.decoding = 'async';
        img.onload = function () { self.images[pair[0]] = img; resolve(); };
        img.onerror = function () { resolve(); };
        img.src = pair[1];
      });
    });
    return Promise.all(promises).then(function () { self.ready = true; });
  };

  MotoArt.prototype.reset = function () {
    this.effects = [];
    this.popups = [];
    this.borderTint = null;
  };

  MotoArt.prototype.shouldReduceFlash = function () {
    try {
      if (this.reducedMotion) return true;
      if (localStorage.getItem('kampai_reduce_flash') === '1') return true;
    } catch (e) {}
    return false;
  };

  MotoArt.prototype.triggerFlash = function (color) {
    var now = performance.now();
    this.flashTimes = this.flashTimes.filter(function (t) { return now - t < 1000; });
    if (this.shouldReduceFlash() || this.flashTimes.length >= 3) {
      this.borderTint = { color: color, t: 0, life: 0.35 };
      return;
    }
    this.flashTimes.push(now);
    this.borderTint = { color: color, t: 0, life: 0.24, full: true };
  };

  MotoArt.prototype.spawnFx = function (key, x, y, scale, life) {
    if (!FX_SPECS[key]) return;
    if (this.effects.length > 140) this.effects.shift();
    this.effects.push({
      kind: 'sheet',
      key: key,
      x: x,
      y: y,
      scale: scale || 1.25,
      t: 0,
      life: life || 0.42
    });
  };

  MotoArt.prototype.burst = function (x, y, color, count, speed) {
    var n = this.reducedMotion ? Math.min(3, count) : count;
    var spd = speed || 240;
    for (var i = 0; i < n; i++) {
      if (this.effects.length > 160) this.effects.shift();
      var a = (Math.PI * 2 * i) / Math.max(1, n) + Math.random() * 0.45;
      var s = (0.35 + Math.random() * 0.85) * spd;
      this.effects.push({
        kind: 'spark',
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 90,
        size: 3 + Math.random() * 5.5,
        color: color,
        t: 0,
        life: 0.32 + Math.random() * 0.32
      });
    }
  };

  MotoArt.prototype.addSmoke = function (x, y, isNitro) {
    if (this.reducedMotion || this.effects.length > 160) return;
    this.effects.push({
      kind: 'smoke',
      x: x,
      y: y,
      vx: -90 - Math.random() * 70,
      vy: -25 - Math.random() * 30,
      size: isNitro ? (7 + Math.random() * 7) : (5 + Math.random() * 6),
      color: isNitro ? '#38bdf8' : 'rgba(241,245,249,0.55)',
      t: 0,
      life: isNitro ? 0.28 : 0.42
    });
  };

  MotoArt.prototype.addPopup = function (x, y, text, color, size) {
    if (this.popups.length > 18) this.popups.shift();
    this.popups.push({
      x: x,
      y: y,
      text: text,
      color: color || '#fef08a',
      size: size || 30,
      t: 0,
      life: 0.95
    });
  };

  MotoArt.prototype.update = function (dt) {
    this.timer += dt;
    for (var i = this.effects.length - 1; i >= 0; i--) {
      var e = this.effects[i];
      e.t += dt;
      if (e.kind === 'spark') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += 620 * dt;
      } else if (e.kind === 'smoke') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.size += dt * 16;
      }
      if (e.t >= e.life) this.effects.splice(i, 1);
    }
    for (var j = this.popups.length - 1; j >= 0; j--) {
      var p = this.popups[j];
      p.t += dt;
      p.y -= 68 * dt;
      if (p.t >= p.life) this.popups.splice(j, 1);
    }
    if (this.borderTint) {
      this.borderTint.t += dt;
      if (this.borderTint.t >= this.borderTint.life) this.borderTint = null;
    }
  };

  MotoArt.prototype.drawBackdrop = function (ctx, W, H, state) {
    var biome = state.biome;
    var img = this.images[biome.bgKey];
    if (img) {
      // Seamless dual-tiled horizontal parallax scroll
      var scale = Math.max(H / img.naturalHeight, W / img.naturalWidth);
      var dw = img.naturalWidth * scale;
      var dh = img.naturalHeight * scale;
      var scrollX = -((state.distance * 0.18) % dw);
      var oy = Math.min(0, H - dh);
      ctx.drawImage(img, scrollX, oy, dw + 2, dh);
      ctx.drawImage(img, scrollX + dw, oy, dw + 2, dh);
    } else {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0284c7');
      g.addColorStop(1, '#fde68a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle biome crossfade glow & animated atmospheric light motes
    if (state.biomeBlend > 0 && state.prevBiome && this.images[state.prevBiome.bgKey]) {
      ctx.save();
      ctx.globalAlpha = state.biomeBlend;
      var pImg = this.images[state.prevBiome.bgKey];
      var ps = Math.max(H / pImg.naturalHeight, W / pImg.naturalWidth);
      var pdw = pImg.naturalWidth * ps;
      var pdh = pImg.naturalHeight * ps;
      var psx = -((state.distance * 0.18) % pdw);
      ctx.drawImage(pImg, psx, Math.min(0, H - pdh), pdw + 2, pdh);
      ctx.drawImage(pImg, psx + pdw, Math.min(0, H - pdh), pdw + 2, pdh);
      ctx.restore();
    }

    if (!this.reducedMotion) {
      // Drifting golden dust motes / sky-lantern sparkles / coastal fireflies
      ctx.save();
      for (var i = 0; i < 28; i++) {
        var mx = ((i * 193 - state.distance * (0.28 + (i % 3) * 0.12) + this.timer * 18) % (W + 80) + (W + 80)) % (W + 80) - 40;
        var my = 90 + ((i * 97) % (H * 0.56)) + Math.sin(this.timer * 2.1 + i) * 14;
        var alpha = 0.25 + 0.35 * Math.sin(this.timer * 2.8 + i * 1.4);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = biome.ambientCol;
        ctx.beginPath();
        ctx.arc(mx, my, 1.8 + (i % 3) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  MotoArt.prototype.drawHighway = function (ctx, W, H, state, getGroundY) {
    var biome = state.biome;
    var dist = state.distance;
    var step = 18;

    // 1. Scenic roadside posts / neon arches behind highway edge
    ctx.save();
    var postGap = 260;
    var firstPost = Math.floor(dist / postGap) * postGap;
    for (var wx = firstPost; wx < dist + W + postGap; wx += postGap) {
      var sx = wx - dist;
      var gy = getGroundY(wx);
      if (biome.id === 'night') {
        // Sleek glowing cyan highway arch lamp
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, gy + 4);
        ctx.lineTo(sx, gy - 92);
        ctx.quadraticCurveTo(sx, gy - 110, sx + 28, gy - 110);
        ctx.stroke();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.beginPath();
        ctx.arc(sx + 28, gy - 108, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(sx + 28, gy - 108, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Thai kilometer milestone / golden decorative roadside post
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sx - 6, gy - 34, 12, 36);
        ctx.fillStyle = biome.curbA;
        ctx.fillRect(sx - 6, gy - 34, 12, 10);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - 6, gy - 34, 12, 36);
      }
    }
    ctx.restore();

    // 2. Lush hillside earth embankment below highway
    ctx.beginPath();
    ctx.moveTo(-20, H + 10);
    for (var x = -20; x <= W + 20; x += step) {
      ctx.lineTo(x, getGroundY(dist + x) + 42);
    }
    ctx.lineTo(W + 20, H + 10);
    ctx.closePath();
    var earthGrad = ctx.createLinearGradient(0, H - 160, 0, H);
    earthGrad.addColorStop(0, biome.grassMid);
    earthGrad.addColorStop(0.45, biome.earth);
    earthGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = earthGrad;
    ctx.fill();

    // 3. Asphalt Highway Ribbon (52px thick sculpted surface!)
    ctx.beginPath();
    for (var x2 = -20; x2 <= W + 20; x2 += step) {
      var y2 = getGroundY(dist + x2);
      if (x2 === -20) ctx.moveTo(x2, y2);
      else ctx.lineTo(x2, y2);
    }
    for (var x3 = W + 20; x3 >= -20; x3 -= step) {
      ctx.lineTo(x3, getGroundY(dist + x3) + 56);
    }
    ctx.closePath();
    var roadGrad = ctx.createLinearGradient(0, H - 220, 0, H - 40);
    roadGrad.addColorStop(0, biome.roadTop);
    roadGrad.addColorStop(1, biome.roadBody);
    ctx.fillStyle = roadGrad;
    ctx.fill();

    // 4. FIA Red-White / Neon Racing Curbs along top edge of road
    var curbLen = 44;
    var startCurb = Math.floor((dist - 20) / curbLen) * curbLen;
    ctx.lineWidth = 9;
    ctx.lineCap = 'butt';
    for (var cx = startCurb; cx < dist + W + curbLen; cx += curbLen) {
      var segIdx = Math.floor(cx / curbLen);
      ctx.strokeStyle = (segIdx % 2 === 0) ? biome.curbA : biome.curbB;
      ctx.beginPath();
      ctx.moveTo(cx - dist, getGroundY(cx) + 2);
      ctx.lineTo(cx + curbLen - dist, getGroundY(cx + curbLen) + 2);
      ctx.stroke();
    }

    // 5. Zooming Center Racing Lane Dashes
    var dashPeriod = 110;
    var startDash = Math.floor((dist - 20) / dashPeriod) * dashPeriod;
    ctx.strokeStyle = biome.stripe;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (var dx = startDash; dx < dist + W + dashPeriod; dx += dashPeriod) {
      ctx.beginPath();
      ctx.moveTo(dx - dist, getGroundY(dx) + 26);
      ctx.lineTo(dx + 52 - dist, getGroundY(dx + 52) + 26);
      ctx.stroke();
    }

    // 6. Bright Grassy Fore-Rim below asphalt
    ctx.strokeStyle = biome.grassTop;
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (var x4 = -20; x4 <= W + 20; x4 += step) {
      var y4 = getGroundY(dist + x4) + 56;
      if (x4 === -20) ctx.moveTo(x4, y4);
      else ctx.lineTo(x4, y4);
    }
    ctx.stroke();
  };

  MotoArt.prototype.drawPlatform = function (ctx, p, biome) {
    ctx.save();
    // Steel support truss shadow underneath
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.roundRect(p.x + 4, p.y + 8, p.width, p.height + 4, 8);
    ctx.fill();

    // Sleek Sky-Bridge deck
    var g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.height);
    if (biome.id === 'night') {
      g.addColorStop(0, '#0ea5e9');
      g.addColorStop(0.35, '#1e3a8a');
      g.addColorStop(1, '#0f172a');
    } else {
      g.addColorStop(0, '#fbbf24');
      g.addColorStop(0.35, '#b45309');
      g.addColorStop(1, '#451a03');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.width, p.height, 8);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fffbeb';
    ctx.stroke();

    // Animated turbo chevrons >>>
    ctx.strokeStyle = biome.id === 'night' ? '#67e8f9' : '#fef08a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    var chevCount = Math.max(2, Math.floor(p.width / 56));
    var pulse = (this.timer * 4) % 1;
    for (var i = 0; i < chevCount; i++) {
      var cx = p.x + 28 + i * 50 + pulse * 14;
      if (cx > p.x + p.width - 18) continue;
      var cy = p.y + p.height * 0.54;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 5);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - 6, cy + 5);
      ctx.stroke();
    }
    ctx.restore();
  };

  MotoArt.prototype.drawWordOrb = function (ctx, w) {
    var pal = ORB_PALETTES[w.paletteIdx % ORB_PALETTES.length];
    var cx = w.x + w.width * 0.5;
    var bob = this.reducedMotion ? 0 : Math.sin(this.timer * 4.2 + w.phase) * 5;
    var cy = w.y + w.height * 0.5 + bob;
    var rx = w.width * 0.52;
    var ry = w.height * 0.56;

    ctx.save();
    // Outer soft luminous halo
    var glowGrad = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.3, cx, cy, Math.max(rx, ry) * 1.45);
    glowGrad.addColorStop(0, pal.glow);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy 3D capsule/orb body (inspired by cover art bubbles!)
    var bodyGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
    bodyGrad.addColorStop(0, pal.top);
    bodyGrad.addColorStop(0.42, pal.mid);
    bodyGrad.addColorStop(1, pal.dark);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(cx - rx, cy - ry, rx * 2, ry * 2, ry);
    ctx.fill();

    // Crisp rim stroke
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.stroke();

    // Top glossy glass specular crescent
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - ry * 0.44, rx * 0.72, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast bold Thai typography (>= 4.5:1 contrast — dark navy stroke + pure white fill)
    ctx.font = '800 28px Kanit, "Leelawadee UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText(w.text, cx, cy + 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(w.text, cx, cy + 2);
    ctx.restore();
  };

  MotoArt.prototype.drawPlayer = function (ctx, p, state) {
    var skinAsset = state.skinAsset || 'hero_moto_red';
    var img = this.images[skinAsset] || this.images.hero_moto_red;
    var poseIdx = 0;
    if (p.hurtTimer > 0) poseIdx = 5;
    else if (state.nitroTimer > 0) poseIdx = 1;
    else if (state.fever) poseIdx = 4;
    else if (!p.grounded) poseIdx = p.dy < -80 ? 2 : 3;
    else if (p.vx > 120) poseIdx = 1;

    var cx = p.x + p.width * 0.5;
    var footY = p.y + p.height;

    ctx.save();
    // Dynamic ground contact shadow
    var shadowScale = Math.max(0.35, 1 - Math.max(0, (p.groundY - footY) / 260));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx, p.groundY + 4, 62 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Move to wheel-base pivot & align to highway slope / jump pitch
    var vib = p.grounded && !this.reducedMotion ? Math.sin(this.timer * 34) * 1.6 : 0;
    ctx.translate(cx, footY + vib);
    ctx.rotate(p.slopeAngle);

    // Invincible Nitro / Fever Golden Energy Bubble
    if (state.nitroTimer > 0 || state.fever) {
      ctx.save();
      var auraCol = state.nitroTimer > 0 ? 'rgba(56, 189, 248, 0.36)' : 'rgba(250, 204, 21, 0.34)';
      var strokeCol = state.nitroTimer > 0 ? '#38bdf8' : '#fde047';
      ctx.fillStyle = auraCol;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(4, -56, 94, 64, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Hurt blink transparency
    if (p.invulnTimer > 0 && Math.floor(this.timer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    if (img) {
      var fw = img.naturalWidth / 6;
      var fh = img.naturalHeight;
      var drawW = 196;
      var drawH = 154;
      // Align bottom of tires (~y=197 in 220px cell) flush onto footY=0
      ctx.drawImage(img, poseIdx * fw, 0, fw, fh, -drawW * 0.52, -drawH + 15, drawW, drawH);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-55, -75, 110, 65);
    }
    ctx.restore();
  };

  MotoArt.prototype.drawBoss = function (ctx, boss, W) {
    if (!boss || !boss.active) return;
    var img = this.images.boss_truck;
    var frameIdx = boss.hitFlash > 0 ? 1 : 0;
    var bob = this.reducedMotion ? 0 : Math.sin(this.timer * 14) * 3.5;

    ctx.save();
    ctx.translate(boss.x, boss.y + bob);
    // Ground shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 128, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img) {
      var fw = img.naturalWidth / 2;
      var fh = img.naturalHeight;
      var dw = 280;
      var dh = 202;
      ctx.drawImage(img, frameIdx * fw, 0, fw, fh, -dw * 0.5, -dh + 12, dw, dh);
    }

    // Pulsing Mattra Energy Shield Dome around Boss
    if (boss.shieldHp > 0) {
      var pulse = 0.65 + 0.25 * Math.sin(this.timer * 8);
      ctx.strokeStyle = boss.hitFlash > 0 ? '#ffffff' : '#f97316';
      ctx.lineWidth = 4.5;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.ellipse(-6, -86, 152, 108, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Boss Name & Shield Pips Bar above truck
    var barW = 190;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(-barW * 0.5, -238, barW, 40, 12);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '700 15px Kanit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('⚡ เกราะบอส: ' + boss.shieldHp + '/' + boss.maxShield, 0, -220);

    var pipGap = 44;
    for (var i = 0; i < boss.maxShield; i++) {
      var px = -((boss.maxShield - 1) * pipGap) * 0.5 + i * pipGap;
      ctx.fillStyle = i < boss.shieldHp ? '#f97316' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.roundRect(px - 16, -212, 32, 9, 4);
      ctx.fill();
    }
    ctx.restore();
  };

  MotoArt.prototype.drawEffects = function (ctx, W, H, state) {
    // Speed lines during Nitro or Fever!
    if ((state.nitroTimer > 0 || state.fever) && !this.reducedMotion) {
      ctx.save();
      ctx.strokeStyle = state.nitroTimer > 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(253, 224, 71, 0.28)';
      ctx.lineWidth = 3;
      for (var s = 0; s < 10; s++) {
        var ly = 65 + ((s * 73) % (H - 130));
        var lx = W - (((this.timer * 1850 + s * 240) % (W + 300)));
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 150 + (s % 3) * 55, ly);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sparks, Exhaust Smoke, and patch-gg/pixelfx Sprite Strips
    for (var i = 0; i < this.effects.length; i++) {
      var e = this.effects[i];
      var p = Math.min(1, e.t / e.life);
      if (e.kind === 'sheet') {
        var spec = FX_SPECS[e.key];
        var img = this.images[e.key];
        if (!spec || !img) continue;
        var idx = Math.min(spec.frames - 1, Math.floor(p * spec.frames));
        var dw = spec.fw * e.scale;
        var dh = spec.fh * e.scale;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
        ctx.drawImage(img, idx * spec.fw, 0, spec.fw, spec.fh, e.x - dw * 0.5, e.y - dh * 0.5, dw, dh);
        ctx.restore();
      } else if (e.kind === 'spark') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (e.kind === 'smoke') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.45);
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Floating score/combo popups
    for (var j = 0; j < this.popups.length; j++) {
      var pop = this.popups[j];
      var a = Math.max(0, 1 - pop.t / pop.life);
      ctx.save();
      ctx.globalAlpha = a;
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

    // WCAG 2.3.1 Flash-safe Border Tint / Subtle Feedback Overlay
    if (this.borderTint) {
      var bt = this.borderTint;
      var ba = Math.max(0, 1 - bt.t / bt.life);
      ctx.save();
      if (bt.full) {
        ctx.fillStyle = bt.color;
        ctx.globalAlpha = ba * 0.16;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = bt.color;
      ctx.globalAlpha = ba * 0.72;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
      ctx.restore();
    }
  };

  global.MotoArt = MotoArt;
})(typeof window !== 'undefined' ? window : globalThis);
