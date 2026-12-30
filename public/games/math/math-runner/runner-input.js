/* runner-input.js — Zero-Drop Input Bridge (Keyboard + Gamepad + Touch Arc + Custom Remapper) */
window.MathRunnerInput = (function () {
  'use strict';

  var STORAGE_KEY = 'math_runner_bindings_v2';
  var ACTIONS = ['up', 'down', 'jump', 'slide', 'dash'];
  var ACTION_TO_SEQ = {
    up: 'laneUpSeq',
    down: 'laneDownSeq',
    jump: 'jumpSeq',
    slide: 'slideSeq',
    dash: 'dashSeq',
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function defaultBindings() {
    var cfg = window.GAME_CONFIG || {};
    if (cfg.DEFAULT_BINDINGS) return clone(cfg.DEFAULT_BINDINGS);
    return {
      p1: {
        up: { type: 'keyboard', key: 'ArrowUp', code: 'ArrowUp', label: '▲ Up' },
        down: { type: 'keyboard', key: 'ArrowDown', code: 'ArrowDown', label: '▼ Down' },
        jump: { type: 'keyboard', key: ' ', code: 'Space', label: 'Space' },
        slide: { type: 'keyboard', key: 'ArrowLeft', code: 'ArrowLeft', label: '◀ Left' },
        dash: { type: 'keyboard', key: 'ArrowRight', code: 'ArrowRight', label: '▶ Right' },
      },
      p2: {
        up: { type: 'keyboard', key: 'w', code: 'KeyW', label: 'W' },
        down: { type: 'keyboard', key: 's', code: 'KeyS', label: 'S' },
        jump: { type: 'keyboard', key: 'Shift', code: 'ShiftLeft', label: 'L-Shift' },
        slide: { type: 'keyboard', key: 'a', code: 'KeyA', label: 'A' },
        dash: { type: 'keyboard', key: 'd', code: 'KeyD', label: 'D' },
      },
    };
  }

  function normalizeBindings(raw) {
    var base = defaultBindings();
    if (!raw || typeof raw !== 'object') return base;
    ['p1', 'p2'].forEach(function (player) {
      if (!raw[player] || typeof raw[player] !== 'object') return;
      ACTIONS.forEach(function (act) {
        var b = raw[player][act];
        if (b && (b.type === 'keyboard' || b.type === 'gamepad') && b.label) {
          base[player][act] = Object.assign({}, b);
        }
      });
    });
    return base;
  }

  var bindings = defaultBindings();
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved) bindings = normalizeBindings(JSON.parse(saved));
  } catch (_) {}

  var opts = {
    isPlaying: function () { return false; },
    isPaused: function () { return false; },
    isLocal2P: function () { return false; },
    isModalBlocking: function () { return false; },
    onCaptureChange: function () {},
    onBindingsChanged: function () {},
    onMenuNav: function () {},
  };

  var captureState = { active: false, player: null, action: null };
  var seq = {
    p1: { laneUpSeq: 0, laneDownSeq: 0, jumpSeq: 0, slideSeq: 0, dashSeq: 0, jumpHeld: false, slideHeld: false },
    p2: { laneUpSeq: 0, laneDownSeq: 0, jumpSeq: 0, slideSeq: 0, dashSeq: 0, jumpHeld: false, slideHeld: false },
  };
  var prevHeld = {
    p1: { up: false, down: false, jump: false, slide: false, dash: false },
    p2: { up: false, down: false, jump: false, slide: false, dash: false },
  };
  var prevPadHeld = {
    p1: { up: false, down: false, jump: false, slide: false, dash: false },
    p2: { up: false, down: false, jump: false, slide: false, dash: false },
  };
  var touchHeld = {
    p1: { jump: false, slide: false },
    p2: { jump: false, slide: false },
  };
  var keyHeldSet = new Set();
  var menuPadCooldown = 0;
  var rafId = null;
  var destroyed = false;

  function ensureBridgeInputs() {
    if (!window.KAMPAI_BRIDGE_IN || typeof window.KAMPAI_BRIDGE_IN !== 'object') return null;
    if (!window.KAMPAI_BRIDGE_IN.inputs) {
      window.KAMPAI_BRIDGE_IN.inputs = {
        p1: Object.assign({}, seq.p1),
        p2: Object.assign({}, seq.p2),
      };
    }
    return window.KAMPAI_BRIDGE_IN.inputs;
  }

  function syncBridgeSlot(player) {
    var bi = ensureBridgeInputs();
    if (!bi) return;
    bi[player] = {
      laneUpSeq: seq[player].laneUpSeq,
      laneDownSeq: seq[player].laneDownSeq,
      jumpSeq: seq[player].jumpSeq,
      slideSeq: seq[player].slideSeq,
      dashSeq: seq[player].dashSeq,
      jumpHeld: Boolean(seq[player].jumpHeld || touchHeld[player].jump),
      slideHeld: Boolean(seq[player].slideHeld || touchHeld[player].slide),
    };
  }

  function triggerAction(player, action) {
    if (!opts.isPlaying() || opts.isPaused() || opts.isModalBlocking()) return;
    var key = ACTION_TO_SEQ[action];
    if (!key) return;
    seq[player][key] += 1;
    syncBridgeSlot(player);
  }

  function setHeld(player, action, isDown) {
    if (action === 'jump') seq[player].jumpHeld = Boolean(isDown);
    if (action === 'slide') seq[player].slideHeld = Boolean(isDown);
    syncBridgeSlot(player);
  }

  function resetCountersForStart() {
    ['p1', 'p2'].forEach(function (player) {
      seq[player].laneUpSeq = 0;
      seq[player].laneDownSeq = 0;
      seq[player].jumpSeq = 0;
      seq[player].slideSeq = 0;
      seq[player].dashSeq = 0;
      seq[player].jumpHeld = false;
      seq[player].slideHeld = false;
      touchHeld[player].jump = false;
      touchHeld[player].slide = false;
      ACTIONS.forEach(function (a) {
        prevHeld[player][a] = false;
        prevPadHeld[player][a] = false;
      });
      syncBridgeSlot(player);
    });
    keyHeldSet.clear();
  }

  function formatKeyLabel(e) {
    if (e.code === 'Space') return 'Space';
    if (e.code === 'ArrowUp') return '▲ Up';
    if (e.code === 'ArrowDown') return '▼ Down';
    if (e.code === 'ArrowLeft') return '◀ Left';
    if (e.code === 'ArrowRight') return '▶ Right';
    if (e.code === 'ShiftLeft') return 'L-Shift';
    if (e.code === 'ShiftRight') return 'R-Shift';
    if (e.code === 'ControlLeft') return 'L-Ctrl';
    if (e.code === 'ControlRight') return 'R-Ctrl';
    if (e.code === 'Enter') return 'Enter';
    if (e.key && e.key.length === 1) return e.key.toUpperCase();
    return e.code || e.key || '?';
  }

  function matchesKeyboardEvent(bind, e) {
    if (!bind || bind.type !== 'keyboard') return false;
    if (bind.code && e.code && bind.code === e.code) return true;
    return String(bind.key || '').toLowerCase() === String(e.key || '').toLowerCase();
  }

  function saveBindings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bindings)); } catch (_) {}
    updateBindingButtonsUI();
    opts.onBindingsChanged(bindings);
  }

  function updateBindingButtonsUI() {
    ['p1', 'p2'].forEach(function (player) {
      ACTIONS.forEach(function (act) {
        var el = document.getElementById('bind-' + player + '-' + act);
        if (!el) return;
        var isCap = captureState.active && captureState.player === player && captureState.action === act;
        el.textContent = isCap ? 'กดปุ่ม...' : (bindings[player][act] ? bindings[player][act].label : '—');
        el.classList.toggle('listening', isCap);
      });
    });
  }

  function startCapture(player, action) {
    if (!bindings[player] || ACTIONS.indexOf(action) === -1) return;
    captureState = { active: true, player: player, action: action };
    updateBindingButtonsUI();
    opts.onCaptureChange(true, player, action);
    startPollLoop();
  }

  function cancelCapture() {
    if (!captureState.active) return;
    captureState = { active: false, player: null, action: null };
    updateBindingButtonsUI();
    opts.onCaptureChange(false, null, null);
    syncPollLoopState();
  }

  function resetDefaults() {
    bindings = defaultBindings();
    cancelCapture();
    saveBindings();
  }

  function isEditableTarget(target) {
    if (!target || !target.tagName) return false;
    var tag = target.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(target.isContentEditable);
  }

  function onKeyDown(e) {
    if (captureState.active) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        cancelCapture();
        return;
      }
      bindings[captureState.player][captureState.action] = {
        type: 'keyboard',
        key: e.key,
        code: e.code || e.key,
        label: formatKeyLabel(e),
      };
      captureState = { active: false, player: null, action: null };
      saveBindings();
      opts.onCaptureChange(false, null, null);
      syncPollLoopState();
      return;
    }

    if (isEditableTarget(e.target)) return;
    if (!opts.isPlaying() || opts.isPaused() || opts.isModalBlocking()) return;

    var token = e.code || e.key;
    var isRepeat = e.repeat || keyHeldSet.has(token);
    keyHeldSet.add(token);

    var local2P = opts.isLocal2P();
    var matchedAny = false;

    ['p1', 'p2'].forEach(function (player) {
      if (player === 'p2' && !local2P) return;
      ACTIONS.forEach(function (act) {
        if (matchesKeyboardEvent(bindings[player][act], e)) {
          matchedAny = true;
          if (!isRepeat) {
            triggerAction(player, act);
            prevHeld[player][act] = true;
          }
          if (act === 'jump' || act === 'slide') setHeld(player, act, true);
        }
      });
    });

    // Ergonomic solo 1P alias: allow WASD alongside Arrows when not in 2P mode
    if (!local2P && !matchedAny) {
      var soloAlias = { KeyW: 'up', KeyS: 'down', KeyC: 'slide', ShiftLeft: 'dash', KeyD: 'dash' };
      var aliasAct = soloAlias[e.code];
      if (aliasAct) {
        matchedAny = true;
        if (!isRepeat) triggerAction('p1', aliasAct);
        if (aliasAct === 'slide') setHeld('p1', 'slide', true);
      }
    }

    if (matchedAny) e.preventDefault();
  }

  function onKeyUp(e) {
    var token = e.code || e.key;
    keyHeldSet.delete(token);
    var local2P = opts.isLocal2P();

    ['p1', 'p2'].forEach(function (player) {
      if (player === 'p2' && !local2P) return;
      ACTIONS.forEach(function (act) {
        if (matchesKeyboardEvent(bindings[player][act], e)) {
          prevHeld[player][act] = false;
          if (act === 'jump' || act === 'slide') setHeld(player, act, false);
        }
      });
    });

    if (!local2P && e.code === 'KeyC') {
      setHeld('p1', 'slide', false);
    }
  }

  function isGamepadBindingDown(bind, pads) {
    if (!bind || bind.type !== 'gamepad') return false;
    var gp = pads[bind.padIndex];
    if (!gp) return false;
    if (bind.subType === 'button') {
      var btn = gp.buttons && gp.buttons[bind.index];
      return Boolean(btn && btn.pressed);
    }
    if (bind.subType === 'axis') {
      var val = gp.axes && typeof gp.axes[bind.index] === 'number' ? gp.axes[bind.index] : 0;
      return bind.direction === 'positive' ? val > 0.55 : val < -0.55;
    }
    return false;
  }

  function pollGamepadFrame() {
    if (destroyed) return;
    var pads = [];
    try {
      pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    } catch (_) {
      pads = [];
    }

    if (captureState.active) {
      for (var i = 0; i < pads.length; i++) {
        var gp = pads[i];
        if (!gp) continue;
        for (var b = 0; b < (gp.buttons || []).length; b++) {
          if (gp.buttons[b] && gp.buttons[b].pressed) {
            bindings[captureState.player][captureState.action] = {
              type: 'gamepad',
              padIndex: i,
              subType: 'button',
              index: b,
              label: 'Pad' + (i + 1) + ' B' + b,
            };
            captureState = { active: false, player: null, action: null };
            saveBindings();
            opts.onCaptureChange(false, null, null);
            syncPollLoopState();
            return;
          }
        }
        for (var a = 0; a < (gp.axes || []).length; a++) {
          var v = gp.axes[a];
          if (Math.abs(v) > 0.65) {
            var dir = v > 0 ? 'positive' : 'negative';
            bindings[captureState.player][captureState.action] = {
              type: 'gamepad',
              padIndex: i,
              subType: 'axis',
              index: a,
              direction: dir,
              label: 'Pad' + (i + 1) + ' Ax' + a + (v > 0 ? '+' : '-'),
            };
            captureState = { active: false, player: null, action: null };
            saveBindings();
            opts.onCaptureChange(false, null, null);
            syncPollLoopState();
            return;
          }
        }
      }
      rafId = requestAnimationFrame(pollGamepadFrame);
      return;
    }

    if (!opts.isPlaying() || opts.isPaused() || opts.isModalBlocking()) {
      // Allow basic gamepad menu navigation when on menu
      if (menuPadCooldown > 0) menuPadCooldown -= 1;
      else if (pads[0]) {
        var g0 = pads[0];
        if (g0.buttons && g0.buttons[12] && g0.buttons[12].pressed) { opts.onMenuNav('up'); menuPadCooldown = 14; }
        else if (g0.buttons && g0.buttons[13] && g0.buttons[13].pressed) { opts.onMenuNav('down'); menuPadCooldown = 14; }
        else if (g0.buttons && g0.buttons[0] && g0.buttons[0].pressed) { opts.onMenuNav('confirm'); menuPadCooldown = 18; }
      }
      stopPollLoop();
      return;
    }

    var local2P = opts.isLocal2P();
    ['p1', 'p2'].forEach(function (player) {
      if (player === 'p2' && !local2P) return;
      var padDefaultIdx = player === 'p2' ? 1 : 0;
      var gpDefault = pads[padDefaultIdx];
      ACTIONS.forEach(function (act) {
        var bind = bindings[player][act];
        var down = isGamepadBindingDown(bind, pads);
        if (!down && gpDefault && bind && bind.type === 'keyboard') {
          // Standard XInput / DualSense fallback so controllers work out of the box
          if (act === 'up') down = Boolean((gpDefault.buttons[12] && gpDefault.buttons[12].pressed) || (gpDefault.axes[1] < -0.55));
          else if (act === 'down') down = Boolean((gpDefault.buttons[13] && gpDefault.buttons[13].pressed) || (gpDefault.axes[1] > 0.55));
          else if (act === 'jump') down = Boolean(gpDefault.buttons[0] && gpDefault.buttons[0].pressed);
          else if (act === 'slide') down = Boolean(gpDefault.buttons[1] && gpDefault.buttons[1].pressed);
          else if (act === 'dash') down = Boolean((gpDefault.buttons[2] && gpDefault.buttons[2].pressed) || (gpDefault.buttons[5] && gpDefault.buttons[5].pressed));
        }
        var was = prevPadHeld[player][act];
        if (down && !was) triggerAction(player, act);
        if (act === 'jump' || act === 'slide') {
          if (down !== was) setHeld(player, act, down);
        }
        prevPadHeld[player][act] = down;
      });
    });

    rafId = requestAnimationFrame(pollGamepadFrame);
  }

  function startPollLoop() {
    if (destroyed || rafId !== null) return;
    rafId = requestAnimationFrame(pollGamepadFrame);
  }

  function stopPollLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function syncPollLoopState() {
    var shouldPoll = captureState.active || (opts.isPlaying() && !opts.isPaused() && !opts.isModalBlocking());
    if (shouldPoll) startPollLoop();
    else stopPollLoop();
  }

  function releaseAllHeld() {
    keyHeldSet.clear();
    ['p1', 'p2'].forEach(function (player) {
      seq[player].jumpHeld = false;
      seq[player].slideHeld = false;
      touchHeld[player].jump = false;
      touchHeld[player].slide = false;
      ACTIONS.forEach(function (a) {
        prevHeld[player][a] = false;
        prevPadHeld[player][a] = false;
      });
      syncBridgeSlot(player);
    });
  }

  function bindTouchControls() {
    var root = document.getElementById('touch-controls');
    if (!root) return;
    root.querySelectorAll('[data-touch-action]').forEach(function (btn) {
      var act = btn.getAttribute('data-touch-action');
      var player = btn.getAttribute('data-touch-player') || 'p1';
      var press = function (e) {
        e.preventDefault();
        e.stopPropagation();
        btn.classList.add('active');
        triggerAction(player, act);
        if (act === 'jump' || act === 'slide') {
          touchHeld[player][act] = true;
          syncBridgeSlot(player);
        }
      };
      var release = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        btn.classList.remove('active');
        if (act === 'jump' || act === 'slide') {
          touchHeld[player][act] = false;
          syncBridgeSlot(player);
        }
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    });
  }

  function onBlur() {
    releaseAllHeld();
    cancelCapture();
    stopPollLoop();
  }

  function init(options) {
    Object.assign(opts, options || {});
    destroyed = false;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('gamepadconnected', syncPollLoopState);
    bindTouchControls();
    updateBindingButtonsUI();
    syncPollLoopState();
  }

  function destroy() {
    destroyed = true;
    cancelCapture();
    releaseAllHeld();
    stopPollLoop();
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('gamepadconnected', syncPollLoopState);
  }

  return {
    ACTIONS: ACTIONS,
    init: init,
    destroy: destroy,
    resetCountersForStart: resetCountersForStart,
    releaseAllHeld: releaseAllHeld,
    syncPollLoopState: syncPollLoopState,
    triggerAction: triggerAction,
    startCapture: startCapture,
    cancelCapture: cancelCapture,
    resetDefaults: resetDefaults,
    getBindings: function () { return clone(bindings); },
    updateBindingButtonsUI: updateBindingButtonsUI,
  };
})();
