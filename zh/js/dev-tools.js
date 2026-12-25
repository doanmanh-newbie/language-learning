/* =========================================================
   HánFlash — Chế độ Dev / QA Test (?dev=1 hoặc #/dev)
   - Không hiển thị với người dùng thường; chỉ kích hoạt khi mở link ?dev=1 hoặc #/dev.
   - Mở khóa toàn bộ màn Nhập môn, HSK 1–4 & BCT(A), cho phép bỏ qua bước học / xong màn ngay,
     nhảy nhanh bất kỳ cấp nào, giả lập SRS đến hạn ôn, hoặc reset trắng tiến độ để test.
   ========================================================= */
(function () {
  const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const KEY = 'hf_dev_mode';
  if (!IS_LOCAL) {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    return;
  }
  const isDevOn = () => {
    try { return sessionStorage.getItem(KEY) === '1' || /[?&]dev=1(?:&|$)/.test(location.search); }
    catch (e) { return false; }
  };
  const setDevOn = on => {
    try {
      if (on) sessionStorage.setItem(KEY, '1');
      else sessionStorage.removeItem(KEY);
    } catch (e) {}
    renderBar();
  };
  if (/[?&]dev=1(?:&|$)/.test(location.search) || /^#\/dev(?:\/|$)/.test(location.hash)) {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  }

  const J = window.JOURNEY_APP;

  function ensureStyle() {
    if (document.getElementById('hfDevCss')) return;
    const st = document.createElement('style');
    st.id = 'hfDevCss';
    st.textContent = `
      .hf-devbar{position:fixed;top:64px;right:16px;z-index:85;display:flex;align-items:center;gap:5px;flex-wrap:wrap;max-width:calc(100vw - 32px);
        background:#111827e8;color:#f9fafb;border:1.5px solid #f59e0b;border-radius:12px;padding:4px 8px;
        font-family:"Nunito",system-ui,sans-serif;font-size:.72rem;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,.28);backdrop-filter:blur(6px)}
      .hf-devbar a,.hf-devbar button{background:#1f2937;color:#fef3c7;border:1px solid #374151;border-radius:8px;padding:4px 8px;min-height:28px;
        font:inherit;cursor:pointer;text-decoration:none;white-space:nowrap}
      .hf-devbar button:hover,.hf-devbar a:hover{background:#374151;border-color:#f59e0b}
      .hf-devbar .dev-tag{color:#fbbf24;margin-right:2px}
      .hf-devbar.mini{padding:4px 6px}
      @media (max-width:820px){.hf-devbar{top:60px;right:10px;max-width:calc(100vw - 20px)}}
    `;
    document.head.appendChild(st);
  }

  let barCollapsed = false;
  function renderBar() {
    const old = document.getElementById('hfDevBar');
    if (old) old.remove();
    if (!isDevOn()) return;
    ensureStyle();
    const inPlay = /^#\/(nhapmon|hoc|on)\//.test(location.hash);
    const inReview = /^#\/review\/session/.test(location.hash);
    const bar = document.createElement('div');
    bar.id = 'hfDevBar';
    bar.className = 'hf-devbar' + (barCollapsed ? ' mini' : '');
    bar.innerHTML = barCollapsed
      ? `<button type="button" data-dev="toggle-bar" title="Mở thanh Dev">🧪 DEV</button>`
      : `<button type="button" data-dev="toggle-bar" class="dev-tag" title="Thu gọn thanh Dev" style="background:transparent;border:0;padding:2px 4px">🧪 DEV</button>
      ${inPlay ? '<button type="button" data-dev="skip-step">⏭ Bỏ qua bước</button><button type="button" data-dev="complete-man">✓ Xong màn ngay</button>' : ''}
      ${inReview ? '<button type="button" data-dev="skip-review">⏭ Bỏ qua thẻ</button>' : ''}
      <a href="#/dev">Bảng QA</a>
      <a href="#/">Map</a>
      <button type="button" data-dev="off" title="Tắt chế độ Dev">✕</button>`;
    document.body.appendChild(bar);
  }

  function viewDev() {
    setDevOn(true);
    if (J && !J.ready()) {
      render(`<div class="empty"><span class="hz">测</span><h2>Đang mở bảng Dev / QA…</h2></div>`);
      return J.load().then(viewDev).catch(() => toast('Chưa tải được dữ liệu'));
    }
    const base = location.origin + location.pathname;
    const devUrl = base + '?dev=1';
    const g = J ? J.st() : null;
    const p = J ? J.pos() : null;
    const tr = J ? J.track() : null;
    const curLabel = tr && p && tr.flat[p.m] ? `${J.label(tr.flat[p.m])} (${tr.flat[p.m].lv.tag})` : 'Hoàn thành';

    render(`<div class="page-head"><div><span class="eyebrow">Chế độ Kiểm thử · Dev / QA</span>
      <h1>Bảng điều khiển Dev Test</h1>
      <p class="lead">Toàn bộ màn trên Saga Map đã được <b>mở khóa</b> trong phiên này. Dùng thanh công cụ nổi ở góc dưới trái để bỏ qua bước học hoặc đánh dấu xong màn ngay lập tức.</p></div></div>

      <div class="card section">
        <h3>Link chia sẻ nhanh cho Dev / QA</h3>
        <div class="row mt" style="flex-wrap:wrap;gap:8px;align-items:center">
          <code style="flex:1;min-width:220px;padding:8px 10px;border-radius:10px;background:var(--bg-elev,rgba(0,0,0,.05));word-break:break-all">${esc(devUrl)}</code>
          <button class="btn small" type="button" data-dev="copy-link" data-url="${esc(devUrl)}">📋 Chép link Dev</button>
          <button class="btn ghost small" type="button" data-dev="off">Tắt Dev Mode</button>
        </div>
        <p class="muted mt" style="font-size:.84rem">Trạng thái hiện tại: <b>${esc(curLabel)}</b> · Chuẩn <b>${esc(g ? g.std.toUpperCase() : 'HSK3')}</b> · Nhánh <b>${esc(g && g.sect === 'bct' ? 'BCT (A)' : 'HSK 4')}</b> · XP: <b>${S.xp || 0}</b> · Từ SRS: <b>${Object.keys(S.wordMemory || {}).length}</b></p>
      </div>

      <div class="card section">
        <h3>1. Bỏ qua cách học & Nhảy nhanh trạng thái tiến độ</h3>
        <div class="row mt" style="flex-wrap:wrap;gap:8px">
          <button class="btn small" type="button" data-dev="jump" data-lv="0" data-man="1">P0 · Nhập môn</button>
          <button class="btn small" type="button" data-dev="jump" data-lv="1" data-man="1">H1 · Màn ${tr && tr.levels[0] ? tr.levels[0].mans[0].no : 1}</button>
          <button class="btn small" type="button" data-dev="jump" data-lv="2" data-man="1">H2 · Màn ${tr && tr.levels[1] ? tr.levels[1].mans[0].no : 52}</button>
          <button class="btn small" type="button" data-dev="jump" data-lv="3" data-man="1">H3 · Màn ${tr && tr.levels[2] ? tr.levels[2].mans[0].no : 127}</button>
          <button class="btn small" type="button" data-dev="jump-branch" data-sect="hsk">H4 · Màn ${tr && tr.levels[3] ? tr.levels[3].mans[0].no : 222}</button>
          <button class="btn small" type="button" data-dev="jump-branch" data-sect="bct">BCT (A) · Màn ${tr && tr.levels[3] ? tr.levels[3].mans[0].no : 222}</button>
        </div>
        <div class="row mt" style="flex-wrap:wrap;gap:8px">
          <button class="btn ghost small" type="button" data-dev="make-due">⏰ Giả lập 5 màn đến hạn ôn</button>
          <button class="btn ghost small" type="button" data-dev="seed-mix-due">🎯 12 từ + 5 chữ đến hạn</button>
          <button class="btn ghost small" type="button" data-dev="seed-backlog">📚 65 từ tồn đọng (Backlog)</button>
          <button class="btn ghost small" type="button" data-dev="clear-due">✓ Gỡ toàn bộ hạn ôn (0 thẻ)</button>
          <button class="btn ghost small" type="button" data-dev="audit-srs">🔍 Kiểm tra đồng bộ SRS</button>
          <button class="btn ghost small" type="button" data-dev="boost-xp">🔥 +500 XP & Streak 7 ngày</button>
          <button class="btn ghost small" style="color:var(--bad)" type="button" data-dev="reset-all">🗑 Reset tiến độ trắng (Test người mới)</button>
        </div>
      </div>

      <div class="card section">
        <h3>2. Mở thẳng màn học bất kỳ theo số màn nối tiếp (1–${tr ? tr.flat.length : 318})</h3>
        <form data-dev-open="1" class="row mt" style="flex-wrap:wrap;gap:8px;align-items:center">
          <label>Màn số <input name="seq" type="number" min="1" max="${tr ? tr.flat.length : 318}" value="52" class="tool-input" style="width:100px;display:inline-block;padding:6px 10px"></label>
          <button class="btn small" type="submit">Vào học thử →</button>
        </form>
      </div>

      <div class="card section">
        <h3>3. Lối tắt kiểm thử toàn bộ tính năng</h3>
        <div class="grid g3 rot mt">
          <a class="card feature" href="#/"><h3>🗺 Saga Map</h3><p>Bản đồ liền mạch 3 lớp (mở sẵn)</p></a>
          <a class="card feature" href="#/nhapmon/1"><h3>拼 Nhập môn 1–4</h3><p>Pinyin, thanh điệu, viết nét</p></a>
          <a class="card feature" href="#/dauvao"><h3>🎯 Đầu vào 3 phút</h3><p>Bài xếp lớp thích ứng 16 câu</p></a>
          <a class="card feature" href="#/thithu"><h3>📝 Thi thử cuối cấp</h3><p>5 bộ đề Nghe · Đọc · Viết</p></a>
          <a class="card feature" href="#/doc"><h3>📖 Tàng Kinh Các</h3><p>10 truyện & chat WeChat chạm tra từ</p></a>
          <a class="card feature" href="#/tools/dict"><h3>📚 Từ điển 122k</h3><p>Tra CVDICT tĩnh không cần server</p></a>
          <a class="card feature" href="#/practice"><h3>🎯 Luyện tập</h3><p>Nghe chép, nhớ viết, đặt câu, BCT</p></a>
          <a class="card feature" href="#/settings"><h3>☁ Đồng bộ kép</h3><p>Firebase + Supabase + Google/FB</p></a>
          <a class="card feature" href="#/tutor"><h3>🤖 Gia sư AI</h3><p>Hội thoại theo tình huống</p></a>
        </div>
      </div>`);
    renderBar();
  }

  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-dev-open]');
    if (!f) return;
    e.preventDefault();
    const seq = Math.max(1, +f.seq.value || 1);
    location.hash = `#/hoc/${seq}`;
  });

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-dev]');
    if (!el) return;
    const act = el.dataset.dev;
    if (act === 'toggle-bar') {
      barCollapsed = !barCollapsed;
      renderBar();
      return;
    }
    if (act === 'skip-review') {
      if (window.HF_DEV_REVIEW && window.HF_DEV_REVIEW.skip()) toast('Dev: Đã bỏ qua thẻ ôn ⏭');
      return;
    }
    if (act === 'off') {
      setDevOn(false);
      toast('Đã tắt chế độ Dev');
      if (/^#\/dev/.test(location.hash)) location.hash = '#/';
      else if (typeof router === 'function') router();
      return;
    }
    if (act === 'copy-link') {
      navigator.clipboard && navigator.clipboard.writeText(el.dataset.url || '').then(() => toast('Đã chép link Dev ✓')).catch(() => toast(el.dataset.url));
      return;
    }
    if (act === 'skip-step') {
      if (window.HF_DEV_PLAY && window.HF_DEV_PLAY.skipStep()) toast('Dev: Đã bỏ qua bước hiện tại ⏭');
      return;
    }
    if (act === 'complete-man') {
      if (window.HF_DEV_PLAY && window.HF_DEV_PLAY.completeNow()) return;
      toast('Đang không ở trong màn học');
      return;
    }
    if (!J) return;
    if (act === 'jump') {
      const lv = +el.dataset.lv, man = +el.dataset.man || 1;
      J.placeAt(lv, man, lv > 1);
      toast(`Dev: Đã đặt vị trí tại Cấp ${lv} · Màn ${man}`);
      return viewDev();
    }
    if (act === 'jump-branch') {
      J.st().sect = el.dataset.sect;
      J.placeAt(4, 1, true);
      toast(`Dev: Đã chuyển sang Cấp IV (${el.dataset.sect === 'bct' ? 'BCT A' : 'HSK 4'})`);
      return viewDev();
    }
    if (act === 'make-due') {
      const tr = J.track(), past = Date.now() - 3600e3;
      const g = J.st();
      g.intro.m = J.INTRO_MANS.length;
      if (J.pos().m < 5) J.placeAt(1, 6, false);
      tr.flat.slice(0, 5).forEach(m => m.words.forEach(w => {
        g.mem[w.hz] = { l: 1, d: past };
        S.wordMemory[w.hz] = { box: 0, due: today(), dueAt: past };
      }));
      save(); if (typeof updateBadge === 'function') updateBadge();
      toast('Dev: Đã tạo 5 màn đến hạn ôn ⏰');
      return viewDev();
    }
    if (act === 'seed-mix-due') {
      const tr = J.track(), past = Date.now() - 3600e3, future = Date.now() + 7 * 86400e3, g = J.st();
      g.intro.m = J.INTRO_MANS.length;
      if (J.pos().m < 3) J.placeAt(1, 4, false);
      for (const hz of Object.keys(g.mem || {})) {
        g.mem[hz].d = future;
        if (S.wordMemory[hz]) { S.wordMemory[hz].dueAt = future; S.wordMemory[hz].due = fmtDate(new Date(future)); }
      }
      for (const hz of Object.keys(S.wordMemory || {})) {
        S.wordMemory[hz].dueAt = future; S.wordMemory[hz].due = fmtDate(new Date(future));
      }
      const ws = tr.flat.slice(0, 3).flatMap(m => m.words).slice(0, 12);
      ws.forEach((w, idx) => {
        const lv = (idx % 3) + 1;
        g.mem[w.hz] = { l: lv, d: past };
        S.wordMemory[w.hz] = { box: lv - 1, due: today(), dueAt: past };
      });
      S.charMemory = S.charMemory || {};
      ['一', '人', '口', '大', '学'].forEach(c => { S.charMemory[c] = { box: 0, due: today() }; });
      save(); if (typeof updateBadge === 'function') updateBadge();
      toast('Dev: Đã tạo đúng 12 từ + 5 chữ đến hạn ôn');
      return viewDev();
    }
    if (act === 'seed-backlog') {
      const tr = J.track(), past = Date.now() - 7200e3, g = J.st();
      g.intro.m = J.INTRO_MANS.length;
      if (J.pos().m < 7) J.placeAt(1, 8, false);
      tr.flat.slice(0, 7).flatMap(m => m.words).slice(0, 65).forEach((w, idx) => {
        const lv = (idx % 4) + 1;
        g.mem[w.hz] = { l: lv, d: past };
        S.wordMemory[w.hz] = { box: lv - 1, due: today(), dueAt: past };
      });
      save(); if (typeof updateBadge === 'function') updateBadge();
      toast('Dev: Đã tạo 65 từ tồn đọng (Backlog)');
      return viewDev();
    }
    if (act === 'audit-srs') {
      const g = J.st();
      const sagaKeys = Object.keys(g.mem || {});
      const wmKeys = Object.keys(S.wordMemory || {});
      let drift = 0;
      for (const hz of sagaKeys) {
        const sm = g.mem[hz], wm = S.wordMemory[hz];
        if (!wm || wm.box !== sm.l - 1 || wm.dueAt !== sm.d) drift++;
      }
      toast(`SRS Audit: Saga=${sagaKeys.length} · WM=${wmKeys.length} · Lệch=${drift}`);
      return;
    }
    if (act === 'clear-due') {
      const g = J.st(), future = Date.now() + 7 * 86400e3;
      for (const hz of Object.keys(g.mem || {})) {
        g.mem[hz].d = future;
        if (S.wordMemory[hz]) { S.wordMemory[hz].dueAt = future; S.wordMemory[hz].due = fmtDate(new Date(future)); }
      }
      for (const hz of Object.keys(S.wordMemory || {})) {
        S.wordMemory[hz].dueAt = future; S.wordMemory[hz].due = fmtDate(new Date(future));
      }
      for (const c of Object.keys(S.charMemory || {})) {
        S.charMemory[c].due = fmtDate(new Date(future));
      }
      save(); if (typeof updateBadge === 'function') updateBadge();
      toast('Dev: Đã gỡ toàn bộ hạn ôn (0 thẻ) ✓');
      return viewDev();
    }
    if (act === 'boost-xp') {
      S.xp = (S.xp || 0) + 500;
      S.streak = Math.max(S.streak || 0, 7);
      const t = today();
      for (let k = 0; k < 7; k++) {
        const d = addDays(t, -k);
        if (!S.studyDays.includes(d)) S.studyDays.push(d);
      }
      S.lastPlayed = t;
      save();
      toast('Dev: +500 XP & Streak 7 ngày 🔥');
      return viewDev();
    }
    if (act === 'reset-all') {
      if (!confirm('Reset toàn bộ tiến độ cục bộ về trạng thái người mới 100%?')) return;
      localStorage.removeItem('hanflash_saga_draft_v1');
      if (window.HF_STATE && window.HF_STATE.clear) window.HF_STATE.clear();
      toast('Dev: Đã reset trắng tiến độ cục bộ');
      location.hash = '#/';
    }
  });

  window.addEventListener('hashchange', renderBar);
  window.addEventListener('DOMContentLoaded', renderBar);
  setTimeout(renderBar, 120);

  routes.unshift([/^dev$/, viewDev]);
})();
