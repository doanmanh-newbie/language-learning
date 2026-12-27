/* Đồng bộ tiến độ kép (Firebase Firestore + Supabase Postgres):
   - Tài khoản đơn giản: tên đăng nhập + mật khẩu (<tên>@hanflash.app, không cần email thật, không OTP) hoặc Google.
   - Khi cả Firebase và Supabase cùng được cấu hình:
       • Đăng ký / Đăng nhập chạy song song trên cả hai đám mây; nếu tài khoản đã có ở một bên mà bên kia chưa có,
         hệ thống tự động khởi tạo bản sao tài khoản sang đám mây còn lại khi đăng nhập bằng mật khẩu.
       • Tải tiến độ (pull) đọc từ cả Firebase lẫn Supabase rồi gộp 3 chiều (Máy hiện tại ⊕ Firebase ⊕ Supabase)
         không làm mất bất kỳ màn Saga, từ đã nhớ, chữ tập viết hay thư mục từ riêng nào.
       • Ghi tiến độ (push) đẩy song song lên cả hai đám mây để dự phòng chéo 100%. */
(() => {
  const FB_SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const SB_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
  const DOMAIN = 'hanflash.app';
  const USER_KEY = 'hanflash_sync_user';
  const SNOOZE_KEY = 'hanflash_sync_snooze';
  const SB_LOCAL_CFG = 'hanflash_supabase_cfg_v1';
  const SNOOZE_MS = 3 * 864e5;
  const PULL_GAP_MS = 30e3;

  let fb = null, sb = null, sbKeyUsed = '';
  let user = normalizeUser(readJSON(USER_KEY));
  let ready = false, dirty = false, pushing = false, timer = null, lastPull = 0;
  const cloudStatus = { firebase: 'idle', supabase: 'idle' }; // 'idle' | 'ok' | 'err' | 'off'

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
  function normalizeUser(u) {
    if (!u || typeof u !== 'object') return null;
    const fbUid = u.fbUid || (!u.sbUid && u.uid ? u.uid : '') || '';
    const sbUid = u.sbUid || '';
    if (!fbUid && !sbUid) return null;
    return { name: u.name || 'hocvien', uid: fbUid || sbUid, fbUid, sbUid };
  }
  function writeUser(u) {
    user = normalizeUser(u);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  }

  function rawCfg() { return window.HF_AI_CONFIG || {}; }
  function sbCfg() {
    const fileCfg = rawCfg().supabase || {};
    const saved = readJSON(SB_LOCAL_CFG) || {};
    const url = String(saved.url || fileCfg.url || '').trim().replace(/\/+$/, '');
    const anonKey = String(saved.anonKey || fileCfg.anonKey || '').trim();
    return { url, anonKey, fromLocal: !!(saved.url || saved.anonKey) };
  }
  function hasFirebase() {
    const m = rawCfg().syncMode || 'dual';
    const c = rawCfg().firebase || {};
    return m !== 'supabase' && !!(c.apiKey && c.projectId);
  }
  function hasSupabase() {
    const m = rawCfg().syncMode || 'dual';
    const c = sbCfg();
    return m !== 'firebase' && !!(c.url && /^https?:\/\//i.test(c.url) && c.anonKey);
  }

  const state = () => window.HF_STATE.get();
  const posRank = p => p ? (p.m || 0) * 100 + ((p.sub || 1) - 1) * 10 + (p.b || 0) : -1;
  function sagaScore(g) {
    if (!g) return 0;
    const posPts = Object.values(g.pos || {}).reduce((s, p) => s + Math.max(0, posRank(p)), 0);
    const memPts = Object.values(g.mem || {}).reduce((s, m) => s + (m && m.l || 0) * 3, 0);
    const introPts = g.intro ? (g.intro.m || 0) * 25 + Object.keys(g.intro.done || {}).length * 25 : 0;
    return posPts + memPts + introPts;
  }
  const sagaSig = g => {
    if (!g) return '';
    const p = Object.entries(g.pos || {}).sort().map(([k, v]) => `${k}:${posRank(v)}`).join(',');
    const m = Object.values(g.mem || {});
    const ms = m.length + ':' + m.reduce((a, x) => a + (x.l || 0), 0) + ':' + m.reduce((a, x) => Math.max(a, x.d || 0), 0);
    const ir = g.intro ? `${g.intro.m || 0}:${Object.keys(g.intro.done || {}).length}` : '';
    return `${g.std || 'hsk3'}|${g.sect || 'hsk'}|${ir}|${p}|${ms}`;
  };
  function mergeSaga(a, b, preferB = false) {
    if (!a || !b) return a || b;
    const base = preferB ? b : a;
    const pos = {};
    for (const k of new Set([...Object.keys(a.pos || {}), ...Object.keys(b.pos || {})])) {
      const pa = (a.pos || {})[k], pb = (b.pos || {})[k];
      pos[k] = posRank(pb) > posRank(pa) ? { ...pb } : { ...(pa || pb) };
    }
    const mem = {};
    for (const hz of new Set([...Object.keys(a.mem || {}), ...Object.keys(b.mem || {})])) {
      const ma = (a.mem || {})[hz], mb = (b.mem || {})[hz];
      if (!ma || !mb) mem[hz] = { ...(ma || mb) };
      else if ((mb.l || 0) !== (ma.l || 0)) mem[hz] = (mb.l || 0) > (ma.l || 0) ? { ...mb } : { ...ma };
      else mem[hz] = (mb.d || 0) > (ma.d || 0) ? { ...mb } : { ...ma };
    }
    const ia = a.intro || {}, ib = b.intro || {};
    const intro = (a.intro || b.intro)
      ? { m: Math.max(ia.m || 0, ib.m || 0), done: { ...(ia.done || {}), ...(ib.done || {}) } }
      : undefined;
    return { ...a, ...b, std: base.std || a.std || b.std || 'hsk3', sect: base.sect || a.sect || b.sect || 'hsk', pos, mem, ...(intro ? { intro } : {}) };
  }
  function syncWordMemFromSaga(s) {
    if (!s || !s.saga || !s.saga.mem) return;
    s.wordMemory = s.wordMemory || {};
    for (const [hz, m] of Object.entries(s.saga.mem)) {
      if (!m || !m.d) continue;
      const cur = s.wordMemory[hz], box = Math.min(7, Math.max(0, (m.l || 1) - 1));
      if (!cur || box > (cur.box || 0) || m.d > (cur.dueAt || 0)) {
        s.wordMemory[hz] = { box, due: fmtDate(new Date(m.d)), dueAt: m.d };
      }
    }
  }
  const jRank = j => j ? Object.keys(j.stars || {}).length * 10 + (j.step || 1) : -1;
  const jSig = j => j ? jRank(j) + '|' + j.cur + '|' + Object.values(j.stars || {}).reduce((a, b) => a + b, 0) : '';
  function mergeJourney(a, b) {
    if (!a || !b) return a || b;
    const win = jRank(b) > jRank(a) ? b : a, stars = { ...(a.stars || {}) };
    for (const k in (b.stars || {})) stars[k] = Math.max(stars[k] || 0, b.stars[k]);
    return { ...win, stars };
  }
  const score = s => !s ? 0 : (s.xp || 0)
    + 100 * Object.values(s.units || {}).filter(v => v === true).length
    + Object.keys(s.wordMemory || {}).length
    + 100 * Object.keys((s.journey && s.journey.stars) || {}).length
    + sagaScore(s.saga);

  /* Gộp toàn diện hai bản chụp tiến độ (từ Local, Firebase hoặc Supabase) mà không làm mất thư mục, từ hay sao */
  function mergeMaxMap(a = {}, b = {}) {
    const out = { ...a };
    for (const [k, v] of Object.entries(b || {})) {
      if (typeof v === 'number' && typeof out[k] === 'number') out[k] = Math.max(out[k], v);
      else if (v === true || out[k] === undefined) out[k] = v;
    }
    return out;
  }
  function mergeBoxMem(a = {}, b = {}) {
    const out = { ...a };
    for (const [k, m] of Object.entries(b || {})) {
      const cur = out[k];
      if (!cur) out[k] = { ...m };
      else if ((m.box || 0) > (cur.box || 0)) out[k] = { ...m };
      else if ((m.box || 0) === (cur.box || 0) && ((m.dueAt || 0) > (cur.dueAt || 0) || String(m.due || '') > String(cur.due || ''))) out[k] = { ...m };
    }
    return out;
  }
  function mergeFolders(a = {}, b = {}) {
    const out = {};
    for (const id of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
      const fa = (a || {})[id], fb2 = (b || {})[id];
      if (!fa || !fb2) out[id] = { ...(fa || fb2), words: [...((fa || fb2).words || [])] };
      else out[id] = { ...fa, ...fb2, words: [...new Set([...(fa.words || []), ...(fb2.words || [])])] };
    }
    return out;
  }
  function calcStreakFromDays(days) {
    if (!days.length) return 0;
    const set = new Set(days);
    let d = today();
    if (!set.has(d)) d = addDays(d, -1);
    let n = 0;
    while (set.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function mergeProgress(a, b, preferB = false) {
    if (!a || !b) return a || b;
    const base = preferB ? { ...a, ...b } : { ...b, ...a };
    const studyDays = [...new Set([...(a.studyDays || []), ...(b.studyDays || [])])].sort().slice(-120);
    const lastPlayed = [a.lastPlayed || '', b.lastPlayed || ''].sort()[1] || '';
    const mySentences = { ...(a.mySentences || {}) };
    for (const [hz, list] of Object.entries(b.mySentences || {})) {
      const cur = mySentences[hz] ? [...mySentences[hz]] : [];
      for (const item of list || []) if (!cur.some(x => x.s === item.s)) cur.push(item);
      mySentences[hz] = cur;
    }
    const out = {
      ...base,
      xp: Math.max(a.xp || 0, b.xp || 0),
      totalCorrect: Math.max(a.totalCorrect || 0, b.totalCorrect || 0),
      totalAttempts: Math.max(a.totalAttempts || 0, b.totalAttempts || 0),
      studyDays,
      lastPlayed,
      streak: Math.max(a.streak || 0, b.streak || 0, calcStreakFromDays(studyDays)),
      grammarStars: mergeMaxMap(a.grammarStars, b.grammarStars),
      vocabStars: mergeMaxMap(a.vocabStars, b.vocabStars),
      placementPasses: mergeMaxMap(a.placementPasses, b.placementPasses),
      starred: mergeMaxMap(a.starred, b.starred),
      units: mergeMaxMap(a.units, b.units),
      wordBank: { ...(a.wordBank || {}), ...(b.wordBank || {}) },
      folders: mergeFolders(a.folders, b.folders),
      mySentences,
      charMemory: mergeBoxMem(a.charMemory, b.charMemory),
      wordMemory: mergeBoxMem(a.wordMemory, b.wordMemory),
      journey: mergeJourney(a.journey, b.journey),
      saga: mergeSaga(a.saga, b.saga, preferB),
      mockExams: (() => {
        const out = { ...(a.mockExams || {}) };
        for (const [k, v] of Object.entries(b.mockExams || {})) {
          if (!out[k] || (v && v.score300 > (out[k].score300 || 0))) out[k] = v;
        }
        return out;
      })(),
      readersDone: mergeMaxMap(a.readersDone, b.readersDone),
      dictationDone: (() => {
        const res = { ...(a.dictationDone || {}) };
        for (const [k, v] of Object.entries(b.dictationDone || {})) {
          if (!v) continue;
          const p = res[k] || {};
          res[k] = {
            done: Math.max(p.done || 0, v.done || 0),
            idx: Math.max(p.idx || 0, v.idx || 0),
            ...(p.score != null || v.score != null ? { score: Math.max(p.score || 0, v.score || 0) } : {}),
            ...(p.quizScore != null || v.quizScore != null ? { quizScore: Math.max(p.quizScore || 0, v.quizScore || 0) } : {}),
            ...(p.bestFirstPct != null || v.bestFirstPct != null ? { bestFirstPct: Math.max(p.bestFirstPct || 0, v.bestFirstPct || 0) } : {}),
          };
        }
        return res;
      })(),
      dictationLogs: (() => {
        const seen = new Map();
        for (const x of [...(a.dictationLogs || []), ...(b.dictationLogs || [])]) {
          if (!x || !x.id || !x.at) continue;
          seen.set(`${x.id}@${x.at}`, x);
        }
        return [...seen.values()].sort((x, y) => (x.at || 0) - (y.at || 0)).slice(-300);
      })(),
      videoWords: (() => {
        const res = { ...(a.videoWords || {}) };
        for (const [hz, v] of Object.entries(b.videoWords || {})) {
          if (!v) continue;
          if (!res[hz] || (v.addedAt || Infinity) < (res[hz].addedAt || Infinity)) res[hz] = v;
        }
        return res;
      })(),
      settings: { ...(a.settings || {}), ...(b.settings || {}), ...(preferB ? (b.settings || {}) : (a.settings || {})) },
    };
    syncWordMemFromSaga(out);
    return out;
  }
  const fullSig = s => !s ? '' : [
    s.xp || 0, (s.studyDays || []).length, Object.keys(s.wordMemory || {}).length,
    Object.keys(s.charMemory || {}).length, Object.keys(s.folders || {}).length,
    Object.keys(s.starred || {}).length, Object.keys(s.videoWords || {}).length,
    (s.dictationLogs || []).length, jSig(s.journey), sagaSig(s.saga),
  ].join('#');

  const normName = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/\s+/g, '');
  const nameOf = u => (u.email && u.email.endsWith('@' + DOMAIN) ? u.email.replace('@' + DOMAIN, '') : '')
    || (u.user_metadata && (u.user_metadata.username || u.user_metadata.full_name))
    || u.displayName || u.email || (u.uid || u.id || '').slice(0, 6);
  const SOCIAL = { google: true, facebook: true };

  /* ---------- Kết nối SDK Firebase & Supabase ---------- */
  function firebase() {
    if (!hasFirebase()) return Promise.reject(new Error('firebase-disabled'));
    if (fb) return fb;
    const cfg = rawCfg().firebase || {};
    fb = Promise.all([import(FB_SDK + 'firebase-app.js'), import(FB_SDK + 'firebase-auth.js'), import(FB_SDK + 'firebase-firestore.js')])
      .then(([a, au, fs]) => {
        const { appCheckSiteKey, ...opts } = cfg;
        const app = a.getApps().length ? a.getApp() : a.initializeApp(opts);
        return { auth: au.getAuth(app), db: fs.getFirestore(app), au, fs };
      });
    fb.catch(() => { fb = null; });
    return fb;
  }
  function supabase() {
    if (!hasSupabase()) return Promise.reject(new Error('supabase-unconfigured'));
    const cfg = sbCfg(), key = cfg.url + '|' + cfg.anonKey;
    if (sb && sbKeyUsed === key) return sb;
    sbKeyUsed = key;
    sb = import(SB_SDK).then(mod => {
      const client = mod.createClient(cfg.url, cfg.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
      return { client };
    });
    sb.catch(() => { sb = null; });
    return sb;
  }

  /* ---------- Đọc / Ghi từng đám mây ---------- */
  async function readFirebase(uid) {
    if (!uid || !hasFirebase()) return null;
    const { db, fs } = await firebase();
    const snap = await fs.getDoc(fs.doc(db, 'progress', uid));
    cloudStatus.firebase = 'ok';
    if (!snap.exists()) return null;
    const d = snap.data();
    const parsed = typeof d.progress === 'string' ? JSON.parse(d.progress) : d.progress;
    return parsed ? { source: 'firebase', data: parsed, updatedAt: d.updatedAt || 0 } : null;
  }
  async function writeFirebase(uid, payload) {
    if (!uid || !hasFirebase()) return false;
    const { db, fs } = await firebase();
    await fs.setDoc(fs.doc(db, 'progress', uid), {
      v: 1, progress: JSON.stringify(payload), updatedAt: payload.updatedAt || Date.now(), score: score(payload),
    });
    cloudStatus.firebase = 'ok';
    return true;
  }

  async function readSupabase(uid) {
    if (!uid || !hasSupabase()) return null;
    const { client } = await supabase();
    const { data, error } = await client.from('user_progress').select('progress, updated_at').eq('user_id', uid).maybeSingle();
    if (error) { cloudStatus.supabase = 'err'; throw error; }
    cloudStatus.supabase = 'ok';
    if (!data || !data.progress) return null;
    const parsed = typeof data.progress === 'string' ? JSON.parse(data.progress) : data.progress;
    return parsed ? { source: 'supabase', data: parsed, updatedAt: Number(data.updated_at) || 0 } : null;
  }
  async function writeSupabase(uid, payload) {
    if (!uid || !hasSupabase()) return false;
    const { client } = await supabase();
    const { error } = await client.from('user_progress').upsert({
      user_id: uid,
      username: (user && user.name) || '',
      v: 1,
      score: score(payload),
      updated_at: payload.updatedAt || Date.now(),
      progress: payload,
      synced_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (error) { cloudStatus.supabase = 'err'; throw error; }
    cloudStatus.supabase = 'ok';
    return true;
  }

  async function readAllRemotes(u) {
    const tasks = [];
    if (u.fbUid && hasFirebase()) tasks.push(readFirebase(u.fbUid).catch(e => { cloudStatus.firebase = 'err'; console.warn('Firebase read:', e); return { err: true, source: 'firebase' }; }));
    if (u.sbUid && hasSupabase()) tasks.push(readSupabase(u.sbUid).catch(e => { cloudStatus.supabase = 'err'; console.warn('Supabase read:', e); return { err: true, source: 'supabase' }; }));
    const res = await Promise.all(tasks);
    const ok = res.filter(r => r && !r.err && r.data);
    const anyResponded = res.some(r => !r || !r.err);
    if (!anyResponded && res.length) throw new Error('sync-read-failed');
    return ok;
  }
  async function writeAllRemotes(u, payload) {
    const tasks = [];
    if (u.fbUid && hasFirebase()) tasks.push(writeFirebase(u.fbUid, payload).catch(e => { cloudStatus.firebase = 'err'; console.warn('Firebase write:', e); return false; }));
    if (u.sbUid && hasSupabase()) tasks.push(writeSupabase(u.sbUid, payload).catch(e => { cloudStatus.supabase = 'err'; console.warn('Supabase write:', e); return false; }));
    if (!tasks.length) return false;
    const res = await Promise.all(tasks);
    return res.some(Boolean);
  }

  function refreshUI() {
    renderRailFoot();
    if (/^(settings|start)?$/.test(location.hash.replace(/^#\/?/, ''))) router();
  }

  function activeCloudsLabel(u = user) {
    if (!u) return '';
    const list = [];
    if (u.fbUid && hasFirebase()) list.push('Firebase');
    if (u.sbUid && hasSupabase()) list.push('Supabase');
    return list.join(' + ') || 'Đám mây';
  }

  /* Sau khi đăng nhập (trên 1 hoặc cả 2 đám mây): đọc toàn bộ bản từ xa, gộp 3 chiều và đồng bộ chéo lên cả hai nơi */
  async function afterLogin(uInfo) {
    writeUser(uInfo);
    let remotes;
    try { remotes = await readAllRemotes(user); }
    catch (e) { refreshUI(); return toast('Đã đăng nhập nhưng chưa đồng bộ được. Sẽ thử lại khi có mạng.'); }
    const local = state();
    let merged = local;
    const sorted = remotes.slice().sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));
    for (const r of sorted) {
      const preferRemote = score(r.data) >= score(merged) && (r.updatedAt || 0) >= (merged.updatedAt || 0);
      merged = mergeProgress(merged, r.data, preferRemote);
    }
    const localChanged = fullSig(merged) !== fullSig(local);
    merged.updatedAt = Date.now();
    if (localChanged) window.HF_STATE.replace(merged);
    await writeAllRemotes(user, merged);
    ready = true; lastPull = Date.now();
    refreshUI();
    toast(!remotes.length
      ? `Đã lưu tiến độ lên ${activeCloudsLabel()} ✓`
      : `Đã đồng bộ tiến độ (${activeCloudsLabel()}) ✓`);
    if (dirty) flush();
  }

  /* Đối chiếu định kỳ khi mở lại app hoặc chuyển thiết bị */
  async function pull() {
    if (!user) return;
    const remotes = await readAllRemotes(user);
    lastPull = Date.now();
    const s = state();
    if (!remotes.length) {
      await writeAllRemotes(user, s);
    } else {
      let merged = s, newestRemote = 0;
      for (const r of remotes) {
        newestRemote = Math.max(newestRemote, r.updatedAt || 0);
        merged = mergeProgress(merged, r.data, (r.updatedAt || 0) > (merged.updatedAt || 0));
      }
      const changed = fullSig(merged) !== fullSig(s);
      const anyBehind = remotes.some(r => fullSig(merged) !== fullSig(r.data))
        || (user.fbUid && hasFirebase() && !remotes.some(r => r.source === 'firebase'))
        || (user.sbUid && hasSupabase() && !remotes.some(r => r.source === 'supabase'));
      if (changed) {
        merged.updatedAt = Date.now();
        if (newestRemote > (s.updatedAt || 0)) {
          window.HF_STATE.replace(merged);
          toast('Đã cập nhật tiến độ từ máy khác');
        } else {
          Object.assign(s, merged);
          try { localStorage.setItem('hanflash_progress_v1', JSON.stringify(s)); } catch (e) {}
        }
      }
      if (changed || anyBehind || (s.updatedAt || 0) > newestRemote) await writeAllRemotes(user, state());
    }
    ready = true;
    if (dirty) flush();
  }

  /* ---------- Đăng ký / Đăng nhập song song Firebase + Supabase ---------- */
  async function authWithPassword(name, pass, signup) {
    const email = name + '@' + DOMAIN;
    const out = { name, fbUid: '', sbUid: '', errors: [] };
    const tasks = [];

    if (hasFirebase()) {
      tasks.push((async () => {
        try {
          const f = await firebase();
          let cred;
          if (signup) {
            cred = await f.au.createUserWithEmailAndPassword(f.auth, email, pass);
          } else {
            try {
              cred = await f.au.signInWithEmailAndPassword(f.auth, email, pass);
            } catch (err) {
              // Nếu tài khoản đã tồn tại bên Supabase mà chưa có bên Firebase, sẽ tự nhân bản sau khi bên kia xác thực đúng
              out.fbMissing = /user-not-found|invalid-credential|invalid-login/.test(err.code || '');
              throw err;
            }
          }
          out.fbUid = cred.user.uid;
          out.name = nameOf(cred.user) || name;
        } catch (e) { out.errors.push({ provider: 'firebase', code: e && (e.code || e.message) || 'error' }); }
      })());
    }

    if (hasSupabase()) {
      tasks.push((async () => {
        try {
          const { client } = await supabase();
          let res;
          if (signup) {
            res = await client.auth.signUp({ email, password: pass, options: { data: { username: name } } });
          } else {
            res = await client.auth.signInWithPassword({ email, password: pass });
            if (res.error && /invalid login credentials/i.test(res.error.message || '')) out.sbMissing = true;
            if (res.error && /email not confirmed/i.test(res.error.message || '')) cloudStatus.supabase = 'unconfirmed';
          }
          if (res.error) throw res.error;
          if (res.data && res.data.session && res.data.user) out.sbUid = res.data.user.id;
          else if (res.data && res.data.user && !res.data.session) cloudStatus.supabase = 'unconfirmed';
        } catch (e) { out.errors.push({ provider: 'supabase', code: e && (e.code || e.message) || 'error' }); }
      })());
    }

    await Promise.all(tasks);

    // Tự nhân bản chéo (auto-mirror) khi đăng nhập thành công ở 1 đám mây mà đám mây thứ 2 vừa mới được bật sau này
    if (!signup && out.fbUid && !out.sbUid && out.sbMissing && hasSupabase()) {
      try {
        const { client } = await supabase();
        const r = await client.auth.signUp({ email, password: pass, options: { data: { username: name } } });
        if (!r.error && r.data && r.data.session && r.data.user) out.sbUid = r.data.user.id;
        else if (!r.error && r.data && r.data.user && !r.data.session) cloudStatus.supabase = 'unconfirmed';
      } catch (e) { /* không chặn đăng nhập chính */ }
    }
    if (!signup && out.sbUid && !out.fbUid && out.fbMissing && hasFirebase()) {
      try {
        const f = await firebase();
        const cred = await f.au.createUserWithEmailAndPassword(f.auth, email, pass);
        if (cred && cred.user) out.fbUid = cred.user.uid;
      } catch (e) { /* không chặn đăng nhập chính */ }
    }
    return out;
  }

  /* ---------- Form tài khoản ---------- */
  function openAccount(mode = 'signup', intro = '') {
    if (hasFirebase()) firebase().catch(() => {});
    if (hasSupabase()) supabase().catch(() => {});
    const signup = mode === 'signup';
    const clouds = [hasFirebase() && 'Firebase', hasSupabase() && 'Supabase'].filter(Boolean).join(' + ') || 'Đám mây';
    openModal(`<span class="eyebrow">Tài khoản HánFlash · Đồng bộ ${esc(clouds)}</span><h2>${signup ? 'Tạo tài khoản' : 'Đăng nhập'}</h2>
      ${intro ? `<p>${intro}</p>` : ''}
      ${hasFirebase() && (SOCIAL.google || SOCIAL.facebook) ? `<div class="row mt" style="flex-wrap:wrap;gap:10px">
        ${SOCIAL.google ? '<button class="btn ghost" type="button" data-action="sync-google" style="flex:1;min-width:160px"><b style="color:#4285F4">G</b>&nbsp; Tiếp tục với Google</button>' : ''}
        ${SOCIAL.facebook ? '<button class="btn ghost" type="button" data-action="sync-facebook" style="flex:1;min-width:160px"><b style="color:#1877F2">f</b>&nbsp; Tiếp tục với Facebook</button>' : ''}
      </div>
      <p class="sync-social-err" role="alert" style="color:var(--bad);margin:8px 0 0;min-height:1.2em"></p>
      <p class="muted" style="text-align:center;margin:6px 0 0">— hoặc dùng tên & mật khẩu (đồng bộ cả ${esc(clouds)}) —</p>` : ''}
      ${intro ? '' : `<p class="muted">${signup ? 'Chỉ cần tên và mật khẩu. Không cần email, không cần mã xác nhận.' : 'Nhập tên đăng nhập và mật khẩu bạn đã tạo.'}</p>`}
      <form data-sync-form="${mode}" autocomplete="on" novalidate>
        <label style="display:block;margin-top:14px"><b>Tên đăng nhập</b>
          <input name="u" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="20" placeholder="ví dụ: melan" style="display:block;width:100%;margin-top:6px;padding:10px 12px;font-size:1rem"></label>
        <label style="display:block;margin-top:12px"><b>Mật khẩu</b>
          <input name="p" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" required minlength="6" placeholder="ít nhất 6 ký tự" style="display:block;width:100%;margin-top:6px;padding:10px 12px;font-size:1rem"></label>
        <p class="sync-err" role="alert" style="color:var(--bad);min-height:1.4em;margin:10px 0 0"></p>
        <div class="row mt"><button class="btn">${signup ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
          <button class="btn ghost" type="button" data-action="${signup ? 'sync-login' : 'sync-signup'}">${signup ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có? Tạo tài khoản'}</button></div>
      </form>
      ${signup ? '<p class="muted" style="font-size:.82rem;margin-top:12px">Hãy ghi nhớ mật khẩu: dùng chung tên + mật khẩu sẽ đồng bộ đồng thời lên cả Firebase và Supabase.</p>' : ''}`);
    setTimeout(() => { const i = $('#modalCard input[name=u]'); if (i) i.focus(); }, 50);
  }

  function authError(code) {
    const c = String(code || '');
    if (/email-already-in-use|user already registered/i.test(c)) return 'Tên này đã có người dùng. Chọn tên khác hoặc bấm “Đăng nhập”.';
    if (/invalid-credential|wrong-password|user-not-found|invalid-login|invalid login credentials/i.test(c)) return 'Sai tên đăng nhập hoặc mật khẩu.';
    if (/email not confirmed/i.test(c)) return 'Supabase đang bật xác nhận email — hãy tắt “Confirm email” trong Supabase Auth → Providers → Email.';
    if (/weak-password|password should be at least/i.test(c)) return 'Mật khẩu cần ít nhất 6 ký tự.';
    if (/too-many-requests|rate limit/i.test(c)) return 'Thử quá nhiều lần. Đợi vài phút rồi thử lại.';
    if (/network-request-failed|failed to fetch/i.test(c)) return 'Mất mạng, chưa kết nối được dịch vụ đồng bộ.';
    if (/operation-not-allowed/i.test(c)) return 'Cách đăng nhập này chưa được bật trên máy chủ.';
    if (/account-exists-with-different-credential/i.test(c)) return 'Tài khoản này đã dùng cách đăng nhập khác (Google). Hãy chọn cách đó.';
    if (/popup-blocked/i.test(c)) return 'Trình duyệt chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi bấm lại.';
    if (/unauthorized-domain/i.test(c)) return 'Tên miền này chưa được phép đăng nhập.';
    return 'Chưa thực hiện được (' + (c || 'lỗi') + ').';
  }

  document.addEventListener('submit', async e => {
    const form = e.target;
    if (form.dataset && form.dataset.sbCfgForm) {
      e.preventDefault();
      const url = String(form.sbUrl.value || '').trim().replace(/\/+$/, '');
      const anonKey = String(form.sbKey.value || '').trim();
      if ((url && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && !/^https?:\/\//i.test(url)) || (url && !anonKey)) {
        toast('Hãy nhập đầy đủ Project URL (https://...supabase.co) và Anon Key');
        return;
      }
      if (!url && !anonKey) localStorage.removeItem(SB_LOCAL_CFG);
      else localStorage.setItem(SB_LOCAL_CFG, JSON.stringify({ url, anonKey }));
      sb = null; sbKeyUsed = ''; cloudStatus.supabase = 'idle';
      toast(url ? 'Đã lưu kết nối Supabase ✓' : 'Đã xóa cấu hình Supabase tùy chỉnh');
      refreshUI();
      if (user && hasSupabase()) start();
      return;
    }
    if (!form.dataset || !form.dataset.syncForm) return;
    e.preventDefault();
    const signup = form.dataset.syncForm === 'signup';
    const err = form.querySelector('.sync-err'), btnEl = form.querySelector('button:not([type])');
    const name = normName(form.u.value), pass = form.p.value;
    if (!/^[a-z0-9._]{3,20}$/.test(name)) { err.textContent = 'Tên đăng nhập 3–20 ký tự, chỉ gồm chữ không dấu, số, dấu chấm hoặc gạch dưới.'; return; }
    if (pass.length < 6) { err.textContent = 'Mật khẩu cần ít nhất 6 ký tự.'; return; }
    err.textContent = ''; btnEl.disabled = true; btnEl.textContent = 'Đang xử lý…';
    try {
      const res = await authWithPassword(name, pass, signup);
      if (!res.fbUid && !res.sbUid) {
        const firstErr = (res.errors[0] && res.errors[0].code) || '';
        err.textContent = authError(firstErr);
        btnEl.disabled = false; btnEl.textContent = signup ? 'Tạo tài khoản' : 'Đăng nhập';
        return;
      }
      closeModal();
      await afterLogin({ name: res.name, fbUid: res.fbUid, sbUid: res.sbUid });
    } catch (ex) {
      err.textContent = ex && (ex.code || ex.message) ? authError(ex.code || ex.message) : 'Không tải được dịch vụ tài khoản. Kiểm tra kết nối mạng.';
      btnEl.disabled = false; btnEl.textContent = signup ? 'Tạo tài khoản' : 'Đăng nhập';
    }
  });

  async function socialFirebase(kind) {
    const err = $('#modalCard .sync-social-err');
    const say = t => { if (err) err.textContent = t; else toast(t); };
    let f;
    try { f = await firebase(); } catch { return say('Không tải được Firebase Auth. Kiểm tra kết nối mạng.'); }
    const provider = kind === 'google' ? new f.au.GoogleAuthProvider() : new f.au.FacebookAuthProvider();
    if (kind === 'google') provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const cred = await f.au.signInWithPopup(f.auth, provider);
      closeModal();
      await afterLogin({ name: nameOf(cred.user), fbUid: cred.user.uid, sbUid: (user && user.sbUid) || '' });
    } catch (e) {
      if (/popup-closed-by-user|cancelled-popup-request/.test(e.code || '')) return;
      console.error(e); say(authError(e.code || ''));
    }
  }
  async function socialSupabase() {
    const err = $('#modalCard .sync-social-err');
    const say = t => { if (err) err.textContent = t; else toast(t); };
    try {
      const { client } = await supabase();
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: location.origin + location.pathname + location.hash },
      });
      if (error) say(authError(error.message));
    } catch (e) { say('Không kết nối được Supabase OAuth. Kiểm tra URL & Anon Key.'); }
  }

  async function logout() {
    if (!confirm('Đăng xuất? Tiến độ vẫn nằm an toàn trên đám mây; máy này sẽ trở về trạng thái chưa học.')) return;
    try { await flush(); } catch (e) {}
    if (hasFirebase()) { try { const f = await firebase(); await f.au.signOut(f.auth); } catch (e) {} }
    if (hasSupabase()) { try { const s = await supabase(); await s.client.auth.signOut(); } catch (e) {} }
    writeUser(null); ready = false; dirty = false;
    cloudStatus.firebase = 'idle'; cloudStatus.supabase = 'idle';
    window.HF_STATE.clear();
    toast('Đã đăng xuất');
  }

  function push() {
    if (!user) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(flush, 1500);
  }
  async function flush() {
    clearTimeout(timer);
    if (!user || !dirty || !ready || pushing) return;
    pushing = true; dirty = false;
    let ok = true;
    try { ok = await writeAllRemotes(user, state()); } catch (e) { ok = false; }
    if (!ok) dirty = true;
    pushing = false;
    if (ok && dirty) push();
  }

  /* Khôi phục phiên từ cả Firebase và Supabase (kể cả sau khi quay về từ Google OAuth của Supabase) */
  async function start() {
    const hasSbTokenInUrl = /access_token=|code=/.test(location.hash + location.search);
    if (!user && !hasSbTokenInUrl) return;
    let fbU = null, sbU = null;
    await Promise.all([
      hasFirebase() && user && user.fbUid ? firebase().then(async f => { await f.auth.authStateReady(); fbU = f.auth.currentUser; }).catch(() => {}) : Promise.resolve(),
      hasSupabase() && ((user && user.sbUid) || hasSbTokenInUrl) ? supabase().then(async s => { const { data } = await s.client.auth.getSession(); sbU = data && data.session && data.session.user; }).catch(() => {}) : Promise.resolve(),
    ]);
    if (!fbU && !sbU) {
      if (navigator.onLine === false) return; // ngoại tuyến: giữ phiên cục bộ, khi có mạng sẽ đồng bộ lại
      if (user) { writeUser(null); refreshUI(); }
      return;
    }
    const nextUser = {
      name: (user && user.name) || (fbU && nameOf(fbU)) || (sbU && nameOf(sbU)) || 'hocvien',
      fbUid: fbU ? fbU.uid : '',
      sbUid: sbU ? sbU.id : '',
    };
    const changedIdentity = !user || user.fbUid !== nextUser.fbUid || user.sbUid !== nextUser.sbUid;
    writeUser(nextUser);
    if (changedIdentity) return afterLogin(nextUser);
    try { await pull(); refreshUI(); } catch (e) { /* ngoại tuyến */ }
  }

  function afterLesson() {
    if (user) return;
    if (Date.now() - (+localStorage.getItem(SNOOZE_KEY) || 0) < SNOOZE_MS) return;
    setTimeout(() => {
      if (user || !$('#modal').hidden) return;
      localStorage.setItem(SNOOZE_KEY, String(Date.now()));
      openAccount('signup', 'Bạn vừa xong một bài! Tạo tài khoản để tiến độ tự động sao lưu lên đám mây, không sợ mất khi đổi điện thoại hay trình duyệt.');
    }, 1500);
  }

  const btn = (label, action, cls = 'btn') => `<button class="${cls}" type="button" data-action="${action}">${label}</button>`;
  function statusBadge(name, enabled, uid, stKey) {
    if (!enabled) return `<span class="chip">⚪ ${name}: Chưa cấu hình</span>`;
    if (!user) return `<span class="chip">🔵 ${name}: Sẵn sàng</span>`;
    const st = cloudStatus[stKey];
    if (!uid) {
      if (st === 'unconfirmed') return `<span class="chip" style="color:var(--bad)">⚠ ${name}: Chờ tắt Confirm email</span>`;
      return `<span class="chip">🟡 ${name}: Chưa gắn phiên</span>`;
    }
    if (st === 'err') return `<span class="chip" style="color:var(--bad)">⚠ ${name}: Lỗi mạng (sẽ thử lại)</span>`;
    return `<span class="chip" style="color:var(--ok)">✓ ${name}: Đang đồng bộ</span>`;
  }
  function footHTML() {
    return user
      ? `<div style="margin-top:10px;font-size:.76rem">☁ Đã lưu: <b>${esc(user.name)}</b> <span class="muted">(${esc(activeCloudsLabel())})</span></div>`
      : `<div style="margin-top:10px">${btn('☁ Lưu tiến độ', 'sync-signup', 'btn ghost small')}</div>`;
  }
  function settingsHTML() {
    const sc = sbCfg();
    return `<div class="card section"><h3>Tài khoản & Đồng bộ kép (Firebase + Supabase)</h3>
      <div class="row" style="flex-wrap:wrap;gap:8px;margin:8px 0 12px">
        ${statusBadge('Firebase Firestore', hasFirebase(), user && user.fbUid, 'firebase')}
        ${statusBadge('Supabase Postgres', hasSupabase(), user && user.sbUid, 'supabase')}
      </div>
      ${cloudStatus.supabase === 'unconfirmed' ? '<p class="muted" style="color:var(--bad);font-size:.84rem;margin:0 0 10px">⚠ Supabase đang bật xác nhận email. Vào <b>Supabase Dashboard → Authentication → Sign In / Providers → Email</b> tắt <b>Confirm email</b> rồi đăng nhập lại để kích hoạt đồng bộ kép.</p>' : ''}
      ${user
        ? `<p class="muted">Đang đăng nhập: <b>${esc(user.name)}</b>. Tiến độ tự động gộp 3 chiều và sao lưu song song lên <b>${esc(activeCloudsLabel())}</b>.</p>
           <div class="row" style="flex-wrap:wrap;gap:8px">${btn('Đồng bộ ngay', 'sync-now', 'btn ghost small')}${btn('Đăng xuất', 'sync-logout', 'btn ghost small')}</div>`
        : `<p class="muted">Chưa đăng nhập: tiến độ đang lưu trên trình duyệt này. Tạo tài khoản (chỉ cần tên và mật khẩu) để sao lưu song song lên cả Firebase và Supabase.</p>
           <div class="row">${btn('Tạo tài khoản', 'sync-signup')}${btn('Đăng nhập', 'sync-login', 'btn ghost')}</div>`}
      <details class="mt" ${!hasSupabase() ? '' : ''} style="border-top:1px dashed var(--line);padding-top:10px">
        <summary class="muted" style="cursor:pointer;font-size:.88rem;font-weight:600">⚡ Cấu hình kết nối Supabase ${hasSupabase() ? '(Đã kết nối ✓)' : '(Điền Project URL & Anon Key để bật đám mây thứ 2)'}</summary>
        <p class="muted" style="font-size:.84rem;margin:8px 0">Chạy file <code>supabase/schema.sql</code> trong Supabase SQL Editor (bật RLS cho bảng <code>user_progress</code> và tắt <i>Confirm email</i>), sau đó điền thông tin bên dưới hoặc ghi cố định vào <code>zh/js/ai-tutor-config.js</code>:</p>
        <form data-sb-cfg-form="1" style="display:grid;gap:8px;margin-top:8px">
          <input class="tool-input" name="sbUrl" placeholder="https://<project-ref>.supabase.co" value="${esc(sc.url)}" autocomplete="off" spellcheck="false">
          <input class="tool-input" name="sbKey" placeholder="Supabase anon / publishable key (eyJ... hoặc sb_publishable_...)" value="${esc(sc.anonKey)}" autocomplete="off" spellcheck="false">
          <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn small" type="submit">Lưu kết nối Supabase</button>${sc.fromLocal ? '<button class="btn ghost small" type="button" data-action="sb-cfg-clear">Xóa cấu hình cục bộ</button>' : ''}</div>
        </form>
      </details>
    </div>`;
  }
  function bannerHTML(fresh) {
    if (user) return '';
    const box = (text, buttons) => `<div class="card" style="margin-bottom:18px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:220px">${text}</span>${buttons}</div>`;
    return fresh
      ? box('<b>Đã học trên máy khác?</b><br><span class="muted">Đăng nhập để tải tiến độ từ Firebase / Supabase về đây.</span>', btn('Đăng nhập', 'sync-login'))
      : box('☁ Tiến độ đang chỉ lưu trên trình duyệt này.', btn('Tạo tài khoản để lưu', 'sync-signup', 'btn ghost small'));
  }

  ACTIONS['sync-signup'] = () => openAccount('signup');
  ACTIONS['sync-login'] = () => openAccount('login');
  ACTIONS['sync-logout'] = () => { logout(); };
  ACTIONS['sync-google'] = () => { socialFirebase('google'); };
  ACTIONS['sync-facebook'] = () => { socialFirebase('facebook'); };
  ACTIONS['sync-sb-google'] = () => { socialSupabase(); };
  ACTIONS['sync-now'] = async () => {
    if (!user) return;
    toast('Đang đồng bộ…');
    try { await pull(); await writeAllRemotes(user, state()); refreshUI(); toast(`Đã đồng bộ lên ${activeCloudsLabel()} ✓`); }
    catch (e) { refreshUI(); toast('Chưa kết nối được máy chủ đồng bộ'); }
  };
  ACTIONS['sb-cfg-clear'] = () => {
    localStorage.removeItem(SB_LOCAL_CFG); sb = null; sbKeyUsed = ''; cloudStatus.supabase = 'idle';
    toast('Đã xóa cấu hình Supabase tùy chỉnh'); refreshUI();
  };

  document.addEventListener('visibilitychange', () => {
    if (!user) return;
    if (document.hidden) flush();
    else if (ready && !dirty && Date.now() - lastPull > PULL_GAP_MS) pull().catch(() => {});
  });
  window.addEventListener('online', () => { if (user) (ready ? flush() : start()); });

  window.HF_SYNC = {
    start, push, flush, afterLesson, footHTML, settingsHTML, bannerHTML,
    signedIn: () => !!user, mergeProgress, mergeSaga,
  };
})();
