/* Gia sư hội thoại Trung–Việt. Model requests go through a Firebase callable function. */
(() => {
  const STORAGE = 'hanflash_ai_tutor_v1';
  const DEFAULTS = {
    level: '1',
    scene: 'daily',
    voiceLang: 'zh-CN',
    messages: [],
  };
  let state = readState();
  let busy = false;
  let recorder = null;
  let tutorClientPromise;

  function readState() {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE) || '{}') }; }
    catch { return { ...DEFAULTS }; }
  }
  function save() { localStorage.setItem(STORAGE, JSON.stringify(state)); }
  function config() { return window.HF_AI_CONFIG || {}; }
  function ready() {
    const c = config();
    return !!(c.firebase?.apiKey && c.firebase?.appId && c.firebase?.appCheckSiteKey);
  }
  async function tutorClient() {
    if (!ready()) throw new Error('Gia sư chưa được cấu hình Firebase.');
    if (!tutorClientPromise) tutorClientPromise = Promise.all([
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js'),
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js'),
    ]).then(([appSdk, checkSdk, functionsSdk]) => {
      const { appCheckSiteKey, ...firebaseOptions } = config().firebase;
      const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(firebaseOptions); // sync.js có thể đã khởi tạo
      checkSdk.initializeAppCheck(app, {
        provider: new checkSdk.ReCaptchaV3Provider(appCheckSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
      const functions = functionsSdk.getFunctions(app, 'asia-southeast1');
      return functionsSdk.httpsCallable(functions, 'aiTutor', { timeout: 30000 });
    });
    return tutorClientPromise;
  }
  function escText(s) { return typeof esc === 'function' ? esc(String(s || '')) : String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function messageHTML(m) {
    if (m.role === 'user') return `<article class="tutor-message user"><span>${escText(m.content)}</span></article>`;
    return `<article class="tutor-message assistant"><span class="hz" lang="zh">${escText(m.zh || '')}</span>${m.py ? `<span class="py" lang="zh-Latn">${escText(m.py)}</span>` : ''}<span class="vi">${escText(m.vi || m.content || '')}</span>${m.note ? `<span class="note">${escText(m.note)}</span>` : ''}${m.zh ? `<button class="btn ghost small" type="button" data-ai-speak="${escText(m.zh)}">🔊 Nghe câu trả lời</button>` : ''}</article>`;
  }
  function greeting() {
    return { role: 'assistant', zh: '你好！我们开始练习吧。', py: 'Nǐ hǎo! Wǒmen kāishǐ liànxí ba.', vi: 'Chào bạn! Hôm nay mình luyện một đoạn hội thoại ngắn nhé.', note: 'Bạn có thể trả lời bằng tiếng Trung hoặc hỏi bằng tiếng Việt.' };
  }
  function view() {
    if (!state.messages.length) state.messages = [greeting()];
    save();
    const configured = ready();
    const level = ['1', '2', '3'].includes(String(state.level)) ? String(state.level) : '1';
    const chat = state.messages.map(messageHTML).join('');
    render(`<div class="tutor-shell">
      <div class="page-head tutor-intro"><div><span class="eyebrow">Thực hành giao tiếp · HánFlash</span><h1>Gia sư tiếng Trung</h1><p class="lead">Nói theo trình độ của bạn. Hỏi bằng tiếng Việt khi bí từ; mỗi lượt có chữ Hán, pinyin và giải thích dễ hiểu.</p></div><span class="tutor-badge">● ${configured ? 'Đã nối gia sư AI' : 'Sắp mở thử nghiệm'}</span></div>
      ${!configured ? `<div class="card" role="status"><b>Gia sư hội thoại AI đang trong giai đoạn chuẩn bị mở thử nghiệm.</b><p class="muted" style="margin:6px 0 12px">Ngay lúc này bạn vẫn có thể luyện phát âm, thu âm đối chiếu và nhận chấm điểm giọng đọc trực tiếp trên trình duyệt (hoạt động ngay, không cần tài khoản):</p><div class="row" style="flex-wrap:wrap;gap:10px"><a class="btn" href="#/tools/pitch">🎙 Soi đường cong thanh điệu &amp; phát âm →</a><a class="btn ghost" href="#/work/scenes">💼 10 tình huống hội thoại công việc →</a></div></div>` : ''}
      <section class="card tutor-controls" aria-label="Thiết lập bài hội thoại">
        <label>Trình độ<select id="aiLevel"><option value="1" ${level === '1' ? 'selected' : ''}>Mới bắt đầu · HSK 1</option><option value="2" ${level === '2' ? 'selected' : ''}>Cơ bản · HSK 2</option><option value="3" ${level === '3' ? 'selected' : ''}>Sơ cấp · HSK 3</option></select></label>
        <label>Tình huống<select id="aiScene"><option value="daily" ${state.scene === 'daily' ? 'selected' : ''}>Làm quen hằng ngày</option><option value="work" ${state.scene === 'work' ? 'selected' : ''}>Giao tiếp nơi làm việc</option><option value="shopping" ${state.scene === 'shopping' ? 'selected' : ''}>Mua đồ / hỏi giá</option><option value="travel" ${state.scene === 'travel' ? 'selected' : ''}>Đi lại / hỏi đường</option></select></label>
        <label>Ngôn ngữ nhận giọng nói<select id="aiVoiceLang"><option value="zh-CN" ${state.voiceLang === 'zh-CN' ? 'selected' : ''}>Tiếng Trung</option><option value="vi-VN" ${state.voiceLang === 'vi-VN' ? 'selected' : ''}>Tiếng Việt</option></select></label>
        <button class="btn ghost small" type="button" data-ai-new>Cuộc trò chuyện mới</button>
        <button class="btn ghost small" type="button" data-ai-delete>Xóa hội thoại</button>
      </section>
      <div class="tutor-prompts" aria-label="Gợi ý bắt đầu"><button type="button" data-ai-prompt="你好，我叫明。">Tự giới thiệu</button><button type="button" data-ai-prompt="这个多少钱？">Hỏi giá món đồ</button><button type="button" data-ai-prompt="请问，会议几点开始？">Hỏi giờ họp</button><button type="button" data-ai-prompt="Em chưa hiểu câu này, giải thích bằng tiếng Việt giúp em nhé.">Nhờ giải thích bằng tiếng Việt</button></div>
      <section class="card mt"><div class="tutor-chat" id="aiChat" aria-live="polite" aria-label="Nội dung hội thoại">${chat}</div>
        <p class="tutor-status" id="aiStatus" role="status" aria-live="polite"></p>
        <form class="tutor-compose" id="aiForm"><textarea id="aiInput" maxlength="500" aria-label="Câu bạn muốn nói" placeholder="Nhập tiếng Trung, pinyin hoặc hỏi bằng tiếng Việt…" ${configured ? '' : 'disabled'}></textarea><button class="btn ghost" type="button" data-ai-mic ${configured ? '' : 'disabled'} aria-label="Nhập bằng giọng nói">🎙 Nói</button><button class="btn send" type="submit" ${configured ? '' : 'disabled'}>Gửi câu →</button></form>
        <p class="tutor-disclosure">Nếu dùng micro, trình duyệt có thể dùng dịch vụ nhận dạng tiếng nói riêng; HánFlash gửi phần chữ nhận dạng lên AI và không gửi bản ghi âm tới Firebase. Lịch sử hội thoại lưu trên thiết bị. Nội dung chữ được gửi tới OpenAI để tạo phản hồi. Firebase chỉ giữ bộ đếm tổng lượt AI theo ngày. Gia sư bản này chưa chấm đường thanh điệu từ âm thanh.</p>
      </section>
    </div>`);
    const chatEl = $('#aiChat'); if (chatEl) chatEl.scrollTop = chatEl.scrollHeight;
  }
  function setStatus(s) { const el = $('#aiStatus'); if (el) el.textContent = s; }
  function scrollChat() { const el = $('#aiChat'); if (el) el.scrollTop = el.scrollHeight; }
  function contentForContext(m) {
    if (m.role === 'user') return m.content;
    return [m.zh, m.py, m.vi, m.note].filter(Boolean).join('\n');
  }
  async function send(text) {
    const content = String(text || '').trim().slice(0, 500);
    if (!content || busy) return;
    state.level = $('#aiLevel')?.value || state.level;
    state.scene = $('#aiScene')?.value || state.scene;
    state.voiceLang = $('#aiVoiceLang')?.value || state.voiceLang;
    state.messages.push({ role: 'user', content });
    if (state.messages.length > 80) state.messages.splice(0, state.messages.length - 80);
    save(); view(); busy = true; setStatus('Gia sư đang chuẩn bị câu trả lời…');
    const submit = $('#aiForm button[type="submit"]'); if (submit) submit.disabled = true;
    try {
      const payload = {
        level: Number(state.level),
        scene: state.scene,
        messages: state.messages.slice(-13).map(m => ({ role: m.role, content: contentForContext(m) })).filter(m => m.content),
      };
      const callTutor = await tutorClient();
      const result = await callTutor(payload);
      state.messages.push({ role: 'assistant', ...result.data.reply });
      if (state.messages.length > 80) state.messages.splice(0, state.messages.length - 80);
      save(); view(); setStatus('');
    } catch (err) {
      if (state.messages.at(-1)?.role === 'user' && state.messages.at(-1).content === content) state.messages.pop();
      save(); view(); const input = $('#aiInput'); if (input) input.value = content;
      setStatus(`${err.message || 'Có lỗi kết nối.'} Câu vừa gửi vẫn nằm trên thiết bị; hãy thử gửi lại.`);
      const retry = $('#aiForm button[type="submit"]'); if (retry) retry.textContent = 'Thử gửi lại →';
    } finally {
      busy = false;
      const submit = $('#aiForm button[type="submit"]'); if (submit) { submit.disabled = false; submit.textContent = 'Gửi câu →'; }
      scrollChat();
    }
  }
  async function deleteConversation() {
    if (!confirm('Xóa nội dung hội thoại đang lưu trên thiết bị? Hệ thống không lưu bản chép lời trên máy chủ.')) return;
    state.messages = [greeting()]; save(); view();
  }
  function listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setStatus('Trình duyệt này chưa hỗ trợ nhập giọng nói. Hãy dùng Chrome hoặc Edge.'); return; }
    if (recorder) { recorder.stop(); recorder = null; return; }
    state.voiceLang = $('#aiVoiceLang')?.value || state.voiceLang;
    recorder = new SR(); recorder.lang = state.voiceLang; recorder.interimResults = false; recorder.maxAlternatives = 1;
    setStatus(state.voiceLang === 'vi-VN' ? 'Đang nghe tiếng Việt…' : 'Đang nghe tiếng Trung…');
    recorder.onresult = e => { const input = $('#aiInput'); if (input) { input.value = `${input.value}${input.value ? ' ' : ''}${e.results[0][0].transcript}`; input.focus(); } setStatus('Đã nhận dạng xong. Kiểm tra câu rồi bấm Gửi.'); };
    recorder.onerror = e => setStatus(e.error === 'not-allowed' ? 'Hãy cấp quyền micro cho trang này.' : 'Không nhận được giọng nói. Bạn có thể nhập câu bằng bàn phím.');
    recorder.onend = () => { recorder = null; };
    recorder.start();
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) { setStatus('Trình duyệt chưa có chức năng đọc văn bản.'); return; }
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = .82; speechSynthesis.speak(u);
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'aiForm') return;
    e.preventDefault(); const input = $('#aiInput'); const value = input?.value || ''; if (input) input.value = ''; send(value);
  });
  document.addEventListener('click', e => {
    const prompt = e.target.closest('[data-ai-prompt]');
    if (prompt) { const input = $('#aiInput'); if (input) { input.value = prompt.dataset.aiPrompt; input.focus(); } return; }
    const speakBtn = e.target.closest('[data-ai-speak]'); if (speakBtn) return speak(speakBtn.dataset.aiSpeak);
    if (e.target.closest('[data-ai-mic]')) return listen();
    if (e.target.closest('[data-ai-new]')) { state.messages = [greeting()]; save(); return view(); }
    if (e.target.closest('[data-ai-delete]')) return deleteConversation();
  });
  document.addEventListener('change', e => {
      if (e.target.id === 'aiLevel' || e.target.id === 'aiScene' || e.target.id === 'aiVoiceLang') { state.level = $('#aiLevel')?.value || state.level; state.scene = $('#aiScene')?.value || state.scene; state.voiceLang = $('#aiVoiceLang')?.value || state.voiceLang; save(); }
  });
  window.HFAI = { view };
})();
