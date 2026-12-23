/* =========================================================
   HánFlash — Kho bài đọc & hội thoại ngắn theo cấp (Tàng Kinh Các)
   Route: #/doc (thư viện) · #/doc/<id> (đọc bài, chạm từ tra nghĩa 122k CVDICT, nghe cả đoạn, đọc hiểu)
   ========================================================= */
(function () {
  let LIST = null, loading = null;
  let FILTER = 'Tất cả';
  let OPT = { py: false, vi: false };
  let PLAY = null; // { id, idx, timer, active }
  let QANS = {};   // { qIdx: pickedIdx }

  const LV_TABS = ['Tất cả', 'HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'BCT (A)'];
  const PUNCT_RE = /^[\s，。！？、；：“”‘’（）()《》…—\-.,!?:;0-9A-Za-z]+$/;

  function loadReaders() {
    if (LIST) return Promise.resolve(LIST);
    return loading || (loading = fetch('data/readers.json?v=1')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { LIST = d; return d; })
      .catch(e => { loading = null; throw e; }));
  }

  function stopReadAll() {
    if (PLAY) PLAY.active = false;
    PLAY = null;
    if (typeof stopAudio === 'function') stopAudio();
    $$('.rd-line.speaking').forEach(el => el.classList.remove('speaking'));
    const b = $('#rdPlayBtn');
    if (b) b.textContent = '🔊 Nghe cả bài';
  }

  function viewLibrary() {
    stopReadAll();
    if (!LIST) {
      render(`<div class="empty"><span class="hz">藏</span><h2>Đang mở Tàng Kinh Các…</h2></div>`);
      return loadReaders().then(viewLibrary).catch(() => render(`<div class="empty"><span class="hz">藏</span><h2>Chưa tải được kho bài đọc</h2></div>`));
    }
    const done = S.readersDone || {};
    const doneCount = LIST.filter(x => done[x.id]).length;
    const shown = FILTER === 'Tất cả' ? LIST : LIST.filter(x => x.lv === FILTER);

    render(`<div class="page-head"><div><span class="eyebrow">Tàng Kinh Các · Đọc & Hội thoại thực tế</span>
      <h1>Kho bài đọc theo cấp</h1>
      <p class="lead">Chạm bất kỳ từ chữ Hán nào trong bài để tra nghĩa (122.596 mục CVDICT), âm Hán Việt & xem nét viết. Đã hoàn thành <b>${doneCount}/${LIST.length}</b> bài.</p></div></div>
      <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:18px" role="tablist" aria-label="Lọc theo cấp">
        ${LV_TABS.map(lv => `<button class="btn small ${FILTER === lv ? '' : 'ghost'}" data-rd-filter="${esc(lv)}" aria-pressed="${FILTER === lv}">${esc(lv)}</button>`).join('')}
      </div>
      <div class="grid g2 rot">
        ${shown.map(item => {
          const isDone = !!done[item.id];
          const kindLbl = item.kind === 'chat' ? '💬 Đoạn chat WeChat' : '📖 Truyện / Bài đọc';
          return `<a class="card feature" href="#/doc/${item.id}" style="display:flex;flex-direction:column;gap:6px">
            <div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap">
              <span class="chip">${esc(item.lv)} · ${kindLbl}</span>
              ${isDone ? '<span class="chip" style="color:var(--ok)">✓ Đã đọc</span>' : `<span class="muted" style="font-size:.82rem">~${item.mins} phút</span>`}
            </div>
            <h3 style="margin:4px 0 0">${esc(item.title)}</h3>
            <div class="hz muted" style="font-size:1.1rem">${esc(item.zhTitle)}</div>
            <p style="margin:4px 0 0">${esc(item.summary)}</p>
            <span class="go" style="margin-top:auto">Đọc bài →</span>
          </a>`;
        }).join('')}
      </div>`);
  }

  function segHTML(segs) {
    return (segs || []).map(tok => {
      if (PUNCT_RE.test(tok)) return `<span class="rd-punc">${esc(tok)}</span>`;
      return `<button type="button" class="rd-tok" data-action="word" data-hz="${esc(tok)}" title="Chạm để tra từ">${esc(tok)}</button>`;
    }).join('');
  }

  function viewReader(id) {
    stopReadAll();
    if (!LIST) {
      render(`<div class="empty"><span class="hz">藏</span><h2>Đang mở bài đọc…</h2></div>`);
      return loadReaders().then(() => viewReader(id)).catch(() => toast('Chưa tải được bài đọc'));
    }
    const item = LIST.find(x => x.id === id);
    if (!item) { location.hash = '#/doc'; return; }
    QANS = {};
    drawReader(item);
  }

  function drawReader(item) {
    const isChat = item.kind === 'chat';
    const done = !!(S.readersDone && S.readersDone[item.id]);
    const totalQ = (item.qs || []).length;
    const answeredN = Object.keys(QANS).length;
    const rightN = (item.qs || []).filter((q, i) => QANS[i] === q.ans).length;

    const linesHTML = item.lines.map((ln, idx) => {
      const bubbleCls = isChat ? `rd-line rd-chat ${ln.side === 'r' ? 'rd-r' : 'rd-l'}` : 'rd-line rd-para';
      return `<div class="${bubbleCls}" data-rd-line="${idx}" style="margin:10px 0;padding:12px 14px;border-radius:14px;background:${isChat ? (ln.side === 'r' ? 'var(--accent-soft, rgba(168,50,42,.08))' : 'var(--bg-elev, var(--card))') : 'transparent'};border:${isChat ? '1px solid var(--line)' : 'none'};${isChat && ln.side === 'r' ? 'margin-left:auto;max-width:88%' : isChat ? 'margin-right:auto;max-width:88%' : ''}">
        <div class="row" style="align-items:flex-start;gap:10px;justify-content:space-between">
          <div style="flex:1">
            ${ln.spk ? `<div class="muted" style="font-size:.78rem;font-weight:700;margin-bottom:4px">${esc(ln.spk)}</div>` : ''}
            <div class="hz" style="font-size:1.42rem;line-height:1.75">${segHTML(ln.segs)}</div>
            ${OPT.py ? `<div class="py muted" style="font-size:.9rem;margin-top:4px">${esc(ln.py)}</div>` : ''}
            ${OPT.vi ? `<div style="font-size:.92rem;margin-top:4px;color:var(--text)">${esc(ln.vi)}</div>` : ''}
          </div>
          <div class="row" style="gap:4px;flex-shrink:0">
            <button class="icon-btn" type="button" data-speak="${esc(ln.zh)}" title="Nghe câu này" aria-label="Nghe câu này">🔊</button>
            <button class="icon-btn" type="button" data-speak-slow="${esc(ln.zh)}" title="Nghe chậm" aria-label="Nghe chậm">🐢</button>
          </div>
        </div>
      </div>`;
    }).join('');

    const quizHTML = totalQ ? `<section class="card section mt">
      <h3>Kiểm tra đọc hiểu (${totalQ} câu)</h3>
      ${item.qs.map((q, qi) => {
        const picked = QANS[qi], answered = picked != null;
        return `<div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--line)">
          <p style="font-weight:700;margin:0 0 8px">Câu ${qi + 1}. ${esc(q.q)}</p>
          <div style="display:grid;gap:6px">
            ${q.opts.map((o, oi) => {
              const st = answered ? (oi === q.ans ? 'border-color:var(--ok);color:var(--ok);font-weight:700' : oi === picked ? 'border-color:var(--bad);color:var(--bad)' : 'opacity:.6') : '';
              return `<button type="button" class="btn ghost small" style="justify-content:flex-start;text-align:left;${st}" data-rd-q="${qi}" data-rd-o="${oi}" ${answered ? 'disabled' : ''}>${String.fromCharCode(65 + oi)}. ${esc(o)}</button>`;
            }).join('')}
          </div>
          ${answered ? `<p class="muted" style="font-size:.86rem;margin:6px 0 0">${picked === q.ans ? '✓ Chính xác! ' : '✕ Chưa đúng. '}${esc(q.exp)}</p>` : ''}
        </div>`;
      }).join('')}
      ${answeredN === totalQ ? `<div class="mt" style="padding:12px;border-radius:10px;background:var(--bg-elev, rgba(0,0,0,.04))">
        <b>Kết quả đọc hiểu: ${rightN}/${totalQ} câu đúng!</b> ${rightN >= Math.ceil(totalQ * 0.6) ? '🎉 Bài đọc đã được đánh dấu hoàn thành.' : 'Hãy bật dịch Việt xem lại rồi đọc lại nhé.'}
      </div>` : ''}
    </section>` : '';

    render(`<style>
      .rd-tok{background:none;border:none;padding:1px 2px;margin:0;font:inherit;color:inherit;cursor:pointer;border-radius:5px;transition:background .15s}
      .rd-tok:hover,.rd-tok:focus-visible{background:rgba(168,50,42,.15);outline:none;text-decoration:underline dotted var(--accent)}
      .rd-line.speaking{box-shadow:0 0 0 2px var(--accent);background:rgba(168,50,42,.08) !important}
    </style>
    <div class="row" style="margin-bottom:12px;gap:8px;flex-wrap:wrap">
      <a class="btn ghost small" href="#/doc">← Tàng Kinh Các</a>
      <span class="chip">${esc(item.lv)}</span>
      ${done ? '<span class="chip" style="color:var(--ok)">✓ Đã hoàn thành</span>' : ''}
    </div>
    <div class="page-head"><div>
      <h1 style="margin-bottom:4px">${esc(item.title)}</h1>
      <div class="hz muted" style="font-size:1.35rem">${esc(item.zhTitle)}</div>
      <p class="muted" style="margin-top:6px">💡 Chạm vào bất kỳ từ chữ Hán nào để tra nghĩa, Hán Việt & xem thứ tự nét.</p>
    </div></div>
    <div class="card" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px;padding:10px 14px">
      <button class="btn small" id="rdPlayBtn" type="button" data-rd-play="${esc(item.id)}">🔊 Nghe cả bài</button>
      <button class="btn small ${OPT.py ? '' : 'ghost'}" type="button" data-rd-opt="py">${OPT.py ? '✓ Đang hiện Pinyin' : 'Hiện Pinyin'}</button>
      <button class="btn small ${OPT.vi ? '' : 'ghost'}" type="button" data-rd-opt="vi">${OPT.vi ? '✓ Đang hiện dịch Việt' : 'Hiện dịch Việt'}</button>
    </div>
    <article class="card" style="padding:14px 18px" data-rd-id="${esc(item.id)}">
      ${linesHTML}
    </article>
    ${quizHTML}`);
  }

  async function playAllLines(item) {
    if (PLAY && PLAY.active) { stopReadAll(); return; }
    const session = { id: item.id, active: true };
    PLAY = session;
    const btn = $('#rdPlayBtn');
    if (btn) btn.textContent = '⏹ Dừng đọc';

    for (let i = 0; i < item.lines.length; i++) {
      if (!session.active) break;
      $$('.rd-line.speaking').forEach(el => el.classList.remove('speaking'));
      const row = document.querySelector(`[data-rd-line="${i}"]`);
      if (row) { row.classList.add('speaking'); row.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      const text = item.lines[i].zh;
      await new Promise(resolve => {
        speak(text);
        // Ước lượng thời gian đọc dựa theo độ dài chữ Hán (~260ms/chữ + 700ms nghỉ)
        const waitMs = Math.max(2200, Math.min(9500, text.length * 290 + 700));
        setTimeout(resolve, waitMs);
      });
    }
    if (PLAY === session) stopReadAll();
  }

  document.addEventListener('click', e => {
    const fl = e.target.closest('[data-rd-filter]');
    if (fl) { FILTER = fl.dataset.rdFilter; return viewLibrary(); }

    const opt = e.target.closest('[data-rd-opt]');
    if (opt) {
      const k = opt.dataset.rdOpt;
      OPT[k] = !OPT[k];
      const art = document.querySelector('[data-rd-id]');
      const item = art && LIST && LIST.find(x => x.id === art.dataset.rdId);
      if (item) drawReader(item);
      return;
    }

    const pl = e.target.closest('[data-rd-play]');
    if (pl) {
      const item = LIST && LIST.find(x => x.id === pl.dataset.rdPlay);
      if (item) playAllLines(item);
      return;
    }

    const qb = e.target.closest('[data-rd-q]');
    if (qb) {
      const qi = +qb.dataset.rdQ, oi = +qb.dataset.rdO;
      if (QANS[qi] != null) return;
      QANS[qi] = oi;
      const art = document.querySelector('[data-rd-id]');
      const item = art && LIST && LIST.find(x => x.id === art.dataset.rdId);
      if (!item) return;
      if (Object.keys(QANS).length === item.qs.length) {
        const rightN = item.qs.filter((q, i) => QANS[i] === q.ans).length;
        if (rightN >= Math.ceil(item.qs.length * 0.6)) {
          S.readersDone = S.readersDone || {};
          S.readersDone[item.id] = Date.now();
          study(20);
          if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();
        }
      }
      drawReader(item);
    }
  });

  window.addEventListener('hashchange', stopReadAll);
  routes.unshift(
    [/^doc$/, viewLibrary],
    [/^doc\/([\w-]+)$/, m => viewReader(m[1])]
  );
})();
