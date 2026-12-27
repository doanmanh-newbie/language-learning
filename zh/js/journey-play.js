/* =========================================================
   HánFlash — Trình học Saga map (~4–5 phút/màn, 3 bước cân bằng):
     • Chặng 0 Nhập môn (#/nhapmon/<1..4>): 4 màn Pinyin, thanh điệu, biến điệu & cầm bút viết 5 chữ cơ bản.
     • Màn từ vựng (#/hoc/<cấp>-<màn>) — 3 bước trọng tâm (Từ vựng · Nghe · Đặt câu & Nói):
         N.1 Từ vựng: nhóm 5 từ — xem thẻ (có biến điệu, mẹo ngữ pháp, bộ thủ, chạm tra từ trong câu, nghe chậm 🐢)
             → 2 vòng luyện súc tích (Vòng 1 Nhận diện: nghĩa + nghe · Vòng 2 Vận dụng: chọn chữ + điền câu).
             Sai từ nào chỉ ôn & kiểm tra lại đúng từ đó; chọn đúng tự qua câu mượt (bật/tắt được).
         N.2 Nghe hiểu & Pinyin: 3 câu gõ Pinyin + 2 câu nghe câu chọn từ khóa + 5 câu nghe chọn bản dịch.
         N.3 Đặt câu & Luyện nói: xếp ô chữ (có 1–2 ô gây nhiễu) + dịch ngược Việt→Trung (HSK 3–4/BCT) + nhại câu bằng micro.
     • Ôn màn (#/on/<cấp>-<màn>).
   ========================================================= */
