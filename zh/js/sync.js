/* Tài khoản đơn giản (tên đăng nhập + mật khẩu) + đồng bộ tiến độ lên Firestore (progress/{uid}).
   Không cần email thật, không OTP: tên đăng nhập được đổi thành địa chỉ nội bộ <tên>@hanflash.app
   cho Firebase Email/Password. Khách vẫn học bằng localStorage như cũ; SDK Firebase chỉ tải
   khi người dùng mở form tài khoản hoặc đã đăng nhập từ trước trên máy này. */
(() => {
  const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const DOMAIN = 'hanflash.app';
  const USER_KEY = 'hanflash_sync_user';     // {uid, name} của lần đăng nhập gần nhất
  const SNOOZE_KEY = 'hanflash_sync_snooze'; // lúc hiện lời mời gần nhất
  const SNOOZE_MS = 3 * 864e5;
  const PULL_GAP_MS = 30e3;

  let fb = null;
  let user = readUser();
  let ready = false;   // đã đối chiếu với bản trên tài khoản, được phép ghi đè
  let dirty = false, pushing = false, timer = null, lastPull = 0;

  function readUser() { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; } }
  function writeUser(u) {
    user = u;
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u)); else localStorage.removeItem(USER_KEY);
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
  /* Gộp tiến độ Saga từ hai thiết bị: giữ màn xa hơn cho từng chuẩn HSK và giữ cấp nhớ cao hơn cho từng từ */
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
  /* "Học xa hơn": XP + bài lộ trình đã xong + số từ đã gặp + tiến độ Saga. */
  const score = s => (s.xp || 0)
    + 100 * Object.values(s.units || {}).filter(v => v === true).length
    + Object.keys(s.wordMemory || {}).length
    + 100 * Object.keys((s.journey && s.journey.stars) || {}).length
    + sagaScore(s.saga);
  /* Tiến độ Hành trình: bài đã xong (có sao) rồi tới chặng đang học. Khi gộp luôn giữ bản xa hơn, sao lấy mức cao nhất. */
  const jRank = j => j ? Object.keys(j.stars || {}).length * 10 + (j.step || 1) : -1;
  const jSig = j => j ? jRank(j) + '|' + j.cur + '|' + Object.values(j.stars || {}).reduce((a, b) => a + b, 0) : '';
  function mergeJourney(a, b) {
    if (!a || !b) return a || b;
    const win = jRank(b) > jRank(a) ? b : a, stars = { ...(a.stars || {}) };
    for (const k in (b.stars || {})) stars[k] = Math.max(stars[k] || 0, b.stars[k]);
    return { ...win, stars };
  }
  /* "Mẹ Lan" → "melan": bỏ dấu, chữ thường, bỏ khoảng trắng. */
  const normName = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/\s+/g, '');
  const nameOf = u => (u.email && u.email.endsWith('@' + DOMAIN) ? u.email.replace('@' + DOMAIN, '') : '')
    || u.displayName || u.email || u.uid.slice(0, 6);
  /* Bật/tắt nút đăng nhập mạng xã hội. Facebook cần App ID + App Secret của Meta trong Firebase Console trước khi bật. */
  const SOCIAL = { google: true, facebook: false };

  function firebase() {
    if (fb) return fb;
    const cfg = (window.HF_AI_CONFIG || {}).firebase || {};
    fb = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')])
      .then(([a, au, fs]) => {
        const { appCheckSiteKey, ...opts } = cfg;
        const app = a.getApps().length ? a.getApp() : a.initializeApp(opts);
        return { auth: au.getAuth(app), db: fs.getFirestore(app), au, fs };
      });
    fb.catch(() => { fb = null; });
    return fb;
  }

  async function readRemote(uid) {
    const { db, fs } = await firebase();
    const snap = await fs.getDoc(fs.doc(db, 'progress', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    try { return { data: JSON.parse(d.progress), updatedAt: d.updatedAt || 0 }; } catch { return null; }
  }
  async function writeRemote(uid) {
    const { db, fs } = await firebase();
    const s = state();
    await fs.setDoc(fs.doc(db, 'progress', uid), {
      v: 1, progress: JSON.stringify(s), updatedAt: s.updatedAt || Date.now(), score: score(s),
    });
  }

  function refreshUI() {
    renderRailFoot();
    if (/^(settings|start)?$/.test(location.hash.replace(/^#\/?/, ''))) router();
  }

  /* Lần đầu đăng nhập trên máy này: giữ bản học xa hơn, không hỏi người dùng. */
  async function afterLogin(u) {
    writeUser({ uid: u.uid, name: nameOf(u) });
    let remote;
    try { remote = await readRemote(u.uid); }
    catch (e) { refreshUI(); return toast('Đã đăng nhập nhưng chưa đồng bộ được. Sẽ thử lại khi có mạng.'); }
    let msg;
    if (!remote) { await writeRemote(u.uid); msg = 'Đã lưu tiến độ vào tài khoản ✓'; }
    else {
      const local = state(), localWins = score(local) > score(remote.data);
      const mj = mergeJourney(local.journey, remote.data.journey);
      const ms = mergeSaga(local.saga, remote.data.saga, !localWins);
      if (localWins) {
        const jChg = jSig(mj) !== jSig(local.journey), sChg = sagaSig(ms) !== sagaSig(local.saga);
        if (jChg || sChg) { local.journey = mj; local.saga = ms; syncWordMemFromSaga(local); local.updatedAt = Date.now(); }
        await writeRemote(u.uid); msg = 'Đã giữ tiến độ trên máy này (học xa hơn) ✓';
      } else {
        const changed = jSig(mj) !== jSig(remote.data.journey) || sagaSig(ms) !== sagaSig(remote.data.saga);
        const next = changed ? { ...remote.data, journey: mj, saga: ms, updatedAt: Date.now() } : remote.data;
        syncWordMemFromSaga(next);
        window.HF_STATE.replace(next);
        if (changed) await writeRemote(u.uid);
        msg = 'Đã tải tiến độ từ tài khoản ✓';
      }
    }
    ready = true; lastPull = Date.now();
    refreshUI(); toast(msg);
    if (dirty) flush();
  }

  /* Các lần mở sau: lấy bản mới hơn theo thời điểm cập nhật. */
  async function pull() {
    if (!user) return;
    const remote = await readRemote(user.uid);
    lastPull = Date.now();
    const s = state();
    if (!remote) await writeRemote(user.uid);
    else {
      const remoteNewer = remote.updatedAt > (s.updatedAt || 0);
      const mj = mergeJourney(s.journey, remote.data.journey);
      const ms = mergeSaga(s.saga, remote.data.saga, remoteNewer);
      const base = remoteNewer ? remote.data : s;
      const changed = jSig(mj) !== jSig(base.journey) || sagaSig(ms) !== sagaSig(base.saga);
      if (remoteNewer) {
        const next = changed ? { ...remote.data, journey: mj, saga: ms, updatedAt: Date.now() } : remote.data;
        syncWordMemFromSaga(next);
        window.HF_STATE.replace(next);
        toast('Đã cập nhật tiến độ từ máy khác');
      } else if (changed) { s.journey = mj; s.saga = ms; syncWordMemFromSaga(s); s.updatedAt = Date.now(); }
      if (changed || (!remoteNewer && (s.updatedAt || 0) > remote.updatedAt)) await writeRemote(user.uid);
    }
    ready = true;
    if (dirty) flush();
  }

  /* ---------- Form tài khoản ---------- */
  function openAccount(mode = 'signup', intro = '') {
    firebase().catch(() => {}); // tải sẵn SDK trong lúc người dùng gõ
    const signup = mode === 'signup';
    openModal(`<span class="eyebrow">Tài khoản HánFlash</span><h2>${signup ? 'Tạo tài khoản' : 'Đăng nhập'}</h2>
      ${intro ? `<p>${intro}</p>` : ''}
      ${SOCIAL.google || SOCIAL.facebook ? `<div class="row mt" style="flex-wrap:wrap;gap:10px">
        ${SOCIAL.google ? '<button class="btn ghost" type="button" data-action="sync-google" style="flex:1;min-width:180px"><b style="color:#4285F4">G</b>&nbsp; Tiếp tục với Google</button>' : ''}
        ${SOCIAL.facebook ? '<button class="btn ghost" type="button" data-action="sync-facebook" style="flex:1;min-width:180px"><b style="color:#1877F2">f</b>&nbsp; Tiếp tục với Facebook</button>' : ''}
      </div>
      <p class="sync-social-err" role="alert" style="color:var(--bad);margin:8px 0 0;min-height:1.2em"></p>
      <p class="muted" style="text-align:center;margin:6px 0 0">— hoặc dùng tên và mật khẩu —</p>` : ''}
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
      ${signup ? '<p class="muted" style="font-size:.82rem;margin-top:12px">Hãy ghi nhớ mật khẩu: vì không dùng email nên HánFlash không gửi lại mật khẩu được.</p>' : ''}`);
    setTimeout(() => { const i = $('#modalCard input[name=u]'); if (i) i.focus(); }, 50);
  }

  function authError(code) {
    if (/email-already-in-use/.test(code)) return 'Tên này đã có người dùng. Chọn tên khác hoặc bấm “Đăng nhập”.';
    if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return 'Sai tên đăng nhập hoặc mật khẩu.';
    if (/weak-password/.test(code)) return 'Mật khẩu cần ít nhất 6 ký tự.';
    if (/too-many-requests/.test(code)) return 'Thử sai quá nhiều lần. Đợi vài phút rồi thử lại.';
    if (/network-request-failed/.test(code)) return 'Mất mạng, chưa kết nối được.';
    if (/operation-not-allowed/.test(code)) return 'Cách đăng nhập này chưa được bật cho HánFlash.';
    if (/account-exists-with-different-credential/.test(code)) return 'Email này đã dùng cách đăng nhập khác (Google hoặc Facebook). Hãy chọn cách đó.';
    if (/popup-blocked/.test(code)) return 'Trình duyệt chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi bấm lại.';
    if (/unauthorized-domain/.test(code)) return 'Tên miền này chưa được phép đăng nhập.';
    return 'Chưa thực hiện được (' + (code || 'lỗi') + ').';
  }

  document.addEventListener('submit', async e => {
    const form = e.target;
    if (!form.dataset || !form.dataset.syncForm) return;
    e.preventDefault();
    const signup = form.dataset.syncForm === 'signup';
    const err = form.querySelector('.sync-err'), btn = form.querySelector('button:not([type])');
    const name = normName(form.u.value), pass = form.p.value;
    if (!/^[a-z0-9._]{3,20}$/.test(name)) { err.textContent = 'Tên đăng nhập 3–20 ký tự, chỉ gồm chữ không dấu, số, dấu chấm hoặc gạch dưới.'; return; }
    if (pass.length < 6) { err.textContent = 'Mật khẩu cần ít nhất 6 ký tự.'; return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Đang xử lý…';
    try {
      const f = await firebase();
      const email = name + '@' + DOMAIN;
      const cred = signup
        ? await f.au.createUserWithEmailAndPassword(f.auth, email, pass)
        : await f.au.signInWithEmailAndPassword(f.auth, email, pass);
      closeModal();
      await afterLogin(cred.user);
    } catch (ex) {
      err.textContent = ex && ex.code ? authError(ex.code) : 'Không tải được dịch vụ tài khoản. Kiểm tra kết nối mạng.';
      btn.disabled = false; btn.textContent = signup ? 'Tạo tài khoản' : 'Đăng nhập';
    }
  });

  /* Google / Facebook qua cửa sổ bật lên (authDomain = firebaseapp.com, đã nằm trong danh sách redirect của OAuth). */
  async function social(kind) {
    const err = $('#modalCard .sync-social-err');
    const say = t => { if (err) err.textContent = t; else toast(t); };
    let f;
    try { f = await firebase(); } catch { return say('Không tải được dịch vụ tài khoản. Kiểm tra kết nối mạng.'); }
    const provider = kind === 'google' ? new f.au.GoogleAuthProvider() : new f.au.FacebookAuthProvider();
    if (kind === 'google') provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const cred = await f.au.signInWithPopup(f.auth, provider);
      closeModal();
      await afterLogin(cred.user);
    } catch (e) {
      if (/popup-closed-by-user|cancelled-popup-request/.test(e.code || '')) return;
      console.error(e); say(authError(e.code || ''));
    }
  }

  async function logout() {
    if (!confirm('Đăng xuất? Tiến độ vẫn nằm trong tài khoản của bạn; máy này sẽ trở về trạng thái chưa học.')) return;
    try {
      await flush();
      const f = await firebase();
      await f.au.signOut(f.auth);
    } catch (e) { /* vẫn đăng xuất ở máy này */ }
    writeUser(null); ready = false; dirty = false;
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
    try { await writeRemote(user.uid); } catch (e) { ok = false; dirty = true; }
    pushing = false;
    if (ok && dirty) push(); // có thay đổi mới trong lúc đang ghi
  }

  /* Gọi sau khi app khởi động xong (learn.js). */
  async function start() {
    if (!user) return;
    try {
      const f = await firebase();
      await f.auth.authStateReady();
      const u = f.auth.currentUser;
      if (!u) { writeUser(null); refreshUI(); return; } // phiên đăng nhập đã hết
      if (user.uid !== u.uid) return afterLogin(u);
      await pull();
    } catch (e) { /* ngoại tuyến: học tiếp trên máy, có mạng sẽ đẩy lên */ }
  }

  /* Mời tạo tài khoản ngay sau khi xong một bài — tối đa 3 ngày một lần. */
  function afterLesson() {
    if (user) return;
    if (Date.now() - (+localStorage.getItem(SNOOZE_KEY) || 0) < SNOOZE_MS) return;
    setTimeout(() => {
      if (user || !$('#modal').hidden) return;
      localStorage.setItem(SNOOZE_KEY, String(Date.now()));
      openAccount('signup', 'Bạn vừa xong một bài! Tạo tài khoản để tiến độ không bị mất khi đổi điện thoại, máy tính hay trình duyệt.');
    }, 1500);
  }

  const btn = (label, action, cls = 'btn') => `<button class="${cls}" data-action="${action}">${label}</button>`;
  function footHTML() {
    return user
      ? `<div style="margin-top:10px;font-size:.76rem">☁ Tiến độ lưu vào tài khoản <b>${esc(user.name)}</b></div>`
      : `<div style="margin-top:10px">${btn('☁ Lưu tiến độ', 'sync-signup', 'btn ghost small')}</div>`;
  }
  function settingsHTML() {
    return `<div class="card section"><h3>Tài khoản & đồng bộ</h3>${user
      ? `<p class="muted">Đang đăng nhập: <b>${esc(user.name)}</b>. Tiến độ tự lưu vào tài khoản và hiện ra trên mọi máy bạn đăng nhập.</p>
         <div class="row">${btn('Đăng xuất', 'sync-logout', 'btn ghost')}</div>`
      : `<p class="muted">Chưa đăng nhập: tiến độ chỉ nằm trên trình duyệt này và sẽ mất nếu bạn đổi máy. Tạo tài khoản (chỉ cần tên và mật khẩu) để học tiếp ở bất kỳ đâu.</p>
         <div class="row">${btn('Tạo tài khoản', 'sync-signup')}${btn('Đăng nhập', 'sync-login', 'btn ghost')}</div>`}</div>`;
  }
  /* Dải nhắc trên trang đầu cho người chưa đăng nhập (đặc biệt khi mở trên máy mới). */
  function bannerHTML(fresh) {
    if (user) return '';
    const box = (text, buttons) => `<div class="card" style="margin-bottom:18px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:220px">${text}</span>${buttons}</div>`;
    return fresh
      ? box('<b>Đã học trên máy khác?</b><br><span class="muted">Đăng nhập để tải tiến độ của bạn về đây.</span>', btn('Đăng nhập', 'sync-login'))
      : box('☁ Tiến độ đang chỉ lưu trên máy này.', btn('Tạo tài khoản để lưu', 'sync-signup', 'btn ghost small'));
  }

  ACTIONS['sync-signup'] = () => openAccount('signup');
  ACTIONS['sync-login'] = () => openAccount('login');
  ACTIONS['sync-logout'] = () => { logout(); };
  ACTIONS['sync-google'] = () => { social('google'); };
  ACTIONS['sync-facebook'] = () => { social('facebook'); };
  document.addEventListener('visibilitychange', () => {
    if (!user) return;
    if (document.hidden) flush();
    else if (ready && !dirty && Date.now() - lastPull > PULL_GAP_MS) pull().catch(() => {});
  });
  window.addEventListener('online', () => { if (user) (ready ? flush() : start()); });

  window.HF_SYNC = { start, push, flush, afterLesson, footHTML, settingsHTML, bannerHTML, signedIn: () => !!user };
})();
