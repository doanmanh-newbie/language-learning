/* =========================================================
   HánFlash — Kiểm tra nhảy cóc (#/nhay/<cấp>),
              Kiểm tra đầu vào thích ứng 3 phút (#/dauvao),
              và Đề thi thử cuối cấp 3 kỹ năng Nghe · Đọc · Viết (#/thithu, #/thithu/<id>).
   Dùng JOURNEY_APP và lớp .jp-* của journey-play.css.
   ========================================================= */
(function () {
  const J = window.JOURNEY_APP;
  if (!J) return;
  const N = 20, PASS = 0.8;
  let T = null; // nhảy cóc
  let P = null; // kiểm tra đầu vào thích ứng
  let M = null; // đề thi thử cuối cấp
  let M_TIMER = null;

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const btn = (label, act, cls = 'jp-btn') => `<button class="${cls}" data-jt="${act}">${label}</button>`;
  const region = lv => lv && lv.isBct ? 'vanphong' : (['truong', 'daihoc', 'vanphong', 'tre'][(lv ? lv.code : 1) - 1] || 'truong');
  const clearMockTimer = () => { if (M_TIMER) { clearInterval(M_TIMER); M_TIMER = null; } };
  const fmtClock = sec => `${String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0')}:${String(Math.max(0, sec) % 60).padStart(2, '0')}`;

  /* =========================================================
     1. KIỂM TRA NHẢY CÓC (#/nhay/<cấp>)
     ========================================================= */
  function build(pool) {
    const kinds = canSpeak() ? ['vi', 'hz', 'listen'] : ['vi', 'hz'];
    return shuffle(pool).slice(0, N).map((w, i) => {
      const kind = kinds[i % kinds.length], key = kind === 'vi' ? 'vs' : 'hz', seen = new Set([w[key]]), others = [];
      for (const x of shuffle(pool)) { if (others.length >= 2) break; if (!seen.has(x[key])) { seen.add(x[key]); others.push(x); } }
      return { w, kind, opts: shuffle([w, ...others]) };
    });
  }

  function start(code) {
    clearMockTimer(); P = null; M = null;
    if (!J.ready()) return J.load().then(() => start(code)).catch(() => toast('Chưa tải được dữ liệu'));
    const tr = J.track(), p = J.pos(), cur = (tr.flat[p.m] || tr.flat[tr.flat.length - 1]).lv, target = tr.levels[cur.code];
    if (!target || target.code !== +code) { toast(target ? `Bạn đang ở cấp ${cur.roman} — kiểm tra để vào cấp ${target.roman}` : 'Bạn đang ở cấp cuối rồi'); location.hash = '#/'; return; }
    const pool = cur.mans.flatMap(m => m.words);
    T = { target, from: cur, qs: build(pool), i: 0, picked: null, wrong: [], right: 0 };
    draw();
  }

  function frame(body, pct, label, title = 'Nhảy cóc', sub = '', reg = 'truong', backHref = '#/') {
    render(`<div class="jp" data-region="${reg}">
      <header class="jp-top"><a class="jp-x" href="${backHref}" aria-label="Thoát">✕</a>
        <div class="jp-tt"><small>${sub}</small>
        <div class="jt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div></header>
      <div class="jp-step"><span class="jp-n">${label}</span><h1>${title}</h1></div>
      <div class="jp-body">${body}</div></div>`);
  }

  function draw() {
    const q = T.qs[T.i], w = q.w, n = T.qs.length, answered = T.picked != null;
    const prompt = q.kind === 'vi' ? `<p class="jp-hint">Chọn nghĩa đúng</p><div class="jp-card"><div class="jp-hz hz">${esc(w.hz)}</div><div class="jp-py">${esc(w.py)}</div></div>`
      : q.kind === 'hz' ? `<p class="jp-hint">Chọn chữ Hán đúng với nghĩa</p><div class="jp-card"><div class="jp-vi">${esc(w.vs)}</div></div>`
      : `<p class="jp-hint">Nghe rồi chọn chữ Hán đúng</p><div class="jp-card"><div class="jp-row"><button class="jp-big" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button><button class="jp-btn ghost" data-speak-slow="${esc(w.hz)}" aria-label="Nghe chậm">🐢 Chậm</button></div></div>`;
    const text = o => q.kind === 'vi' ? esc(o.vs) : `<span class="hz jt-hz">${esc(o.hz)}</span>`;
    frame(`${prompt}<div class="jp-opts">${q.opts.map((o, k) => `<button class="jp-opt ${answered ? (o === w ? 'ok' : k === T.picked ? 'bad' : '') : ''}" data-jt="pick" data-k="${k}" ${answered ? 'disabled' : ''}>${text(o)}</button>`).join('')}</div>
      ${answered ? btn(T.i < n - 1 ? 'Tiếp →' : 'Xem kết quả', 'next') : ''}`,
      Math.round(T.i / n * 100), `Câu ${T.i + 1}/${n}`, 'Nhảy cóc',
      `Kiểm tra vào cấp ${T.target.roman} · ${T.target.tag || ('HSK ' + T.target.code)}`, region(T.from));
    if (q.kind === 'listen' && !answered) speak(w.hz);
  }

  function result() {
    const n = T.qs.length, need = Math.ceil(n * PASS);
    if (T.right >= need) return pass(n);
    const seen = new Set(), miss = T.wrong.filter(w => !seen.has(w.hz) && seen.add(w.hz)).slice(0, 8);
    render(`<div class="jp jp-done" data-region="${region(T.from)}"><div class="jp-cele">
      <h1>Chưa đạt — ${T.right}/${n} câu đúng</h1>
      <p>Cần ít nhất ${need}/${n} câu để mở cấp ${T.target.roman}. Hãy học thêm rồi thử lại nhé.</p>
      ${miss.length ? `<p class="jt-missh">Những từ cần ôn</p><ul class="jt-miss">${miss.map(w => `<li><span class="hz">${esc(w.hz)}</span><span>${esc(w.py)}<small>${esc(w.vs)}</small></span></li>`).join('')}</ul>` : ''}
      <div class="jp-row"><a class="jp-btn" href="#/">Về bản đồ</a><button class="jp-btn ghost" data-jt="retry" data-lv="${T.target.code}">Làm lại</button></div></div></div>`);
    T = null;
  }

  function pass(n) {
    const target = T.target, right = T.right;
    J.skipTo(target.code); study(30);
    if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();
    render(`<div class="jp jp-done" data-region="${region(target)}"><div class="jp-cele">
      <h1>Chào mừng tới cấp ${target.roman}!</h1>
      <p>${right}/${n} câu đúng — bạn đã nhảy cóc sang ${target.tag || ('HSK ' + target.code)}. Từ của cấp trước không được tính là đã học.</p>
      <div class="jp-row"><a class="jp-btn" href="#/hoc/${J.href(target.mans[0])}">Vào màn ${target.mans[0].no} →</a><a class="jp-btn ghost" href="#/">Về bản đồ</a></div></div></div>`);
    T = null;
  }

  /* =========================================================
     2. KIỂM TRA ĐẦU VÀO THÍCH ỨNG 3 PHÚT (#/dauvao)
     ========================================================= */
  const PLACE_TOTAL = 16;

  function makeCloze(w) {
    if (!w.s || !w.s.zh || !w.s.zh.includes(w.hz)) return null;
    return { blank: w.s.zh.replace(w.hz, ' ____ '), vi: w.s.vi || '' };
  }

  function pickAdaptiveQuestion(lvIdx, usedHz, qIndex) {
    const tr = J.track();
    const lv = tr.levels[Math.max(0, Math.min(lvIdx, tr.levels.length - 1))];
    const pool = lv.mans.flatMap(m => m.words);
    const avail = shuffle(pool.filter(w => !usedHz.has(w.hz)));
    const kinds = canSpeak() ? ['vi', 'listen', 'cloze', 'hz'] : ['vi', 'cloze', 'hz'];
    let kind = kinds[qIndex % kinds.length];
    let w = avail.find(x => kind !== 'cloze' || makeCloze(x)) || avail[0] || pool[0];
    if (kind === 'cloze' && !makeCloze(w)) kind = 'vi';
    usedHz.add(w.hz);
    const key = kind === 'vi' ? 'vs' : 'hz';
    const seen = new Set([w[key]]), others = [];
    for (const x of shuffle(pool)) {
      if (others.length >= 3) break;
      if (!seen.has(x[key])) { seen.add(x[key]); others.push(x); }
    }
    return { w, lvCode: lv.code, lvTag: lv.tag, kind, cloze: kind === 'cloze' ? makeCloze(w) : null, opts: shuffle([w, ...others]) };
  }

  function startAdaptive() {
    clearMockTimer(); T = null; M = null;
    if (!J.ready()) return J.load().then(startAdaptive).catch(() => toast('Chưa tải được dữ liệu'));
    const used = new Set();
    const stats = { 1: { r: 0, t: 0 }, 2: { r: 0, t: 0 }, 3: { r: 0, t: 0 }, 4: { r: 0, t: 0 } };
    P = {
      lvIdx: 1, // Bắt đầu ở HSK 2 để phân nhánh lên/xuống nhanh
      streakUp: 0, streakDown: 0,
      i: 0, total: PLACE_TOTAL,
      used, stats,
      q: pickAdaptiveQuestion(1, used, 0),
      picked: null, wrong: [], right: 0,
    };
    drawAdaptive();
  }

  function drawAdaptive() {
    const q = P.q, w = q.w, answered = P.picked != null;
    const prompt = q.kind === 'vi'
      ? `<p class="jp-hint">Chọn nghĩa tiếng Việt đúng · <span class="chip">${esc(q.lvTag)}</span></p><div class="jp-card"><div class="jp-hz hz">${esc(w.hz)}</div><div class="jp-py">${esc(w.py)}</div></div>`
      : q.kind === 'hz'
      ? `<p class="jp-hint">Chọn chữ Hán ứng với nghĩa · <span class="chip">${esc(q.lvTag)}</span></p><div class="jp-card"><div class="jp-vi">${esc(w.vs)}</div></div>`
      : q.kind === 'cloze'
      ? `<p class="jp-hint">Chọn từ điền vào chỗ trống · <span class="chip">${esc(q.lvTag)}</span></p><div class="jp-card"><div class="jp-hz hz" style="font-size:1.55rem;line-height:1.5">${esc(q.cloze.blank)}</div><div class="jp-vi" style="font-size:.95rem;margin-top:8px">${esc(q.cloze.vi)}</div></div>`
      : `<p class="jp-hint">Nghe âm và chọn từ đúng · <span class="chip">${esc(q.lvTag)}</span></p><div class="jp-card"><div class="jp-row"><button class="jp-big" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button><button class="jp-btn ghost" data-speak-slow="${esc(w.hz)}" aria-label="Nghe chậm">🐢 Chậm</button></div></div>`;
    const optText = o => q.kind === 'vi' ? esc(o.vs) : `<span class="hz jt-hz">${esc(o.hz)}</span>`;
    frame(`${prompt}<div class="jp-opts">${q.opts.map((o, k) => `<button class="jp-opt ${answered ? (o === w ? 'ok' : k === P.picked ? 'bad' : '') : ''}" data-ap="pick" data-k="${k}" ${answered ? 'disabled' : ''}>${optText(o)}</button>`).join('')}</div>
      ${answered ? `<div class="jp-row mt"><button class="jp-btn" data-ap="next">${P.i < P.total - 1 ? 'Câu tiếp →' : 'Xem kết quả xếp lớp'}</button></div>` : ''}`,
      Math.round((P.i + (answered ? 1 : 0)) / P.total * 100),
      `Câu ${P.i + 1}/${P.total}`, 'Kiểm tra đầu vào thích ứng',
      'Tự điều chỉnh độ khó HSK 1 → 4 · ~3 phút', ['truong', 'daihoc', 'vanphong', 'tre'][P.lvIdx] || 'truong');
    if (q.kind === 'listen' && !answered) speak(w.hz);
  }

  function computePlacement(stats, totalRight, totalQ) {
    const tr = J.track();
    const seqOf = (lv, idx) => ((tr.levels[lv - 1] && tr.levels[lv - 1].mans[idx - 1]) || { no: idx }).no;
    const rate = lv => stats[lv].t ? stats[lv].r / stats[lv].t : -1;
    let recLv = 1, recMan = 1, desc = '';
    if (totalRight <= 3) {
      recLv = 0; recMan = 1;
      desc = 'Bạn mới làm quen tiếng Trung — nên bắt đầu từ Chặng 0 (Nhập môn Pinyin & Nét chữ) để nắm vững 4 thanh điệu trước khi vào HSK 1.';
    } else if (rate(4) >= 0.75 && stats[4].t >= 3 && rate(3) >= 0.65) {
      recLv = 4; recMan = 1;
      desc = `Bạn nắm vững nền tảng HSK 1–3! Bạn có thể bắt đầu thẳng ở Cấp IV (${tr.levels[3].tag} · Màn ${seqOf(4, 1)}) và ôn rải rác từ vựng cũ qua SRS.`;
    } else if (rate(3) >= 0.7 && stats[3].t >= 3) {
      recLv = 3; recMan = Math.min(12, Math.max(1, Math.round(tr.levels[2].mans.length * 0.2)));
      desc = `Bạn đã qua mức HSK 2 và nắm được một phần HSK 3 — đề xuất vào Cấp III (HSK 3 · Màn ${seqOf(3, recMan)}).`;
    } else if (rate(2) >= 0.7 && stats[2].t >= 3) {
      recLv = 3; recMan = 1;
      desc = `Bạn đã vững HSK 1–2 — đề xuất bắt đầu từ Cấp III (HSK 3 · Màn ${seqOf(3, 1)}) để lên trung cấp nhanh nhất.`;
    } else if (rate(2) >= 0.45 && stats[2].t >= 2) {
      recLv = 2; recMan = Math.min(10, Math.max(1, Math.round(tr.levels[1].mans.length * 0.25)));
      desc = `Bạn đã vững HSK 1 và biết một phần HSK 2 — đề xuất vào Cấp II (HSK 2 · Màn ${seqOf(2, recMan)}).`;
    } else if (rate(1) >= 0.7 && stats[1].t >= 2) {
      recLv = 2; recMan = 1;
      desc = `Bạn đã nắm cơ bản HSK 1 — đề xuất bắt đầu ở Cấp II (HSK 2 · Màn ${seqOf(2, 1)}).`;
    } else if (totalRight >= 7) {
      recLv = 1; recMan = Math.min(12, Math.max(1, Math.round(tr.levels[0].mans.length * 0.35)));
      desc = `Bạn đã biết Pinyin và một phần từ vựng HSK 1 — đề xuất vào Cấp I (HSK 1 · Màn ${seqOf(1, recMan)}).`;
    } else {
      recLv = 1; recMan = 1;
      desc = `Bạn đã biết một số từ cơ bản — đề xuất vào thẳng Cấp I (HSK 1 · Màn ${seqOf(1, 1)}) để học hệ thống từ đầu.`;
    }
    return { recLv, recMan, recSeq: recLv === 0 ? 0 : seqOf(recLv, recMan), desc, totalRight, totalQ };
  }

  function showAdaptiveResult() {
    const res = computePlacement(P.stats, P.right, P.total);
    const tr = J.track();
    const targetLabel = res.recLv === 0 ? 'Chặng 0 · Nhập môn Pinyin & Nét chữ'
      : `${tr.levels[res.recLv - 1].roman} · ${tr.levels[res.recLv - 1].tag} · Màn ${res.recSeq}`;
    const bars = [1, 2, 3, 4].filter(lv => P.stats[lv].t > 0).map(lv => {
      const s = P.stats[lv], p = Math.round(s.r / s.t * 100);
      return `<div style="display:flex;align-items:center;gap:10px;margin:6px 0;text-align:left">
        <span style="min-width:68px;font-weight:700">${esc(tr.levels[lv - 1].tag)}</span>
        <div class="jt-bar" style="flex:1;height:10px"><i style="width:${p}%"></i></div>
        <span style="min-width:64px;text-align:right;font-size:.86rem">${s.r}/${s.t} (${p}%)</span></div>`;
    }).join('');
    const seen = new Set(), miss = P.wrong.filter(w => !seen.has(w.hz) && seen.add(w.hz)).slice(0, 6);
    study(25);
    render(`<div class="jp jp-done" data-region="${['truong', 'truong', 'daihoc', 'vanphong', 'tre'][res.recLv] || 'truong'}"><div class="jp-cele">
      <span class="chip">Kết quả kiểm tra đầu vào · ${res.totalRight}/${res.totalQ} câu đúng</span>
      <h1 style="margin-top:10px">Đề xuất: ${esc(targetLabel)}</h1>
      <p>${esc(res.desc)}</p>
      <div class="card" style="margin:14px 0;padding:12px 14px">${bars}</div>
      ${miss.length ? `<p class="jt-missh">Một vài từ bạn vừa bỏ lỡ</p><ul class="jt-miss">${miss.map(w => `<li><span class="hz">${esc(w.hz)}</span><span>${esc(w.py)}<small>${esc(w.vs)}</small></span></li>`).join('')}</ul>` : ''}
      <div class="jp-row" style="flex-wrap:wrap;gap:10px;margin-top:16px">
        <button class="jp-btn" data-ap="apply" data-lv="${res.recLv}" data-man="${res.recMan}">✓ Áp dụng vị trí này & bắt đầu</button>
        <a class="jp-btn ghost" href="#/">Giữ nguyên vị trí cũ</a>
        <button class="jp-btn ghost" data-ap="retry">Làm lại</button>
      </div>
      ${res.recLv > 1 ? '<p class="muted" style="font-size:.82rem;margin-top:10px">Từ vựng các cấp trước sẽ tự động được đưa vào lịch ôn SRS rải đều 2–14 ngày tới để bạn không bị quên.</p>' : ''}
    </div></div>`);
    P = null;
  }

  /* =========================================================
     3. ĐỀ THI THỬ CUỐI CẤP (#/thithu & #/thithu/<id>)
     Cấu trúc chuẩn 3 phần: Nghe hiểu · Đọc hiểu · Viết & Sắp câu
     ========================================================= */
  const MOCK_DEFS = [
    { id: 'hsk1', lv: 1, sect: 'hsk', title: 'Đề thi thử HSK 1', tag: 'HSK 1 · Sơ cấp 1', mins: 10, perPart: 6, passPct: 60, region: 'truong', desc: '18 câu (Nghe 6 · Đọc 6 · Viết 6) · Đạt ≥ 60% (180/300 điểm).' },
    { id: 'hsk2', lv: 2, sect: 'hsk', title: 'Đề thi thử HSK 2', tag: 'HSK 2 · Sơ cấp 2', mins: 12, perPart: 7, passPct: 60, region: 'daihoc', desc: '21 câu (Nghe 7 · Đọc 7 · Viết 7) · Đạt ≥ 60% (180/300 điểm).' },
    { id: 'hsk3', lv: 3, sect: 'hsk', title: 'Đề thi thử HSK 3', tag: 'HSK 3 · Sơ-Trung cấp', mins: 15, perPart: 8, passPct: 60, region: 'vanphong', desc: '24 câu (Nghe 8 · Đọc 8 · Viết 8) · Đạt ≥ 60% (180/300 điểm).' },
    { id: 'hsk4', lv: 4, sect: 'hsk', title: 'Đề thi thử HSK 4', tag: 'HSK 4 · Trung cấp 1', mins: 18, perPart: 8, passPct: 60, region: 'tre', desc: '24 câu (Nghe 8 · Đọc 8 · Viết 8) · Đạt ≥ 60% (180/300 điểm).' },
    { id: 'bct', lv: 4, sect: 'bct', title: 'Đề thi thử BCT (A)', tag: 'BCT (A) · Thương mại', mins: 15, perPart: 8, passPct: 60, region: 'vanphong', desc: '24 câu công sở & giao dịch (Nghe 8 · Đọc 8 · Viết 8) · Đạt ≥ 60%.' },
  ];

  function viewMockHub() {
    clearMockTimer(); T = null; P = null; M = null;
    if (!J.ready()) return J.load().then(viewMockHub).catch(() => toast('Chưa tải được dữ liệu'));
    const rec = S.mockExams || {};
    render(`<div class="page-head"><div><span class="eyebrow">Đánh giá năng lực · Chuẩn 3 kỹ năng</span><h1>Kiểm tra đầu vào & Đề thi thử</h1>
      <p class="lead">Chưa biết bắt đầu từ đâu? Làm bài kiểm tra đầu vào thích ứng 3 phút. Hoặc thử sức với đề thi thử cuối cấp đúng 3 phần Nghe – Đọc – Viết.</p></div></div>
      <div class="card" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:22px;border-left:4px solid var(--accent)">
        <div style="flex:1;min-width:220px"><span class="chip">Đề xuất cho người đã học qua</span><h3 style="margin:6px 0 4px">🎯 Kiểm tra đầu vào thích ứng (3 phút)</h3>
          <p class="muted" style="margin:0">16 câu tự tăng/giảm độ khó HSK 1 → 4 để đặt bạn vào đúng màn trên bản đồ và rải lịch ôn từ cũ.</p></div>
        <a class="btn" href="#/dauvao">Làm bài xếp lớp →</a>
      </div>
      <section class="section"><div class="section-head"><div><span class="num">考 · Thi thử cuối cấp</span><h2>5 bộ đề Nghe · Đọc · Viết</h2></div></div>
        <div class="grid g3 rot">${MOCK_DEFS.map(d => {
          const r = rec[d.id];
          const badge = r ? `<span class="chip" style="color:${r.pass ? 'var(--ok)' : 'var(--bad)'}">${r.pass ? '✓ Đạt' : 'Chưa đạt'} · ${r.score300}/300 (${r.pct}%)</span>` : `<span class="chip">${d.mins} phút · ${d.perPart * 3} câu</span>`;
          return `<a class="card feature" href="#/thithu/${d.id}"><div style="margin-bottom:6px">${badge}</div>
            <h3>${esc(d.title)}</h3><p>${esc(d.desc)}</p><span class="go">${r ? 'Thi lại đề mới →' : 'Bắt đầu thi →'}</span></a>`;
        }).join('')}</div></section>`);
  }

  function getMockPool(def) {
    const g = J.st(), prevSect = g.sect;
    let words = [];
    if (def.sect === 'bct') {
      g.sect = 'bct';
      const trB = J.track();
      words = trB && trB.levels[3] ? trB.levels[3].mans.flatMap(m => m.words) : [];
      g.sect = prevSect;
    } else {
      g.sect = 'hsk';
      const trH = J.track();
      words = trH && trH.levels[def.lv - 1] ? trH.levels[def.lv - 1].mans.flatMap(m => m.words) : [];
      g.sect = prevSect;
    }
    return words;
  }

  function buildMockQuestions(def, pool) {
    const n = def.perPart, used = new Set(), qs = [];
    const pickDist = (w, key) => {
      const seen = new Set([w[key]]), out = [];
      for (const x of shuffle(pool)) {
        if (out.length >= 3) break;
        if (!seen.has(x[key])) { seen.add(x[key]); out.push(x); }
      }
      return shuffle([w, ...out]);
    };

    // Phần 1: Nghe hiểu (nghe câu hoặc từ -> chọn nghĩa đúng)
    const listenPool = shuffle(pool).filter(w => w.s && w.s.zh && w.s.vi).concat(shuffle(pool));
    for (const w of listenPool) {
      if (qs.length >= n) break;
      if (used.has(w.hz)) continue;
      used.add(w.hz);
      const useSent = !!(w.s && w.s.zh && w.s.vi && qs.length % 2 === 1);
      if (useSent) {
        const seen = new Set([w.s.vi]), others = [];
        for (const x of shuffle(pool)) {
          if (others.length >= 3) break;
          if (x.s && x.s.vi && !seen.has(x.s.vi)) { seen.add(x.s.vi); others.push({ label: x.s.vi, hz: x.hz }); }
        }
        if (others.length === 3) {
          qs.push({ part: 1, partName: 'Phần I · Nghe hiểu', kind: 'listen-sent', w, speakText: w.s.zh, ansLabel: w.s.vi, opts: shuffle([{ label: w.s.vi, hz: w.hz, ok: true }, ...others]) });
          continue;
        }
      }
      qs.push({ part: 1, partName: 'Phần I · Nghe hiểu', kind: 'listen-word', w, speakText: w.hz, ansLabel: w.vs, opts: pickDist(w, 'vs').map(o => ({ label: o.vs, hz: o.hz, ok: o === w })) });
    }

    // Phần 2: Đọc hiểu (điền từ vào chỗ trống trong câu)
    const readPool = shuffle(pool).filter(w => !used.has(w.hz) && makeCloze(w));
    const readFallback = shuffle(pool).filter(w => !used.has(w.hz));
    for (const w of [...readPool, ...readFallback]) {
      if (qs.length >= n * 2) break;
      if (used.has(w.hz)) continue;
      used.add(w.hz);
      const cl = makeCloze(w);
      if (cl) {
        qs.push({ part: 2, partName: 'Phần II · Đọc hiểu', kind: 'cloze', w, cloze: cl, opts: pickDist(w, 'hz').map(o => ({ label: o.hz, sub: o.py, ok: o === w })) });
      } else {
        qs.push({ part: 2, partName: 'Phần II · Đọc hiểu', kind: 'read-vi', w, opts: pickDist(w, 'vs').map(o => ({ label: o.vs, ok: o === w })) });
      }
    }

    // Phần 3: Viết & Sắp xếp câu (từ các mảnh w.s.tiles)
    const writePool = shuffle(pool).filter(w => !used.has(w.hz) && w.s && w.s.tiles && w.s.tiles.length >= 3 && w.s.tiles.length <= 10);
    const writeExtra = shuffle(pool).filter(w => w.s && w.s.tiles && w.s.tiles.length >= 3 && w.s.tiles.length <= 10);
    for (const w of [...writePool, ...writeExtra]) {
      if (qs.length >= n * 3) break;
      if (qs.some(x => x.part === 3 && x.w.hz === w.hz)) continue;
      const tiles = w.s.tiles.slice();
      qs.push({
        part: 3, partName: 'Phần III · Viết & Sắp câu', kind: 'order', w,
        target: tiles.join(''),
        vi: w.s.vi, py: w.s.py,
        bank: shuffle(tiles.map((t, idx) => ({ t, id: idx }))),
      });
    }
    return qs;
  }

  function startMock(id) {
    clearMockTimer(); T = null; P = null;
    if (!J.ready()) return J.load().then(() => startMock(id)).catch(() => toast('Chưa tải được dữ liệu'));
    const def = MOCK_DEFS.find(x => x.id === id);
    if (!def) { location.hash = '#/thithu'; return; }
    const pool = getMockPool(def);
    if (!pool.length) { toast('Chưa có dữ liệu cho đề thi này'); location.hash = '#/thithu'; return; }
    const qs = buildMockQuestions(def, pool);
    M = {
      def, qs, i: 0,
      picked: null, built: [], checked: false,
      secLeft: def.mins * 60,
      partScore: { 1: { r: 0, t: 0 }, 2: { r: 0, t: 0 }, 3: { r: 0, t: 0 } },
      wrong: [],
    };
    M_TIMER = setInterval(() => {
      if (!M) return clearMockTimer();
      M.secLeft--;
      const el = document.getElementById('mockClock');
      if (el) el.textContent = '⏱ ' + fmtClock(M.secLeft);
      if (M.secLeft <= 0) { clearMockTimer(); toast('Hết giờ làm bài!'); finishMock(); }
    }, 1000);
    drawMock();
  }

  function drawMock() {
    if (!M) return;
    const q = M.qs[M.i], n = M.qs.length, pct = Math.round(M.i / n * 100);
    let body = '';
    if (q.kind === 'listen-sent' || q.kind === 'listen-word') {
      const ans = M.picked != null;
      body = `<p class="jp-hint">${q.kind === 'listen-sent' ? 'Nghe câu tiếng Trung và chọn nghĩa đúng' : 'Nghe từ tiếng Trung và chọn nghĩa đúng'}</p>
        <div class="jp-card"><div class="jp-row"><button class="jp-big" data-speak="${esc(q.speakText)}" aria-label="Nghe lại">🔊</button><button class="jp-btn ghost" data-speak-slow="${esc(q.speakText)}" aria-label="Nghe chậm">🐢 Chậm</button></div>
        ${ans ? `<div class="jp-hz hz mt" style="font-size:1.35rem">${esc(q.speakText)}</div><div class="jp-py">${esc(q.kind === 'listen-sent' ? q.w.s.py : q.w.py)}</div>` : ''}</div>
        <div class="jp-opts">${q.opts.map((o, k) => `<button class="jp-opt ${ans ? (o.ok ? 'ok' : k === M.picked ? 'bad' : '') : ''}" data-mk="pick" data-k="${k}" ${ans ? 'disabled' : ''}>${esc(o.label)}</button>`).join('')}</div>
        ${ans ? `<div class="jp-row mt"><button class="jp-btn" data-mk="next">${M.i < n - 1 ? 'Câu tiếp →' : 'Nộp bài & chấm điểm'}</button></div>` : ''}`;
    } else if (q.kind === 'cloze' || q.kind === 'read-vi') {
      const ans = M.picked != null;
      const card = q.kind === 'cloze'
        ? `<p class="jp-hint">Chọn từ điền vào chỗ trống</p><div class="jp-card"><div class="jp-hz hz" style="font-size:1.5rem;line-height:1.5">${esc(ans ? q.w.s.zh : q.cloze.blank)}</div><div class="jp-vi" style="font-size:.95rem;margin-top:8px">${esc(q.cloze.vi)}</div></div>`
        : `<p class="jp-hint">Chọn nghĩa đúng của từ</p><div class="jp-card"><div class="jp-hz hz">${esc(q.w.hz)}</div><div class="jp-py">${esc(q.w.py)}</div></div>`;
      body = `${card}<div class="jp-opts">${q.opts.map((o, k) => `<button class="jp-opt ${ans ? (o.ok ? 'ok' : k === M.picked ? 'bad' : '') : ''}" data-mk="pick" data-k="${k}" ${ans ? 'disabled' : ''}>${q.kind === 'cloze' ? `<span class="hz jt-hz">${esc(o.label)}</span>` : esc(o.label)}</button>`).join('')}</div>
        ${ans ? `<div class="jp-row mt"><button class="jp-btn" data-mk="next">${M.i < n - 1 ? 'Câu tiếp →' : 'Nộp bài & chấm điểm'}</button></div>` : ''}`;
    } else {
      const usedIds = new Set(M.built.map(x => x.id));
      const builtText = M.built.map(x => x.t).join('');
      const isOk = M.checked && builtText === q.target;
      body = `<p class="jp-hint">Sắp xếp các mảnh từ thành câu tiếng Trung hoàn chỉnh</p>
        <div class="jp-card"><div class="jp-vi" style="font-size:1.05rem">${esc(q.vi)}</div>
          <div style="min-height:48px;margin-top:14px;padding:10px;border:1.5px dashed var(--line);border-radius:12px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center">
            ${M.built.length ? M.built.map((x, idx) => `<button class="jp-opt" style="width:auto;padding:6px 12px;font-size:1.15rem" data-mk="unpick" data-idx="${idx}" ${M.checked ? 'disabled' : ''}><span class="hz">${esc(x.t)}</span></button>`).join('') : '<span class="muted">Bấm các mảnh bên dưới để ghép câu…</span>'}
          </div>
          ${M.checked ? `<div class="mt" style="font-weight:700;color:${isOk ? 'var(--ok)' : 'var(--bad)'}">${isOk ? '✓ Chính xác!' : `✕ Đáp án đúng: <span class="hz">${esc(q.target)}</span>`}<div class="jp-py">${esc(q.py || '')}</div></div>` : ''}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0">
          ${q.bank.map(x => `<button class="jp-opt" style="width:auto;padding:8px 14px;font-size:1.15rem;${usedIds.has(x.id) ? 'opacity:.35' : ''}" data-mk="tile" data-id="${x.id}" ${usedIds.has(x.id) || M.checked ? 'disabled' : ''}><span class="hz">${esc(x.t)}</span></button>`).join('')}
        </div>
        <div class="jp-row mt">
          ${!M.checked
            ? `<button class="jp-btn" data-mk="check-order" ${M.built.length < q.bank.length ? 'disabled' : ''}>Kiểm tra</button><button class="jp-btn ghost" data-mk="clear-order">Xóa làm lại</button>`
            : `<button class="jp-btn" data-mk="next">${M.i < n - 1 ? 'Câu tiếp →' : 'Nộp bài & chấm điểm'}</button>`}
        </div>`;
    }

    frame(body, pct, `Câu ${M.i + 1}/${n} · <span id="mockClock">⏱ ${fmtClock(M.secLeft)}</span>`,
      q.partName, `${M.def.title} · ${M.def.tag}`, M.def.region, '#/thithu');
    if ((q.kind === 'listen-sent' || q.kind === 'listen-word') && M.picked == null) speak(q.speakText);
  }

  function finishMock() {
    clearMockTimer();
    if (!M) return;
    const def = M.def, ps = M.partScore;
    const p1 = ps[1].t ? Math.round(ps[1].r / ps[1].t * 100) : 0;
    const p2 = ps[2].t ? Math.round(ps[2].r / ps[2].t * 100) : 0;
    const p3 = ps[3].t ? Math.round(ps[3].r / ps[3].t * 100) : 0;
    const score300 = p1 + p2 + p3;
    const pct = Math.round(score300 / 3);
    const passed = pct >= def.passPct;
    S.mockExams = S.mockExams || {};
    const prev = S.mockExams[def.id];
    if (!prev || score300 >= prev.score300) {
      S.mockExams[def.id] = { score300, pct, pass: passed, p1, p2, p3, at: Date.now() };
    }
    study(passed ? 50 : 20);
    if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();

    const tr = J.track(), curLvCode = (tr.flat[J.pos().m] || tr.flat[tr.flat.length - 1]).lv.code;
    const canUnlockNext = passed && def.sect === 'hsk' && def.lv >= curLvCode && tr.levels[def.lv];
    const seen = new Set(), miss = M.wrong.filter(w => !seen.has(w.hz) && seen.add(w.hz)).slice(0, 8);

    render(`<div class="jp jp-done" data-region="${def.region}"><div class="jp-cele">
      <span class="chip" style="color:${passed ? 'var(--ok)' : 'var(--bad)'}">${passed ? '🏆 ĐẠT CHUẨN VƯỢT CẤP' : 'Chưa đạt ngưỡng 60%'}</span>
      <h1 style="margin-top:8px">${esc(def.title)} · ${score300}/300 điểm (${pct}%)</h1>
      <p>${passed ? 'Xuất sắc! Bạn đã đủ năng lực tổng hợp cả Nghe – Đọc – Viết của cấp này.' : 'Hãy ôn lại phần điểm thấp nhất bên dưới rồi thi lại một bộ đề mới nhé.'}</p>
      <div class="card" style="margin:14px 0;padding:12px 14px;text-align:left">
        <div style="display:flex;justify-content:space-between;margin:6px 0"><b>🎧 Phần I · Nghe hiểu</b><span>${ps[1].r}/${ps[1].t} · <b>${p1}/100</b></span></div>
        <div style="display:flex;justify-content:space-between;margin:6px 0"><b>📖 Phần II · Đọc hiểu</b><span>${ps[2].r}/${ps[2].t} · <b>${p2}/100</b></span></div>
        <div style="display:flex;justify-content:space-between;margin:6px 0"><b>✍ Phần III · Viết & Sắp câu</b><span>${ps[3].r}/${ps[3].t} · <b>${p3}/100</b></span></div>
      </div>
      ${miss.length ? `<p class="jt-missh">Từ / mẫu câu cần ôn lại</p><ul class="jt-miss">${miss.map(w => `<li><span class="hz">${esc(w.hz)}</span><span>${esc(w.py)}<small>${esc(w.vs)}</small></span></li>`).join('')}</ul>` : ''}
      <div class="jp-row" style="flex-wrap:wrap;gap:10px;margin-top:14px">
        ${canUnlockNext ? `<button class="jp-btn" data-mk="unlock-next" data-lv="${def.lv + 1}">🚀 Mở thẳng cấp ${tr.levels[def.lv].roman} (${tr.levels[def.lv].tag})</button>` : ''}
        <a class="jp-btn ${canUnlockNext ? 'ghost' : ''}" href="#/thithu/${def.id}">Thi lại đề mới</a>
        <a class="jp-btn ghost" href="#/thithu">Danh sách đề thi</a>
        <a class="jp-btn ghost" href="#/">Về bản đồ</a>
      </div>
    </div></div>`);
    M = null;
  }

  /* ---------- Event Delegation ---------- */
  document.addEventListener('click', e => {
    const jt = e.target.closest('.jp [data-jt]');
    if (jt) {
      if (jt.dataset.jt === 'retry') return start(jt.dataset.lv);
      if (!T) return;
      const a = jt.dataset.jt, q = T.qs[T.i];
      if (a === 'pick') {
        if (T.picked != null) return;
        T.picked = +jt.dataset.k;
        if (q.opts[T.picked] === q.w) T.right++; else T.wrong.push(q.w);
        return draw();
      }
      if (a === 'next') { T.picked = null; if (++T.i >= T.qs.length) return result(); draw(); window.scrollTo(0, 0); }
      return;
    }

    const ap = e.target.closest('.jp [data-ap]');
    if (ap) {
      const a = ap.dataset.ap;
      if (a === 'retry') return startAdaptive();
      if (a === 'apply') {
        const lv = +ap.dataset.lv, man = +ap.dataset.man;
        J.placeAt(lv, man, lv > 1);
        toast('Đã đặt vị trí học theo kết quả kiểm tra đầu vào ✓');
        location.hash = '#/';
        return;
      }
      if (!P) return;
      if (a === 'pick') {
        if (P.picked != null) return;
        P.picked = +ap.dataset.k;
        const ok = P.q.opts[P.picked] === P.q.w;
        const st = P.stats[P.q.lvCode];
        if (st) { st.t++; if (ok) st.r++; }
        if (ok) {
          P.right++; P.streakUp++; P.streakDown = 0;
          if (P.streakUp >= 2 && P.lvIdx < 3) { P.lvIdx++; P.streakUp = 0; }
        } else {
          P.wrong.push(P.q.w); P.streakDown++; P.streakUp = 0;
          if (P.streakDown >= 1 && P.lvIdx > 0) { P.lvIdx--; P.streakDown = 0; }
        }
        return drawAdaptive();
      }
      if (a === 'next') {
        P.picked = null;
        if (++P.i >= P.total) return showAdaptiveResult();
        P.q = pickAdaptiveQuestion(P.lvIdx, P.used, P.i);
        drawAdaptive(); window.scrollTo(0, 0);
      }
      return;
    }

    const mk = e.target.closest('.jp [data-mk]');
    if (mk) {
      const a = mk.dataset.mk;
      if (a === 'unlock-next') {
        J.placeAt(+mk.dataset.lv, 1, true);
        toast('Đã mở khóa cấp mới theo kết quả thi thử ✓');
        location.hash = '#/';
        return;
      }
      if (!M) return;
      const q = M.qs[M.i];
      if (a === 'pick') {
        if (M.picked != null) return;
        M.picked = +mk.dataset.k;
        const ok = !!q.opts[M.picked].ok;
        M.partScore[q.part].t++;
        if (ok) M.partScore[q.part].r++; else M.wrong.push(q.w);
        return drawMock();
      }
      if (a === 'tile') {
        const id = +mk.dataset.id;
        const item = q.bank.find(x => x.id === id);
        if (item && !M.built.some(x => x.id === id)) { M.built.push(item); drawMock(); }
        return;
      }
      if (a === 'unpick') {
        M.built.splice(+mk.dataset.idx, 1);
        return drawMock();
      }
      if (a === 'clear-order') { M.built = []; return drawMock(); }
      if (a === 'check-order') {
        if (M.checked) return;
        M.checked = true;
        const ok = M.built.map(x => x.t).join('') === q.target;
        M.partScore[q.part].t++;
        if (ok) M.partScore[q.part].r++; else M.wrong.push(q.w);
        return drawMock();
      }
      if (a === 'next') {
        M.picked = null; M.built = []; M.checked = false;
        if (++M.i >= M.qs.length) return finishMock();
        drawMock(); window.scrollTo(0, 0);
      }
    }
  });

  window.addEventListener('hashchange', () => {
    if (!/^#\/thithu\//.test(location.hash)) clearMockTimer();
  });

  routes.unshift(
    [/^nhay\/(\d+)$/, m => start(m[1])],
    [/^dauvao$/, startAdaptive],
    [/^thithu$/, viewMockHub],
    [/^thithu\/([\w-]+)$/, m => startMock(m[1])]
  );
})();
