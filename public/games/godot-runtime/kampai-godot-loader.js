/* Kampai School Shared Godot 4.4.1 Loader v1.0.0 - zero-dependency IIFE */
(function () {
  'use strict';

  var RUNTIME_BASE = '/games/godot-runtime/godot44';
  var RECOVERY_ID = 'kampai-godot-recovery';
  var _scriptPromises = {};
  var _bootPromises = {};
  var _visibilityBound = false;

  function safeGetStorage(key) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function clamp01(val, fallback) {
    var n = Number(val);
    if (!isFinite(n)) return fallback;
    if (n < 0) return 0;
    if (n > 1) return 1;
    return n;
  }

  function parseStoredVol(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    var n = Number(raw);
    if (!isFinite(n)) return null;
    return clamp01(n, null);
  }

  function readSyncedAudioAndJuice(defaults) {
    var d = defaults && typeof defaults === 'object' ? defaults : {};

    var rawSfxFlag = safeGetStorage('mr_sfx');
    var rawBgmFlag = safeGetStorage('mr_bgm');
    var sfxOn = rawSfxFlag !== null ? rawSfxFlag !== '0' : (typeof d.sfxOn === 'boolean' ? d.sfxOn : true);
    var bgmOn = rawBgmFlag !== null ? rawBgmFlag !== '0' : (typeof d.bgmOn === 'boolean' ? d.bgmOn : true);

    var sfxVol = null;
    var bgmVol = null;
    try {
      var snd = typeof window !== 'undefined' && window.KAMPAI && window.KAMPAI.sound;
      if (snd) {
        if (typeof snd.getSfxVolume === 'function') sfxVol = parseStoredVol(snd.getSfxVolume());
        if (typeof snd.getBgmVolume === 'function') bgmVol = parseStoredVol(snd.getBgmVolume());
      }
    } catch (_err) {
      /* fallback to localStorage */
    }
    if (sfxVol === null) sfxVol = parseStoredVol(safeGetStorage('mr_sfx_vol'));
    if (bgmVol === null) bgmVol = parseStoredVol(safeGetStorage('mr_bgm_vol'));
    if (sfxVol === null) sfxVol = typeof d.sfxVol === 'number' ? clamp01(d.sfxVol, 1.0) : 1.0;
    if (bgmVol === null) bgmVol = typeof d.bgmVol === 'number' ? clamp01(d.bgmVol, 0.8) : 0.8;

    var reduceShake = null;
    var reduceFlash = null;
    try {
      var jSettings = typeof window !== 'undefined' && window.KampaiJuice && window.KampaiJuice.settings;
      if (jSettings && typeof jSettings.get === 'function') {
        var cur = jSettings.get();
        if (cur && typeof cur.reduceShake === 'boolean') reduceShake = cur.reduceShake;
        if (cur && typeof cur.reduceFlash === 'boolean') reduceFlash = cur.reduceFlash;
      }
    } catch (_err) {
      /* fallback to localStorage */
    }
    if (reduceShake === null) {
      var rs = safeGetStorage('kampai_reduce_shake');
      reduceShake = rs !== null ? rs === '1' : Boolean(d.reduceShake);
    }
    if (reduceFlash === null) {
      var rf = safeGetStorage('kampai_reduce_flash');
      reduceFlash = rf !== null ? rf === '1' : Boolean(d.reduceFlash);
    }

    return {
      sfxOn: sfxOn,
      bgmOn: bgmOn,
      sfxVol: sfxVol,
      bgmVol: bgmVol,
      reduceShake: reduceShake,
      reduceFlash: reduceFlash
    };
  }

  function createBridgeState(defaults) {
    var synced = readSyncedAudioAndJuice(defaults);
    var state = Object.assign(
      {
        startSeq: 0,
        paused: false,
        seed: 1337,
        mode: 'normal'
      },
      defaults && typeof defaults === 'object' ? defaults : {},
      synced
    );

    if (typeof window !== 'undefined') {
      if (typeof window.KAMPAI_GODOT_READY === 'undefined') {
        window.KAMPAI_GODOT_READY = false;
      }
      window.KAMPAI_BRIDGE_IN = state;
    }
    return state;
  }

  function hasWebGL2(canvas) {
    try {
      var target = canvas;
      if (target && typeof target.getContext !== 'function') return false;
      var hasCustomGetContext = Boolean(
        target &&
        typeof HTMLCanvasElement !== 'undefined' &&
        HTMLCanvasElement.prototype &&
        target.getContext !== HTMLCanvasElement.prototype.getContext
      );
      if (hasCustomGetContext) {
        return Boolean(target.getContext('webgl2'));
      }
      // Probe an offscreen canvas in real browsers so we do not lock default
      // WebGL2 context attributes on the game canvas before Godot initializes it.
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        var probe = document.createElement('canvas');
        if (probe && typeof probe.getContext === 'function') {
          return Boolean(probe.getContext('webgl2'));
        }
      }
      if (!target || typeof target.getContext !== 'function') return false;
      return Boolean(target.getContext('webgl2'));
    } catch (_err) {
      return false;
    }
  }

  function ensureScript(src) {
    var scriptSrc = src || (RUNTIME_BASE + '.js');
    if (typeof window !== 'undefined' && typeof window.Engine !== 'undefined') {
      return Promise.resolve();
    }
    if (_scriptPromises[scriptSrc]) {
      return _scriptPromises[scriptSrc];
    }
    var promise = new Promise(function (resolve, reject) {
      if (typeof document === 'undefined') {
        reject(new Error('Document unavailable; cannot load Godot runtime script.'));
        return;
      }
      var el = document.createElement('script');
      el.src = scriptSrc;
      el.async = true;
      el.onload = function () {
        if (typeof window !== 'undefined' && typeof window.Engine !== 'undefined') {
          resolve();
        } else {
          delete _scriptPromises[scriptSrc];
          reject(new Error('Godot Engine global missing after loading ' + scriptSrc));
        }
      };
      el.onerror = function () {
        delete _scriptPromises[scriptSrc];
        reject(new Error('Failed to load Godot runtime script: ' + scriptSrc));
      };
      (document.body || document.head || document.documentElement).appendChild(el);
    });
    _scriptPromises[scriptSrc] = promise;
    return promise;
  }

  function clearRecoveryUI() {
    if (typeof document === 'undefined') return;
    var existing = document.getElementById(RECOVERY_ID);
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
  }

  function showRecoveryUI(container, message, onRetry) {
    if (typeof document === 'undefined') return null;
    clearRecoveryUI();

    var host = container || document.body;
    if (!host) return null;

    var panel = document.createElement('div');
    panel.id = RECOVERY_ID;
    panel.setAttribute('role', 'alert');
    panel.setAttribute('aria-live', 'assertive');
    panel.style.cssText = [
      'position:fixed',
      'inset:16px',
      'margin:auto',
      'max-width:460px',
      'height:fit-content',
      'padding:20px 22px',
      'border-radius:16px',
      'background:rgba(15,23,42,0.96)',
      'color:#f8fafc',
      'border:2px solid #f59e0b',
      'box-shadow:0 18px 40px rgba(0,0,0,0.45)',
      'font-family:Sarabun,system-ui,sans-serif',
      'z-index:10000',
      'text-align:center'
    ].join(';');

    var title = document.createElement('div');
    title.textContent = 'ไม่สามารถเปิดเกม Godot WebGL2 ได้';
    title.style.cssText = 'font-size:18px;font-weight:700;color:#fde047;margin-bottom:8px;';

    var desc = document.createElement('p');
    desc.textContent = String(message || 'กรุณาเปิดใช้การเร่งความเร็วฮาร์ดแวร์ (WebGL2) หรือลองเปิดด้วยเบราว์เซอร์ Chrome / Edge / Firefox รุ่นล่าสุด');
    desc.style.cssText = 'font-size:14px;line-height:1.5;margin:0 0 14px;color:#e2e8f0;';

    panel.appendChild(title);
    panel.appendChild(desc);

    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;';

    if (typeof onRetry === 'function') {
      var retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.textContent = 'ลองใหม่';
      retryBtn.style.cssText = 'padding:8px 18px;border-radius:10px;border:none;background:#facc15;color:#0f172a;font-weight:700;cursor:pointer;';
      retryBtn.addEventListener('click', function () {
        clearRecoveryUI();
        onRetry();
      });
      actions.appendChild(retryBtn);
    }

    var reloadBtn = document.createElement('button');
    reloadBtn.type = 'button';
    reloadBtn.textContent = 'รีเฟรชหน้า';
    reloadBtn.style.cssText = 'padding:8px 18px;border-radius:10px;border:1px solid #64748b;background:#1e293b;color:#f8fafc;font-weight:600;cursor:pointer;';
    reloadBtn.addEventListener('click', function () {
      if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
        window.location.reload();
      }
    });
    actions.appendChild(reloadBtn);

    panel.appendChild(actions);
    host.appendChild(panel);
    return panel;
  }

  function bindAutoPause() {
    if (_visibilityBound || typeof document === 'undefined') return;
    _visibilityBound = true;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && typeof window !== 'undefined' && window.KAMPAI_BRIDGE_IN && !window.KAMPAI_BRIDGE_IN.paused) {
        window.KAMPAI_BRIDGE_IN.paused = true;
      }
    });
  }

  function shouldSkipForTest() {
    try {
      var search = typeof window !== 'undefined' && window.location ? window.location.search : '';
      var params = new URLSearchParams(search);
      return params.get('kampai_test') === '1' && params.get('godot_live') !== '1';
    } catch (_err) {
      return false;
    }
  }

  function boot(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var canvas = o.canvas;
    var mainPack = o.mainPack;
    var loadingEl = o.loadingEl || null;
    var progressEl = o.progressEl || null;
    var onProgress = typeof o.onProgress === 'function' ? o.onProgress : null;
    var onReady = typeof o.onReady === 'function' ? o.onReady : null;
    var onError = typeof o.onError === 'function' ? o.onError : null;
    var base = o.runtimeBase || RUNTIME_BASE;

    if (!o.force && shouldSkipForTest()) {
      return Promise.resolve({ skippedForTest: true, engine: null });
    }

    var bootKey = String(base) + '|' + String(mainPack || '') + '|' + String(canvas && canvas.id ? canvas.id : 'default');
    var p = _bootPromises[bootKey];
    if (!p) {
      if (o.autoPause !== false) {
        bindAutoPause();
      }

      clearRecoveryUI();

      var recoveryHost = o.recoveryEl || (canvas && canvas.parentNode) || (typeof document !== 'undefined' ? document.body : null);

      if (!hasWebGL2(canvas)) {
        var glErr = new Error('WebGL2 is unavailable in this browser or device. Please enable hardware acceleration or use a modern browser.');
        glErr.code = 'WEBGL2_UNAVAILABLE';
        if (loadingEl && loadingEl.classList) loadingEl.classList.add('hidden');
        showRecoveryUI(
          recoveryHost,
          'อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับ WebGL2 — กรุณาเปิดใช้ Hardware Acceleration หรือเปิดผ่าน Chrome / Edge / Firefox รุ่นล่าสุด (WebGL2 unavailable)',
          function () {
            boot(o).catch(function () {});
          }
        );
        if (onError) onError(glErr);
        return Promise.reject(glErr);
      }

      if (loadingEl && loadingEl.classList) loadingEl.classList.remove('hidden');

      p = ensureScript(base + '.js').then(function () {
        var cfg = Object.assign(
          {
            args: [],
            canvas: canvas,
            canvasResizePolicy: 2,
            ensureCrossOriginIsolationHeaders: false,
            executable: base,
            mainPack: mainPack,
            experimentalVK: false,
            focusCanvas: true,
            gdextensionLibs: []
          },
          o.engineOptions && typeof o.engineOptions === 'object' ? o.engineOptions : {}
        );
        var engine = new window.Engine(cfg);
        if (typeof window !== 'undefined') window.godotEngine = engine;
        return engine.startGame({
          canvas: canvas,
          onProgress: function (current, total) {
            if (progressEl && total > 0) {
              progressEl.max = total;
              progressEl.value = current;
            }
            if (onProgress) onProgress(current, total);
          }
        }).then(function () {
          if (loadingEl && loadingEl.classList) loadingEl.classList.add('hidden');
          if (canvas && typeof canvas.focus === 'function') canvas.focus();
          return engine;
        });
      }).catch(function (err) {
        delete _bootPromises[bootKey];
        if (loadingEl && loadingEl.classList) loadingEl.classList.add('hidden');
        var msg = err && err.message ? err.message : String(err);
        showRecoveryUI(
          recoveryHost,
          'โหลดเกม Godot ไม่สำเร็จ: ' + msg,
          function () {
            boot(o).catch(function () {});
          }
        );
        if (onError) onError(err);
        throw err;
      });

      _bootPromises[bootKey] = p;
    }

    if (onReady) {
      p.then(function (res) {
        if (res && res.skippedForTest) return;
        onReady(res);
      }, function () {});
    }
    return p;
  }

  window.KampaiGodot = {
    RUNTIME_BASE: RUNTIME_BASE,
    boot: boot,
    createBridgeState: createBridgeState,
    ensureScript: ensureScript,
    hasWebGL2: hasWebGL2,
    showRecoveryUI: showRecoveryUI,
    clearRecoveryUI: clearRecoveryUI
  };
})();
