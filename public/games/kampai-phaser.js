/* Kampai School Phaser 3 Bridge v2.0.0 - zero-dependency plain script IIFE */
(function () {
  'use strict';

  function isJsdom() {
    try {
      return typeof navigator !== 'undefined' && /jsdom/i.test(String(navigator.userAgent || ''));
    } catch (e) {
      return false;
    }
  }

  function hasWebGL() {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
    try {
      var canvas = document.createElement('canvas');
      if (!canvas || typeof canvas.getContext !== 'function') return false;
      return Boolean(
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl')
      );
    } catch (e) {
      return false;
    }
  }

  function has2DCanvas() {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
    try {
      var canvas = document.createElement('canvas');
      if (!canvas || typeof canvas.getContext !== 'function') return false;
      return Boolean(canvas.getContext('2d'));
    } catch (e) {
      return false;
    }
  }

  function isHeadlessStub() {
    if (typeof window === 'undefined' || typeof window.Phaser === 'undefined') return true;
    if (isJsdom()) return true;
    return !hasWebGL() && !has2DCanvas();
  }

  function copyObj(src) {
    var out = {};
    if (!src || typeof src !== 'object') return out;
    for (var k in src) {
      if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
    }
    return out;
  }

  function mergePhysics(input) {
    var baseArcade = { fps: 60, fixedStep: true, gravity: { y: 0 } };
    if (!input || typeof input !== 'object') {
      return { default: 'arcade', arcade: baseArcade };
    }
    var merged = copyObj(input);
    if (!merged.default) merged.default = 'arcade';
    if (merged.default !== 'arcade') return merged;
    var userArcade = input.arcade && typeof input.arcade === 'object' ? input.arcade : {};
    var arcade = copyObj(baseArcade);
    for (var k in userArcade) {
      if (!Object.prototype.hasOwnProperty.call(userArcade, k)) continue;
      if (k === 'gravity' && userArcade.gravity && typeof userArcade.gravity === 'object') {
        arcade.gravity = copyObj(userArcade.gravity);
      } else {
        arcade[k] = userArcade[k];
      }
    }
    merged.arcade = arcade;
    return merged;
  }

  function mergeFps(input) {
    var fps = { limit: 60, smoothStep: true };
    if (!input || typeof input !== 'object') return fps;
    for (var k in input) {
      if (Object.prototype.hasOwnProperty.call(input, k)) fps[k] = input[k];
    }
    return fps;
  }

  function createConfig(opts) {
    var o = opts || {};
    var P = (typeof window !== 'undefined' && window.Phaser) ? window.Phaser : null;
    var AUTO = (P && P.AUTO !== undefined) ? P.AUTO : 0;
    var CANVAS = (P && P.CANVAS !== undefined) ? P.CANVAS : 1;
    var FIT = (P && P.Scale && P.Scale.FIT !== undefined) ? P.Scale.FIT : 3;
    var CENTER_BOTH = (P && P.Scale && P.Scale.CENTER_BOTH !== undefined) ? P.Scale.CENTER_BOTH : 1;
    var width = o.width === undefined ? 1280 : o.width;
    var height = o.height === undefined ? 720 : o.height;

    var cfg = {
      type: hasWebGL() ? AUTO : CANVAS,
      parent: o.parent,
      width: width,
      height: height,
      scale: {
        mode: FIT,
        autoCenter: CENTER_BOTH,
        width: width,
        height: height
      },
      fps: mergeFps(o.fps),
      physics: mergePhysics(o.physics),
      scene: o.scene !== undefined ? o.scene : []
    };
    if (o.backgroundColor !== undefined) cfg.backgroundColor = o.backgroundColor;
    if (o.pixelArt !== undefined) cfg.pixelArt = o.pixelArt;
    return cfg;
  }

  function attachJuice(scene) {
    var cleaned = false;
    var lastOffsetX = 0;
    var lastOffsetY = 0;
    var lastRoll = 0;
    var baseX = 0;
    var baseY = 0;
    var baseRotation = 0;
    var hasBase = false;
    var explicitBase = false;
    var pausedSceneByVisibility = false;
    var pausedPhysicsByVisibility = false;
    var pausedPhysicsByHitStop = false;

    function getCam() {
      return (scene && scene.cameras && scene.cameras.main) ? scene.cameras.main : null;
    }

    function getWorld() {
      return (scene && scene.physics && scene.physics.world) ? scene.physics.world : null;
    }

    function getJuice() {
      return (typeof window !== 'undefined' && window.KampaiJuice) ? window.KampaiJuice : null;
    }

    // With cameras.main.startFollow(...) active, leave bindCamera unpinned (or call bindCamera()
    // with no args after programmatic jumps) so shake offsets track the followed camera position.
    function bindCamera(nextX, nextY, nextRot) {
      var cam = getCam();
      var hasExplicitX = typeof nextX === 'number' && isFinite(nextX);
      var hasExplicitY = typeof nextY === 'number' && isFinite(nextY);
      var hasExplicitRot = typeof nextRot === 'number' && isFinite(nextRot);
      if (hasExplicitX) {
        baseX = nextX;
      } else if (cam) {
        baseX = (typeof cam.scrollX === 'number' ? cam.scrollX : 0) - lastOffsetX;
      }
      if (hasExplicitY) {
        baseY = nextY;
      } else if (cam) {
        baseY = (typeof cam.scrollY === 'number' ? cam.scrollY : 0) - lastOffsetY;
      }
      if (hasExplicitRot) {
        baseRotation = nextRot;
      } else if (cam) {
        baseRotation = (typeof cam.rotation === 'number' && isFinite(cam.rotation) ? cam.rotation : 0) - lastRoll;
      }
      hasBase = true;
      explicitBase = hasExplicitX || hasExplicitY || hasExplicitRot;
      return { x: baseX, y: baseY, rotation: baseRotation };
    }

    bindCamera();

    function applyCamera(offsetX, offsetY, roll) {
      var cam = getCam();
      if (!cam) return;
      var active = offsetX !== 0 || offsetY !== 0 || roll !== 0;
      if (active) {
        if (!hasBase || (!explicitBase && lastOffsetX === 0 && lastOffsetY === 0 && lastRoll === 0)) {
          baseX = typeof cam.scrollX === 'number' ? cam.scrollX : 0;
          baseY = typeof cam.scrollY === 'number' ? cam.scrollY : 0;
          baseRotation = (typeof cam.rotation === 'number' && isFinite(cam.rotation)) ? cam.rotation : 0;
          hasBase = true;
        }
        if (typeof cam.setScroll === 'function') cam.setScroll(baseX + offsetX, baseY + offsetY);
        if (typeof cam.setRotation === 'function') cam.setRotation(baseRotation + roll);
        lastOffsetX = offsetX;
        lastOffsetY = offsetY;
        lastRoll = roll;
      } else if (lastOffsetX !== 0 || lastOffsetY !== 0 || lastRoll !== 0) {
        if (typeof cam.setScroll === 'function') cam.setScroll(baseX, baseY);
        if (typeof cam.setRotation === 'function') cam.setRotation(baseRotation);
        lastOffsetX = 0;
        lastOffsetY = 0;
        lastRoll = 0;
        explicitBase = false;
      } else if (!explicitBase) {
        baseX = typeof cam.scrollX === 'number' ? cam.scrollX : 0;
        baseY = typeof cam.scrollY === 'number' ? cam.scrollY : 0;
        baseRotation = (typeof cam.rotation === 'number' && isFinite(cam.rotation)) ? cam.rotation : 0;
        hasBase = true;
      }
    }

    function setWorldTimeScale(world, nextScale, resetElapsed) {
      var prevScale = (typeof world.timeScale === 'number' && isFinite(world.timeScale) && world.timeScale > 0)
        ? world.timeScale
        : 1;
      if (typeof world._elapsed === 'number' && isFinite(world._elapsed)) {
        if (resetElapsed) {
          world._elapsed = 0;
        } else if (nextScale !== prevScale) {
          var scaled = Math.max(0, world._elapsed * (nextScale / prevScale));
          if (nextScale < prevScale) {
            var frameMs = (typeof world._frameTimeMS === 'number' && isFinite(world._frameTimeMS) && world._frameTimeMS > 0)
              ? world._frameTimeMS
              : (1000 / 60);
            scaled = Math.min(scaled, frameMs * 0.99 * nextScale);
          }
          world._elapsed = scaled;
        }
      }
      world.timeScale = nextScale;
    }

    function applyTimeScale(ts) {
      if (scene && scene.time) {
        scene.time.timeScale = ts;
      }
      var world = getWorld();
      if (!world) return;
      // Phaser 3 Arcade Physics world.timeScale is an inverted divisor (this._frameTimeMS * this.timeScale)
      if (ts <= 0.01) {
        if (typeof world.pause === 'function') {
          if (!pausedPhysicsByHitStop && !pausedPhysicsByVisibility && !world.isPaused) {
            pausedPhysicsByHitStop = true;
            world.pause();
          }
          setWorldTimeScale(world, 1, false);
        } else {
          setWorldTimeScale(world, 20, false);
        }
        return;
      }
      var unpausedFromHitStop = false;
      if (pausedPhysicsByHitStop) {
        pausedPhysicsByHitStop = false;
        unpausedFromHitStop = true;
        if (!pausedPhysicsByVisibility && typeof world.resume === 'function') world.resume();
      }
      var clampedTs = ts < 0.05 ? 0.05 : ts;
      var nextScale = clampedTs >= 1 ? 1 : (1 / clampedTs);
      setWorldTimeScale(world, nextScale, unpausedFromHitStop);
    }

    function update(dtMs) {
      if (cleaned) return;
      var J = getJuice();
      if (!J) return;
      var ms = Number(dtMs);
      if (!isFinite(ms) || ms < 0) ms = 0;
      var dtSec = ms / 1000;
      if (dtSec > 0.05) dtSec = 0.05;

      var sample = (typeof J.sampleCamera === 'function')
        ? J.sampleCamera(dtSec)
        : { offsetX: 0, offsetY: 0, roll: 0, trauma: 0 };
      applyCamera(sample.offsetX || 0, sample.offsetY || 0, sample.roll || 0);

      var ts = (typeof J.getTimeScale === 'function') ? J.getTimeScale() : 1;
      if (!isFinite(ts) || ts < 0) ts = 1;
      applyTimeScale(ts);
    }

    function feedback(tier, opts) {
      if (cleaned) return;
      var J = getJuice();
      if (J && typeof J.feedback === 'function') J.feedback(tier, opts);
    }

    function onVisibilityChange() {
      if (cleaned || typeof document === 'undefined') return;
      if (document.hidden) {
        if (scene && scene.scene && typeof scene.scene.pause === 'function') {
          if (pausedSceneByVisibility) return;
          var alreadyScenePaused = typeof scene.scene.isPaused === 'function'
            ? Boolean(scene.scene.isPaused())
            : false;
          if (!alreadyScenePaused) {
            pausedSceneByVisibility = true;
            scene.scene.pause();
          }
        } else {
          var worldToPause = getWorld();
          if (
            worldToPause &&
            typeof worldToPause.pause === 'function' &&
            !pausedPhysicsByVisibility &&
            !pausedPhysicsByHitStop &&
            !worldToPause.isPaused
          ) {
            pausedPhysicsByVisibility = true;
            worldToPause.pause();
          }
        }
      } else {
        if (pausedSceneByVisibility) {
          pausedSceneByVisibility = false;
          if (scene && scene.scene && typeof scene.scene.resume === 'function') {
            scene.scene.resume();
          }
        }
        if (pausedPhysicsByVisibility) {
          pausedPhysicsByVisibility = false;
          if (!pausedPhysicsByHitStop) {
            var worldToResume = getWorld();
            if (worldToResume && typeof worldToResume.resume === 'function') worldToResume.resume();
          }
        }
      }
    }

    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (scene && scene.events && typeof scene.events.off === 'function') {
        scene.events.off('shutdown', cleanup);
        scene.events.off('destroy', cleanup);
      }
      if (lastOffsetX !== 0 || lastOffsetY !== 0 || lastRoll !== 0) {
        var cam = getCam();
        if (cam) {
          if (typeof cam.setScroll === 'function') cam.setScroll(baseX, baseY);
          if (typeof cam.setRotation === 'function') cam.setRotation(baseRotation);
        }
        lastOffsetX = 0;
        lastOffsetY = 0;
        lastRoll = 0;
      }
      if (scene && scene.time) scene.time.timeScale = 1;
      var world = getWorld();
      if (world) {
        setWorldTimeScale(world, 1, pausedPhysicsByHitStop);
        if ((pausedPhysicsByHitStop || pausedPhysicsByVisibility) && typeof world.resume === 'function') {
          world.resume();
        }
      }
      if (pausedSceneByVisibility && scene && scene.scene && typeof scene.scene.resume === 'function') {
        scene.scene.resume();
      }
      pausedPhysicsByHitStop = false;
      pausedPhysicsByVisibility = false;
      pausedSceneByVisibility = false;
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    if (scene && scene.events && typeof scene.events.once === 'function') {
      scene.events.once('shutdown', cleanup);
      scene.events.once('destroy', cleanup);
    }

    return {
      update: update,
      feedback: feedback,
      bindCamera: bindCamera,
      cleanup: cleanup
    };
  }

  function isKeyDown(key) {
    return Boolean(key && key.isDown === true);
  }

  function readInput(scene, cursors) {
    var ki = (typeof window !== 'undefined' && window.KAMPAI && window.KAMPAI.input)
      ? window.KAMPAI.input
      : null;
    var c = cursors || null;
    return {
      left: Boolean((ki && ki.left) || isKeyDown(c && c.left)),
      right: Boolean((ki && ki.right) || isKeyDown(c && c.right)),
      up: Boolean((ki && ki.up) || isKeyDown(c && c.up)),
      down: Boolean((ki && ki.down) || isKeyDown(c && c.down)),
      a: Boolean((ki && ki.a) || isKeyDown(c && c.space) || isKeyDown(c && c.a)),
      b: Boolean((ki && ki.b) || isKeyDown(c && c.shift) || isKeyDown(c && c.b))
    };
  }

  window.KampaiPhaser = {
    version: '2.0.0',
    isHeadlessStub: isHeadlessStub,
    createConfig: createConfig,
    attachJuice: attachJuice,
    readInput: readInput
  };
})();
