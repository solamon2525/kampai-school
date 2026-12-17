/**
 * KampaiWorksheetSets — shared engine for saving/loading printable worksheet sets.
 * Uses the same publishable key + portal localStorage session as worksheet-runtime.js.
 * Do not duplicate SUPABASE_URL/key inside individual worksheet HTML files.
 */
(function createWorksheetSets() {
  const VERSION = '1.176.0';
  const SUPABASE_URL = 'https://lkpqssbqxxpasidfqhpb.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrcHFzc2JxeHhwYXNpZGZxaHBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2NjUyMjgsImV4cCI6MjA5MTI0MTIyOH0.X7YsSlrgYl9ifLWvgyZI04PtebK572pacadfNlmNO-A';
  const AUTH_STORAGE_KEY = 'sb-lkpqssbqxxpasidfqhpb-auth-token';
  const LOGIN_PATH = '/admin';
  const EXPIRY_SKEW_SEC = 60;
  const TITLE_CONTROL_IDS = ['selTopic', 'selPageCount', 'selGrade', 'selCount', 'selStyle'];

  function cleanOptionLabel(text) {
    return String(text || '')
      .replace(/^หัวข้อ:\s*/u, '')
      .replace(/^ทักษะ:\s*/u, '')
      .replace(/^รูปแบบใบงาน:\s*/u, '')
      .replace(/^สร้าง\s*/u, '')
      .replace(/^ระดับชั้น:\s*/u, '')
      .replace(/\s*หน้า$/u, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function selectedOptionLabel(selectId) {
    const el = document.getElementById(selectId);
    if (!el || el.tagName !== 'SELECT') return '';
    const opt = el.options[el.selectedIndex];
    return cleanOptionLabel(opt ? opt.textContent : '');
  }

  function defaultTitlePrefix(opts) {
    const options = opts || {};
    if (options.titlePrefix) return String(options.titlePrefix).trim();
    const h1 = document.querySelector('.toolbar h1');
    if (h1) {
      const raw = String(h1.textContent || '').replace(/\s+/g, ' ').trim();
      const stripped = raw
        .replace(/^[^\p{L}\p{N}]+/u, '')
        .replace(/^ใบงาน\s*/u, '')
        .trim();
      return stripped || raw || 'ชุดใบงาน';
    }
    return 'ชุดใบงาน';
  }

  function readTopicKey() {
    const topicEl = document.getElementById('selTopic');
    if (topicEl) return String(topicEl.value || 'all');
    const gradeEl = document.getElementById('selGrade');
    if (gradeEl) return String(gradeEl.value || 'default');
    return 'default';
  }

  function readPageCount() {
    return Math.max(1, Number(document.getElementById('selPageCount')?.value || 1) || 1);
  }

  function readQuestionCount() {
    const el = document.getElementById('selCount');
    if (!el) return null;
    const n = Number(el.value);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function topicLabelFromDom(opts) {
    const options = opts || {};
    const topic = document.getElementById('selTopic')?.value || '';
    const map = options.topicLabels || {};
    if (topic && map[topic]) return map[topic];
    const fromTopic = selectedOptionLabel('selTopic');
    if (fromTopic) return fromTopic;
    const fromGrade = selectedOptionLabel('selGrade');
    if (fromGrade) return fromGrade;
    return 'รวม';
  }

  /**
   * ชื่อชุดอัตโนมัติร่วมทุกใบงาน: "{prefix} - {หัวข้อ} · {M} ข้อ · {N} หน้า · ชุด {k}"
   * opts.titlePrefix / opts.topicLabels ปรับได้รายใบงาน
   */
  function buildDefaultSetTitle(ctx, opts) {
    const topicKey = readTopicKey();
    const pages = readPageCount();
    const qCount = readQuestionCount();
    const labelText = topicLabelFromDom(opts);
    const prefix = defaultTitlePrefix(opts);
    const rows = ctx?.rows || [];
    let maxN = 0;
    let count = 0;
    rows.forEach((row) => {
      const cfg = row?.config || {};
      const rowTopic = cfg.topic != null && String(cfg.topic) !== ''
        ? String(cfg.topic)
        : String(cfg.grade ?? 'default');
      if (rowTopic !== String(topicKey)) return;
      if (Number(cfg.pageCount || 0) !== pages) return;
      if (qCount != null && Number(cfg.count || 0) !== qCount) return;
      count += 1;
      const match = String(row.title || '').match(/ชุด\s*(\d+)/);
      if (match) maxN = Math.max(maxN, Number(match[1]) || 0);
    });
    const n = Math.max(maxN, count) + 1;
    const countPart = qCount != null ? (' · ' + qCount + ' ข้อ') : '';
    return prefix + ' - ' + labelText + countPart + ' · ' + pages + ' หน้า · ชุด ' + n;
  }

  function mulberry32(seed) {
    let t = (Number(seed) >>> 0) || 1;
    return function next() {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createRng(seed) {
    const next = mulberry32(seed);
    return {
      random: next,
      randomInt(a, b) {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        return lo + Math.floor(next() * (hi - lo + 1));
      },
    };
  }

  function newSeed() {
    return (Date.now() ^ (Math.floor(Math.random() * 0x7fffffff))) >>> 0;
  }

  function getConfigFromUrl(search) {
    const params = new URLSearchParams(search || window.location.search);
    const setId = params.get('set') || '';
    const seedRaw = params.get('seed');
    const seed = seedRaw != null && seedRaw !== '' && Number.isFinite(Number(seedRaw))
      ? Number(seedRaw)
      : null;
    const out = { setId, seed };
    params.forEach((value, key) => {
      if (key === 'set' || key === 'seed') return;
      out[key] = value;
    });
    return out;
  }

  function writeUrl(options) {
    const opts = options || {};
    const url = new URL(window.location.href);
    if (opts.setId) url.searchParams.set('set', opts.setId);
    else if (opts.clearSet) url.searchParams.delete('set');
    if (opts.seed != null && opts.seed !== '') url.searchParams.set('seed', String(opts.seed));
    else if (opts.clearSeed) url.searchParams.delete('seed');
    const next = url.pathname + url.search + url.hash;
    if (opts.replace !== false) window.history.replaceState({}, '', next);
    else window.history.pushState({}, '', next);
    return next;
  }

  function readAuthBlob() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function sessionFromBlob(blob) {
    if (!blob) return null;
    const session = blob.currentSession || blob;
    const accessToken = session?.access_token;
    const user = session?.user;
    if (!accessToken || !user?.id) return null;
    return {
      accessToken,
      refreshToken: session.refresh_token || '',
      expiresAt: Number(session.expires_at || blob.expiresAt || 0) || 0,
      userId: user.id,
      user,
      raw: session,
      blob,
    };
  }

  function readStoredSession() {
    return sessionFromBlob(readAuthBlob());
  }

  function writeStoredSession(tokenPayload) {
    if (!tokenPayload?.access_token || !tokenPayload?.user) return null;
    const expiresAt = Number(tokenPayload.expires_at)
      || (Math.floor(Date.now() / 1000) + Number(tokenPayload.expires_in || 3600));
    const nextSession = {
      access_token: tokenPayload.access_token,
      refresh_token: tokenPayload.refresh_token || '',
      expires_in: tokenPayload.expires_in,
      expires_at: expiresAt,
      token_type: tokenPayload.token_type || 'bearer',
      user: tokenPayload.user,
    };
    const prev = readAuthBlob();
    let nextBlob;
    if (prev && prev.currentSession) {
      nextBlob = { ...prev, currentSession: nextSession, expiresAt };
    } else {
      nextBlob = nextSession;
    }
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextBlob));
    } catch {
      /* ignore quota */
    }
    return sessionFromBlob(nextBlob);
  }

  function isSessionExpired(session) {
    if (!session?.accessToken) return true;
    if (!session.expiresAt) return false;
    return session.expiresAt <= Math.floor(Date.now() / 1000) + EXPIRY_SKEW_SEC;
  }

  function isJwtExpiredError(error) {
    const msg = String(error?.message || error?.data?.message || error || '').toLowerCase();
    const code = String(error?.data?.code || error?.code || '').toLowerCase();
    return msg.includes('jwt expired')
      || msg.includes('invalid jwt')
      || code === 'pgrst301'
      || error?.status === 401;
  }

  let refreshPromise = null;

  async function refreshSession() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      const current = readStoredSession();
      if (!current?.refreshToken) return null;
      const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: current.refreshToken }),
      });
      const text = await response.text();
      let data = null;
      if (text) {
        try { data = JSON.parse(text); } catch { data = null; }
      }
      if (!response.ok || !data?.access_token) {
        return null;
      }
      return writeStoredSession(data);
    })().finally(() => {
      refreshPromise = null;
    });
    return refreshPromise;
  }

  async function getValidSession(forceRefresh) {
    let session = readStoredSession();
    if (!session) return null;
    if (forceRefresh || isSessionExpired(session)) {
      const refreshed = await refreshSession();
      if (refreshed) return refreshed;
      if (isSessionExpired(session)) return null;
    }
    return session;
  }

  function headers(accessToken) {
    const token = accessToken || SUPABASE_PUBLISHABLE_KEY;
    return {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    };
  }

  async function rest(path, options) {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, options);
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = text; }
    }
    if (!response.ok) {
      const message = (data && data.message) || (data && data.error_description) || response.statusText || 'request failed';
      const err = new Error(message);
      err.status = response.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function restWithAuth(path, options, accessToken) {
    try {
      return await rest(path, {
        ...(options || {}),
        headers: headers(accessToken),
      });
    } catch (error) {
      if (!isJwtExpiredError(error)) throw error;
      const refreshed = await refreshSession();
      if (!refreshed?.accessToken) {
        const err = new Error('login_required');
        err.code = 'login_required';
        err.cause = error;
        throw err;
      }
      return rest(path, {
        ...(options || {}),
        headers: headers(refreshed.accessToken),
      });
    }
  }

  async function getSessionStaff() {
    const session = await getValidSession(false);
    if (!session) return null;
    try {
      const rows = await restWithAuth(
        `user_roles?select=staff_id,role&user_id=eq.${encodeURIComponent(session.userId)}&staff_id=not.is.null&limit=1`,
        { method: 'GET' },
        session.accessToken,
      );
      const staffId = Array.isArray(rows) && rows[0]?.staff_id ? rows[0].staff_id : null;
      const latest = readStoredSession() || session;
      if (!staffId) return { userId: latest.userId, staffId: null, accessToken: latest.accessToken };
      return { userId: latest.userId, staffId, accessToken: latest.accessToken };
    } catch (error) {
      if (error.code === 'login_required' || isJwtExpiredError(error)) return null;
      throw error;
    }
  }

  async function listMine(worksheetKey) {
    const session = await getSessionStaff();
    if (!session?.staffId) return [];
    let path = `worksheet_sets?select=id,title,worksheet_key,seed,config,access,created_at,updated_at&owner_staff_id=eq.${encodeURIComponent(session.staffId)}&order=created_at.desc`;
    if (worksheetKey) path += `&worksheet_key=eq.${encodeURIComponent(worksheetKey)}`;
    const rows = await restWithAuth(path, { method: 'GET' }, session.accessToken);
    return Array.isArray(rows) ? rows : [];
  }

  async function load(setId) {
    if (!setId) return null;
    const session = await getValidSession(false);
    const rows = await restWithAuth(
      `worksheet_sets?select=id,owner_staff_id,worksheet_key,title,seed,config,access,created_at,updated_at&id=eq.${encodeURIComponent(setId)}&limit=1`,
      { method: 'GET' },
      session?.accessToken,
    );
    const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
    const numEl = document.getElementById('selNumbering');
    if (numEl && row?.config?.numbering != null) numEl.value = String(row.config.numbering);
    return row;
  }

  async function save(payload) {
    const session = await getSessionStaff();
    if (!session?.staffId) {
      const err = new Error('login_required');
      err.code = 'login_required';
      throw err;
    }
    const body = {
      owner_staff_id: session.staffId,
      worksheet_key: payload.worksheetKey,
      title: payload.title || 'ชุดใบงาน',
      seed: Number(payload.seed),
      config: payload.config || {},
      access: payload.access === 'private' ? 'private' : 'link',
      updated_at: new Date().toISOString(),
    };
    if (payload.id) {
      const rows = await restWithAuth(
        `worksheet_sets?id=eq.${encodeURIComponent(payload.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(body),
        },
        session.accessToken,
      );
      return Array.isArray(rows) ? rows[0] : rows;
    }
    const rows = await restWithAuth('worksheet_sets', {
      method: 'POST',
      body: JSON.stringify(body),
    }, session.accessToken);
    return Array.isArray(rows) ? rows[0] : rows;
  }

  async function remove(id) {
    const session = await getSessionStaff();
    if (!session?.staffId) {
      const err = new Error('login_required');
      err.code = 'login_required';
      throw err;
    }
    await restWithAuth(
      `worksheet_sets?id=eq.${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      session.accessToken,
    );
    return true;
  }

  function loginHintMessage() {
    return 'เซสชันหมดอายุ — เข้าพอร์ทัลครูใหม่ที่ /admin แล้วกลับมาบันทึก';
  }

  function ensureSetToolbarStyles() {
    if (document.getElementById('kampai-worksheet-sets-style')) return;
    const style = document.createElement('style');
    style.id = 'kampai-worksheet-sets-style';
    style.textContent = [
      '.kampai-set-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
      '.kampai-set-bar .t-select,.kampai-set-bar .t-input{font:700 .82rem Sarabun,sans-serif;padding:6px 8px;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;max-width:11rem}',
      '.kampai-set-bar .t-select option,.kampai-set-bar select option,select.t-select option{background-color:#ffffff!important;color:#0f172a!important;font-family:Sarabun,sans-serif;font-weight:600;padding:4px 8px}',
      '.kampai-set-bar .t-input{min-width:14rem;max-width:min(36rem,55vw);background:rgba(255,255,255,.14);transition:background .15s,color .15s}',
      '.kampai-set-bar .t-input:focus{background:#ffffff;color:#0f172a;outline:3px solid #fbbf24;outline-offset:1px}',
      '.kampai-set-bar .t-input::placeholder{color:inherit;opacity:.7}',
      '.kampai-set-bar .kampai-set-id{font:700 .75rem Sarabun,sans-serif;opacity:.9;max-width:9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.kampai-set-bar .kampai-set-msg{font:600 .75rem Sarabun,sans-serif;opacity:.95;max-width:28rem}',
      '.kampai-set-bar .kampai-set-msg a{color:#fde68a;font-weight:800;text-decoration:underline}',
      '.kampai-modal-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.6);backdrop-filter:blur(2px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;animation:kampaiFadeIn .15s ease-out}',
      '.kampai-modal-card{background:#ffffff;color:#0f172a;width:100%;max-width:480px;border-radius:14px;box-shadow:0 20px 25px -5px rgba(0,0,0,.25),0 8px 10px -6px rgba(0,0,0,.15);padding:22px;font-family:Sarabun,sans-serif;display:flex;flex-direction:column;gap:14px;box-sizing:border-box}',
      '.kampai-modal-head{display:flex;justify-content:space-between;align-items:center}',
      '.kampai-modal-title{margin:0;font-size:1.15rem;font-weight:800;color:#065f46;display:flex;align-items:center;gap:6px}',
      '.kampai-modal-close{background:transparent;border:0;font-size:1.5rem;line-height:1;color:#64748b;cursor:pointer;padding:4px 8px;border-radius:6px}',
      '.kampai-modal-close:hover{background:#f1f5f9;color:#0f172a}',
      '.kampai-modal-desc{margin:0;font-size:.88rem;color:#475569;line-height:1.45}',
      '.kampai-set-name-mode{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '.kampai-set-radio-option{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;cursor:pointer;background:#f8fafc;transition:all .15s ease}',
      '.kampai-set-radio-option:hover{border-color:#94a3b8;background:#f1f5f9}',
      '.kampai-set-radio-option.active,.kampai-set-radio-option:has(input:checked){border-color:#047857;background:#ecfdf5;box-shadow:0 0 0 1px #047857}',
      '.kampai-set-radio-option input[type="radio"]{accent-color:#047857;width:16px;height:16px;margin-top:2px;flex-shrink:0}',
      '.kampai-set-radio-body{display:flex;flex-direction:column;gap:2px}',
      '.kampai-set-radio-title{font-size:.88rem;font-weight:800;color:#0f172a}',
      '.kampai-set-radio-hint{font-size:.74rem;color:#64748b;line-height:1.25}',
      '.kampai-set-input-group{display:flex;flex-direction:column;gap:6px}',
      '.kampai-set-input-label{font-size:.84rem;font-weight:700;color:#1e293b}',
      '.kampai-modal-input{font:700 .92rem Sarabun,sans-serif;padding:9px 12px;border:1.5px solid #cbd5e1;border-radius:8px;background:#ffffff;color:#0f172a;box-sizing:border-box;width:100%}',
      '.kampai-modal-input:focus{border-color:#047857;outline:3px solid rgba(4,120,87,.2)}',
      '.kampai-set-input-note{font-size:.78rem;color:#047857;font-weight:600;min-height:1.1rem}',
      '.kampai-set-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}',
      '@keyframes kampaiFadeIn{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:scale(1)}}',
    ].join('');
    document.head.appendChild(style);
  }

  function mountToolbar(options) {
    const opts = options || {};
    const worksheetKey = opts.worksheetKey;
    if (!worksheetKey) throw new Error('worksheetKey is required');
    const getState = opts.getState;
    const applyState = opts.applyState;
    if (typeof getState !== 'function' || typeof applyState !== 'function') {
      throw new Error('getState and applyState are required');
    }

    ensureSetToolbarStyles();
    const host = opts.container
      || document.querySelector('.toolbar-ctrls')
      || document.querySelector('.toolbar');
    if (!host) return null;

    let bar = host.querySelector('.kampai-set-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'kampai-set-bar';
      bar.setAttribute('data-worksheet-sets', worksheetKey);
      host.appendChild(bar);
    }

    // ทุกใบงาน: ชื่อชุดอัตโนมัติเป็นค่าเริ่มต้น (ยกเว้น autoTitle:false)
    const autoTitle = opts.autoTitle !== false;
    const resolveSuggestTitle = typeof opts.suggestTitle === 'function'
      ? opts.suggestTitle
      : (autoTitle ? (ctx) => buildDefaultSetTitle(ctx, opts) : null);
    const hasSuggest = typeof resolveSuggestTitle === 'function';
    bar.innerHTML = [
      '<input class="t-input" id="kampaiSetTitle" type="text" '
        + 'placeholder="ชื่อชุด (ตั้งอัตโนมัติหรือกรอกเอง)" '
        + 'title="ชื่อชุดใบงาน — แก้ไขได้ หรือเลือกระบบตั้งให้อัตโนมัติเมื่อกดบันทึก" '
        + 'aria-label="ชื่อชุดใบงาน" />',
      '<button type="button" class="btn primary" id="kampaiBtnSaveSet">💾 บันทึกชุด</button>',
      '<select class="t-select" id="kampaiSelMine" aria-label="ชุดของฉัน"><option value="">— ชุดของฉัน —</option></select>',
      '<button type="button" class="btn" id="kampaiBtnCopyLink">🔗 คัดลอกลิงก์</button>',
      '<span class="kampai-set-id" id="kampaiSetIdLabel" title=""></span>',
      '<span class="kampai-set-msg" id="kampaiSetMsg" aria-live="polite"></span>',
    ].join('');

    const titleInput = bar.querySelector('#kampaiSetTitle');
    const selMine = bar.querySelector('#kampaiSelMine');
    const idLabel = bar.querySelector('#kampaiSetIdLabel');
    const msg = bar.querySelector('#kampaiSetMsg');
    let currentSetId = opts.initialSetId || getConfigFromUrl().setId || '';
    let lastRows = [];
    let lastSuggested = '';
    let titleTouched = false;

    function setMessage(text, isError) {
      if (!msg) return;
      const html = String(text || '');
      if (html.includes('<a ')) {
        msg.innerHTML = html;
      } else {
        msg.textContent = html;
      }
      msg.style.color = isError ? '#fecaca' : '';
    }

    function authErrorMessage() {
      return loginHintMessage() + ' <a href="' + LOGIN_PATH + '" target="_blank" rel="noopener">เปิดหน้าเข้าสู่ระบบ</a>';
    }

    function syncIdLabel() {
      if (!currentSetId) {
        idLabel.textContent = '';
        idLabel.title = '';
        return;
      }
      idLabel.textContent = 'รหัส: ' + currentSetId.slice(0, 8) + '…';
      idLabel.title = currentSetId;
    }

    function buildSuggestedTitle() {
      if (!hasSuggest) return '';
      try {
        return String(resolveSuggestTitle({
          rows: lastRows,
          state: (typeof getState === 'function' ? getState() : null) || {},
          currentSetId,
        }) || '').trim();
      } catch {
        return '';
      }
    }

    function applySuggestedTitle(force) {
      if (!titleInput || !hasSuggest) return '';
      const current = (titleInput.value || '').trim();
      if (!force) {
        if (titleTouched && current) return current;
        if (currentSetId && current) return current;
      }
      const suggested = buildSuggestedTitle();
      if (!suggested) return current;
      lastSuggested = suggested;
      titleInput.value = suggested;
      titleTouched = false;
      titleInput.dispatchEvent(new Event('change', { bubbles: true }));
      return suggested;
    }

    if (titleInput) {
      titleInput.addEventListener('input', () => {
        const current = (titleInput.value || '').trim();
        titleTouched = current !== lastSuggested;
      });
    }

    if (hasSuggest) {
      TITLE_CONTROL_IDS.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('change', () => applySuggestedTitle(true));
      });
    }

    async function refreshMine() {
      const session = await getSessionStaff();
      if (!session?.staffId) {
        selMine.innerHTML = '<option value="">— เข้าพอร์ทัลครูก่อน —</option>';
        lastRows = [];
        applySuggestedTitle(false);
        return;
      }
      try {
        const rows = await listMine(worksheetKey);
        lastRows = rows;
        selMine.innerHTML = '<option value="">— ชุดของฉัน (' + rows.length + ') —</option>'
          + rows.map((row) => {
            const label = (row.title || 'ไม่มีชื่อ') + ' · ' + String(row.id).slice(0, 8);
            return '<option value="' + row.id + '">' + label.replace(/</g, '&lt;') + '</option>';
          }).join('');
        if (currentSetId) selMine.value = currentSetId;
        applySuggestedTitle(false);
      } catch (error) {
        selMine.innerHTML = '<option value="">— โหลดชุดไม่สำเร็จ —</option>';
        setMessage(error.message || 'โหลดชุดไม่สำเร็จ', true);
      }
    }

    function openSaveModal(suggestedTitle, initialTitle, initialMode) {
      return new Promise((resolve) => {
        const prevModal = document.getElementById('kampaiSaveModal');
        if (prevModal) prevModal.remove();

        const backdrop = document.createElement('div');
        backdrop.className = 'kampai-modal-backdrop';
        backdrop.id = 'kampaiSaveModal';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-labelledby', 'kampaiSaveModalTitle');

        backdrop.innerHTML = [
          '<div class="kampai-modal-card">',
            '<div class="kampai-modal-head">',
              '<h3 class="kampai-modal-title" id="kampaiSaveModalTitle">💾 บันทึกชุดใบงาน</h3>',
              '<button type="button" class="kampai-modal-close" id="kampaiModalCloseBtn" aria-label="ปิด">&times;</button>',
            '</div>',
            '<p class="kampai-modal-desc">',
              'บันทึกโจทย์และรูปแบบชุดนี้ลงในระบบคลาวด์ เพื่อเปิดเฉลยหรือพิมพ์ซ้ำได้ทุกเมื่อ',
            '</p>',
            '<div class="kampai-set-name-mode">',
              '<label class="kampai-set-radio-option" id="labelRadioAuto">',
                '<input type="radio" name="kampaiTitleMode" value="auto" ' + (initialMode === 'auto' ? 'checked' : '') + ' />',
                '<div class="kampai-set-radio-body">',
                  '<span class="kampai-set-radio-title">⚡ ตั้งชื่อให้อัตโนมัติ</span>',
                  '<span class="kampai-set-radio-hint">ตามประเภท ระดับ และจำนวนหน้า</span>',
                '</div>',
              '</label>',
              '<label class="kampai-set-radio-option" id="labelRadioCustom">',
                '<input type="radio" name="kampaiTitleMode" value="custom" ' + (initialMode === 'custom' ? 'checked' : '') + ' />',
                '<div class="kampai-set-radio-body">',
                  '<span class="kampai-set-radio-title">✏️ กรอกชื่อเอง</span>',
                  '<span class="kampai-set-radio-hint">กำหนดชื่อเฉพาะตามต้องการ</span>',
                '</div>',
              '</label>',
            '</div>',
            '<div class="kampai-set-input-group">',
              '<label for="kampaiModalTitleInput" class="kampai-set-input-label">ชื่อชุดใบงานที่บันทึก:</label>',
              '<input type="text" id="kampaiModalTitleInput" class="kampai-modal-input" maxlength="160" />',
              '<div class="kampai-set-input-note" id="kampaiModalTitleNote"></div>',
            '</div>',
            '<div class="kampai-set-modal-actions">',
              '<button type="button" class="btn" id="kampaiModalBtnCancel">ยกเลิก</button>',
              '<button type="button" class="btn primary" id="kampaiModalBtnConfirm">💾 บันทึกชุดนี้</button>',
            '</div>',
          '</div>',
        ].join('');

        document.body.appendChild(backdrop);

        const modalInput = backdrop.querySelector('#kampaiModalTitleInput');
        const noteEl = backdrop.querySelector('#kampaiModalTitleNote');
        const radioAuto = backdrop.querySelector('input[value="auto"]');
        const radioCustom = backdrop.querySelector('input[value="custom"]');
        const labelAuto = backdrop.querySelector('#labelRadioAuto');
        const labelCustom = backdrop.querySelector('#labelRadioCustom');
        const btnConfirm = backdrop.querySelector('#kampaiModalBtnConfirm');
        const btnCancel = backdrop.querySelector('#kampaiModalBtnCancel');
        const btnClose = backdrop.querySelector('#kampaiModalCloseBtn');

        let currentMode = initialMode;
        modalInput.value = initialTitle;

        function updateModeUI(mode) {
          currentMode = mode;
          if (mode === 'auto') {
            radioAuto.checked = true;
            radioCustom.checked = false;
            labelAuto.classList.add('active');
            labelCustom.classList.remove('active');
            modalInput.value = suggestedTitle;
            noteEl.textContent = '⚡ ระบบตั้งชื่อให้อัตโนมัติตามการตั้งค่าปัจจุบัน';
          } else {
            radioCustom.checked = true;
            radioAuto.checked = false;
            labelCustom.classList.add('active');
            labelAuto.classList.remove('active');
            noteEl.textContent = '✏️ คุณกำลังกำหนดชื่อชุดด้วยตนเอง';
          }
        }

        updateModeUI(initialMode);

        radioAuto.onchange = () => updateModeUI('auto');
        radioCustom.onchange = () => {
          updateModeUI('custom');
          modalInput.focus();
          modalInput.select();
        };

        modalInput.oninput = () => {
          const val = modalInput.value.trim();
          if (val !== suggestedTitle) {
            updateModeUI('custom');
          }
        };

        function close(result) {
          document.removeEventListener('keydown', onKeyDown);
          backdrop.remove();
          resolve(result);
        }

        function onKeyDown(e) {
          if (e.key === 'Escape') {
            e.preventDefault();
            close(null);
          } else if (e.key === 'Enter' && e.target === modalInput) {
            e.preventDefault();
            onConfirm();
          }
        }
        document.addEventListener('keydown', onKeyDown);

        backdrop.onclick = (e) => {
          if (e.target === backdrop) close(null);
        };
        btnCancel.onclick = () => close(null);
        btnClose.onclick = () => close(null);

        function onConfirm() {
          const chosen = (modalInput.value || '').trim() || suggestedTitle || 'ชุดใบงาน';
          close({ title: chosen, mode: currentMode });
        }
        btnConfirm.onclick = onConfirm;

        setTimeout(() => {
          if (initialMode === 'custom') {
            modalInput.focus();
            modalInput.select();
          } else {
            btnConfirm.focus();
          }
        }, 50);
      });
    }

    async function handleSave() {
      // 1. ตรวจสอบการเข้าสู่ระบบพอร์ทัลครูก่อน
      const session = await getSessionStaff();
      if (!session?.staffId) {
        setMessage(authErrorMessage(), true);
        return;
      }

      // 2. คำนวณชื่อชุดอัตโนมัติ และตรวจสอบชื่อใน toolbar
      const suggested = buildSuggestedTitle() || 'ชุดใบงาน';
      const current = (titleInput?.value || '').trim();
      const initialMode = (titleTouched && current && current !== suggested) ? 'custom' : 'auto';
      const initialTitle = initialMode === 'custom' ? current : suggested;

      // 3. เปิด Modal ให้ครูเลือก/กรอกชื่อ
      const modalResult = await openSaveModal(suggested, initialTitle, initialMode);
      if (!modalResult) {
        return;
      }

      setMessage('กำลังบันทึก…');
      try {
        const state = getState() || {};
        const titleToSave = modalResult.title || suggested || 'ชุดใบงาน';
        const cfgToSave = { ...(state.config || {}) };
        const numEl = document.getElementById('selNumbering');
        if (cfgToSave.numbering == null && numEl) cfgToSave.numbering = numEl.value || 'auto';
        const saved = await save({
          id: currentSetId || undefined,
          worksheetKey,
          title: titleToSave,
          seed: state.seed,
          config: cfgToSave,
          access: 'link',
        });
        currentSetId = saved.id;
        if (titleInput && saved.title) {
          titleInput.value = saved.title;
          lastSuggested = saved.title;
          titleTouched = (modalResult.mode === 'custom');
        }
        writeUrl({ setId: currentSetId, seed: saved.seed });
        syncIdLabel();
        await refreshMine();
        setMessage('บันทึกแล้ว — เปิดลิงก์นี้วันหลังได้ชุดเดิม');
      } catch (error) {
        if (error.code === 'login_required' || error.message === 'login_required' || isJwtExpiredError(error)) {
          setMessage(authErrorMessage(), true);
        } else {
          setMessage(error.message || 'บันทึกไม่สำเร็จ', true);
        }
      }
    }

    async function handleLoadSelected() {
      const id = selMine.value;
      if (!id) return;
      setMessage('กำลังโหลดชุด…');
      try {
        const row = await load(id);
        if (!row) {
          setMessage('ไม่พบชุดนี้', true);
          return;
        }
        currentSetId = row.id;
        if (titleInput) {
          titleInput.value = row.title || '';
          lastSuggested = '';
          titleTouched = true;
        }
        writeUrl({ setId: row.id, seed: row.seed });
        const numEl = document.getElementById('selNumbering');
        if (numEl && row.config?.numbering != null) numEl.value = String(row.config.numbering);
        applyState({ seed: Number(row.seed), config: row.config || {}, title: row.title, setId: row.id });
        if (window.KampaiWorksheetModes?.sync) window.KampaiWorksheetModes.sync();
        syncIdLabel();
        setMessage('โหลดชุด: ' + (row.title || row.id.slice(0, 8)));
      } catch (error) {
        setMessage(error.message || 'โหลดไม่สำเร็จ', true);
      }
    }

    async function handleCopyLink() {
      const state = getState() || {};
      const url = new URL(window.location.href);
      if (currentSetId) url.searchParams.set('set', currentSetId);
      else url.searchParams.delete('set');
      if (state.seed != null) url.searchParams.set('seed', String(state.seed));
      try {
        await navigator.clipboard.writeText(url.toString());
        setMessage(currentSetId ? 'คัดลอกลิงก์ชุดแล้ว' : 'คัดลอกลิงก์ (ยังไม่บันทึก — ใช้ seed ชั่วคราว)');
      } catch {
        setMessage(url.toString());
      }
    }

    bar.querySelector('#kampaiBtnSaveSet').onclick = handleSave;
    bar.querySelector('#kampaiBtnCopyLink').onclick = handleCopyLink;
    selMine.onchange = handleLoadSelected;
    syncIdLabel();
    applySuggestedTitle(false);
    refreshMine();

    return {
      getCurrentSetId: () => currentSetId,
      setCurrentSetId(id) {
        const prev = currentSetId;
        currentSetId = id || '';
        syncIdLabel();
        if (prev && !currentSetId) applySuggestedTitle(false);
      },
      refreshMine,
      refreshSuggestedTitle(force) {
        return applySuggestedTitle(!!force);
      },
      markTitleLoaded(title) {
        if (!titleInput) return;
        if (title != null) titleInput.value = String(title);
        lastSuggested = '';
        titleTouched = true;
        titleInput.dispatchEvent(new Event('change', { bubbles: true }));
      },
      setMessage,
    };
  }

  window.KampaiWorksheetSets = Object.freeze({
    VERSION,
    mulberry32,
    createRng,
    newSeed,
    getConfigFromUrl,
    writeUrl,
    getSessionStaff,
    listMine,
    save,
    load,
    remove,
    buildDefaultSetTitle,
    mountToolbar,
  });
})();