(function () {
  const J = window.JOURNEY_APP;
  if (!J) return;
  let P = null;
  let activeWriter = null;
  let activeSR = null;
  let autoTimer = null;
  const JP_SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const DRAFT_KEY = 'hanflash_saga_draft_v3';

  const stopSR = () => { if (activeSR) { try { activeSR.abort(); } catch (e) {} activeSR = null; } };
  const cancelAuto = () => { if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } };
  const autoOn = () => !(S && S.settings && S.settings.autoNext === false);
  function scheduleAuto(fn) {
    cancelAuto();
    if (!autoOn()) return;
    autoTimer = setTimeout(() => {
      autoTimer = null;
      if ($('#modal') && !$('#modal').hidden) return; // đang mở popup tra từ thì không tự nhảy câu
      fn();
    }, 1250);
  }

  const draftId = () => P && P.mode === 'learn' && !P.preview && P.m
    ? `${J.st().std}:${J.href(P.m)}:${P.sub}:${P.sub === 1 ? (P.b || 0) : 0}` : '';
  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* bỏ qua */ } }
  function saveDraft() {
    const key = draftId();
    if (!key) return;
    try {
      const byHz = w => w.hz;
      const d = {
        key, sub: P.sub, b: P.b || 0, i: P.i || 0, mistakes: P.mistakes || 0,
        skipped: P.skippedKnown ? [...P.skippedKnown] : [],
      };
      if (P.sub === 1) {
        Object.assign(d, {
          phase: P.phase, t: P.t || 0, round: P.round || 'test',
          active: P.active ? P.active.map(byHz) : [],
          wrong: P.wrong ? P.wrong.map(byHz) : [],
          retest: P.retest ? P.retest.map(byHz) : [],
          q: P.q ? P.q.map(x => [x.kind, x.w.hz]) : null,
        });
      } else {
        Object.assign(d, { total: P.total || 0, okCount: P.okCount || 0, q: P.q ? P.q.map(x => [x.kind, x.w.hz]) : [] });
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch (e) { /* bộ nhớ đầy */ }
  }
  function loadDraft() {
    const key = draftId();
    if (!key) return null;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      return d && d.key === key ? d : null;
    } catch (e) { return null; }
  }
  function wordMapOf(m) {
    const map = new Map();
    for (const x of J.track().flat) for (const w of x.words) if (!map.has(w.hz)) map.set(w.hz, w);
    for (const w of m.words) map.set(w.hz, w);
    return map;
  }

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const btn = (label, act, cls = 'jp-btn', extra = '') => `<button class="${cls}" type="button" data-jp="${act}" ${extra}>${label}</button>`;
  const spk = t => `<button class="jp-spk" type="button" data-speak="${esc(t)}" title="Nghe phát âm" aria-label="Nghe">🔊</button>`;
  const spkSlow = t => `<button class="jp-spk slow" type="button" data-speak-slow="${esc(t)}" title="Nghe chậm từng chữ (0.52×)" aria-label="Nghe chậm">🐢</button>`;
  const spkPair = t => `${spk(t)}${voice() ? spkSlow(t) : ''}`;
  const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
  const uniq = a => { const s = new Set(); return a.filter(w => !s.has(w.hz) && s.add(w.hz)); };
  const voice = () => canSpeak();
  const region = m => m ? (m.lv.isBct ? 'vanphong' : (['truong', 'daihoc', 'vanphong', 'tre'][m.lv.code - 1] || 'truong')) : 'truong';
  const HAN_CH = /[\u3400-\u9fff]/;

  /* Mẹo ngữ pháp & Cảnh báo bẫy Hán Việt / chữ dễ nhầm cho người Việt (bù vào 98% từ chưa có tip trong saga.json) */
  const VN_TIPS = {
    '很': 'Ngữ pháp: Tính từ tiếng Trung thường đi với 很 làm liên kết (我很好 = Tôi khỏe), KHÔNG dùng 是 (tránh nói 我是好).',
    '是': 'Ngữ pháp: Dùng A 是 B để nối danh từ (我是越南人), KHÔNG đặt 是 trước tính từ như tiếng Việt.',
    '不': 'Biến điệu & Ngữ pháp: 不 (bù) trước thanh 4 đọc bú (不是 → bú shì). Phủ định hiện tại/tương lai/thói quen dùng 不; phủ định quá khứ dùng 没.',
    '没': 'Phân biệt với 不: 没(有) dùng để phủ định sở hữu (我没有钱) và phủ định hành động ĐÃ xảy ra trong quá khứ (我没去).',
    '了': 'Ngữ pháp: 了 đặt sau động từ chỉ hành động đã hoàn thành (买了 = đã mua); đặt cuối câu chỉ sự thay đổi trạng thái (下雨了 = trời mưa rồi).',
    '的': 'Phân biệt 的/地/得: 的 đứng trước DANH từ (我的书); 地 trước ĐỘNG từ (慢慢地走); 得 sau ĐỘNG từ chỉ mức độ (说得很好).',
    '得': 'Bổ ngữ trình độ: Động từ + 得 + Tính từ (你说得很好 = Bạn nói rất tốt). Chữ đa âm: de (trợ từ) / děi (phải) / dé (đạt được).',
    '地': 'Trợ từ trạng thái: Tính từ + 地 (de) + Động từ (高兴地说 = vui vẻ nói). Khác với 地 (dì) trong 地方 (địa phương).',
    '把': 'Câu chữ 把: Chủ ngữ + 把 + Tân ngữ + Động từ + thành phần khác (nhấn mạnh tác động làm thay đổi vị trí/trạng thái của vật).',
    '被': 'Câu bị động: Đối tượng chịu tác động + 被 + (Tác nhân) + Động từ + thành phần khác (我的手机被偷了).',
    '比': 'Câu so sánh hơn: A 比 B + Tính từ (今天比昨天冷 = Hôm nay lạnh hơn hôm qua). Không thêm 很 trước tính từ!',
    '在': 'Ngữ pháp: 在 + Địa điểm + Động từ (我在家吃饭 — đặt nơi chốn TRƯỚC động từ, ngược trật tự tiếng Việt!).',
    '再': 'Phân biệt 再 và 又: 再 dùng cho hành động CHƯA xảy ra (明天再来); 又 dùng cho hành động ĐÃ lặp lại (他又来了).',
    '就': 'Phân biệt 就 và 才: 就 nhấn mạnh sớm/nhanh/dễ (七点就来了); 才 nhấn mạnh muộn/khó/ít (九点才来).',
    '才': 'Phân biệt 才 và 就: 才 đi với hành động xảy ra muộn hơn dự kiến hoặc điều kiện khó (学习三年才会说).',
    '还': 'Chữ đa âm: hái (vẫn, còn — 还没来) vs huán (trả lại — 还书).',
    '走': '⚠️ Bẫy Hán Việt: Hán Việt là “tẩu”, nhưng tiếng Trung hiện đại 走 = ĐI BỘ / rời đi (không phải chạy; chạy là 跑 pǎo!).',
    '跑': 'Phân biệt với 走: 跑 (pǎo) mới là CHẠY (跑步 chạy bộ), còn 走 (zǒu) là đi bộ.',
    '汤': '⚠️ Bẫy Hán Việt: 汤 (tāng) nghĩa là CANH / SÚP (鸡蛋汤), không phải nước sôi như nghĩa cổ “thang”.',
    '意思': '⚠️ Bẫy nghĩa: 意思 (yìsi) rất đa nghĩa — có thể là “ý nghĩa”, “ý kiến”, “thú vị” (有意思) hoặc “ngại ngùng” (不好意思).',
    '买': '⚠️ Chữ dễ nhầm: 买 (mǎi · mua) KHÔNG có chữ 十 trên đầu; 卖 (mài · bán) CÓ chữ 十 (bán đi lấy thêm tiền).',
    '卖': '⚠️ Chữ dễ nhầm: 卖 (mài · bán) có chữ 十 trên đầu, khác 买 (mǎi · mua).',
    '己': '⚠️ Chữ dễ nhầm: 己 (jǐ · tự mình) mở hoàn toàn; 已 (yǐ · đã) đóng nửa; 巳 (sì) đóng kín.',
    '已': '⚠️ Chữ dễ nhầm: 已 (yǐ · đã — 已经) móc đóng nửa, khác 己 (jǐ · 自己 tự mình).',
    '午': '⚠️ Chữ dễ nhầm: 午 (wǔ · trưa — 中午) nét sổ KHÔNG thò lên trên; 牛 (niú · con bò) nét sổ thò lên trên như sừng bò.',
    '牛': '⚠️ Chữ dễ nhầm: 牛 (niú · bò) có nét sổ thò lên trên giống sừng bò, khác 午 (wǔ · trưa).',
    '人': '⚠️ Chữ dễ nhầm: 人 (rén · người) phẩy dài; 入 (rù · vào) mác dài; 八 (bā · số 8) hai nét tách nhau.',
    '大': '⚠️ Chữ dễ nhầm: 大 (dà · to) thêm chấm dưới thành 太 (tài · quá), thêm chấm trên phải thành 犬 (quǎn · chó).',
    '太': 'Cấu trúc cảm thán: 太 + Tính từ + 了! (太好了! = Tuyệt quá!). Chú ý phân biệt mặt chữ với 大.',
    '二': 'Phân biệt 二 và 两: Đếm số, thứ tự, số phòng dùng 二 (第二, 二楼); đi trước lượng từ đếm số lượng dùng 两 (两个人, 两本书).',
    '两': 'Ngữ pháp: Dùng 两 (liǎng) trước lượng từ (两杯茶, 两个小时), không nói 二个人.',
    '会': 'Phân biệt 会/能/可以: 会 = biết kỹ năng qua học tập (会说汉语); 能 = có khả năng/điều kiện; 可以 = được phép.',
    '能': 'Phân biệt 能/会/可以: 能 nhấn mạnh năng lực/điều kiện khách quan (今天不能来).',
    '想': 'Phân biệt 想 và 要: 想 = muốn (nhẹ nhàng, dự định) hoặc nhớ (我想你); 要 = muốn (dứt khoát, gọi món) hoặc cần phải.',
    '要': 'Ngữ pháp: Phủ định của 要 (muốn) là 不想; đừng dùng 不要 trừ khi mang nghĩa “ĐỪNG làm gì!” (不要说话!).',
    '和': 'Ngữ pháp: 和 chỉ nối DANH từ/cụm danh từ (我和你), KHÔNG dùng nối hai vế câu (không nói 我吃饭和喝茶).',
    '有点儿': 'Phân biệt 有点儿 và 一点儿: 有点儿 + Tính từ (mang ý phàn nàn: 有点儿贵); Tính từ + 一点儿 (so sánh/yêu cầu: 便宜一点儿).',
    '一点儿': 'Ngữ pháp: Đặt SAU tính từ hoặc động từ (大一点儿, 喝一点儿水), khác 有点儿 đặt TRƯỚC tính từ.',
    '去': 'Quy tắc Pinyin: Sau j, q, x, y nguyên âm ü bỏ hai chấm, viết là u nhưng vẫn đọc tròn môi ü (去 = qǜ).',
    '吗': 'Ngữ pháp: Đặt 吗 cuối câu trần thuật để tạo câu hỏi Có/Không. KHÔNG dùng 吗 khi câu đã có từ để hỏi (什么, 哪, 谁…).',
    '呢': 'Ngữ pháp: Đặt cuối câu để hỏi ngược ngắn gọn “...thì sao?” (你呢? = Còn bạn thì sao?) hoặc hỏi vị trí (我的手机呢?).',
  };
  const tipOf = w => (w && (w.tip || VN_TIPS[w.hz])) || '';
  const shouldFadePy = w => !!(w && S && S.settings && S.settings.fadePinyin !== false && typeof srsLevelOf === 'function' && srsLevelOf(w.hz) >= 3);

  /* Hiển thị câu ví dụ có thể chạm vào BẤT KỲ từ nào để mở popup tra nghĩa, bộ thủ & xem nét chữ */
  function clickableSent(s) {
    if (!s || !s.zh) return '';
    if (!s.tiles || !s.tiles.length) return esc(s.zh);
    let rest = s.zh, out = '';
    for (const t of s.tiles) {
      const idx = rest.indexOf(t);
      if (idx < 0) continue;
      if (idx > 0) out += esc(rest.slice(0, idx));
      out += `<button type="button" class="sg-tok" data-action="word" data-hz="${esc(t)}" title="Bấm để tra từ “${esc(t)}”">${esc(t)}</button>`;
      rest = rest.slice(idx + t.length);
    }
    return out + esc(rest);
  }

  function pyLine(py, hz, withSpk = true) {
    const sp = typeof spokenPy === 'function' ? spokenPy(py, hz) : '';
    return `<div class="jp-py">${pyHTML(py)}${sp ? ` <span class="sg-sandhi" title="Cách đọc thực tế sau biến điệu">đọc: ${esc(sp)}</span>` : ''} ${withSpk ? spkPair(hz) : ''}</div>`;
  }

  function charChipsHTML(hz) {
    if (typeof CHARS === 'undefined') return '';
    const showHv = !(S && S.settings && S.settings.hanviet === false);
    const cs = [...new Set([...hz].filter(c => HAN_CH.test(c)))];
    const items = cs.map(c => {
      const o = CHARS[c];
      if (!o) return '';
      const parts = [];
      if (o.type === 'pictophonetic' && o.semantic && o.phonetic) {
        const semVi = (CHARS[o.semantic] && CHARS[o.semantic].vi || '').split(/[;；,/]/)[0].trim();
        const phoPy = CHARS[o.phonetic] && CHARS[o.phonetic].py || '';
        parts.push(`nghĩa <b class="hz">${esc(o.semantic)}</b>${semVi ? ` (${esc(semVi)})` : ''} + âm <b class="hz">${esc(o.phonetic)}</b>${phoPy ? ` (${esc(phoPy)})` : ''}`);
      } else if (o.decomp && o.decomp !== '？') {
        const dc = o.decomp.replace(/[⿰-⿻？]/g, ' ').trim();
        if (dc && dc !== c) parts.push(`ghép <b class="hz">${esc(dc)}</b>`);
      } else if (o.radical && o.radical !== c) {
        parts.push(`bộ <b class="hz">${esc(o.radical)}</b>`);
      }
      const label = [showHv && o.hv && `HV: ${esc(o.hv)}`, ...parts].filter(Boolean).join(' · ');
      if (!label) return '';
      return `<button type="button" class="sg-char" data-action="word" data-hz="${esc(hz)}" title="Xem chi tiết cấu tạo & nét chữ"><span class="hz">${esc(c)}</span><span>${label}</span></button>`;
    }).filter(Boolean);
    return items.length ? `<div class="sg-chars">${items.join('')}</div>` : '';
  }

  function wordCard(w) {
    const showHv = !(S && S.settings && S.settings.hanviet === false) || (P && P.showHv);
    const showPyEx = !(S && S.settings && S.settings.pinyin === false);
    const tip = tipOf(w);
    const hero = typeof twinWordHTML === 'function'
      ? twinWordHTML(w, { full: true, showHv, revealHvAct: 'reveal-hv', spkHTML: spkPair(w.hz) })
      : `<div class="jp-hz hz">${esc(w.hz)}</div>${pyLine(w.py, w.hz)}<div class="jp-vi">${esc(w.vi)}</div>`;
    return `<div class="jp-card sg-card">${hero}
      ${tip ? `<div class="sg-tip">💡 ${esc(tip)}</div>` : ''}
      ${charChipsHTML(w.hz)}
      ${w.s ? `<div class="sg-ex"><div class="hz">${clickableSent(w.s)} ${spkPair(w.s.zh)}</div>${showPyEx ? `<small>${esc(w.s.py)}</small>` : ''}<small>${esc(w.s.vi || w.s.en)}</small></div>` : ''}</div>`;
  }

  const noVoiceBar = () => voice() ? '' : `<div class="sg-novoice">🔇 Máy chưa có giọng tiếng Trung — <button type="button" class="hj-inline-link" data-action="voice-help">xem cách bật trong 30 giây</button></div>`;

  /* =========================================================
     CHẶNG 0 · NHẬP MÔN PINYIN & NÉT CHỮ (#/nhapmon/<1..4>)
     ========================================================= */
  function startIntro(no) {
    cancelAuto();
    if (!J.ready()) return J.load().then(() => startIntro(no)).catch(() => toast('Chưa tải được dữ liệu'));
    const im = J.INTRO_MANS[no - 1];
    if (!im) { location.hash = '#/'; return; }
    if (J.introState(no) === 'lock' && !J.PREVIEW) { toast(`🔒 Hoàn thành màn N${no - 1} trước nhé`); location.hash = '#/'; return; }
    P = { mode: 'intro', im, no, sub: 1, i: 0, mistakes: 0 };
    enterIntroSub();
  }
  function enterIntroSub() {
    cancelAuto();
    window.scrollTo(0, 0);
    activeWriter = null;
    const im = P.im;
    if (P.sub === 1) {
      P.i = 0; draw(); if (im.cards[0]) speak(im.cards[0].hz); return;
    }
    if (P.sub === 2) {
      P.q = im.mcqs.map(x => {
        const indexed = x.opts.map((t, idx) => ({ t, ok: idx === x.ans }));
        return { kind: 'intro-mcq', item: x, opts: shuffle(indexed) };
      });
      P.i = 0; P.total = P.q.length; P.okCount = 0;
      resetQ(); draw(); if (P.q[0].item.speak) speak(P.q[0].item.speak); return;
    }
    if (im.writes) {
      P.writes = im.writes.slice();
      P.i = 0; P.wMode = 'trace'; P.wDone = false;
      draw(); mountWriter(); return;
    }
    P.q = im.dicts.map(d => ({ kind: 'intro-dict', w: d }));
    P.i = 0; P.total = P.q.length; P.okCount = 0;
    resetQ(); draw(); autoplay();
  }
  function nextIntroSub() {
    cancelAuto();
    if (P.sub < 3) { P.sub++; study(10); return enterIntroSub(); }
    const im = P.im, no = P.no, nx = J.INTRO_MANS[no];
    J.finishIntro(no); study(15);
    render(`<div class="jp jp-done" data-region="truong"><div class="jp-cele">
      <div class="jp-stars sg-stars" aria-hidden="true"><i class="on">★</i><i class="on">★</i><i class="on">★</i></div>
      <h1>Xong Nhập môn ${im.code}!</h1>
      <p>${nx ? `Bạn đã nắm vững “${esc(im.title)}”. Tiếp tục màn ${nx.code} để hoàn thiện nền móng Pinyin & chữ Hán.`
        : 'Chúc mừng! Bạn đã hoàn thành toàn bộ Chặng Nhập môn (4 thanh, ü, bật hơi, zh/ch/sh, biến điệu & bút thuận) — sẵn sàng bước vào Cấp I · HSK 1!'}</p>
      <div class="jp-row">${nx ? `<a class="jp-btn" href="#/nhapmon/${nx.no}">Sang ${nx.code} · ${esc(nx.title)} →</a>`
        : `<a class="jp-btn" href="#/hoc/1-1">Vào I · Màn 1 (HSK 1) →</a>`}<a class="jp-btn ghost" href="#/">Về bản đồ</a></div></div></div>`);
    P = null;
  }
  function drawIntro() {
    const im = P.im, stepNames = ['Làm quen & nghe mẫu', 'Luyện tai phân biệt', im.writes ? 'Cầm bút viết 5 chữ' : 'Tập gõ Pinyin'];
    const subPct = P.sub === 1 ? Math.round(P.i / im.cards.length * 100)
      : P.sub === 2 || !im.writes ? Math.round((P.okCount || 0) / Math.max(1, P.total || 1) * 100)
      : Math.round(P.i / im.writes.length * 100);
    const all = ((P.sub - 1) * 100 + subPct) / 3;
    const autoBtn = `<button type="button" class="jp-auto ${autoOn() ? 'on' : ''}" data-jp="toggle-auto" title="Tự qua câu khi chọn đúng trắc nghiệm">${autoOn() ? '⚡ Tự qua' : '⏸ Thủ công'}</button>`;
    const head = `<header class="jp-top"><a class="jp-x" href="#/" aria-label="Thoát về Hành trình">✕</a>
      <div class="jp-tt"><small>Nhập môn ${im.code} · ${esc(im.title)} · bước ${P.sub}/3</small>
      <div class="jt-bar jt-long" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(all)}"><i style="width:${all}%"></i></div></div>${P.sub === 2 ? autoBtn : ''}</header>
      ${noVoiceBar()}
      <div class="jp-step"><span class="jp-n">${im.code}.${P.sub} · ${stepNames[P.sub - 1]}</span><h1>${esc(im.title)}</h1></div>`;
    let body = '';
    if (P.sub === 1) {
      const c = im.cards[P.i];
      const pitchTone = (im.no === 1 && P.i < 4) ? (P.i + 1) : 0;
      const pitchBox = pitchTone && window.HF_PITCH ? window.HF_PITCH.widgetHTML(pitchTone, c.hz, c.py) : '';
      body = `<p class="jp-hint">Thẻ ${P.i + 1}/${im.cards.length} — bấm vào từng ví dụ để nghe và đọc to theo</p>
        <div class="jp-card sg-card"><span class="sg-badge">${esc(c.badge)}</span>
          <div class="jp-hz hz">${esc(c.hz)}</div>${pyLine(c.py, c.hz)}
          <p class="sg-desc">${esc(c.vi).replace(/\n/g, '<br>')}</p>
          <div class="sg-exrow">${c.ex.map(([hz, py, note]) => `<button type="button" class="sg-exbtn" data-speak="${esc(hz)}"><span class="hz">${esc(hz)}</span><b>${pyHTML(py)}</b><small>${esc(note)}</small></button>`).join('')}</div>
          ${pitchBox}
        </div>
        <div class="jp-row">${P.i > 0 ? btn('← Trước', 'intro-prev', 'jp-btn ghost') : ''}${btn(P.i < im.cards.length - 1 ? 'Tiếp theo →' : 'Sang luyện tập →', 'intro-next')}</div>`;
      render(`<div class="jp sg" data-region="truong">${head}<div class="jp-body">${body}</div></div>`);
      if (pitchTone && window.HF_PITCH) {
        const cv = document.getElementById('pvCanvas');
        if (cv) window.HF_PITCH.drawCanvas(cv, pitchTone, []);
      }
      return;
    } else if (P.sub === 2) {
      const q = P.q[P.i], it = q.item, answered = P.picked != null;
      body = `<p class="jp-hint">Câu ${Math.min(P.okCount + 1, P.total)}/${P.total}</p>
        <div class="jp-card">${it.speak && voice() ? `<div class="jp-big-row"><button class="jp-big" type="button" data-speak="${esc(it.speak)}" aria-label="Nghe lại">🔊</button>${spkSlow(it.speak)}</div>` : ''}
          ${it.hz && (!voice() || answered) ? `<div class="jp-hz hz" style="font-size:2.4rem;margin-top:6px">${esc(it.hz)}</div>` : ''}
          <div class="jp-vi">${esc(it.prompt)}</div></div>
        <div class="jp-opts">${q.opts.map((o, k) => `<button type="button" class="jp-opt ${answered ? (o.ok ? 'ok' : k === P.picked ? 'bad' : '') : ''}" data-jp="intro-pick" data-k="${k}" ${answered ? 'disabled' : ''}>${esc(o.t)}</button>`).join('')}</div>
        ${answered ? btn('Tiếp →', 'intro-qnext') : ''}`;
    } else if (im.writes) {
      const w = P.writes[P.i];
      body = writeBodyHTML(w.c, w.py, w.hv, w.vi, '', P.i, P.writes.length);
    } else {
      const q = P.q[P.i], w = q.w;
      body = `<p class="jp-hint">Câu ${Math.min(P.okCount + 1, P.total)}/${P.total} — ${esc(w.hint)}</p>
        <div class="jp-card">${voice() ? `<div class="jp-big-row"><button class="jp-big" type="button" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button>${spkSlow(w.hz)}</div>` : ''}
          <div class="jp-hz hz" style="font-size:2.6rem;margin-top:6px">${esc(w.hz)}</div>
          <div class="jp-vi">${esc(w.vi)}</div></div>
        <form class="jp-form" data-jp-form="dict"><input id="jpIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="gõ pinyin + số thanh" aria-label="Pinyin" ${P.done ? 'disabled' : ''} value="${esc(P.typed)}">
          ${P.done ? '' : '<button class="jp-btn" type="submit">Kiểm tra</button>'}</form>
        ${P.msg ? `<p class="jp-msg ${P.msgOk ? 'ok' : 'bad'}">${P.msg}</p>` : ''}${P.done ? btn('Tiếp →', 'intro-qnext') : ''}`;
    }
    render(`<div class="jp sg" data-region="truong">${head}<div class="jp-body">${body}</div></div>`);
  }

  /* =========================================================
     MÀN TỪ VỰNG CHÍNH (#/hoc/<cấp>-<màn>) — 3 BƯỚC TINH GỌN
     ========================================================= */
  function startLearn(code, no) {
    cancelAuto();
    if (!J.ready()) return J.load().then(() => startLearn(code, no)).catch(() => toast('Chưa tải được dữ liệu'));
    const m = J.manOf(code, no);
    if (!m) { location.hash = '#/'; return; }
    if (J.introActive() && !J.PREVIEW) { toast('Học hoặc bỏ qua Nhập môn Pinyin ở đầu bản đồ trước nhé'); location.hash = '#/'; return; }
    const s = J.manState(m);
    if (s === 'done') { location.hash = `#/on/${J.href(m)}`; return; }
    if (s === 'todo' && J.PREVIEW) { P = { mode: 'learn', preview: true, m, sub: 1, batches: chunk(m.words, 5), b: 0, mistakes: 0, skippedKnown: new Set() }; return enterSub(); }
    if (s !== 'now') { toast(`🔒 Màn ${m.no} chưa mở`); location.hash = '#/'; return; }
    if (J.blocked()) { toast(`🔒 Có ${J.dueMans().length} màn đến hạn ôn — ôn trước rồi học màn mới`); location.hash = '#/'; return; }
    const p = J.pos();
    P = { mode: 'learn', m, sub: p.sub, batches: chunk(m.words, 5), b: p.b || 0, mistakes: 0, skippedKnown: new Set() };
    enterSub();
  }

  /* Ưu tiên chọn những từ người học chưa bấm "Đã biết" cho Bước N.2 và N.3 để bài gọn ~4–5 phút */
  function activeFirst(words, skippedKnown, limit) {
    const fresh = words.filter(w => !(skippedKnown && skippedKnown.has(w.hz)));
    const kn = words.filter(w => skippedKnown && skippedKnown.has(w.hz));
    return [...shuffle(fresh), ...shuffle(kn)].slice(0, limit);
  }

  function enterSub() {
    cancelAuto();
    stopSR();
    window.scrollTo(0, 0);
    activeWriter = null;
    const d = loadDraft();
    if (d && d.skipped) d.skipped.forEach(hz => P.skippedKnown && P.skippedKnown.add(hz));
    if (d && typeof d.mistakes === 'number') P.mistakes = d.mistakes;
    if (P.sub === 1) {
      if (d && P.b < P.batches.length) {
        const batch = P.batches[P.b], wmap = wordMapOf(P.m);
        const active = (d.active || []).map(hz => batch.find(w => w.hz === hz)).filter(Boolean);
        if (d.phase === 'browse' && d.i > 0 && d.i < batch.length) {
          Object.assign(P, { phase: 'browse', batch, active: active.length ? active : batch.slice(), i: d.i, showHv: false });
          draw(); speak(batch[P.i].hz); return;
        }
        if ((d.phase === 'drill' || d.phase === 'quick') && Array.isArray(d.q) && d.i < d.q.length) {
          const qs = d.q.map(([kind, hz]) => wmap.has(hz) ? { kind, w: wmap.get(hz) } : null).filter(Boolean);
          if (qs.length === d.q.length) {
            Object.assign(P, {
              phase: d.phase, batch, active: active.length ? active : batch.slice(),
              t: Math.min(1, d.t || 0), round: d.round || 'test', q: qs, i: d.i,
              wrong: (d.wrong || []).map(hz => wmap.get(hz)).filter(Boolean),
              retest: (d.retest || []).map(hz => wmap.get(hz)).filter(Boolean),
            });
            resetQ(); draw(); autoplay(); return;
          }
        }
      }
      return startBatch();
    }
    if (d && Array.isArray(d.q) && d.i > 0 && d.i < d.q.length) {
      const wmap = wordMapOf(P.m);
      const qs = d.q.map(([kind, hz]) => wmap.has(hz) ? { kind, w: wmap.get(hz) } : null).filter(Boolean);
      if (qs.length === d.q.length) {
        P.q = qs; P.i = d.i; P.total = d.total || qs.length; P.okCount = d.okCount || 0;
        resetQ(); draw(); autoplay(); return;
      }
    }
    if (P.sub === 2) {
      // Bước N.2: 3 câu gõ Pinyin + 2 câu nghe câu chọn từ khóa + 5 câu nghe chọn bản dịch (= 10 câu)
      const pickUnused = (cands, used, limit) => {
        const rest = cands.filter(w => !used.includes(w));
        const dup = cands.filter(w => used.includes(w));
        return [...shuffle(rest), ...shuffle(dup)].slice(0, Math.min(limit, cands.length));
      };
      const dictPool = activeFirst(P.m.words, P.skippedKnown, Math.min(3, P.m.words.length));
      const lcCands = P.m.words.filter(w => w.s && w.s.zh && w.s.zh.includes(w.hz));
      const lcPool = pickUnused(lcCands, dictPool, 2);
      const trCands = P.m.words.filter(w => w.s && w.s.vi);
      const trPool = pickUnused(trCands, [...dictPool, ...lcPool], 5);
      P.q = [
        ...dictPool.map(w => ({ kind: 'dict', w })),
        ...lcPool.map(w => ({ kind: 'listen-cloze', w })),
        ...trPool.map(w => ({ kind: 'tr', w })),
      ];
    } else {
      // Bước N.3: HSK 1–2 xếp ô chữ có nhiễu; HSK 3–4 & BCT thêm 2 câu dịch ngược Việt → Trung; tất cả kèm luyện nói
      const ordCands = P.m.words.filter(w => w.s && w.s.vi && w.s.tiles.length >= 2);
      const picked = activeFirst(ordCands, P.skippedKnown, Math.min(5, ordCands.length));
      const isAdv = !!(P.m.lv && (P.m.lv.isBct || P.m.lv.code >= 3));
      const trZhCount = isAdv && picked.length >= 3 ? 2 : 0;
      const ordCount = picked.length - trZhCount;
      P.q = [
        ...picked.slice(0, ordCount).map(w => ({ kind: 'order', w })),
        ...picked.slice(ordCount).map(w => ({ kind: 'tr-zh', w })),
      ];
    }
    P.i = 0; P.total = P.q.length; P.okCount = 0;
    if (!P.q.length) return nextSub();
    resetQ(); saveDraft(); draw(); autoplay();
  }
  function nextSub() {
    cancelAuto();
    clearDraft();
    const nSub = J.SUB_NAMES.length;
    if (P.sub < nSub) { P.sub++; if (!P.preview) J.savePos({ sub: P.sub, b: 0 }); study(12); return enterSub(); }
    complete();
  }

  /* ---------- Bước N.2: Tập viết chữ Hán (HanziWriter) ---------- */
  function writeBodyHTML(c, py, hv, vi, wordCtx, idx, total) {
    const o = (typeof CHARS !== 'undefined' && CHARS[c]) || {};
    let struct = '';
    if (o.type === 'pictophonetic' && o.semantic && o.phonetic) {
      const sv = (CHARS[o.semantic] && CHARS[o.semantic].vi || '').split(/[;；,/]/)[0];
      const pp = CHARS[o.phonetic] && CHARS[o.phonetic].py || '';
      struct = `Hình thanh: bộ nghĩa <b class="hz">${esc(o.semantic)}</b>${sv ? ` (${esc(sv)})` : ''} + phần âm <b class="hz">${esc(o.phonetic)}</b>${pp ? ` (${esc(pp)})` : ''}`;
    } else if (o.radical) {
      struct = `Bộ thủ: <b class="hz">${esc(o.radical)}</b>${o.decomp && o.decomp !== '？' ? ` · cấu tạo <span class="hz">${esc(o.decomp.replace(/[⿰-⿻？]/g, ' ').trim())}</span>` : ''}`;
    }
    return `<p class="jp-hint">Chữ ${idx + 1}/${total} — dùng chuột hoặc ngón tay viết đúng thứ tự nét</p>
      <div class="jp-card sg-card jp-wcard">
        <div class="jp-wmeta">
          <span class="jp-whz hz">${esc(c)}</span>
          <div style="text-align:left;min-width:0">
            <div>${py ? pyHTML(py) : ''} ${hv ? `<span class="sg-hv">· HV: ${esc(hv)}</span>` : ''} ${spkPair(c)}</div>
            <div class="jp-vi" style="margin-top:2px">${esc(vi)}</div>
            ${struct ? `<small class="sg-struct">${struct}</small>` : ''}
            ${wordCtx ? `<small class="sg-struct">Trong từ: <b class="hz">${esc(wordCtx.hz)}</b> (${esc(wordCtx.vs)})</small>` : ''}
          </div>
        </div>
        <div class="jp-wtabs" role="tablist">
          <button type="button" class="${P.wMode === 'trace' ? 'on' : ''}" data-jp="w-mode" data-m="trace">① Tô theo mẫu</button>
          <button type="button" class="${P.wMode === 'recall' ? 'on' : ''}" data-jp="w-mode" data-m="recall">② Tự viết không mẫu</button>
          <button type="button" data-jp="w-anim">▶ Xem nét</button>
        </div>
        <div class="jp-writer" id="jpWriter"><span class="sg-ph">Đang tải nét chữ…</span></div>
        <p class="jp-wstat" id="jpWStat">Viết theo từng nét từ trên xuống dưới, trái sang phải. Sai 2 lần sẽ có nét gợi ý.</p>
      </div>
      <div class="jp-row">${btn(P.wDone ? (idx < total - 1 ? 'Chữ tiếp →' : 'Hoàn thành bước viết →') : 'Bỏ qua chữ này →', 'w-next', P.wDone ? 'jp-btn' : 'jp-btn ghost')}</div>`;
  }

  function mountWriter() {
    const el = $('#jpWriter'), stEl = $('#jpWStat');
    if (!el || !P || !P.writes) return;
    const item = P.writes[P.i];
    if (!item || typeof makeWriter !== 'function') {
      if (stEl) stEl.textContent = 'Không tải được bộ vẽ nét — bạn có thể bấm tiếp tục.';
      return;
    }
    const c = item.c, trace = P.wMode !== 'recall';
    speak(c);
    makeWriter(el, c, { size: 236, outline: trace, showChar: false }).then(w => {
      activeWriter = w;
      if (!w || !el.isConnected) return;
      w.quiz({
        showHintAfterMisses: trace ? 2 : 3,
        onMistake: d => { if ($('#jpWStat')) $('#jpWStat').textContent = `Nét ${d.strokeNum + 1} chưa đúng hướng/vị trí — thử lại nhé.`; },
        onCorrectStroke: d => { if ($('#jpWStat')) $('#jpWStat').textContent = `✓ Đúng nét ${d.strokeNum + 1}/${d.strokeNum + 1 + d.strokesRemaining}`; },
        onComplete: d => {
          if (!P || !P.writes || P.writes[P.i] !== item) return;
          const ok = d.totalMistakes <= 2;
          if (typeof rememberChar === 'function') rememberChar(c, ok ? 'good' : d.totalMistakes <= 5 ? 'hard' : 'again');
          S.units = S.units || {};
          if (ok) S.units.strokeCount = (S.units.strokeCount || 0) + 1;
          study(ok ? 5 : 2); save();
          P.wDone = true;
          if ($('#jpWStat')) $('#jpWStat').textContent = ok ? `✓ Rất đẹp! (${d.totalMistakes} lỗi)` : `Hoàn thành với ${d.totalMistakes} lỗi — bạn có thể tô lại hoặc sang chữ tiếp.`;
          const nb = $('.jp [data-jp="w-next"]');
          if (nb) {
            nb.className = 'jp-btn';
            nb.textContent = P.i < P.writes.length - 1 ? 'Chữ tiếp →' : 'Hoàn thành bước viết →';
            nb.focus({ preventScroll: true });
          }
        },
      });
    }).catch(() => {
      if ($('#jpWStat')) $('#jpWStat').textContent = 'Chưa có dữ liệu nét ngoại tuyến cho chữ này — bấm tiếp tục nhé.';
    });
  }

  /* ---------- N.1 Từ vựng: 2 vòng súc tích (Nhận diện → Vận dụng) cho mỗi nhóm 5 từ ---------- */
  const N1_ROUNDS = 2;
  function drillKind(roundIdx, w, idx) {
    if (roundIdx === 0) return (idx % 2 === 1 && voice()) ? 'listen' : 'mean';
    return (idx % 2 === 0 && w.s && w.s.zh.includes(w.hz)) ? 'cloze' : 'hz';
  }
  function startBatch() {
    if (P.b >= P.batches.length) return nextSub();
    const batch = P.batches[P.b];
    Object.assign(P, { phase: 'browse', batch, active: batch.slice(), i: 0, showHv: false });
    draw(); speak(batch[0].hz);
  }
  function startDrills() {
    if (!P.active.length) return batchDone();
    const ws = shuffle(P.active);
    Object.assign(P, { phase: 'drill', t: 0, round: 'test', q: ws.map((w, idx) => ({ kind: drillKind(0, w, idx), w })), i: 0, wrong: [], retest: [] });
    resetQ(); saveDraft(); draw(); autoplay();
  }
  function endRound() {
    if (P.round === 'test' || P.round === 'retest') {
      if (P.wrong.length) {
        const fix = uniq(P.wrong);
        P.retest = fix; P.round = 'fix'; P.wrong = [];
        P.q = shuffle(fix).map(w => ({ kind: 'card', w }));
      } else if (++P.t >= N1_ROUNDS) return batchDone();
      else {
        P.round = 'test';
        const ws = shuffle(P.active);
        P.q = ws.map((w, idx) => ({ kind: drillKind(P.t, w, idx), w }));
      }
    } else {
      P.round = 'retest';
      const target = shuffle(P.retest && P.retest.length ? P.retest : P.active);
      P.q = target.map((w, idx) => ({ kind: drillKind(P.t, w, idx), w }));
    }
    P.i = 0; resetQ(); saveDraft(); draw(); autoplay();
  }
  function batchDone() {
    clearDraft();
    P.active.forEach(w => J.learned(w.hz));
    P.b++; if (!P.preview) J.savePos({ b: P.b }); study(15);
    const before = J.track().flat.slice(0, P.m.g + 1).flatMap(m => m.words).filter(w => J.mem(w.hz) && !P.batch.includes(w));
    if (before.length >= 2 && P.b < P.batches.length) {
      Object.assign(P, { phase: 'quick', q: shuffle(before).slice(0, 2).map(w => ({ kind: 'mean', w })), i: 0 });
      resetQ(); saveDraft(); return draw();
    }
    startBatch();
  }

  /* ---------- Câu hỏi chung & Luyện nói nhại câu ---------- */
  function resetQ() {
    cancelAuto();
    stopSR();
    Object.assign(P, { picked: null, opts: null, typed: '', msg: '', done: false, shown: false, built: [], pool: null, distCount: 0, showHv: false, sr: null, srListening: false, srBonus: false });
  }
  const levelWords = () => uniq([...P.m.words, ...P.m.lv.mans.flatMap(m => m.words)]);
  function makeOrderPool(w) {
    const base = w.s.tiles.map((t, i) => ({ t, i, dist: false }));
    const existing = new Set(w.s.tiles);
    const numDist = w.s.tiles.length >= 4 ? 2 : 1;
    const cands = shuffle([...P.m.words, ...levelWords()]).filter(x => x.hz && x.hz.length <= 2 && !existing.has(x.hz) && !w.s.zh.includes(x.hz));
    const dists = [];
    for (const x of cands) {
      if (dists.length >= numDist) break;
      if (dists.some(d => d.t === x.hz)) continue;
      dists.push({ t: x.hz, i: base.length + dists.length, dist: true });
    }
    const all = [...base, ...dists];
    let s = shuffle(all);
    for (let n = 0; n < 5 && s.slice(0, base.length).every((x, i) => !x.dist && x.i === i); n++) s = shuffle(all);
    P.distCount = dists.length;
    return s;
  }
  function normPyLetters(str) {
    const raw = String(str || '').normalize('NFC').toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v');
    const stripped = typeof stripTone === 'function' ? raw.split(/\s+/).map(s => stripTone(s)).join('') : raw;
    return stripped.replace(/[^a-z]/g, '');
  }
  function checkTranslateZh(input, w) {
    const raw = String(input || '').trim();
    const s = w && w.s;
    if (!raw || !s) return false;
    const han = typeof hanOnly === 'function' ? hanOnly : x => [...String(x)].filter(c => HAN_CH.test(c)).join('');
    const hIn = han(raw), hT = han(s.zh);
    const hasKwHan = !!(w.hz && hIn.includes(han(w.hz)));
    if (hIn.length >= 2 && hT.length && typeof lcs === 'function') {
      const sc = lcs(hT, hIn) / hT.length;
      const minSc = hasKwHan ? 0.65 : 0.72;
      if (sc >= minSc && hIn.length <= Math.ceil(hT.length * 1.6)) return true;
    }
    const pIn = normPyLetters(raw), pT = normPyLetters(s.py);
    const kwPy = normPyLetters(w.py);
    const hasKwPy = !!(kwPy && pIn.includes(kwPy));
    if (pIn.length >= 3 && pT.length && typeof lcs === 'function') {
      const sc = lcs(pT, pIn) / pT.length;
      const minSc = hasKwPy ? 0.68 : 0.78;
      if (sc >= minSc && pIn.length <= Math.ceil(pT.length * 1.4)) return true;
    }
    return false;
  }
  function speakBoxHTML(targetZh) {
    if (!JP_SR) {
      return `<div class="sg-speak-box"><div class="sg-speak-head"><span>🗣️ Đọc to câu trên 1 lần theo mẫu để luyện phản xạ miệng</span>${spkPair(targetZh)}</div></div>`;
    }
    const han = typeof hanOnly === 'function' ? hanOnly : x => [...String(x)].filter(c => HAN_CH.test(c)).join('');
    let resHTML = '';
    if (P.srListening) {
      resHTML = `<p class="sg-speak-stat listening">🎙 Đang nghe… hãy đọc to câu trên bằng tiếng Trung</p>`;
    } else if (P.sr) {
      const t = han(targetZh), h = han(P.sr.heard);
      const marked = [...t].map(c => `<span class="${h.includes(c) ? 'ok-c' : 'bad-c'}">${esc(c)}</span>`).join('');
      const pctNum = Math.round(P.sr.score * 100);
      const tag = P.sr.score >= 0.75 ? 'Khớp mặt chữ' : P.sr.score >= 0.5 ? 'Khớp một phần' : 'Thử đọc chậm hơn nhé';
      resHTML = `<div class="sg-speak-res ${P.sr.score >= 0.7 ? 'ok' : 'warn'}">
        <div class="sg-speak-score"><b>🔤 ${tag}: ${pctNum}%</b>${P.srBonus ? '<span class="sg-xp">+3 XP</span>' : ''}</div>
        <div class="sg-speak-chars hz">${marked}</div>
        <small>Nhận diện mặt chữ: <span class="hz">${esc(P.sr.heard || '(chưa nghe rõ)')}</span> · <i>không đánh giá chuẩn thanh điệu 100%</i></small>
      </div>`;
    }
    return `<div class="sg-speak-box">
      <div class="sg-speak-head">
        <span>🗣️ Luyện đọc nhanh · đối chiếu mẫu &amp; <a href="#/tools/pitch" class="hj-inline-link">soi thanh điệu F0</a></span>
        <button type="button" class="sg-mic-pill ${P.srListening ? 'on' : ''}" data-jp="speak-check" title="Chỉ nhận diện mặt chữ qua trình duyệt, không đo chuẩn thanh điệu 100%">${P.srListening ? '⏹ Dừng' : P.sr ? '🔤 Nhận diện lại' : '🔤 So mặt chữ (SR)'}</button>
      </div>
      ${resHTML}
    </div>`;
  }
  function startSpeakCheck(targetZh, onTranscript) {
    if (!JP_SR) { toast('Trình duyệt chưa hỗ trợ nhận diện giọng nói'); return; }
    if (activeSR) { stopSR(); P.srListening = false; draw(); return; }
    stopAudio();
    const r = new JP_SR();
    r.lang = 'zh-CN';
    r.interimResults = false;
    r.maxAlternatives = 3;
    activeSR = r;
    P.srListening = true;
    draw();
    r.onresult = e => {
      if (activeSR === r) activeSR = null;
      if (!P) return;
      P.srListening = false;
      const alts = [...e.results[0]].map(a => a.transcript);
      if (onTranscript) { onTranscript(alts); return; }
      const han = typeof hanOnly === 'function' ? hanOnly : x => [...String(x)].filter(c => HAN_CH.test(c)).join('');
      const t = han(targetZh);
      let best = alts[0] || '', sc = 0;
      if (typeof lcs === 'function' && t.length) {
        alts.forEach(a => { const s = lcs(t, han(a)) / t.length; if (s > sc) { sc = s; best = a; } });
      }
      P.sr = { heard: best, score: sc };
      if (sc >= 0.7 && !P.srBonus) {
        P.srBonus = true;
        S.units = S.units || {};
        S.units.speakOk = (S.units.speakOk || 0) + 1;
        study(3); save();
      }
      draw();
    };
    r.onerror = ev => {
      if (activeSR === r) activeSR = null;
      if (!P) return;
      P.srListening = false;
      if (ev.error === 'not-allowed') toast('Hãy cấp quyền micro cho trình duyệt để luyện nói');
      else if (ev.error !== 'aborted') toast('Chưa nghe rõ — bấm 🎤 để thử lại nhé');
      draw();
    };
    r.onend = () => {
      if (activeSR === r) activeSR = null;
      if (P && P.srListening) { P.srListening = false; draw(); }
    };
    try { r.start(); } catch (e) { activeSR = null; P.srListening = false; toast('Không mở được micro'); draw(); }
  }
  function makeOpts(q) {
    const w = q.w;
    if (q.kind === 'tr') {
      const seen = new Set([w.s.vi]), out = [];
      for (const x of shuffle(levelWords())) { if (out.length >= 3) break; if (x.s && x.s.vi && !seen.has(x.s.vi)) { seen.add(x.s.vi); out.push(x); } }
      return shuffle([w, ...out]);
    }
    const seenHz = new Set([w.hz]), seenVs = new Set([w.vs]), seenPy = new Set([w.py]), out = [];
    const near = shuffle(P.m.words.filter(x => x.hz !== w.hz)), far = shuffle(levelWords().filter(x => x.hz !== w.hz));
    for (const x of [...near, ...far]) {
      if (out.length >= 3) break;
      if (!seenHz.has(x.hz) && !seenVs.has(x.vs) && !seenPy.has(x.py)) { seenHz.add(x.hz); seenVs.add(x.vs); seenPy.add(x.py); out.push(x); }
    }
    if (out.length < 3) {
      for (const x of [...near, ...far]) {
        if (out.length >= 3) break;
        if (!seenHz.has(x.hz)) { seenHz.add(x.hz); out.push(x); }
      }
    }
    return shuffle([w, ...out]);
  }

  function header(title, sub, pct) {
    const m = P.m, nSub = J.SUB_NAMES.length;
    const all = P.mode === 'learn' ? ((P.sub - 1) * 100 + pct) / nSub : pct;
    const showAuto = !(P.mode === 'learn' && (P.sub === 3 || (P.sub === 1 && P.phase === 'browse')));
    const autoBtn = showAuto ? `<button type="button" class="jp-auto ${autoOn() ? 'on' : ''}" data-jp="toggle-auto" title="Tự qua câu khi chọn đúng trắc nghiệm">${autoOn() ? '⚡ Tự qua' : '⏸ Thủ công'}</button>` : '';
    return `<header class="jp-top"><a class="jp-x" href="#/" aria-label="Thoát về Hành trình">✕</a>
      <div class="jp-tt"><small>${J.label(m)}${m.topic ? ' · ' + esc(m.topic) : ''} · ${m.words.length} từ${P.mode === 'learn' ? ` · bước ${P.sub}/${nSub}` : ''}</small>
      <div class="jt-bar jt-long" role="progressbar" aria-label="Tiến độ màn" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(all)}"><i style="width:${all}%"></i></div></div>${autoBtn}</header>
      ${noVoiceBar()}
      <div class="jp-step"><span class="jp-n">${sub}</span><h1>${title}</h1></div>`;
  }
  function frame(body, title, sub, pct) {
    render(`<div class="jp sg" data-region="${region(P.m)}">${header(title, sub, pct)}<div class="jp-body">${body}</div></div>`);
  }

  function draw() {
    if (P.mode === 'intro') return drawIntro();
    if (P.mode === 'review') return drawReview();
    if (P.mode === 'write-man') return drawWriteMan();
    const q = P.q && P.q[P.i], subT = `${P.m.no}.${P.sub} ${J.SUB_NAMES[P.sub - 1]}`;
    if (P.sub === 1) {
      const nb = P.batches.length, bi = `Nhóm ${P.b + 1}/${nb}`, base = P.b / nb * 100;
      if (P.phase === 'browse') {
        const x = P.batch[P.i];
        return frame(`<p class="jp-hint">Từ mới ${P.i + 1}/${P.batch.length} — nghe, đọc to theo (chạm chữ bất kỳ trong câu để tra nhanh)</p>${wordCard(x)}
          <div class="jp-row">${btn('Đã biết từ này', 'known', 'jp-btn ghost')}${btn(P.i < P.batch.length - 1 ? 'Từ tiếp →' : 'Bắt đầu luyện →', 'browse-next')}</div>`,
          subT, bi, base + 100 / nb * .28 * (P.i / P.batch.length));
      }
      if (P.phase === 'quick') return frame(question(q, 'Ôn nhanh từ cũ — chọn nghĩa đúng'), subT, `${bi} · ôn nhanh ${P.i + 1}/${P.q.length}`, base + 100 / nb * .94);
      const rNames = ['Nhận diện', 'Vận dụng'];
      const lbl = P.round === 'fix' ? `Xem lại từ sai · ${P.i + 1}/${P.q.length}`
        : P.round === 'retest' ? `Kiểm tra lại · ${P.i + 1}/${P.q.length}`
        : `Vòng ${P.t + 1}/${N1_ROUNDS} (${rNames[P.t]}) · ${P.i + 1}/${P.q.length}`;
      return frame(question(q), subT, `${bi} · ${lbl}`, base + 100 / nb * (.28 + .65 * ((P.t + P.i / Math.max(1, P.q.length)) / N1_ROUNDS)));
    }
    const pct = Math.round(P.okCount / Math.max(1, P.total) * 100);
    const curNum = Math.max(1, Math.min(P.okCount + (P.done || P.picked != null ? 0 : 1), P.total));
    const retryTag = P.i >= P.total ? ' · làm lại câu sai' : P.q.length > P.total ? ' · có câu làm lại' : '';
    return frame(question(q), subT, `${curNum}/${P.total}${retryTag}`, pct);
  }

  function question(q, hint) {
    const w = q.w, k = q.kind, answered = P.picked != null;
    const isRight = answered && P.opts && P.opts[P.picked] === w;
    const nextLbl = answered && !isRight ? 'Đã hiểu, tiếp →' : 'Tiếp →';
    const next = answered || P.done ? btn(nextLbl, 'next') : '';
    const msg = P.msg ? `<p class="jp-msg ${P.msgOk ? 'ok' : 'bad'}">${P.msg}</p>` : '';
    const showHv = !(S && S.settings && S.settings.hanviet === false) || P.showHv;

    if (k === 'card') return `<p class="jp-hint">Xem lại từ bạn vừa nhầm</p>${wordCard(w)}${btn('Đã nhớ →', 'next')}`;
    if (k === 'dict') {
      const dHint = typeof dictModeHint === 'function' ? dictModeHint(voice()) : 'Nghe rồi gõ pinyin + số thanh';
      const ph = typeof dictModePlaceholder === 'function' ? dictModePlaceholder() : 'pinyin + số thanh';
      const modeBar = typeof dictModeBarHTML === 'function' && !P.done ? dictModeBarHTML('jpIn', P.done) : '';
      const kbd = typeof pinyinKbdHTML === 'function' && !P.done ? pinyinKbdHTML('jpIn', P.done) : '';
      const dictWidget = P.done && typeof postAnswerDictHTML === 'function'
        ? postAnswerDictHTML(w, {
            clickableSentFn: clickableSent, spkPairFn: spkPair,
            ok: !!P.msgOk,
            compact: !!P.msgOk,
            statusTitle: P.msgOk ? '✓ Chính xác!' : '✗ Chưa đúng — câu này sẽ hỏi lại ở cuối lượt',
            statusSub: !P.msgOk && P.typed ? `Bạn nhập: ${esc(P.typed)}` : '',
            nextHTML: btn(P.msgOk ? 'Tiếp →' : 'Đã hiểu, tiếp →', 'next', 'jp-btn'),
          }) : '';
      const cardInner = `${voice() ? `<div class="jp-big-row"><button class="jp-big" type="button" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button>${spkSlow(w.hz)}</div>` : ''}${!voice() ? `<div class="jp-hz hz">${esc(w.hz)}</div>` : ''}<div class="jp-vi">${esc(w.vs)}</div>`;
      return `<p class="jp-hint">${dHint}</p>
        <div class="jp-card">${cardInner}</div>
        ${modeBar}
        <form class="jp-form" data-jp-form="dict"><input id="jpIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(ph)}" aria-label="Nhập từ" ${P.done ? 'disabled' : ''} value="${esc(P.typed)}">
          ${P.done ? '' : '<button class="jp-btn" type="submit">Kiểm tra</button>'}</form>
        ${kbd}${dictWidget || `${msg}${next}`}`;
    }
    if (k === 'order') {
      if (!P.pool) P.pool = makeOrderPool(w);
      const left = P.pool.filter(x => !P.built.includes(x));
      const need = w.s.tiles.length;
      const distHint = P.distCount ? ` <span class="sg-pill-hint">có ${P.distCount} ô gây nhiễu · cần ${need} ô</span>` : '';
      const orderNext = P.done ? btn(JP_SR && !P.sr ? 'Bỏ qua nói · Tiếp →' : 'Tiếp →', 'next', JP_SR && !P.sr ? 'jp-btn ghost' : 'jp-btn') : '';
      return `<p class="jp-hint">Xếp các ô thành câu tiếng Trung đúng nghĩa:${distHint}</p><div class="jp-card"><div class="jp-vi">${esc(w.s.vi)}</div></div>
        <div class="sg-line" aria-label="Câu của bạn">${P.built.map(x => `<button type="button" class="sg-tile on" data-jp="unpick" data-i="${x.i}" ${P.done ? 'disabled' : ''}>${esc(x.t)}</button>`).join('') || `<span class="sg-ph">Chọn ${need} ô đúng thứ tự (bỏ qua ô gây nhiễu)</span>`}</div>
        <div class="sg-pool">${left.map(x => `<button type="button" class="sg-tile" data-jp="tile" data-i="${x.i}" ${P.done ? 'disabled' : ''}>${esc(x.t)}</button>`).join('')}</div>
        ${P.done ? `<div class="sg-ans"><div class="hz">${clickableSent(w.s)} ${spkPair(w.s.zh)}</div><small>${esc(w.s.py)}</small></div>${speakBoxHTML(w.s.zh)}` : ''}
        ${msg}${P.done ? orderNext : btn(`Kiểm tra (${P.built.length}/${need})`, 'check-order', 'jp-btn', P.built.length === need ? '' : 'disabled')}`;
    }
    if (k === 'tr-zh') {
      const trNext = P.done ? btn(JP_SR && !P.sr ? 'Bỏ qua nói · Tiếp →' : 'Tiếp →', 'next', JP_SR && !P.sr ? 'jp-btn ghost' : 'jp-btn') : '';
      return `<p class="jp-hint">Dịch sang tiếng Trung — gõ chữ Hán, Pinyin${JP_SR ? ' hoặc bấm 🎤 để nói' : ''}</p>
        <div class="jp-card"><div class="jp-vi">${esc(w.s.vi)}</div>
          ${P.shown || P.done ? `<div class="mt"><small class="sg-hv">Từ khóa: <b class="hz">${esc(w.hz)}</b> (${pyHTML(w.py)})</small></div>` : `<div class="mt">${btn('💡 Gợi ý từ khóa', 'show', 'sg-hv-btn')}</div>`}
        </div>
        <form class="jp-form" data-jp-form="tr-zh">
          <input id="jpIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ tiếng Trung hoặc Pinyin…" aria-label="Câu tiếng Trung" ${P.done ? 'disabled' : ''} value="${esc(P.typed)}">
          ${!P.done && JP_SR ? `<button type="button" class="jp-mic-btn ${P.srListening ? 'on' : ''}" data-jp="tr-zh-mic" title="Nói tiếng Trung để điền" aria-label="Nói tiếng Trung">${P.srListening ? '⏹' : '🎤'}</button>` : ''}
          ${P.done ? '' : '<button class="jp-btn" type="submit">Kiểm tra</button>'}
        </form>
        ${P.done ? `<div class="sg-ans"><div class="hz">${clickableSent(w.s)} ${spkPair(w.s.zh)}</div><small>${esc(w.s.py)}</small></div>${speakBoxHTML(w.s.zh)}` : ''}
        ${msg}${trNext}`;
    }
    if (!P.opts) P.opts = makeOpts(q);
    const optMode = typeof getOptMode === 'function' ? getOptMode() : 'both';
    const isWordOpt = k === 'hz' || k === 'listen' || k === 'cloze' || k === 'listen-cloze';
    let prompt = '';
    if (k === 'mean') prompt = `<p class="jp-hint">${hint || 'Chọn nghĩa đúng'}</p><div class="jp-card">${typeof twinWordHTML === 'function' ? twinWordHTML(w, { spkHTML: spkPair(w.hz), hidePy: shouldFadePy(w) }) : `<div class="jp-hz hz">${esc(w.hz)}</div>${pyLine(w.py, w.hz)}`}</div>`;
    if (k === 'hz') prompt = `<p class="jp-hint">${optMode === 'py' ? 'Chọn Pinyin đúng với nghĩa' : optMode === 'han' ? 'Chọn chữ Hán đúng với nghĩa' : 'Chọn từ đúng với nghĩa'}</p><div class="jp-card"><div class="jp-vi">${esc(w.vs)}</div>${w.hv ? (showHv ? `<small class="sg-hv">Gợi ý Hán Việt: ${esc(w.hv)}</small>` : `<button type="button" class="sg-hv-btn" data-jp="reveal-hv">Gợi ý Hán Việt</button>`) : ''}</div>`;
    if (k === 'cloze') prompt = `<p class="jp-hint">Chọn từ điền vào chỗ trống</p><div class="jp-card"><div class="sg-cloze hz">${answered ? `${clickableSent(w.s)} ${spkPair(w.s.zh)}` : w.s.zh.split(w.hz).map(esc).join('<b class="sg-gap">＿＿</b>')}</div>${w.s.vi ? `<div class="jp-vi sg-sm">${esc(w.s.vi)}</div>` : ''}</div>`;
    if (k === 'listen-cloze') prompt = `<p class="jp-hint">${voice() ? 'Nghe câu rồi chọn từ khóa bạn nghe được' : 'Đọc câu rồi chọn từ điền vào chỗ trống'}</p><div class="jp-card">${voice() ? `<div class="jp-big-row"><button class="jp-big" type="button" data-speak="${esc(w.s.zh)}" aria-label="Nghe lại">🔊</button>${spkSlow(w.s.zh)}</div>` : ''}
      ${answered ? `<div class="sg-cloze hz mt">${clickableSent(w.s)}</div><small class="sg-py">${esc(w.s.py)}</small>${w.s.vi ? `<div class="jp-vi sg-sm">${esc(w.s.vi)}</div>` : ''}`
        : P.shown || !voice() ? `<div class="sg-cloze hz mt">${w.s.zh.split(w.hz).map(esc).join('<b class="sg-gap">＿＿</b>')}</div>`
        : btn('Hiện câu gợi ý', 'show', 'jp-btn ghost sg-show')}</div>`;
    if (k === 'listen') prompt = `<p class="jp-hint">${optMode === 'py' ? 'Nghe rồi chọn Pinyin đúng' : optMode === 'han' ? 'Nghe rồi chọn chữ Hán đúng' : 'Nghe rồi chọn từ đúng'}</p><div class="jp-card"><div class="jp-big-row"><button class="jp-big" type="button" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button>${spkSlow(w.hz)}</div></div>`;
    if (k === 'tr') prompt = `<p class="jp-hint">${voice() ? 'Nghe câu rồi chọn bản dịch đúng' : 'Đọc câu tiếng Trung rồi chọn bản dịch đúng'}</p><div class="jp-card">${voice() ? `<div class="jp-big-row"><button class="jp-big" type="button" data-speak="${esc(w.s.zh)}" aria-label="Nghe lại">🔊</button>${spkSlow(w.s.zh)}</div>` : ''}
      ${P.shown || answered || !voice() ? `<div class="sg-cloze hz">${clickableSent(w.s)}</div><small class="sg-py">${esc(w.s.py)}</small>` : btn('Hiện chữ', 'show', 'jp-btn ghost sg-show')}</div>`;
    const optBar = isWordOpt && typeof optModeBarHTML === 'function' ? optModeBarHTML(answered) : '';
    const text = o => k === 'mean' ? esc(o.vs) : k === 'tr' ? esc(o.s.vi) : (typeof wordOptHTML === 'function' ? wordOptHTML(o) : `<span class="hz jt-hz">${esc(o.hz)}</span>`);
    const dictWidget = answered && typeof postAnswerDictHTML === 'function'
      ? postAnswerDictHTML(w, {
          clickableSentFn: clickableSent, spkPairFn: spkPair,
          ok: isRight,
          compact: isRight,
          statusTitle: isRight ? '✓ Chính xác!' : '✗ Chưa đúng — xem lại từ này nhé',
          statusSub: !isRight && k === 'tr' && w.s ? `Nghĩa đúng: ${esc(w.s.vi)}` : '',
          nextHTML: btn(nextLbl, 'next', 'jp-btn'),
        }) : '';
    return `${prompt}${optBar}<div class="jp-opts">${P.opts.map((o, i) => `<button type="button" class="jp-opt ${answered ? (o === w ? 'ok' : i === P.picked ? 'bad' : '') : ''}" data-jp="pick" data-k="${i}" ${answered ? 'disabled' : ''}>${text(o)}</button>`).join('')}</div>${dictWidget || `${msg}${next}`}`;
  }

  function grade(ok) {
    const q = P.q[P.i];
    if (P.mode === 'review') return reviewGrade(q, ok);
    if (!ok) P.mistakes++;
    if (P.sub === 1) {
      if (P.phase === 'drill' && !ok) {
        if (P.round === 'test' || P.round === 'retest') P.wrong.push(q.w);
        else P.q.push({ ...q });
      }
      return;
    }
    if (ok) P.okCount++; else P.q.push({ ...q });
  }
  function next() {
    cancelAuto();
    if (!P) return;
    if (P.mode === 'review') return reviewNext();
    if (++P.i < P.q.length) { resetQ(); saveDraft(); draw(); autoplay(); return; }
    if (P.sub === 1) { if (P.phase === 'quick') return startBatch(); return endRound(); }
    nextSub();
  }
  function autoplay() {
    const q = P && P.q && P.q[P.i];
    if (!q) return;
    if (q.kind === 'listen' || q.kind === 'dict' || q.kind === 'intro-dict') speak(q.w.hz);
    if (q.kind === 'tr' || q.kind === 'listen-cloze') speak(q.w.s.zh);
    if (q.kind === 'dict' || q.kind === 'intro-dict' || q.kind === 'tr-zh') { const i = $('#jpIn'); i && i.focus(); }
  }
  const starRow = m => `<div class="jp-stars sg-stars" aria-label="${J.manStars(m)}/6 sao">${[1, 2, 3, 4, 5, 6].map(k => `<i class="${k <= J.manStars(m) ? 'on' : ''}">★</i>`).join('')}</div>`;

  function complete() {
    cancelAuto();
    stopSR();
    clearDraft();
    const m = P.m, mistakes = P.mistakes;
    J.finishMan(m); study(18);
    const nx = J.track().flat[m.g + 1], newLv = nx && nx.lv !== m.lv;
    const matchVideoLv = m.lv.isBct ? 3 : Math.max(1, Math.min(3, m.lv.code || 1));
    render(`<div class="jp jp-done" data-region="${region(m)}">
      <div class="jp-cele">${starRow(m)}
        <h1>Xong ${J.label(m)}!</h1>
        <p>${m.words.length} từ · ${mistakes} lần nhầm. Đã cộng thưởng XP vào mục tiêu ngày của bạn!
          Các từ mới đang ở cấp nhớ "${J.MEM_NAMES[1]}" (ôn lần đầu sau 4 giờ để lên sao).</p>
        ${newLv ? `<p><b>🎉 Bạn đã mở cấp ${nx.lv.roman} · ${nx.lv.tag || ('HSK ' + nx.lv.code)}!</b></p>` : ''}
        <div class="jp-video-bridge">
          <div class="jp-video-bridge-txt">
            <b>▶ Vận dụng ngay: Video &amp; Nghe chép HSK ${matchVideoLv}</b>
            <small>${matchVideoLv <= 2 ? 'Xem clip ngắn 10–20 câu khớp cấp độ, nghe chép & nhặt từ lạ thẳng vào SRS.' : 'Xem video thực tế khớp cấp độ, nghe chép & theo dõi % nghe đúng lần đầu.'}</small>
          </div>
          <a class="jp-btn" href="#/practice/video/hsk${matchVideoLv}">Mở Video HSK ${matchVideoLv} →</a>
        </div>
        <div class="jp-row">${nx ? `<a class="jp-btn ghost" href="#/hoc/${J.href(nx)}">Màn tiếp theo →</a>` : ''}<a class="jp-btn ghost" href="#/viet-man/${J.href(m)}">✍ Tập viết 3 chữ mới (+10 XP)</a><a class="jp-btn ghost" href="#/">Về bản đồ</a></div></div></div>`);
    P = null;
  }

  /* ---------- Tập viết nhanh 3 chữ cốt lõi của màn (#/viet-man/<cấp>-<màn>) ---------- */
  function startWriteMan(code, no) {
    cancelAuto();
    if (!J.ready()) return J.load().then(() => startWriteMan(code, no)).catch(() => toast('Chưa tải được dữ liệu'));
    const m = J.manOf(code, no);
    if (!m) { location.hash = '#/'; return; }
    const seen = new Set(), writes = [];
    for (const w of m.words) {
      for (const c of [...w.hz]) {
        if (!HAN_CH.test(c) || seen.has(c)) continue;
        seen.add(c);
        const o = (typeof CHARS !== 'undefined' && CHARS[c]) || {};
        writes.push({ c, py: o.py || w.py, hv: o.hv || w.hv || '', vi: (o.vi && o.vi.split(/[;；]/)[0]) || w.vs, wordCtx: w });
        if (writes.length >= 3) break;
      }
      if (writes.length >= 3) break;
    }
    if (!writes.length) { location.hash = '#/'; return; }
    P = { mode: 'write-man', m, writes, i: 0, wMode: 'trace', wDone: false };
    drawWriteMan();
    mountWriter();
  }
  function drawWriteMan() {
    const w = P.writes[P.i];
    const pct = Math.round(P.i / Math.max(1, P.writes.length) * 100);
    frame(writeBodyHTML(w.c, w.py, w.hv, w.vi, w.wordCtx, P.i, P.writes.length), `Tập viết nhanh · ${J.label(P.m)}`, `Chữ ${P.i + 1}/${P.writes.length}`, pct);
  }

  /* ---------- Ôn màn ---------- */
  const RT = ['mean', 'listen', 'dict', 'hz'];
  function startReview(code, no) {
    cancelAuto();
    if (!J.ready()) return J.load().then(() => startReview(code, no)).catch(() => toast('Chưa tải được dữ liệu'));
    const m = J.manOf(code, no);
    if (!m || !J.manStarted(m)) { toast('Màn này chưa học'); location.hash = '#/'; return; }
    let ws = J.dueWordsOf(m), practice = false;
    if (!ws.length) { ws = m.words.filter(w => J.mem(w.hz)); practice = true; }
    const q = shuffle(ws).map((w, i) => { let kind = RT[i % RT.length]; if (kind === 'listen' && !voice()) kind = 'hz'; return { kind, w, first: true }; });
    P = { mode: 'review', m, practice, q, i: 0, total: q.length, okCount: 0, good: [], bad: [] };
    resetQ(); draw(); autoplay();
  }
  function drawReview() {
    const q = P.q[P.i], pct = Math.round(P.okCount / Math.max(1, P.total) * 100);
    const title = P.practice ? 'Luyện thêm' : 'Ôn đến hạn';
    const sub = `${Math.min(P.okCount + 1, P.total)}/${P.total}${P.practice ? ' · chưa đến hạn, không tính lịch ôn' : ''}${q.first ? '' : ' · học lại'}`;
    if (q.kind === 'relearn') return frame(`<p class="jp-hint">Bạn vừa trả lời sai — xem lại, câu này sẽ hỏi lại ở cuối lượt</p>${wordCard(q.w)}${btn('Đã nhớ →', 'next')}`, title, sub, pct);
    frame(question(q), title, sub, pct);
  }
  function reviewGrade(q, ok) {
    if (ok) { P.okCount++; if (q.first && !P.practice) P.good.push(q.w); return; }
    if (q.first && !P.bad.includes(q.w)) P.bad.push(q.w);
    P.q.push({ kind: 'relearn', w: q.w }, { kind: q.kind, w: q.w, first: false });
  }
  function reviewNext() {
    cancelAuto();
    if (++P.i < P.q.length) { resetQ(); draw(); autoplay(); return; }
    reviewDone();
  }
  function reviewDone() {
    const m = P.m;
    if (!P.practice) { P.good.filter(w => !P.bad.includes(w)).forEach(w => J.promote(w.hz)); P.bad.forEach(w => J.keep(w.hz)); }
    study(Math.max(5, P.total * 2));
    save();
    const bad = P.practice ? [] : P.bad;
    P = { mode: 'warn', m, bad };
    render(`<div class="jp jp-done" data-region="${region(m)}"><div class="jp-cele">${starRow(m)}
      <h1>${bad.length ? `⚠️ Nhầm ${bad.length} từ khi ôn` : 'Ôn xong!'}</h1>
      ${bad.length ? `<p>Các từ này đã được học lại và giữ nguyên cấp nhớ. Nếu thấy mình chưa thật sự nhớ, hãy chọn tụt 1 cấp để được ôn sớm hơn.</p>
        <ul class="jt-miss sg-warn">${bad.map((w, i) => { const l = (J.mem(w.hz) || { l: 1 }).l; return `<li><label><input type="checkbox" data-drop="${i}" ${l > 1 ? '' : 'disabled'}><span class="hz">${esc(w.hz)}</span>
          <span>${pyHTML(w.py)}<small>${esc(w.vs)} · ${J.MEM_NAMES[l]}${l > 1 ? ` → tụt về ${J.MEM_NAMES[l - 1]}` : ' (đã ở cấp thấp nhất)'}</small></span></label></li>`; }).join('')}</ul>
        <div class="jp-row">${btn('Tụt cấp các từ đã chọn', 'warn-drop')}${btn('Bỏ qua, giữ cấp', 'warn-skip', 'jp-btn ghost')}</div>`
        : `<p>${J.label(m)} đang có ${J.manStars(m)}/6 sao. Lần ôn tới sẽ hiện trên bản đồ và mục Ôn tập khi đến hạn.</p><div class="jp-row"><a class="jp-btn" href="#/">Về bản đồ</a></div>`}
      </div></div>`);
  }

  /* ---------- Sự kiện ---------- */
  window.HF_PLAY_REDRAW = prevVal => {
    if (!P) return;
    if (typeof prevVal === 'string') P.typed = prevVal;
    draw();
  };
  document.addEventListener('click', e => {
    // Bấm mở tra từ, nghe lại hoặc chạm vào khung Từ điển thì huỷ đếm ngược tự chuyển câu
    if (e.target.closest('[data-action], [data-speak], [data-speak-slow], .hf-dict-panel')) cancelAuto();
    const el = e.target.closest('.jp [data-jp]');
    if (!el || !P) return;
    const a = el.dataset.jp, q = P.q && P.q[P.i];

    if (a === 'toggle-auto') {
      cancelAuto();
      S.settings.autoNext = !autoOn();
      save(); draw();
      toast(autoOn() ? 'Đã bật tự qua câu khi chọn đúng' : 'Đã chuyển sang bấm Tiếp thủ công');
      return;
    }
    if (a === 'reveal-hv') { P.showHv = true; draw(); return; }

    if (a === 'intro-prev') { if (P.i > 0) { P.i--; draw(); speak(P.im.cards[P.i].hz); } return; }
    if (a === 'intro-next') {
      if (++P.i >= P.im.cards.length) return nextIntroSub();
      draw(); return speak(P.im.cards[P.i].hz);
    }
    if (a === 'intro-pick') {
      if (P.picked != null) return;
      P.picked = +el.dataset.k;
      const ok = q.opts[P.picked].ok;
      if (ok) { P.okCount++; if (q.item.speak) speak(q.item.speak); } else { P.mistakes++; P.q.push({ ...q, opts: shuffle(q.opts) }); }
      draw();
      if (ok) scheduleAuto(() => { const b = $('.jp [data-jp="intro-qnext"]'); b && b.click(); });
      return;
    }
    if (a === 'intro-qnext') {
      cancelAuto();
      if (++P.i < P.q.length) { resetQ(); draw(); if (P.q[P.i].item && P.q[P.i].item.speak) speak(P.q[P.i].item.speak); else autoplay(); return; }
      return nextIntroSub();
    }

    if (a === 'w-mode') { P.wMode = el.dataset.m; P.wDone = false; draw(); mountWriter(); return; }
    if (a === 'w-anim') {
      if (activeWriter) { activeWriter.animateCharacter(); const st = $('#jpWStat'); if (st) st.textContent = 'Đang chạy thứ tự nét mẫu — quan sát rồi viết theo nhé.'; }
      return;
    }
    if (a === 'w-next') {
      activeWriter = null;
      if (++P.i < P.writes.length) { P.wDone = false; saveDraft(); draw(); mountWriter(); return; }
      if (P.mode === 'write-man') {
        const m = P.m;
        study(10); save();
        toast('✓ Đã hoàn thành tập viết 3 chữ (+10 XP)!');
        P = null;
        location.hash = '#/';
        return;
      }
      return P.mode === 'intro' ? nextIntroSub() : nextSub();
    }

    if (a === 'warn-drop' || a === 'warn-skip') {
      if (a === 'warn-drop') document.querySelectorAll('[data-drop]').forEach(c => { if (c.checked) J.drop(P.bad[+c.dataset.drop].hz); });
      save(); toast(a === 'warn-drop' ? 'Đã cập nhật cấp nhớ' : 'Giữ nguyên cấp nhớ'); P = null; location.hash = '#/'; return;
    }
    if (a === 'known') {
      const w = P.batch[P.i]; J.known(w.hz); P.active = P.active.filter(x => x !== w);
      if (P.skippedKnown) P.skippedKnown.add(w.hz);
      save(); toast(`Đã đánh dấu biết ${w.hz}`);
    }
    if (a === 'known' || a === 'browse-next') {
      P.showHv = false;
      if (++P.i >= P.batch.length) return startDrills();
      saveDraft(); draw(); return speak(P.batch[P.i].hz);
    }
    if (a === 'show') { P.shown = true; return draw(); }
    if (a === 'pick') {
      if (P.picked != null) return;
      P.picked = +el.dataset.k; const ok = P.opts[P.picked] === q.w;
      grade(ok);
      speak(q.kind === 'tr' || q.kind === 'listen-cloze' ? q.w.s.zh : q.w.hz);
      draw();
      if (ok) scheduleAuto(() => next());
      return;
    }
    if (a === 'speak-check') {
      if (q && q.w && q.w.s) startSpeakCheck(q.w.s.zh);
      return;
    }
    if (a === 'tr-zh-mic') {
      if (q && q.w && q.w.s) {
        startSpeakCheck(q.w.s.zh, alts => {
          const best = alts[0] || '';
          P.typed = best;
          draw();
          const inp = $('#jpIn');
          if (inp) inp.focus();
        });
      }
      return;
    }
    if (a === 'tile' || a === 'unpick') {
      const x = P.pool.find(t => t.i === +el.dataset.i);
      if (a === 'tile') P.built.push(x); else P.built = P.built.filter(t => t !== x);
      return draw();
    }
    if (a === 'check-order') {
      const ok = P.built.map(x => x.t).join('') === q.w.s.tiles.join('');
      P.done = true; P.msgOk = ok; P.msg = ok ? '✓ Chính xác!' : 'Chưa đúng — câu đúng ở trên. Câu này sẽ hỏi lại ở cuối lượt.';
      grade(ok); speak(q.w.s.zh); return draw();
    }
    if (a === 'next') return next();
  });

  document.addEventListener('submit', e => {
    if (e.target.matches('[data-jp-form="tr-zh"]')) {
      e.preventDefault();
      if (!P || P.done) return;
      stopSR();
      const q = P.q[P.i], v = ($('#jpIn') || {}).value || '';
      P.typed = v;
      if (!v.trim()) return;
      const ok = checkTranslateZh(v, q.w);
      P.done = true; P.msgOk = ok;
      P.msg = ok
        ? '✓ Chuẩn xác! Hãy đọc to câu mẫu để ghi nhớ phản xạ nói.'
        : 'Chưa khớp lắm — xem câu mẫu ở trên, đọc theo rồi câu này sẽ hỏi lại ở cuối lượt.';
      grade(ok);
      speak(q.w.s.zh); draw();
      return;
    }
    if (!e.target.matches('[data-jp-form="dict"]')) return;
    e.preventDefault();
    if (!P || P.done) return;
    const q = P.q[P.i], v = ($('#jpIn') || {}).value || '';
    P.typed = v;
    if (!v.trim()) return;
    const ok = typeof matchDictAnswer === 'function'
      ? matchDictAnswer(v, q.w)
      : (typeof pinyinMatch === 'function' && pinyinMatch(v, q.w.py, q.w.hz));
    const sp = typeof spokenPy === 'function' ? spokenPy(q.w.py, q.w.hz) : '';
    P.done = true; P.msgOk = ok;
    P.msg = ok
      ? `✓ Chính xác! ${pyHTML(q.w.py)}${sp ? ` <small>(đọc: ${esc(sp)})</small>` : ''}`
      : `Đáp án: <b>${pyHTML(q.w.py)}</b>${sp ? ` <small>(đọc: ${esc(sp)})</small>` : ''} (${esc(q.w.hz)}) — câu này sẽ hỏi lại ở cuối lượt`;
    if (P.mode === 'intro') {
      if (ok) P.okCount++; else { P.mistakes++; P.q.push({ ...q }); }
    } else {
      grade(ok);
    }
    speak(q.w.hz); draw();
    const b = $('.jp [data-jp="next"], .jp [data-jp="intro-qnext"]'); b && b.focus();
  });

  document.addEventListener('keydown', e => {
    if (!P || !$('.jp') || ($('#modal') && !$('#modal').hidden)) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key)) {
      const opts = $$('.jp .jp-opt:not(:disabled)');
      const target = opts[+e.key - 1];
      if (target) { e.preventDefault(); target.click(); return; }
    }
    if (e.key === 'Enter') {
      cancelAuto();
      const nxt = $('.jp [data-jp="next"], .jp [data-jp="intro-qnext"], .jp [data-jp="browse-next"], .jp [data-jp="intro-next"], .jp [data-jp="check-order"]:not(:disabled)');
      if (nxt) { e.preventDefault(); nxt.click(); }
    }
  });
  window.addEventListener('hashchange', () => { cancelAuto(); stopSR(); });

  window.HF_DEV_PLAY = {
    active: () => !!P,
    skipStep: () => {
      if (!P) return false;
      if (P.mode === 'intro') { nextIntroSub(); return true; }
      if (P.mode === 'learn') { nextSub(); return true; }
      if (P.mode === 'review') { location.hash = '#/'; return true; }
      return false;
    },
    completeNow: () => {
      if (!P) return false;
      if (P.mode === 'intro') { J.finishIntro(P.im.no); toast('Dev: Đã xong Nhập môn ' + P.im.code); location.hash = '#/'; return true; }
      if (P.mode === 'learn' && P.m) { P.m.words.forEach(w => J.learned(w.hz)); complete(); return true; }
      if (P.mode === 'review' && P.m) { P.m.words.forEach(w => J.promote(w.hz)); save(); toast('Dev: Đã hoàn thành ôn màn'); location.hash = '#/'; return true; }
      return false;
    },
  };

  routes.unshift(
    [/^nhapmon\/(\d+)$/, m => startIntro(+m[1])],
    [/^hoc\/(\d+)-(\d+)$/, m => startLearn(+m[1], +m[2])],
    [/^viet-man\/(\d+)-(\d+)$/, m => startWriteMan(+m[1], +m[2])],
    [/^on\/(\d+)-(\d+)$/, m => startReview(+m[1], +m[2])],
  );
})();
