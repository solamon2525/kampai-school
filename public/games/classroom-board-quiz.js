/**
 * KampaiClassroomBoardQuiz — Standalone IIFE runtime for interactive classroom board quizzes.
 * Supports drag-and-drop (HTML5 + touch pointer + tap/keyboard), attendance selection,
 * signed +1/-1 cumulative scoring, undo, and modern Podium + Scoreboard modal.
 */
(function initKampaiClassroomBoardQuiz(global) {
  'use strict';

  var SUPABASE_URL = 'https://lkpqssbqxxpasidfqhpb.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrcHFzc2JxeHhwYXNpZGZxaHBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2NjUyMjgsImV4cCI6MjA5MTI0MTIyOH0.X7YsSlrgYl9ifLWvgyZI04PtebK572pacadfNlmNO-A';
  var AUTH_STORAGE_KEY = 'sb-lkpqssbqxxpasidfqhpb-auth-token';
  var EXPIRY_SKEW_SEC = 60;
  var CLASS_OPTIONS = ['ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'];
  var NAME_PREFIX_RE = /^(?:เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|นางสาว|นาย|นาง)\s*/u;
  var THAI_COLLATOR =
    typeof Intl !== 'undefined' && typeof Intl.Collator === 'function'
      ? new Intl.Collator('th')
      : null;

  // ── Pure Utilities ────────────────────────────────────────────────────────

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateUuid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    var tpl = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
    return tpl.replace(/[xy]/g, function replaceChar(c) {
      var r = (Math.random() * 16) | 0;
      var v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function formatSigned(num) {
    var n = Number(num) || 0;
    if (n > 0) return '+' + n;
    return String(n);
  }

  function formatShortStudentName(fullName) {
    var cleaned = String(fullName || '').trim().replace(NAME_PREFIX_RE, '').trim();
    if (!cleaned) return '';
    var parts = cleaned.split(/\s+/);
    return parts[0] || cleaned;
  }

  function getStudentInitials(fullName) {
    var shortName = formatShortStudentName(fullName);
    if (!shortName) return '?';
    if (/^[A-Za-z0-9]/.test(shortName)) {
      return shortName.slice(0, 2).toUpperCase();
    }
    var chars = Array.from(shortName).filter(function keepVisible(ch) {
      return !/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(ch);
    });
    if (chars.length >= 2) return chars[0] + chars[1];
    return chars[0] || Array.from(shortName)[0] || '?';
  }

  function normalizeStudent(raw) {
    if (!raw) return null;
    var id = String(raw.id || raw.student_id || '');
    if (!id) return null;
    return {
      id: id,
      student_id: id,
      student_code: raw.student_code || '',
      name: String(raw.name || ''),
      class_name: String(raw.class_name || raw.class || 'ป.4'),
      class_number: raw.class_number != null && raw.class_number !== '' ? Number(raw.class_number) : null,
      photo_url: raw.photo_url || null,
    };
  }

  function cloneScoreRecord(rec) {
    if (!rec) return null;
    return {
      total_points: Number(rec.total_points) || 0,
      correct_count: Number(rec.correct_count) || 0,
      wrong_count: Number(rec.wrong_count) || 0,
      questions_answered: Number(rec.questions_answered) || 0,
      current_streak: Number(rec.current_streak) || 0,
      best_streak: Number(rec.best_streak) || 0,
      accuracy_pct: Number(rec.accuracy_pct) || 0,
      last_delta: Number(rec.last_delta) || 0,
      updated_at: rec.updated_at || null,
    };
  }

  function cloneScoreMap(map) {
    var out = {};
    if (!map || typeof map !== 'object') return out;
    Object.keys(map).forEach(function copyKey(key) {
      if (map[key]) out[key] = cloneScoreRecord(map[key]);
    });
    return out;
  }

  function toAbsentSet(absentIds) {
    if (absentIds instanceof Set) return new Set(absentIds);
    if (Array.isArray(absentIds)) return new Set(absentIds.map(String));
    return new Set();
  }

  function computeAccuracy(correct, total) {
    if (!total || total <= 0) return 0;
    return Math.round((correct / total) * 100);
  }

  function applyDeltaToRecord(prev, isCorrect, delta) {
    var base = prev || {
      total_points: 0,
      correct_count: 0,
      wrong_count: 0,
      questions_answered: 0,
      current_streak: 0,
      best_streak: 0,
      accuracy_pct: 0,
      last_delta: 0,
      updated_at: null,
    };
    var nextCorrect = base.correct_count + (isCorrect ? 1 : 0);
    var nextWrong = base.wrong_count + (isCorrect ? 0 : 1);
    var nextAnswered = base.questions_answered + 1;
    var nextStreak = isCorrect ? base.current_streak + 1 : 0;
    var nextBest = Math.max(base.best_streak, nextStreak);
    return {
      total_points: base.total_points + delta,
      correct_count: nextCorrect,
      wrong_count: nextWrong,
      questions_answered: nextAnswered,
      current_streak: nextStreak,
      best_streak: nextBest,
      accuracy_pct: computeAccuracy(nextCorrect, nextAnswered),
      last_delta: delta,
      updated_at: new Date().toISOString(),
    };
  }

  // ── Pure Core Engine (_core) ──────────────────────────────────────────────

  function createBoardState(students, scoreMap, absentIds) {
    var normalized = (Array.isArray(students) ? students : [])
      .map(normalizeStudent)
      .filter(Boolean);
    return {
      students: normalized,
      absentIds: toAbsentSet(absentIds),
      placements: {},
      scoreMap: cloneScoreMap(scoreMap),
      sessionScoreMap: {},
      graded: false,
      lastRound: null,
      roundHistory: [],
    };
  }

  function getAttendingStudents(state) {
    if (!state || !Array.isArray(state.students)) return [];
    var absent = toAbsentSet(state.absentIds);
    return state.students.filter(function isAttending(s) {
      return !absent.has(s.id);
    });
  }

  function toggleStudentAttendance(state, studentId) {
    if (!state) return state;
    var id = String(studentId || '');
    var nextAbsent = toAbsentSet(state.absentIds);
    var nextPlacements = Object.assign({}, state.placements || {});
    if (nextAbsent.has(id)) {
      nextAbsent.delete(id);
    } else {
      nextAbsent.add(id);
      if (Object.prototype.hasOwnProperty.call(nextPlacements, id)) {
        delete nextPlacements[id];
      }
    }
    return Object.assign({}, state, {
      absentIds: nextAbsent,
      placements: nextPlacements,
    });
  }

  function setStudentAbsent(state, studentId, isAbsent) {
    if (!state) return state;
    var id = String(studentId || '');
    if (!id) return state;
    var exists =
      Array.isArray(state.students) &&
      state.students.some(function matchStudent(s) {
        return s.id === id;
      });
    if (!exists) return state;
    var nextAbsent = toAbsentSet(state.absentIds);
    var nextPlacements = Object.assign({}, state.placements || {});
    if (isAbsent) {
      nextAbsent.add(id);
      if (Object.prototype.hasOwnProperty.call(nextPlacements, id)) {
        delete nextPlacements[id];
      }
    } else {
      nextAbsent.delete(id);
    }
    return Object.assign({}, state, {
      absentIds: nextAbsent,
      placements: nextPlacements,
    });
  }

  function assignStudentToChoice(state, studentId, choiceKey) {
    if (!state || state.graded) return state;
    var id = String(studentId || '');
    var key = String(choiceKey == null ? '' : choiceKey);
    if (!id || !key) return state;
    var absent = toAbsentSet(state.absentIds);
    if (absent.has(id)) return state;
    var exists = state.students.some(function matchStudent(s) {
      return s.id === id;
    });
    if (!exists) return state;
    var nextPlacements = Object.assign({}, state.placements || {});
    nextPlacements[id] = key;
    return Object.assign({}, state, {
      placements: nextPlacements,
    });
  }

  function unassignStudent(state, studentId) {
    if (!state || state.graded) return state;
    var id = String(studentId || '');
    if (!state.placements || !Object.prototype.hasOwnProperty.call(state.placements, id)) {
      return state;
    }
    var nextPlacements = Object.assign({}, state.placements);
    delete nextPlacements[id];
    return Object.assign({}, state, {
      placements: nextPlacements,
    });
  }

  function assignAllAttendingToChoice(state, choiceKey) {
    if (!state || state.graded) return state;
    var key = String(choiceKey == null ? '' : choiceKey);
    if (!key) return state;
    var attending = getAttendingStudents(state);
    if (attending.length === 0) return state;
    var nextPlacements = Object.assign({}, state.placements || {});
    for (var i = 0; i < attending.length; i += 1) {
      nextPlacements[attending[i].id] = key;
    }
    return Object.assign({}, state, {
      placements: nextPlacements,
    });
  }

  function filterAvailableQuestions(questions, completedIds) {
    if (!Array.isArray(questions)) return [];
    var doneSet;
    if (completedIds instanceof Set) {
      doneSet = new Set();
      completedIds.forEach(function addStr(id) {
        if (id != null) doneSet.add(String(id));
      });
    } else if (Array.isArray(completedIds)) {
      doneSet = new Set(
        completedIds
          .filter(function keep(id) {
            return id != null;
          })
          .map(String),
      );
    } else {
      doneSet = new Set();
    }
    if (doneSet.size === 0) return questions.slice();
    return questions.filter(function keepAvail(q, idx) {
      var qid = q && q.id != null ? String(q.id) : String(idx);
      return !doneSet.has(qid);
    });
  }

  function canRevealAnswers(state) {
    if (!state || state.graded) return false;
    var attending = getAttendingStudents(state);
    if (attending.length === 0) return false;
    var placements = state.placements || {};
    var placedCount = 0;
    for (var i = 0; i < attending.length; i += 1) {
      if (placements[attending[i].id] != null && placements[attending[i].id] !== '') {
        placedCount += 1;
      }
    }
    return placedCount > 0;
  }

  function gradeRound(state, choiceCorrectMap, questionMeta) {
    if (!canRevealAnswers(state)) {
      return {
        changed: false,
        nextState: state,
        roundId: null,
        entries: [],
        summary: null,
      };
    }

    var meta = questionMeta || {};
    var labelMap = meta.choiceLabelMap || {};
    var attending = getAttendingStudents(state);
    var absentCount = Math.max(0, state.students.length - attending.length);
    var prevScoreMap = cloneScoreMap(state.scoreMap);
    var prevSessionScoreMap = cloneScoreMap(state.sessionScoreMap);
    var nextScoreMap = cloneScoreMap(state.scoreMap);
    var nextSessionScoreMap = cloneScoreMap(state.sessionScoreMap);
    var roundId = generateUuid();
    var entries = [];
    var correctCount = 0;
    var wrongCount = 0;
    var unplacedCount = 0;

    for (var i = 0; i < attending.length; i += 1) {
      var student = attending[i];
      var rawChoice = state.placements ? state.placements[student.id] : null;
      if (rawChoice == null || rawChoice === '') {
        unplacedCount += 1;
        continue;
      }
      var chosenKey = String(rawChoice);
      var isCorrect = Boolean(choiceCorrectMap && choiceCorrectMap[chosenKey]);
      var delta = isCorrect ? 1 : -1;
      if (isCorrect) correctCount += 1;
      else wrongCount += 1;

      nextScoreMap[student.id] = applyDeltaToRecord(nextScoreMap[student.id], isCorrect, delta);
      nextSessionScoreMap[student.id] = applyDeltaToRecord(
        nextSessionScoreMap[student.id],
        isCorrect,
        delta,
      );

      entries.push({
        student_id: student.id,
        chosen_key: chosenKey,
        chosen_label: labelMap[chosenKey] || chosenKey,
        is_correct: isCorrect,
        points_delta: delta,
        points_after: nextScoreMap[student.id].total_points,
      });
    }

    var summary = {
      roundId: roundId,
      questionId: meta.id || null,
      correctCount: correctCount,
      wrongCount: wrongCount,
      unplacedCount: unplacedCount,
      answeredCount: entries.length,
      absentCount: absentCount,
      totalAttending: attending.length,
      entries: entries,
    };

    var roundSnapshot = {
      roundId: roundId,
      questionId: meta.id || null,
      prevScoreMap: prevScoreMap,
      prevSessionScoreMap: prevSessionScoreMap,
      entries: entries,
      summary: summary,
    };

    var nextHistory = (state.roundHistory || []).concat([roundSnapshot]);
    var nextState = Object.assign({}, state, {
      scoreMap: nextScoreMap,
      sessionScoreMap: nextSessionScoreMap,
      graded: true,
      lastRound: roundSnapshot,
      roundHistory: nextHistory,
    });

    return {
      changed: true,
      nextState: nextState,
      roundId: roundId,
      entries: entries,
      summary: summary,
    };
  }

  function undoLastRound(state) {
    if (!state || !state.lastRound) {
      return {
        changed: false,
        nextState: state,
        roundId: null,
        questionId: null,
      };
    }
    var round = state.lastRound;
    var nextHistory = (state.roundHistory || []).filter(function keepOther(r) {
      return r.roundId !== round.roundId;
    });
    var nextState = Object.assign({}, state, {
      scoreMap: cloneScoreMap(round.prevScoreMap),
      sessionScoreMap: cloneScoreMap(round.prevSessionScoreMap),
      graded: false,
      lastRound: null,
      roundHistory: nextHistory,
    });
    return {
      changed: true,
      nextState: nextState,
      roundId: round.roundId,
      questionId: round.questionId || null,
    };
  }

  function resetQuestionPlacements(state) {
    if (!state) return state;
    return Object.assign({}, state, {
      placements: {},
      graded: false,
      lastRound: null,
    });
  }

  function sortLeaderboard(rows) {
    var list = Array.isArray(rows) ? rows.slice() : [];
    list.sort(function compareRows(a, b) {
      var ptsDiff = (Number(b.total_points) || 0) - (Number(a.total_points) || 0);
      if (ptsDiff !== 0) return ptsDiff;

      var accDiff = (Number(b.accuracy_pct) || 0) - (Number(a.accuracy_pct) || 0);
      if (accDiff !== 0) return accDiff;

      var corDiff = (Number(b.correct_count) || 0) - (Number(a.correct_count) || 0);
      if (corDiff !== 0) return corDiff;

      var wrgDiff = (Number(a.wrong_count) || 0) - (Number(b.wrong_count) || 0);
      if (wrgDiff !== 0) return wrgDiff;

      var aNum = a.class_number == null || a.class_number === '' ? Infinity : Number(a.class_number);
      var bNum = b.class_number == null || b.class_number === '' ? Infinity : Number(b.class_number);
      if (aNum !== bNum) return aNum - bNum;

      var aName = String(a.name || '');
      var bName = String(b.name || '');
      if (THAI_COLLATOR) return THAI_COLLATOR.compare(aName, bName);
      return aName.localeCompare(bName);
    });
    return list;
  }

  function csvCell(value) {
    var str = String(value == null ? '' : value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function buildLeaderboardCsv(rows, meta) {
    var sorted = sortLeaderboard(rows);
    var header = [
      'อันดับ',
      'ชื่อ-สกุล',
      'ชั้น',
      'คะแนนสุทธิ',
      'ตอบถูก',
      'ตอบผิด',
      'ข้อที่ตอบ',
      'ความแม่นยำ(%)',
      'สตรีคสูงสุด',
      'สถานะวันนี้',
    ];
    var lines = [header.map(csvCell).join(',')];
    var defaultClass = (meta && meta.className) || 'ป.4';

    sorted.forEach(function appendRow(row, idx) {
      var pts = Number(row.total_points) || 0;
      var acc = Number(row.accuracy_pct) || 0;
      var status = row.is_absent ? 'ขาดเรียน' : 'มาเรียน';
      var cols = [
        idx + 1,
        row.name || '',
        row.class_name || defaultClass,
        formatSigned(pts),
        Number(row.correct_count) || 0,
        Number(row.wrong_count) || 0,
        Number(row.questions_answered) || 0,
        acc + '%',
        Number(row.best_streak) || 0,
        status,
      ];
      lines.push(cols.map(csvCell).join(','));
    });

    return '\uFEFF' + lines.join('\r\n');
  }

  // ── Supabase Auth & REST Session Helpers (reused from worksheet-sets.js) ─

  function readAuthBlob() {
    try {
      if (!global.localStorage) return null;
      var raw = global.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_e) {
      return null;
    }
  }

  function sessionFromBlob(blob) {
    if (!blob) return null;
    var session = blob.currentSession || blob;
    var accessToken = session && session.access_token;
    var user = session && session.user;
    if (!accessToken || !user || !user.id) return null;
    return {
      accessToken: accessToken,
      refreshToken: session.refresh_token || '',
      expiresAt: Number(session.expires_at || blob.expiresAt || 0) || 0,
      userId: user.id,
      user: user,
      raw: session,
      blob: blob,
    };
  }

  function readStoredSession() {
    return sessionFromBlob(readAuthBlob());
  }

  function writeStoredSession(tokenPayload) {
    if (!tokenPayload || !tokenPayload.access_token || !tokenPayload.user) return null;
    var expiresAt =
      Number(tokenPayload.expires_at) ||
      Math.floor(Date.now() / 1000) + Number(tokenPayload.expires_in || 3600);
    var nextSession = {
      access_token: tokenPayload.access_token,
      refresh_token: tokenPayload.refresh_token || '',
      expires_in: tokenPayload.expires_in,
      expires_at: expiresAt,
      token_type: tokenPayload.token_type || 'bearer',
      user: tokenPayload.user,
    };
    var prev = readAuthBlob();
    var nextBlob =
      prev && prev.currentSession
        ? Object.assign({}, prev, { currentSession: nextSession, expiresAt: expiresAt })
        : nextSession;
    try {
      if (global.localStorage) {
        global.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextBlob));
      }
    } catch (_e) {
      /* ignore quota */
    }
    return sessionFromBlob(nextBlob);
  }

  function isSessionExpired(session) {
    if (!session || !session.accessToken) return true;
    if (!session.expiresAt) return false;
    return session.expiresAt <= Math.floor(Date.now() / 1000) + EXPIRY_SKEW_SEC;
  }

  function isJwtExpiredError(error) {
    var msg = String((error && (error.message || (error.data && error.data.message))) || error || '').toLowerCase();
    var code = String((error && ((error.data && error.data.code) || error.code)) || '').toLowerCase();
    return (
      msg.indexOf('jwt expired') !== -1 ||
      msg.indexOf('invalid jwt') !== -1 ||
      code === 'pgrst301' ||
      (error && error.status === 401)
    );
  }

  var refreshPromise = null;

  function refreshSession() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (function doRefresh() {
      var current = readStoredSession();
      if (!current || !current.refreshToken || typeof global.fetch !== 'function') {
        return Promise.resolve(null);
      }
      return global
        .fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          headers: {
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: 'Bearer ' + SUPABASE_PUBLISHABLE_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh_token: current.refreshToken }),
        })
        .then(function onResp(response) {
          return response.text().then(function parseBody(text) {
            var data = null;
            if (text) {
              try {
                data = JSON.parse(text);
              } catch (_e) {
                data = null;
              }
            }
            if (!response.ok || !data || !data.access_token) return null;
            return writeStoredSession(data);
          });
        })
        .catch(function onErr() {
          return null;
        });
    })().finally(function cleanup() {
      refreshPromise = null;
    });
    return refreshPromise;
  }

  function getValidSession(forceRefresh) {
    var session = readStoredSession();
    if (!session) return Promise.resolve(null);
    if (forceRefresh || isSessionExpired(session)) {
      return refreshSession().then(function afterRefresh(refreshed) {
        if (refreshed) return refreshed;
        return isSessionExpired(session) ? null : session;
      });
    }
    return Promise.resolve(session);
  }

  function buildHeaders(accessToken) {
    var token = accessToken || SUPABASE_PUBLISHABLE_KEY;
    return {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    };
  }

  function rpcRequest(fnName, payload, accessToken) {
    if (typeof global.fetch !== 'function') {
      return Promise.reject(new Error('fetch unavailable'));
    }
    return global
      .fetch(SUPABASE_URL + '/rest/v1/rpc/' + fnName, {
        method: 'POST',
        headers: buildHeaders(accessToken),
        body: JSON.stringify(payload || {}),
      })
      .then(function onResp(response) {
        return response.text().then(function parseText(text) {
          var data = null;
          if (text) {
            try {
              data = JSON.parse(text);
            } catch (_e) {
              data = text;
            }
          }
          if (!response.ok) {
            var err = new Error(
              (data && (data.message || data.error_description)) ||
                response.statusText ||
                'RPC failed',
            );
            err.status = response.status;
            err.data = data;
            throw err;
          }
          return data;
        });
      });
  }

  function rpcCall(fnName, payload, requireAuth) {
    if (!requireAuth) {
      return rpcRequest(fnName, payload, null);
    }
    return getValidSession(false).then(function withSession(session) {
      if (!session || !session.accessToken) {
        var err = new Error('login_required');
        err.code = 'login_required';
        throw err;
      }
      return rpcRequest(fnName, payload, session.accessToken).catch(function onErr(error) {
        if (!isJwtExpiredError(error)) throw error;
        return refreshSession().then(function retry(refreshed) {
          if (!refreshed || !refreshed.accessToken) {
            var authErr = new Error('login_required');
            authErr.code = 'login_required';
            throw authErr;
          }
          return rpcRequest(fnName, payload, refreshed.accessToken);
        });
      });
    });
  }

  // ── Local Storage Mirror ──────────────────────────────────────────────────

  function localScoreKey(mediaSlug) {
    return 'cbq_scores_v1:' + String(mediaSlug || 'default');
  }

  function readLocalStore(mediaSlug) {
    try {
      if (!global.localStorage) return {};
      var raw = global.localStorage.getItem(localScoreKey(mediaSlug));
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_e) {
      return {};
    }
  }

  function writeLocalStore(mediaSlug, className, scoreMap) {
    try {
      if (!global.localStorage) return;
      var store = readLocalStore(mediaSlug);
      store[className] = cloneScoreMap(scoreMap);
      global.localStorage.setItem(localScoreKey(mediaSlug), JSON.stringify(store));
    } catch (_e) {
      /* ignore quota */
    }
  }

  function readLocalClassScores(mediaSlug, className) {
    var store = readLocalStore(mediaSlug);
    return cloneScoreMap(store[className] || {});
  }

  function localCompletedKey(mediaSlug) {
    return 'cbq_done_questions_v1:' + String(mediaSlug || 'default');
  }

  function readLocalCompletedIds(mediaSlug) {
    try {
      if (!global.localStorage) return new Set();
      var raw = global.localStorage.getItem(localCompletedKey(mediaSlug));
      if (!raw) return new Set();
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set();
      return new Set(
        parsed
          .filter(function keep(id) {
            return id != null && id !== '';
          })
          .map(String),
      );
    } catch (_e) {
      return new Set();
    }
  }

  function writeLocalCompletedIds(mediaSlug, idSet) {
    try {
      if (!global.localStorage) return;
      var arr = idSet instanceof Set ? Array.from(idSet) : Array.isArray(idSet) ? idSet : [];
      global.localStorage.setItem(localCompletedKey(mediaSlug), JSON.stringify(arr));
    } catch (_e) {
      /* ignore quota */
    }
  }

  // ── DOM Avatar Helper ─────────────────────────────────────────────────────

  function renderAvatarHtml(student, sizeClass, imgClass) {
    var initials = escapeHtml(getStudentInitials(student.name));
    var cls = 'cbq-avatar' + (sizeClass ? ' ' + sizeClass : '');
    var iCls = imgClass || 'cbq-avatar-img';
    if (student.photo_url) {
      return (
        '<span class="' +
        cls +
        '" data-cbq-initials="' +
        initials +
        '">' +
        '<img class="' +
        iCls +
        '" src="' +
        escapeHtml(student.photo_url) +
        '" alt="' +
        escapeHtml(formatShortStudentName(student.name)) +
        '" loading="lazy" />' +
        '</span>'
      );
    }
    return (
      '<span class="' +
      cls +
      '">' +
      '<span class="cbq-avatar-initials">' +
      initials +
      '</span>' +
      '</span>'
    );
  }

  function attachAvatarFallbacks(container) {
    if (!container) return;
    var imgs = container.querySelectorAll('img[class*="cbq-"]');
    for (var i = 0; i < imgs.length; i += 1) {
      var img = imgs[i];
      if (img.dataset.cbqFallbackBound) continue;
      img.dataset.cbqFallbackBound = '1';
      img.addEventListener('error', function onImgError() {
        var wrap = this.parentElement;
        if (!wrap) return;
        var initials = wrap.getAttribute('data-cbq-initials') || '?';
        wrap.innerHTML = '<span class="cbq-avatar-initials">' + escapeHtml(initials) + '</span>';
      });
    }
  }

  // ── Mount Controller ──────────────────────────────────────────────────────

  function mount(config) {
    if (!config || !config.rootEl || !config.choicesEl) {
      throw new Error('KampaiClassroomBoardQuiz.mount requires rootEl and choicesEl');
    }

    var rootEl = config.rootEl;
    var choicesEl = config.choicesEl;
    var mediaSlug = String(config.mediaSlug || 'classroom-media');
    var mediaTitle = String(config.mediaTitle || 'สื่อการสอนหน้าชั้น');
    var currentClass = String(config.defaultClass || 'ป.4');

    var enabled = false;
    var loadedForClass = '';
    var isLoading = false;
    var attendanceOpen = false;
    var selectedStudentId = null;
    var draggingStudentId = null;
    var teacherAuthed = false;
    var syncNote = '';
    var leaderboardOpen = false;
    var leaderboardScope = 'media'; // 'session' | 'media' | 'all'
    var leaderboardProjector = false;
    var allMediaRowsCache = null;

    var state = createBoardState([], {}, []);
    var completedQuestionIds = readLocalCompletedIds(mediaSlug);
    var modalBackdrop = null;
    var pointerDrag = null;

    function notifyCompletedChange() {
      if (typeof config.onCompletedChange === 'function') {
        config.onCompletedChange(Array.from(completedQuestionIds));
      }
    }

    rootEl.classList.add('cbq-root');
    rootEl.hidden = true;

    function getStudentById(id) {
      for (var i = 0; i < state.students.length; i += 1) {
        if (state.students[i].id === id) return state.students[i];
      }
      return null;
    }

    function getScoreForStudent(id) {
      return (
        state.scoreMap[id] || {
          total_points: 0,
          correct_count: 0,
          wrong_count: 0,
          questions_answered: 0,
          current_streak: 0,
          best_streak: 0,
          accuracy_pct: 0,
          last_delta: 0,
        }
      );
    }

    function getLastDeltaForStudent(id) {
      if (!state.graded || !state.lastRound || !Array.isArray(state.lastRound.entries)) return null;
      for (var i = 0; i < state.lastRound.entries.length; i += 1) {
        if (state.lastRound.entries[i].student_id === id) {
          return state.lastRound.entries[i].points_delta;
        }
      }
      return null;
    }

    function syncDropReadyVisuals() {
      var zones = choicesEl.querySelectorAll('[data-cbq-drop-choice]');
      var active = enabled && !state.graded && (Boolean(selectedStudentId) || Boolean(draggingStudentId));
      for (var i = 0; i < zones.length; i += 1) {
        zones[i].classList.toggle('cbq-drop-ready', active);
        if (!active) zones[i].classList.remove('cbq-drop-over');
      }
      var absentZone = rootEl.querySelector('#cbqAbsentZone');
      if (absentZone) {
        absentZone.classList.toggle('cbq-drop-ready', active);
        if (!active) absentZone.classList.remove('cbq-drop-over');
      }
    }

    function renderChoiceTrays() {
      var zones = choicesEl.querySelectorAll('[data-cbq-drop-choice]');
      for (var i = 0; i < zones.length; i += 1) {
        var zone = zones[i];
        var existing = zone.querySelector('.cbq-choice-tray');
        if (!enabled) {
          if (existing) existing.remove();
          zone.classList.remove('cbq-drop-ready', 'cbq-drop-over');
          continue;
        }

        var choiceKey = String(zone.getAttribute('data-cbq-drop-choice') || '');
        if (!existing) {
          existing = document.createElement('div');
          existing.className = 'cbq-choice-tray';
          zone.appendChild(existing);
        }

        var placedHere = [];
        var attending = getAttendingStudents(state);
        for (var j = 0; j < attending.length; j += 1) {
          if (state.placements[attending[j].id] === choiceKey) {
            placedHere.push(attending[j]);
          }
        }

        if (placedHere.length === 0) {
          existing.innerHTML =
            '<span class="cbq-choice-tray-hint">' +
            (selectedStudentId ? 'แตะที่นี่เพื่อวางนักเรียนที่เลือก' : 'ลากรูปนักเรียนมาวางที่นี่') +
            '</span>';
        } else {
          existing.innerHTML = placedHere
            .map(function buildPlacedChip(stu) {
              var shortName = escapeHtml(formatShortStudentName(stu.name));
              var delta = getLastDeltaForStudent(stu.id);
              var deltaHtml = '';
              if (delta != null) {
                deltaHtml =
                  '<span class="cbq-delta-pill ' +
                  (delta > 0 ? 'is-plus' : 'is-minus') +
                  '">' +
                  formatSigned(delta) +
                  '</span>';
              }
              var removeBtn = !state.graded
                ? '<button type="button" class="cbq-chip-remove" data-cbq-remove-id="' +
                  escapeHtml(stu.id) +
                  '" aria-label="นำ ' +
                  shortName +
                  ' กลับถาด">×</button>'
                : '';
              return (
                '<div class="cbq-chip' +
                (state.graded ? ' is-locked' : '') +
                '" draggable="' +
                (state.graded ? 'false' : 'true') +
                '" data-cbq-student-id="' +
                escapeHtml(stu.id) +
                '" data-cbq-in-tray="1" tabindex="0" role="button" aria-label="' +
                shortName +
                ' เลือกข้อ ' +
                escapeHtml(choiceKey) +
                '">' +
                renderAvatarHtml(stu, 'cbq-avatar-sm', 'cbq-tray-img') +
                '<span class="cbq-chip-name">' +
                shortName +
                '</span>' +
                deltaHtml +
                removeBtn +
                '</div>'
              );
            })
            .join('');
          attachAvatarFallbacks(existing);
        }
      }
      syncDropReadyVisuals();
    }

    function renderBoard() {
      if (!enabled) {
        rootEl.hidden = true;
        renderChoiceTrays();
        return;
      }
      rootEl.hidden = false;

      var totalStudents = state.students.length;
      var attending = getAttendingStudents(state);
      var attendingCount = attending.length;
      var placedCount = 0;
      var unplaced = [];
      for (var i = 0; i < attending.length; i += 1) {
        var s = attending[i];
        if (state.placements[s.id]) {
          placedCount += 1;
        } else {
          unplaced.push(s);
        }
      }

      var ready = canRevealAnswers(state);
      var pct = attendingCount > 0 ? Math.round((placedCount / attendingCount) * 100) : 0;

      var syncHtml = teacherAuthed
        ? '<span class="cbq-sync-badge is-synced">☁️ ซิงก์ระบบครูแล้ว' +
          (syncNote ? ' · ' + escapeHtml(syncNote) : '') +
          '</span>'
        : '<span class="cbq-sync-badge">💾 บันทึกเฉพาะเครื่อง · เข้าสู่ระบบครูที่ <a href="/admin" target="_blank" rel="noopener">/admin</a> เพื่อซิงก์ถาวร</span>';

      var classOptsHtml = CLASS_OPTIONS.map(function buildOpt(cls) {
        return (
          '<option value="' +
          escapeHtml(cls) +
          '"' +
          (cls === currentClass ? ' selected' : '') +
          '>ชั้น ' +
          escapeHtml(cls) +
          '</option>'
        );
      }).join('');

      var attGridHtml = state.students
        .map(function buildAttCard(stu) {
          var isAbs = state.absentIds.has(stu.id);
          return (
            '<button type="button" class="cbq-att-card' +
            (isAbs ? ' is-absent' : '') +
            '" data-cbq-att-id="' +
            escapeHtml(stu.id) +
            '" aria-pressed="' +
            (isAbs ? 'false' : 'true') +
            '">' +
            renderAvatarHtml(stu, 'cbq-avatar-sm', 'cbq-att-img') +
            '<span class="cbq-att-info">' +
            '<span class="cbq-att-name">' +
            escapeHtml(formatShortStudentName(stu.name)) +
            '</span>' +
            '<span class="cbq-att-state">' +
            (isAbs ? '❌ ขาดเรียน' : '✅ มาเรียน') +
            '</span>' +
            '</span>' +
            '</button>'
          );
        })
        .join('');

      var dockHtml = '';
      if (isLoading) {
        dockHtml = '<div class="cbq-dock-empty">กำลังโหลดรายชื่อนักเรียน ' + escapeHtml(currentClass) + '...</div>';
      } else if (totalStudents === 0) {
        dockHtml = '<div class="cbq-dock-empty is-warning">ไม่พบรายชื่อนักเรียนในชั้น ' + escapeHtml(currentClass) + '</div>';
      } else if (attendingCount === 0) {
        dockHtml =
          '<div class="cbq-dock-empty is-warning">ยังไม่ได้เลือกนักเรียนที่มาเรียน กรุณากด "เช็คชื่อมาเรียน" อย่างน้อย 1 คน</div>';
      } else if (unplaced.length === 0) {
        dockHtml = state.graded
          ? '<div class="cbq-dock-empty is-complete">✅ เฉลยและบันทึกคะแนนรอบนี้เรียบร้อยแล้ว! กด "ข้อถัดไป" หรือ "ลีดเดอร์บอร์ด"</div>'
          : '<div class="cbq-dock-empty is-complete">🎉 วางครบทุกคนแล้ว (' +
            placedCount +
            '/' +
            attendingCount +
            ' คน) พร้อมกดปุ่ม "เฉลยคำตอบและบันทึกคะแนน"</div>';
      } else {
        dockHtml = unplaced
          .map(function buildDockChip(stu) {
            var sc = getScoreForStudent(stu.id);
            var pts = Number(sc.total_points) || 0;
            var pillCls = pts > 0 ? ' is-pos' : pts < 0 ? ' is-neg' : '';
            var isSel = selectedStudentId === stu.id;
            return (
              '<div class="cbq-chip' +
              (isSel ? ' is-selected' : '') +
              (state.graded ? ' is-locked' : '') +
              '" draggable="' +
              (state.graded ? 'false' : 'true') +
              '" data-cbq-student-id="' +
              escapeHtml(stu.id) +
              '" tabindex="0" role="button" aria-pressed="' +
              (isSel ? 'true' : 'false') +
              '" aria-label="นักเรียน ' +
              escapeHtml(formatShortStudentName(stu.name)) +
              ' คะแนน ' +
              formatSigned(pts) +
              '">' +
              renderAvatarHtml(stu, '', 'cbq-avatar-img') +
              '<span class="cbq-chip-meta">' +
              '<span class="cbq-chip-name">' +
              escapeHtml(formatShortStudentName(stu.name)) +
              '</span>' +
              '<span class="cbq-score-pill' +
              pillCls +
              '">' +
              formatSigned(pts) +
              ' คะแนน</span>' +
              '</span>' +
              '</div>'
            );
          })
          .join('');
      }

      var absentStudents = state.students.filter(function isAbsentStu(stu) {
        return state.absentIds.has(stu.id);
      });
      var unplacedCount = unplaced.length;

      var revealLabel = '✅ เฉลยคำตอบและบันทึกคะแนน';
      if (state.graded) {
        revealLabel = '✅ เฉลยรอบนี้แล้ว';
      } else if (attendingCount === 0) {
        revealLabel = 'กรุณาเลือกนักเรียนที่มาเรียนอย่างน้อย 1 คน';
      } else if (!ready) {
        revealLabel = 'วางอย่างน้อย 1 คนก่อนเฉลย (0/' + attendingCount + ' คน)';
      } else if (unplacedCount > 0) {
        revealLabel =
          '✅ เฉลยคำตอบ (ตรวจ ' + placedCount + ' คน · ข้าม ' + unplacedCount + ' คน)';
      } else {
        revealLabel =
          '✅ เฉลยคำตอบและบันทึกคะแนน (ครบ ' + placedCount + '/' + attendingCount + ' คน)';
      }

      var absentChipsHtml =
        absentStudents.length === 0
          ? '<span class="cbq-absent-empty">' +
            (selectedStudentId
              ? 'แตะที่นี่เพื่อย้ายนักเรียนที่เลือกเป็นไม่มาเรียน'
              : 'ลากรูปนักเรียนที่ขาดเรียนมาเก็บที่นี่ได้ (หรือปล่อยไว้ไม่วางก็ได้ ระบบจะข้ามให้อัตโนมัติ)') +
            '</span>'
          : absentStudents
              .map(function buildAbsentChip(stu) {
                var shortName = escapeHtml(formatShortStudentName(stu.name));
                return (
                  '<div class="cbq-chip cbq-absent-chip' +
                  (state.graded ? ' is-locked' : '') +
                  '" draggable="' +
                  (state.graded ? 'false' : 'true') +
                  '" data-cbq-student-id="' +
                  escapeHtml(stu.id) +
                  '" data-cbq-in-absent="1">' +
                  renderAvatarHtml(stu, 'cbq-avatar-sm', 'cbq-att-img') +
                  '<span class="cbq-chip-name">' +
                  shortName +
                  '</span>' +
                  '<button type="button" class="cbq-absent-restore" data-cbq-restore-absent-id="' +
                  escapeHtml(stu.id) +
                  '" aria-label="นำ ' +
                  shortName +
                  ' กลับมาเรียน">↩ มาเรียน</button>' +
                  '</div>'
                );
              })
              .join('');

      var absentZoneHtml =
        '<div class="cbq-absent-zone' +
        (absentStudents.length > 0 ? ' has-absent' : '') +
        '" id="cbqAbsentZone" data-cbq-drop-absent="1">' +
          '<div class="cbq-absent-head">' +
            '<span class="cbq-absent-title">🚫 ช่องเก็บนักเรียนไม่มาเรียน (' +
              absentStudents.length +
              ' คน)</span>' +
            '<span class="cbq-absent-hint">ลากรูปคนไม่มามาวาง หรือแตะ ↩ เพื่อกลับมาเรียน</span>' +
          '</div>' +
          '<div class="cbq-absent-list">' +
            absentChipsHtml +
          '</div>' +
        '</div>';

      var currentQuestion = typeof config.getQuestion === 'function' ? config.getQuestion() : null;
      var questionChoices =
        currentQuestion && Array.isArray(currentQuestion.choices) ? currentQuestion.choices : [];
      var defaultLetters = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ'];
      var bulkDisabled = state.graded || attendingCount === 0;
      var bulkButtonsHtml = questionChoices
        .map(function buildBulkBtn(ch, idx) {
          var key = String(ch && ch.key != null ? ch.key : idx);
          var letterText =
            (ch && ch.letter) ||
            defaultLetters[idx] ||
            (ch && ch.label && String(ch.label).length <= 3 ? String(ch.label) : key);
          return (
            '<button type="button" class="cbq-btn cbq-bulk-btn" data-cbq-bulk-choice="' +
            escapeHtml(key) +
            '"' +
            (bulkDisabled ? ' disabled' : '') +
            '>' +
            escapeHtml(letterText) +
            '</button>'
          );
        })
        .join('');
      var bulkBarHtml = bulkButtonsHtml
        ? '<div class="cbq-bulk-bar">' +
            '<span class="cbq-bulk-label">⚡ วางทุกคนในข้อเดียวกัน:</span>' +
            '<div class="cbq-bulk-buttons">' +
            bulkButtonsHtml +
            '</div>' +
          '</div>'
        : '';

      rootEl.innerHTML =
        '<div class="cbq-command-bar">' +
          '<div class="cbq-command-top">' +
            '<div class="cbq-command-left">' +
              '<select id="cbqClassSelect" class="cbq-select" aria-label="เลือกชั้นเรียน">' +
                classOptsHtml +
              '</select>' +
              '<button type="button" id="cbqBtnAttendance" class="cbq-btn" aria-expanded="' +
                (attendanceOpen ? 'true' : 'false') +
              '">👥 เช็คชื่อมาเรียน (' +
                attendingCount +
                '/' +
                totalStudents +
                ' คน)</button>' +
            '</div>' +
            '<div class="cbq-command-right">' +
              '<button type="button" id="cbqBtnLeaderboardTop" class="cbq-btn cbq-btn-gold">🏆 ลีดเดอร์บอร์ด</button>' +
            '</div>' +
          '</div>' +
          '<div class="cbq-status-row">' +
            '<div class="cbq-progress-wrap">' +
              '<span class="cbq-progress-pill' +
                (ready ? ' is-ready' : '') +
              '">วางแล้ว ' +
                placedCount +
                ' / ' +
                attendingCount +
                ' คน</span>' +
              '<div class="cbq-progress-bar" aria-hidden="true">' +
                '<div class="cbq-progress-fill' +
                  (ready ? ' is-ready' : '') +
                '" style="width:' +
                  pct +
                '%"></div>' +
              '</div>' +
            '</div>' +
            syncHtml +
          '</div>' +
          '<div id="cbqAttendancePopover" class="cbq-attendance-popover"' +
            (attendanceOpen ? '' : ' hidden') +
          '>' +
            '<div class="cbq-att-header">' +
              '<span class="cbq-att-title">📋 เช็คชื่อนักเรียนมาเรียนวันนี้ (' +
                attendingCount +
                '/' +
                totalStudents +
                ' คน)</span>' +
              '<div class="cbq-att-actions">' +
                '<button type="button" id="cbqBtnAttAll" class="cbq-btn">เลือกทั้งหมด</button>' +
                '<button type="button" id="cbqBtnAttNone" class="cbq-btn">เคลียร์ทั้งหมด</button>' +
                '<button type="button" id="cbqBtnAttClose" class="cbq-btn cbq-btn-navy">เสร็จสิ้น</button>' +
              '</div>' +
            '</div>' +
            '<div class="cbq-att-grid">' +
              attGridHtml +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="cbq-dock-shell" id="cbqDockShell">' +
          '<div class="cbq-dock-head">' +
            '<span class="cbq-dock-title">🧑‍🎓 ถาดรูปนักเรียน (ลากไปวางในตัวเลือก ก/ข/ค/ง หรือแตะเลือกแล้วแตะคำตอบ)</span>' +
            '<span class="cbq-dock-hint">ตอบถูก +1 · ตอบผิด -1 · ไม่วาง = ข้าม</span>' +
          '</div>' +
          '<div class="cbq-dock" id="cbqDock">' +
            dockHtml +
          '</div>' +
        '</div>' +
        absentZoneHtml +
        bulkBarHtml +
        '<div class="cbq-action-row">' +
          '<button type="button" id="cbqBtnReveal" class="cbq-btn cbq-btn-emerald"' +
            (ready ? '' : ' disabled') +
          '>' +
            revealLabel +
          '</button>' +
          '<button type="button" id="cbqBtnClear" class="cbq-btn"' +
            (state.graded || placedCount === 0 ? ' disabled' : '') +
          '>🗑️ ลบออกทั้งหมด</button>' +
          '<button type="button" id="cbqBtnUndo" class="cbq-btn cbq-btn-rose"' +
            (state.graded && state.lastRound ? '' : ' hidden') +
          '>⏪ ย้อนกลับรอบล่าสุด</button>' +
          '<button type="button" id="cbqBtnLeaderboard" class="cbq-btn cbq-btn-gold">🏆 ลีดเดอร์บอร์ด &amp; คะแนนเก็บ</button>' +
        '</div>';

      attachAvatarFallbacks(rootEl);
      renderChoiceTrays();
    }

    // ── Data Loading & Persistence ──────────────────────────────────────────

    function buildScoreMapFromLeaderboardRows(rows, localScores, isAuthed) {
      var map = {};
      if (Array.isArray(rows)) {
        rows.forEach(function mapRow(r) {
          var sid = String(r.student_id || r.id || '');
          if (!sid) return;
          var dbRec = cloneScoreRecord(r);
          var localRec = localScores[sid];
          if (!isAuthed && localRec && (localRec.questions_answered > 0 || localRec.total_points !== 0)) {
            map[sid] = cloneScoreRecord(localRec);
          } else if (dbRec.questions_answered > 0 || dbRec.total_points !== 0) {
            map[sid] = dbRec;
          } else if (localRec) {
            map[sid] = cloneScoreRecord(localRec);
          } else {
            map[sid] = dbRec;
          }
        });
      }
      Object.keys(localScores).forEach(function fillMissing(sid) {
        if (!map[sid] && localScores[sid]) {
          map[sid] = cloneScoreRecord(localScores[sid]);
        }
      });
      return map;
    }

    function loadClassData(className) {
      isLoading = true;
      currentClass = String(className || currentClass || 'ป.4');
      renderBoard();

      var localScores = readLocalClassScores(mediaSlug, currentClass);

      return getValidSession(false)
        .then(function checkSession(session) {
          teacherAuthed = Boolean(session && session.accessToken);
          return Promise.all([
            rpcCall('get_public_student_roster', { p_class: currentClass }, false).catch(function () {
              return [];
            }),
            rpcCall(
              'get_classroom_board_quiz_leaderboard',
              { p_class: currentClass, p_media_slug: mediaSlug },
              false,
            ).catch(function () {
              return [];
            }),
          ]);
        })
        .then(function onLoaded(results) {
          var rosterRows = Array.isArray(results[0]) ? results[0] : [];
          var lbRows = Array.isArray(results[1]) ? results[1] : [];

          var studentsSource = rosterRows.length > 0 ? rosterRows : lbRows;
          var mergedScores = buildScoreMapFromLeaderboardRows(lbRows, localScores, teacherAuthed);

          var prevAbsent = loadedForClass === currentClass ? state.absentIds : new Set();
          var prevSession = loadedForClass === currentClass ? state.sessionScoreMap : {};

          state = createBoardState(studentsSource, mergedScores, prevAbsent);
          state.sessionScoreMap = cloneScoreMap(prevSession);
          loadedForClass = currentClass;
          isLoading = false;
          selectedStudentId = null;
          renderBoard();
          if (leaderboardOpen) renderLeaderboardModal();
          return state;
        })
        .catch(function onLoadError() {
          isLoading = false;
          renderBoard();
          return state;
        });
    }

    function refreshLeaderboard() {
      allMediaRowsCache = null;
      return loadClassData(currentClass).then(function afterMedia() {
        if (leaderboardOpen && leaderboardScope === 'all') {
          return fetchAllMediaLeaderboard();
        }
        return state;
      });
    }

    function fetchAllMediaLeaderboard() {
      return rpcCall(
        'get_classroom_board_quiz_leaderboard',
        { p_class: currentClass, p_media_slug: null },
        false,
      )
        .then(function onRows(rows) {
          allMediaRowsCache = Array.isArray(rows) ? rows : [];
          if (leaderboardOpen) renderLeaderboardModal();
          return allMediaRowsCache;
        })
        .catch(function () {
          allMediaRowsCache = [];
          if (leaderboardOpen) renderLeaderboardModal();
          return [];
        });
    }

    // ── Reveal, Undo & Reset Handlers ───────────────────────────────────────

    function handleReveal() {
      if (!canRevealAnswers(state)) return;
      var question = typeof config.getQuestion === 'function' ? config.getQuestion() : null;
      var choiceCorrectMap = {};
      var choiceLabelMap = {};
      if (question && Array.isArray(question.choices)) {
        question.choices.forEach(function mapChoice(ch, idx) {
          var key = String(ch.key != null ? ch.key : idx);
          choiceCorrectMap[key] = Boolean(ch.ok);
          choiceLabelMap[key] = ch.label || key;
        });
      }

      var result = gradeRound(state, choiceCorrectMap, {
        id: question && question.id != null ? String(question.id) : null,
        choiceLabelMap: choiceLabelMap,
      });

      if (!result.changed) return;

      state = result.nextState;
      selectedStudentId = null;
      writeLocalStore(mediaSlug, currentClass, state.scoreMap);

      var revealedQid = question && question.id != null ? String(question.id) : null;
      if (revealedQid) {
        completedQuestionIds.add(revealedQid);
        writeLocalCompletedIds(mediaSlug, completedQuestionIds);
        notifyCompletedChange();
      }

      renderBoard();

      if (typeof config.onRoundRevealed === 'function') {
        config.onRoundRevealed(result.summary);
      }

      // Sync to Supabase if teacher session exists
      var rpcEntries = result.entries.map(function toRpcEntry(e) {
        return {
          student_id: e.student_id,
          chosen_label: e.chosen_label,
          is_correct: e.is_correct,
          points_delta: e.points_delta,
        };
      });

      rpcCall(
        'record_classroom_board_quiz_round',
        {
          p_media_slug: mediaSlug,
          p_question_key: question && question.id != null ? String(question.id) : '',
          p_round_id: result.roundId,
          p_entries: rpcEntries,
        },
        true,
      )
        .then(function onSynced(rows) {
          teacherAuthed = true;
          syncNote = 'บันทึกรอบล่าสุดแล้ว';
          if (Array.isArray(rows) && rows.length > 0) {
            var nextMap = cloneScoreMap(state.scoreMap);
            rows.forEach(function applyRow(r) {
              var sid = String(r.student_id || '');
              if (!sid) return;
              var qAns = Number(r.questions_answered) || 0;
              var cor = Number(r.correct_count) || 0;
              nextMap[sid] = {
                total_points: Number(r.total_points) || 0,
                correct_count: cor,
                wrong_count: Number(r.wrong_count) || 0,
                questions_answered: qAns,
                current_streak: Number(r.current_streak) || 0,
                best_streak: Number(r.best_streak) || 0,
                accuracy_pct: computeAccuracy(cor, qAns),
                last_delta: Number(r.last_delta) || 0,
                updated_at: new Date().toISOString(),
              };
            });
            state = Object.assign({}, state, { scoreMap: nextMap });
            writeLocalStore(mediaSlug, currentClass, state.scoreMap);
          }
          allMediaRowsCache = null;
          renderBoard();
        })
        .catch(function onSyncFail(err) {
          if (err && (err.code === 'login_required' || err.status === 401 || err.status === 403)) {
            teacherAuthed = false;
            syncNote = '';
            renderBoard();
          }
        });
    }

    function handleUndo() {
      var result = undoLastRound(state);
      if (!result.changed) return;
      state = result.nextState;
      writeLocalStore(mediaSlug, currentClass, state.scoreMap);

      var undoneQid = result.questionId != null ? String(result.questionId) : null;
      if (undoneQid && completedQuestionIds.has(undoneQid)) {
        completedQuestionIds.delete(undoneQid);
        writeLocalCompletedIds(mediaSlug, completedQuestionIds);
        notifyCompletedChange();
      }

      allMediaRowsCache = null;
      renderBoard();
      if (leaderboardOpen) renderLeaderboardModal();
      if (typeof config.onRoundUndone === 'function') {
        config.onRoundUndone(result);
      }

      if (result.roundId) {
        rpcCall('undo_classroom_board_quiz_round', { p_round_id: result.roundId }, true)
          .then(function () {
            syncNote = 'ย้อนกลับรอบล่าสุดแล้ว';
            renderBoard();
          })
          .catch(function () {
            /* local undo already applied */
          });
      }
    }

    function handleResetScores() {
      var scopeText =
        leaderboardScope === 'session'
          ? 'รอบคาบนี้'
          : leaderboardScope === 'all'
            ? 'รวมทุกสื่อของชั้น ' + currentClass
            : 'เฉพาะสื่อ "' + mediaTitle + '" ของชั้น ' + currentClass;

      if (
        typeof global.confirm === 'function' &&
        !global.confirm('ต้องการรีเซ็ตคะแนนเก็บ (' + scopeText + ') ใช่หรือไม่?')
      ) {
        return;
      }

      if (leaderboardScope === 'session') {
        state = Object.assign({}, state, { sessionScoreMap: {} });
        renderLeaderboardModal();
        return;
      }

      var targetSlug = leaderboardScope === 'all' ? null : mediaSlug;
      state = Object.assign({}, state, {
        scoreMap: {},
        sessionScoreMap: {},
        lastRound: null,
      });
      writeLocalStore(mediaSlug, currentClass, {});
      allMediaRowsCache = null;
      renderBoard();
      renderLeaderboardModal();

      rpcCall(
        'reset_classroom_board_quiz_scores',
        { p_class: currentClass, p_media_slug: targetSlug },
        true,
      )
        .then(function () {
          syncNote = 'รีเซ็ตคะแนนแล้ว';
          renderBoard();
          if (leaderboardOpen) renderLeaderboardModal();
        })
        .catch(function () {
          /* local reset already applied */
        });
    }

    // ── Leaderboard Modal ───────────────────────────────────────────────────

    function getRowsForScope(scope) {
      if (scope === 'all' && Array.isArray(allMediaRowsCache) && allMediaRowsCache.length > 0) {
        return sortLeaderboard(
          allMediaRowsCache.map(function mapAllRow(r) {
            var sid = String(r.student_id || r.id || '');
            return Object.assign({}, r, {
              student_id: sid,
              is_absent: state.absentIds.has(sid),
            });
          }),
        );
      }

      var sourceMap = scope === 'session' ? state.sessionScoreMap : state.scoreMap;
      var rows = state.students.map(function buildRow(stu) {
        var rec = sourceMap[stu.id] || {
          total_points: 0,
          correct_count: 0,
          wrong_count: 0,
          questions_answered: 0,
          current_streak: 0,
          best_streak: 0,
          accuracy_pct: 0,
          last_delta: 0,
        };
        return {
          student_id: stu.id,
          student_code: stu.student_code,
          name: stu.name,
          class_name: stu.class_name || currentClass,
          class_number: stu.class_number,
          photo_url: stu.photo_url,
          total_points: Number(rec.total_points) || 0,
          correct_count: Number(rec.correct_count) || 0,
          wrong_count: Number(rec.wrong_count) || 0,
          questions_answered: Number(rec.questions_answered) || 0,
          current_streak: Number(rec.current_streak) || 0,
          best_streak: Number(rec.best_streak) || 0,
          accuracy_pct: Number(rec.accuracy_pct) || 0,
          last_delta: Number(rec.last_delta) || 0,
          is_absent: state.absentIds.has(stu.id),
        };
      });
      return sortLeaderboard(rows);
    }

    function ensureModal() {
      if (modalBackdrop) return modalBackdrop;
      modalBackdrop = document.createElement('div');
      modalBackdrop.id = 'cbqLeaderboardModal';
      modalBackdrop.className = 'cbq-modal-backdrop';
      modalBackdrop.setAttribute('role', 'dialog');
      modalBackdrop.setAttribute('aria-modal', 'true');
      modalBackdrop.setAttribute('aria-label', 'ลีดเดอร์บอร์ดและคะแนนเก็บ');
      modalBackdrop.hidden = true;
      modalBackdrop.addEventListener('click', function onBackdropClick(e) {
        if (e.target === modalBackdrop) {
          closeLeaderboard();
          return;
        }
        var tabBtn = e.target.closest('[data-cbq-scope]');
        if (tabBtn) {
          leaderboardScope = tabBtn.getAttribute('data-cbq-scope') || 'media';
          if (leaderboardScope === 'all' && !allMediaRowsCache) {
            fetchAllMediaLeaderboard();
          }
          renderLeaderboardModal();
          return;
        }
        if (e.target.closest('#cbqModalProjector')) {
          leaderboardProjector = !leaderboardProjector;
          modalBackdrop.classList.toggle('is-projector', leaderboardProjector);
          renderLeaderboardModal();
          return;
        }
        if (e.target.closest('#cbqModalCsv')) {
          exportCsv();
          return;
        }
        if (e.target.closest('#cbqModalReset')) {
          handleResetScores();
          return;
        }
        if (e.target.closest('#cbqModalClose')) {
          closeLeaderboard();
        }
      });
      document.body.appendChild(modalBackdrop);
      return modalBackdrop;
    }

    function exportCsv() {
      var rows = getRowsForScope(leaderboardScope);
      var csv = buildLeaderboardCsv(rows, { className: currentClass, scope: leaderboardScope });
      if (typeof Blob === 'undefined' || !global.URL || typeof global.URL.createObjectURL !== 'function') {
        return;
      }
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var url = global.URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'classroom-board-' + mediaSlug + '-' + currentClass + '.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function revoke() {
        global.URL.revokeObjectURL(url);
      }, 1000);
    }

    function renderLeaderboardModal() {
      var backdrop = ensureModal();
      if (!leaderboardOpen) {
        backdrop.hidden = true;
        return;
      }
      backdrop.hidden = false;
      backdrop.classList.toggle('is-projector', leaderboardProjector);

      var rows = getRowsForScope(leaderboardScope);
      var attendingCount = getAttendingStudents(state).length;
      var totalStudents = state.students.length;
      var totalAnswered = 0;
      var totalCorrect = 0;
      var maxScore = rows.length > 0 ? rows[0].total_points : 0;

      rows.forEach(function sumStats(r) {
        totalAnswered += Number(r.questions_answered) || 0;
        totalCorrect += Number(r.correct_count) || 0;
      });
      var avgAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

      // Top 3 Podium (Silver #2 left, Gold #1 center, Bronze #3 right)
      var podiumOrder = [
        { rank: 2, medal: '🥈 อันดับ 2', cls: 'is-rank-2', row: rows[1] || null },
        { rank: 1, medal: '👑 อันดับ 1', cls: 'is-rank-1', row: rows[0] || null },
        { rank: 3, medal: '🥉 อันดับ 3', cls: 'is-rank-3', row: rows[2] || null },
      ];

      var podiumHtml = podiumOrder
        .filter(function hasRow(item) {
          return Boolean(item.row);
        })
        .map(function buildPodium(item) {
          var r = item.row;
          var ptsCls = r.total_points > 0 ? ' is-pos' : r.total_points < 0 ? ' is-neg' : '';
          var streakHtml =
            r.best_streak > 0
              ? '<span class="cbq-streak-tag">🔥 สตรีค ' + r.best_streak + '</span>'
              : '';
          return (
            '<div class="cbq-podium-card ' +
            item.cls +
            '">' +
            '<div class="cbq-podium-medal">' +
            item.medal +
            '</div>' +
            renderAvatarHtml(r, 'cbq-avatar-lg', 'cbq-podium-img') +
            '<div class="cbq-podium-name">' +
            escapeHtml(formatShortStudentName(r.name)) +
            '</div>' +
            '<div class="cbq-podium-score' +
            ptsCls +
            '">' +
            formatSigned(r.total_points) +
            ' คะแนน</div>' +
            '<div class="cbq-podium-meta">' +
            '<span>แม่นยำ ' +
            r.accuracy_pct +
            '%</span>' +
            streakHtml +
            '</div>' +
            '</div>'
          );
        })
        .join('');

      var tableRowsHtml = rows
        .map(function buildTr(r, idx) {
          var rank = idx + 1;
          var rankCls = rank === 1 ? ' is-top1' : rank === 2 ? ' is-top2' : rank === 3 ? ' is-top3' : '';
          var rankLabel = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank);
          var netCls = r.total_points > 0 ? ' is-pos' : r.total_points < 0 ? ' is-neg' : '';
          var deltaHtml =
            r.last_delta > 0
              ? '<span class="cbq-delta-pill is-plus">+1</span>'
              : r.last_delta < 0
                ? '<span class="cbq-delta-pill is-minus">-1</span>'
                : '—';
          var streakHtml =
            r.current_streak > 0
              ? '<span class="cbq-streak-tag">🔥 ' + r.current_streak + '</span>'
              : r.best_streak > 0
                ? 'สูงสุด ' + r.best_streak
                : '—';
          var absentTag = r.is_absent ? '<span class="cbq-absent-tag">ขาดวันนี้</span>' : '';

          return (
            '<tr>' +
            '<td><span class="cbq-rank-badge' +
            rankCls +
            '">' +
            rankLabel +
            '</span></td>' +
            '<td><div class="cbq-student-cell">' +
            renderAvatarHtml(r, 'cbq-avatar-sm', 'cbq-table-img') +
            '<span class="cbq-student-fullname">' +
            escapeHtml(r.name) +
            absentTag +
            '</span>' +
            '</div></td>' +
            '<td class="cbq-acc-cell">' +
            '<div><strong>' +
            r.accuracy_pct +
            '%</strong></div>' +
            '<div class="cbq-acc-bar"><div class="cbq-acc-fill" style="width:' +
            Math.max(0, Math.min(100, r.accuracy_pct)) +
            '%"></div></div>' +
            '</td>' +
            '<td>✅ ' +
            r.correct_count +
            ' / ❌ ' +
            r.wrong_count +
            '</td>' +
            '<td>' +
            deltaHtml +
            '</td>' +
            '<td>' +
            streakHtml +
            '</td>' +
            '<td><span class="cbq-net-pill' +
            netCls +
            '">' +
            formatSigned(r.total_points) +
            '</span></td>' +
            '</tr>'
          );
        })
        .join('');

      backdrop.innerHTML =
        '<div class="cbq-modal">' +
          '<div class="cbq-modal-head">' +
            '<div class="cbq-modal-title-wrap">' +
              '<h3 class="cbq-modal-title">🏆 ลีดเดอร์บอร์ดคะแนนเก็บ · ชั้น ' +
                escapeHtml(currentClass) +
              '</h3>' +
              '<div class="cbq-modal-sub">' +
                escapeHtml(mediaTitle) +
                ' · ตอบถูก +1 / ตอบผิด -1 (คะแนนสะสมติดลบได้)</div>' +
            '</div>' +
            '<div class="cbq-modal-toolbar">' +
              '<button type="button" id="cbqModalProjector" class="cbq-btn cbq-btn-navy">' +
                (leaderboardProjector ? '🖥️ ออกจากเต็มจอ' : '📺 โหมดฉายเต็มจอ') +
              '</button>' +
              '<button type="button" id="cbqModalCsv" class="cbq-btn">📥 ส่งออก CSV</button>' +
              '<button type="button" id="cbqModalReset" class="cbq-btn cbq-btn-rose">🔄 รีเซ็ตคะแนน</button>' +
              '<button type="button" id="cbqModalClose" class="cbq-btn">✖️ ปิด</button>' +
            '</div>' +
          '</div>' +
          '<div class="cbq-tabs" role="tablist">' +
            '<button type="button" role="tab" class="cbq-tab' +
              (leaderboardScope === 'session' ? ' is-active' : '') +
            '" data-cbq-scope="session">รอบคาบนี้</button>' +
            '<button type="button" role="tab" class="cbq-tab' +
              (leaderboardScope === 'media' ? ' is-active' : '') +
            '" data-cbq-scope="media">เฉพาะสื่อนี้</button>' +
            '<button type="button" role="tab" class="cbq-tab' +
              (leaderboardScope === 'all' ? ' is-active' : '') +
            '" data-cbq-scope="all">รวมทุกสื่อ</button>' +
          '</div>' +
          '<div class="cbq-kpi-grid">' +
            '<div class="cbq-kpi-card"><span class="cbq-kpi-label">มาเรียนวันนี้</span><span class="cbq-kpi-value">' +
              attendingCount +
              '/' +
              totalStudents +
              ' คน</span></div>' +
            '<div class="cbq-kpi-card"><span class="cbq-kpi-label">ข้อที่ตอบรวม</span><span class="cbq-kpi-value">' +
              totalAnswered +
              '</span></div>' +
            '<div class="cbq-kpi-card"><span class="cbq-kpi-label">แม่นยำเฉลี่ย</span><span class="cbq-kpi-value">' +
              avgAccuracy +
              '%</span></div>' +
            '<div class="cbq-kpi-card"><span class="cbq-kpi-label">คะแนนสูงสุด</span><span class="cbq-kpi-value">' +
              formatSigned(maxScore) +
              '</span></div>' +
          '</div>' +
          (podiumHtml ? '<div class="cbq-podium">' + podiumHtml + '</div>' : '') +
          '<div class="cbq-table-wrap">' +
            '<table class="cbq-table">' +
              '<thead><tr>' +
                '<th>อันดับ</th>' +
                '<th>นักเรียน</th>' +
                '<th>ความแม่นยำ</th>' +
                '<th>ถูก / ผิด</th>' +
                '<th>ล่าสุด</th>' +
                '<th>สตรีค</th>' +
                '<th>คะแนนสุทธิ</th>' +
              '</tr></thead>' +
              '<tbody>' +
                (tableRowsHtml ||
                  '<tr><td colspan="7" style="text-align:center;padding:18px;">ยังไม่มีข้อมูลนักเรียน</td></tr>') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      attachAvatarFallbacks(backdrop);
    }

    function openLeaderboard() {
      leaderboardOpen = true;
      renderLeaderboardModal();
      if (leaderboardScope === 'all' && !allMediaRowsCache) {
        fetchAllMediaLeaderboard();
      }
    }

    function closeLeaderboard() {
      leaderboardOpen = false;
      leaderboardProjector = false;
      if (modalBackdrop) {
        modalBackdrop.hidden = true;
        modalBackdrop.classList.remove('is-projector');
      }
    }

    // ── Event Handlers (Delegated on rootEl & choicesEl) ────────────────────

    function onRootChange(e) {
      if (e.target && e.target.id === 'cbqClassSelect') {
        var nextClass = e.target.value;
        if (nextClass && nextClass !== currentClass) {
          attendanceOpen = false;
          allMediaRowsCache = null;
          loadClassData(nextClass);
        }
      }
    }

    function onRootClick(e) {
      if (!enabled) return;

      if (e.target.closest('#cbqBtnAttendance')) {
        attendanceOpen = !attendanceOpen;
        renderBoard();
        return;
      }
      if (e.target.closest('#cbqBtnAttClose')) {
        attendanceOpen = false;
        renderBoard();
        return;
      }
      if (e.target.closest('#cbqBtnAttAll')) {
        state = Object.assign({}, state, { absentIds: new Set() });
        renderBoard();
        return;
      }
      if (e.target.closest('#cbqBtnAttNone')) {
        var allIds = new Set(
          state.students.map(function getId(s) {
            return s.id;
          }),
        );
        state = Object.assign({}, state, { absentIds: allIds, placements: {} });
        selectedStudentId = null;
        renderBoard();
        return;
      }

      var attBtn = e.target.closest('[data-cbq-att-id]');
      if (attBtn) {
        var attId = attBtn.getAttribute('data-cbq-att-id');
        state = toggleStudentAttendance(state, attId);
        if (selectedStudentId === attId && state.absentIds.has(attId)) {
          selectedStudentId = null;
        }
        renderBoard();
        return;
      }

      if (e.target.closest('#cbqBtnReveal')) {
        handleReveal();
        return;
      }
      if (e.target.closest('#cbqBtnClear')) {
        if (!state.graded) {
          state = resetQuestionPlacements(state);
          selectedStudentId = null;
          renderBoard();
        }
        return;
      }
      if (e.target.closest('#cbqBtnUndo')) {
        handleUndo();
        return;
      }
      var bulkBtn = e.target.closest('[data-cbq-bulk-choice]');
      if (bulkBtn && !state.graded) {
        var bulkKey = bulkBtn.getAttribute('data-cbq-bulk-choice');
        if (bulkKey != null && bulkKey !== '') {
          state = assignAllAttendingToChoice(state, bulkKey);
          selectedStudentId = null;
          renderBoard();
        }
        return;
      }
      var restoreAbsentBtn = e.target.closest('[data-cbq-restore-absent-id]');
      if (restoreAbsentBtn) {
        var restoreId = restoreAbsentBtn.getAttribute('data-cbq-restore-absent-id');
        state = setStudentAbsent(state, restoreId, false);
        renderBoard();
        return;
      }

      if (e.target.closest('#cbqBtnLeaderboard') || e.target.closest('#cbqBtnLeaderboardTop')) {
        openLeaderboard();
        return;
      }

      var absentZoneClick = e.target.closest('#cbqAbsentZone');
      if (
        absentZoneClick &&
        selectedStudentId &&
        !state.graded &&
        !e.target.closest('[data-cbq-student-id]')
      ) {
        state = setStudentAbsent(state, selectedStudentId, true);
        selectedStudentId = null;
        renderBoard();
        return;
      }

      var chip = e.target.closest('#cbqDock [data-cbq-student-id]');
      if (chip && !state.graded) {
        var sid = chip.getAttribute('data-cbq-student-id');
        selectedStudentId = selectedStudentId === sid ? null : sid;
        renderBoard();
      }
    }

    function onRootKeydown(e) {
      if (!enabled || state.graded) return;
      var chip = e.target.closest('[data-cbq-student-id]');
      if (!chip) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var sid = chip.getAttribute('data-cbq-student-id');
        selectedStudentId = selectedStudentId === sid ? null : sid;
        renderBoard();
      }
    }

    function onChoicesClick(e) {
      if (!enabled) return;
      var removeBtn = e.target.closest('[data-cbq-remove-id]');
      if (removeBtn && !state.graded) {
        e.stopPropagation();
        var rid = removeBtn.getAttribute('data-cbq-remove-id');
        state = unassignStudent(state, rid);
        renderBoard();
        return;
      }
      var placedChip = e.target.closest('.cbq-choice-tray [data-cbq-student-id]');
      if (placedChip && !state.graded) {
        if (selectedStudentId) {
          return;
        }
        e.stopPropagation();
        var pid = placedChip.getAttribute('data-cbq-student-id');
        state = unassignStudent(state, pid);
        renderBoard();
      }
    }

    // HTML5 Drag & Drop
    function onDragStart(e) {
      if (!enabled || state.graded) return;
      var chip = e.target.closest('[data-cbq-student-id]');
      if (!chip) return;
      var sid = chip.getAttribute('data-cbq-student-id');
      if (!sid) return;
      draggingStudentId = sid;
      chip.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', sid);
      }
      syncDropReadyVisuals();
    }

    function onDragEnd(e) {
      var chip = e.target && e.target.closest ? e.target.closest('[data-cbq-student-id]') : null;
      if (chip) chip.classList.remove('is-dragging');
      draggingStudentId = null;
      var overs = document.querySelectorAll('.cbq-drop-over');
      for (var i = 0; i < overs.length; i += 1) {
        overs[i].classList.remove('cbq-drop-over');
      }
      syncDropReadyVisuals();
    }

    function onChoicesDragOver(e) {
      if (!enabled || state.graded) return;
      var zone = e.target.closest('[data-cbq-drop-choice]');
      if (!zone) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      zone.classList.add('cbq-drop-over');
    }

    function onChoicesDragLeave(e) {
      var zone = e.target.closest('[data-cbq-drop-choice]');
      if (!zone) return;
      if (!zone.contains(e.relatedTarget)) {
        zone.classList.remove('cbq-drop-over');
      }
    }

    function onChoicesDrop(e) {
      if (!enabled || state.graded) return;
      var zone = e.target.closest('[data-cbq-drop-choice]');
      if (!zone) return;
      e.preventDefault();
      zone.classList.remove('cbq-drop-over');
      var sid = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || draggingStudentId;
      draggingStudentId = null;
      if (!sid) return;
      if (state.absentIds.has(sid)) {
        state = setStudentAbsent(state, sid, false);
      }
      var choiceKey = zone.getAttribute('data-cbq-drop-choice');
      state = assignStudentToChoice(state, sid, choiceKey);
      selectedStudentId = null;
      renderBoard();
    }

    function onDockDragOver(e) {
      if (!enabled || state.graded) return;
      var targetZone = e.target.closest('#cbqDockShell, #cbqAbsentZone');
      if (!targetZone) return;
      e.preventDefault();
      targetZone.classList.add('cbq-drop-over');
    }

    function onDockDragLeave(e) {
      var targetZone = e.target.closest('#cbqDockShell, #cbqAbsentZone');
      if (!targetZone) return;
      if (!targetZone.contains(e.relatedTarget)) {
        targetZone.classList.remove('cbq-drop-over');
      }
    }

    function onDockDrop(e) {
      if (!enabled || state.graded) return;
      var targetZone = e.target.closest('#cbqDockShell, #cbqAbsentZone');
      if (!targetZone) return;
      e.preventDefault();
      targetZone.classList.remove('cbq-drop-over');
      var sid = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || draggingStudentId;
      draggingStudentId = null;
      if (!sid) return;
      if (targetZone.id === 'cbqAbsentZone') {
        state = setStudentAbsent(state, sid, true);
        if (selectedStudentId === sid) selectedStudentId = null;
        renderBoard();
        return;
      }
      if (state.absentIds.has(sid)) {
        state = setStudentAbsent(state, sid, false);
      }
      state = unassignStudent(state, sid);
      renderBoard();
    }

    // Touch / Pen Pointer Drag
    function cleanupPointerDrag() {
      if (!pointerDrag) return;
      if (pointerDrag.ghost) pointerDrag.ghost.remove();
      if (pointerDrag.overEl) pointerDrag.overEl.classList.remove('cbq-drop-over');
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      pointerDrag = null;
      draggingStudentId = null;
      syncDropReadyVisuals();
    }

    function onPointerDown(e) {
      if (!enabled || state.graded) return;
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      var chip = e.target.closest('[data-cbq-student-id]');
      if (
        !chip ||
        e.target.closest('[data-cbq-remove-id]') ||
        e.target.closest('[data-cbq-restore-absent-id]')
      ) {
        return;
      }
      var sid = chip.getAttribute('data-cbq-student-id');
      if (!sid) return;

      pointerDrag = {
        studentId: sid,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        ghost: null,
        overEl: null,
      };
      document.addEventListener('pointermove', onPointerMove, { passive: false });
      document.addEventListener('pointerup', onPointerUp);
      document.addEventListener('pointercancel', onPointerUp);
    }

    function onPointerMove(e) {
      if (!pointerDrag) return;
      var dx = e.clientX - pointerDrag.startX;
      var dy = e.clientY - pointerDrag.startY;
      if (!pointerDrag.active) {
        if (Math.hypot(dx, dy) < 8) return;
        pointerDrag.active = true;
        draggingStudentId = pointerDrag.studentId;
        var stu = getStudentById(pointerDrag.studentId);
        if (stu) {
          var ghost = document.createElement('div');
          ghost.className = 'cbq-chip cbq-drag-ghost';
          ghost.innerHTML =
            renderAvatarHtml(stu, 'cbq-avatar-sm', 'cbq-ghost-img') +
            '<span class="cbq-chip-name">' +
            escapeHtml(formatShortStudentName(stu.name)) +
            '</span>';
          document.body.appendChild(ghost);
          attachAvatarFallbacks(ghost);
          pointerDrag.ghost = ghost;
        }
        syncDropReadyVisuals();
      }
      e.preventDefault();
      if (pointerDrag.ghost) {
        pointerDrag.ghost.style.left = e.clientX + 'px';
        pointerDrag.ghost.style.top = e.clientY + 'px';
      }
      var target = document.elementFromPoint(e.clientX, e.clientY);
      var zone =
        target && target.closest
          ? target.closest('[data-cbq-drop-choice], #cbqDockShell, #cbqAbsentZone')
          : null;
      if (pointerDrag.overEl && pointerDrag.overEl !== zone) {
        pointerDrag.overEl.classList.remove('cbq-drop-over');
      }
      pointerDrag.overEl = zone;
      if (zone) zone.classList.add('cbq-drop-over');
    }

    function onPointerUp(e) {
      if (!pointerDrag) return;
      var wasActive = pointerDrag.active;
      var sid = pointerDrag.studentId;
      cleanupPointerDrag();
      if (!wasActive) return;

      var target = document.elementFromPoint(e.clientX, e.clientY);
      var choiceZone = target && target.closest ? target.closest('[data-cbq-drop-choice]') : null;
      if (choiceZone) {
        if (state.absentIds.has(sid)) {
          state = setStudentAbsent(state, sid, false);
        }
        var key = choiceZone.getAttribute('data-cbq-drop-choice');
        state = assignStudentToChoice(state, sid, key);
        selectedStudentId = null;
        renderBoard();
        return;
      }
      var absentZone = target && target.closest ? target.closest('#cbqAbsentZone') : null;
      if (absentZone) {
        state = setStudentAbsent(state, sid, true);
        if (selectedStudentId === sid) selectedStudentId = null;
        renderBoard();
        return;
      }
      var dockZone = target && target.closest ? target.closest('#cbqDockShell') : null;
      if (dockZone) {
        if (state.absentIds.has(sid)) {
          state = setStudentAbsent(state, sid, false);
        }
        state = unassignStudent(state, sid);
        renderBoard();
      }
    }

    function onDocumentKeydown(e) {
      if (e.key === 'Escape') {
        if (leaderboardOpen) {
          closeLeaderboard();
        } else if (attendanceOpen) {
          attendanceOpen = false;
          renderBoard();
        } else if (selectedStudentId) {
          selectedStudentId = null;
          renderBoard();
        }
      }
    }

    // Bind listeners
    rootEl.addEventListener('change', onRootChange);
    rootEl.addEventListener('click', onRootClick);
    rootEl.addEventListener('keydown', onRootKeydown);
    rootEl.addEventListener('dragstart', onDragStart);
    rootEl.addEventListener('dragend', onDragEnd);
    rootEl.addEventListener('dragover', onDockDragOver);
    rootEl.addEventListener('dragleave', onDockDragLeave);
    rootEl.addEventListener('drop', onDockDrop);
    rootEl.addEventListener('pointerdown', onPointerDown);

    choicesEl.addEventListener('click', onChoicesClick);
    choicesEl.addEventListener('dragstart', onDragStart);
    choicesEl.addEventListener('dragend', onDragEnd);
    choicesEl.addEventListener('dragover', onChoicesDragOver);
    choicesEl.addEventListener('dragleave', onChoicesDragLeave);
    choicesEl.addEventListener('drop', onChoicesDrop);
    choicesEl.addEventListener('pointerdown', onPointerDown);

    document.addEventListener('keydown', onDocumentKeydown);

    // ── Public Controller ───────────────────────────────────────────────────

    var controller = {
      setEnabled: function setEnabled(nextEnabled) {
        enabled = Boolean(nextEnabled);
        if (!enabled) {
          attendanceOpen = false;
          selectedStudentId = null;
          closeLeaderboard();
          renderBoard();
          return;
        }
        if (loadedForClass !== currentClass || state.students.length === 0) {
          loadClassData(currentClass);
        } else {
          renderBoard();
        }
      },

      onQuestionChanged: function onQuestionChanged() {
        state = resetQuestionPlacements(state);
        selectedStudentId = null;
        if (enabled) {
          renderBoard();
        } else {
          renderChoiceTrays();
        }
      },

      handleChoiceClick: function handleChoiceClick(choiceKey) {
        if (!enabled || state.graded) return false;
        if (!selectedStudentId) return false;
        state = assignStudentToChoice(state, selectedStudentId, String(choiceKey));
        selectedStudentId = null;
        renderBoard();
        return true;
      },

      assignAllToChoice: function assignAllToChoice(choiceKey) {
        if (!enabled || state.graded) return false;
        if (choiceKey == null || choiceKey === '') return false;
        if (getAttendingStudents(state).length === 0) return false;
        state = assignAllAttendingToChoice(state, String(choiceKey));
        selectedStudentId = null;
        renderBoard();
        return true;
      },

      isQuestionCompleted: function isQuestionCompleted(questionId) {
        if (questionId == null || questionId === '') return false;
        return completedQuestionIds.has(String(questionId));
      },

      getCompletedIds: function getCompletedIds() {
        return Array.from(completedQuestionIds);
      },

      clearCompletedQuestions: function clearCompletedQuestions() {
        completedQuestionIds = new Set();
        writeLocalCompletedIds(mediaSlug, completedQuestionIds);
        notifyCompletedChange();
        if (enabled) renderBoard();
      },

      refreshLeaderboard: refreshLeaderboard,

      getState: function getState() {
        var attending = getAttendingStudents(state);
        var placedCount = 0;
        attending.forEach(function countPlaced(s) {
          if (state.placements[s.id]) placedCount += 1;
        });
        return {
          enabled: enabled,
          className: currentClass,
          mediaSlug: mediaSlug,
          totalStudents: state.students.length,
          attendingCount: attending.length,
          absentIds: Array.from(state.absentIds),
          placedCount: placedCount,
          completedCount: completedQuestionIds.size,
          placements: Object.assign({}, state.placements),
          graded: state.graded,
          canReveal: canRevealAnswers(state),
          teacherAuthed: teacherAuthed,
          leaderboardOpen: leaderboardOpen,
          scoreMap: cloneScoreMap(state.scoreMap),
          sessionScoreMap: cloneScoreMap(state.sessionScoreMap),
        };
      },

      destroy: function destroy() {
        cleanupPointerDrag();
        closeLeaderboard();
        if (modalBackdrop) {
          modalBackdrop.remove();
          modalBackdrop = null;
        }
        rootEl.removeEventListener('change', onRootChange);
        rootEl.removeEventListener('click', onRootClick);
        rootEl.removeEventListener('keydown', onRootKeydown);
        rootEl.removeEventListener('dragstart', onDragStart);
        rootEl.removeEventListener('dragend', onDragEnd);
        rootEl.removeEventListener('dragover', onDockDragOver);
        rootEl.removeEventListener('dragleave', onDockDragLeave);
        rootEl.removeEventListener('drop', onDockDrop);
        rootEl.removeEventListener('pointerdown', onPointerDown);

        choicesEl.removeEventListener('click', onChoicesClick);
        choicesEl.removeEventListener('dragstart', onDragStart);
        choicesEl.removeEventListener('dragend', onDragEnd);
        choicesEl.removeEventListener('dragover', onChoicesDragOver);
        choicesEl.removeEventListener('dragleave', onChoicesDragLeave);
        choicesEl.removeEventListener('drop', onChoicesDrop);
        choicesEl.removeEventListener('pointerdown', onPointerDown);

        document.removeEventListener('keydown', onDocumentKeydown);
        rootEl.innerHTML = '';
        enabled = false;
        renderChoiceTrays();
      },
    };

    return controller;
  }

  global.KampaiClassroomBoardQuiz = {
    mount: mount,
    _core: {
      formatShortStudentName: formatShortStudentName,
      getStudentInitials: getStudentInitials,
      createBoardState: createBoardState,
      toggleStudentAttendance: toggleStudentAttendance,
      setStudentAbsent: setStudentAbsent,
      getAttendingStudents: getAttendingStudents,
      assignStudentToChoice: assignStudentToChoice,
      unassignStudent: unassignStudent,
      assignAllAttendingToChoice: assignAllAttendingToChoice,
      filterAvailableQuestions: filterAvailableQuestions,
      canRevealAnswers: canRevealAnswers,
      gradeRound: gradeRound,
      undoLastRound: undoLastRound,
      resetQuestionPlacements: resetQuestionPlacements,
      sortLeaderboard: sortLeaderboard,
      buildLeaderboardCsv: buildLeaderboardCsv,
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
