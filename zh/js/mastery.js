'use strict';
/* =========================================================
   HánFlash — Động cơ Học 5 Bước (Từ vựng & Câu + Hán Việt),
   Bàn phím Hán/Pinyin bật tắt trên web, Gợi ý viết chữ HSK 3.0,
   Kho Thư mục Chủ đề & Hệ thống Ôn tập 5 Mức độ nhớ (tối đa 12 ngày)
   ========================================================= */
(function () {
  const HAN_CH = /[\u3400-\u9fff]/;
  const DAY_MS = 86400e3;

  /* 5 Mức độ nhớ chuẩn đã khóa (lâu nhất là 12 ngày) */
  const MEM5_DAYS = [0, 1, 2, 4, 7, 12];
  const MEM5_MS = MEM5_DAYS.map(d => d * DAY_MS);
  const MEM5_NAMES = ['Chưa học', 'Mức 1', 'Mức 2', 'Mức 3', 'Mức 4', 'Mức 5'];
  const MEM5_LABELS = ['Chưa học', '1 ngày', '2 ngày', '4 ngày', '7 ngày', '12 ngày'];

  const STEP_META = [
    null,
    { n: 1, short: 'B1 · Điền (Có gợi ý)', title: 'Bước 1/5 · Điền Chữ Hán & Pinyin (Có gợi ý HSK 3.0)' },
    { n: 2, short: 'B2 · Nghe & Điền', title: 'Bước 2/5 · Nghe âm thanh & Điền lại từ/câu' },
    { n: 3, short: 'B3 · Hán → Việt', title: 'Bước 3/5 · Trắc nghiệm Chữ Hán → Nghĩa tiếng Việt' },
    { n: 4, short: 'B4 · Việt → Hán', title: 'Bước 4/5 · Trắc nghiệm Nghĩa tiếng Việt → Chữ Hán' },
    { n: 5, short: 'B5 · Chốt Đã thuộc', title: 'Bước 5/5 · Cổng chốt Đã thuộc (Điền lại không gợi ý)' },
  ];

  let MS = null; // phiên học Thang 5 bước hiện tại
  let RV5 = null; // phiên ôn tập 5 mức nhớ hiện tại
  let msWriter = null;

  const hanStr = s => [...String(s || '')].filter(c => HAN_CH.test(c)).join('');
  const isSentenceHz = (hz, kind) => kind === 'sent' || hanStr(hz).length >= 5 || /[！？。，、；：?!.,]/.test(String(hz || ''));

  /* Tự suy âm Hán Việt từng chữ cho câu hoặc từ chưa có trường hv */
  function autoHanViet(hz, existingHv) {
    if (existingHv && String(existingHv).trim()) return String(existingHv).trim();
    const chars = [...String(hz || '')];
    const parts = [];
    for (const c of chars) {
      if (!HAN_CH.test(c)) continue;
      const o = (typeof CHARS !== 'undefined' && CHARS[c]) || (typeof CHAR_INFO !== 'undefined' && CHAR_INFO[c]);
      if (o && o.hv) parts.push(String(o.hv).split(/[;,/]/)[0].trim());
    }
    return parts.join(' ');
  }

  /* Cảnh báo bẫy nghĩa Hán Việt (nếu từ hoặc câu chứa từ giả bạn) */
  function falseFriendNoteOf(hz) {
    const map = (window.HF_MASTERY_DATA && window.HF_MASTERY_DATA.FALSE_FRIENDS_HV) || {};
    if (map[hz]) return `<b>${esc(hz)}</b>: ${esc(map[hz])}`;
    for (const [k, note] of Object.entries(map)) {
      if (k.length >= 2 && String(hz || '').includes(k)) {
        return `<b>${esc(k)}</b>: ${esc(note)}`;
      }
    }
    return '';
  }

  /* Đăng ký một mục (từ hoặc câu) vào VOCAB / BY_HZ để dùng chung Thư mục & SRS 5 mức nhớ */
  function upsertItem(raw) {
    if (!raw || !raw.hz) return null;
    const hz = String(raw.hz).trim();
    if (!hz) return null;
    const kind = isSentenceHz(hz, raw.kind) ? 'sent' : 'word';
    const hv = autoHanViet(hz, raw.hv);
    const py = String(raw.py || '').trim();
    const vi = String(raw.vi || raw.vs || '').trim();
    if (typeof BY_HZ !== 'undefined' && BY_HZ.has(hz)) {
      const ex = BY_HZ.get(hz);
      if (!ex.hv && hv) ex.hv = hv;
      if (!ex.py && py) ex.py = py;
      if (!ex.vi && vi) ex.vi = vi;
      if (kind === 'sent') ex.kind = 'sent';
      return ex;
    }
    if (typeof addVocab === 'function') {
      return addVocab({ hz, py, hv, vi, hsk: kind === 'sent' ? 0 : (raw.hsk || 0), kind, user: !!raw.user });
    }
    return { hz, py, hv, vi, kind };
  }

  function registerAllMasteryItems() {
    const D = window.HF_MASTERY_DATA;
    if (!D) return;
    (D.JOURNEY_SENTENCE_PACKS || []).forEach(pack => {
      (pack.items || []).forEach(it => upsertItem(it));
    });
    (D.PRESET_TOPIC_FOLDERS || []).forEach(tf => {
      (tf.items || []).forEach(it => upsertItem(it));
    });
    for (const [hz, o] of Object.entries((typeof S !== 'undefined' && S.wordBank) || {})) {
      upsertItem({ hz, ...o, user: true });
    }
  }

  /* ---------- Quản lý 5 Mức độ nhớ (1 -> 2 -> 4 -> 7 -> 12 ngày) ---------- */
  function memLevel5Of(hz) {
    if (!hz || typeof S === 'undefined') return 0;
    const wm = S.wordMemory && S.wordMemory[hz];
    const sm = S.saga && S.saga.mem && S.saga.mem[hz];
    if (!wm && !sm) return 0;
    const raw = sm ? (sm.l || 1) : ((wm.box || 0) + 1);
    return Math.max(1, Math.min(5, raw));
  }

  function isMasteredItem(hz) {
    return memLevel5Of(hz) >= 1;
  }

  function setMemLevel5(hz, level) {
    const lv = Math.max(1, Math.min(5, level));
    const dueAt = Date.now() + MEM5_MS[lv];
    const dueStr = fmtDate(new Date(dueAt));
    S.wordMemory = S.wordMemory || {};
    S.wordMemory[hz] = { box: lv - 1, lv5: lv, due: dueStr, dueAt };
    if (S.saga) {
      S.saga.mem = S.saga.mem || {};
      S.saga.mem[hz] = { l: lv, d: dueAt };
    }
    if (typeof updateBadge === 'function') updateBadge();
    save();
    return lv;
  }

  /* Tốt nghiệp Bước 5 -> chính thức vào danh sách Đã thuộc (Mức nhớ 1 = ôn sau 1 ngày) */
  function graduateToMastered(item) {
    if (!item || !item.hz) return;
    upsertItem(item);
    const cur = memLevel5Of(item.hz);
    setMemLevel5(item.hz, cur >= 1 ? cur : 1);
  }

  /* Chấm kết quả ôn tập theo đúng 5 mức nhớ (đúng +1 mức tối đa 12 ngày, sai -1 mức tối thiểu 1 ngày) */
  function gradeReview5(hz, ok) {
    const cur = memLevel5Of(hz) || 1;
    if (typeof recordWeak === 'function') recordWeak(hz, ok);
    const nextLv = ok ? Math.min(5, cur + 1) : Math.max(1, cur - 1);
    return setMemLevel5(hz, nextLv);
  }

  /* ---------- Chấm Pinyin & Chữ Hán linh hoạt cho cả Từ vựng lẫn Câu ---------- */
  function splitPyTokens(str) {
    let s = String(str || '').normalize('NFC').toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü');
    s = s.replace(/[，。？！、；：“”‘’（）()《》【】—…,.?!;:'"~·\-]/g, ' ');
    s = s.replace(/([a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)([0-5])/g, '$1$2 ');
    return s.trim().split(/\s+/).filter(Boolean);
  }

  function normSylToken(tok) {
    const m = tok.match(/^([a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)([0-5])?$/i);
    if (!m) return { base: stripTone(tok), tone: 5 };
    const body = m[1];
    const numTone = m[2] ? (+m[2] || 5) : null;
    const markTone = toneOf(body);
    return {
      base: stripTone(body.toLowerCase()).replace(/ü/g, 'v'),
      tone: numTone != null ? (numTone === 0 ? 5 : numTone) : markTone,
    };
  }

  /* Mở rộng âm tiết dính liền dựa theo âm tiết mục tiêu (vd: "nihao" / "ni3hao3" / "xiexielaoban") */
  function alignPinyinFlexible(userInput, targetPy, targetHz) {
    const raw = String(userInput || '').trim();
    if (!raw) return false;
    if (typeof pinyinMatch === 'function' && pinyinMatch(raw, targetPy, targetHz || '')) return true;

    const targetToks = splitPyTokens(targetPy).map(normSylToken).filter(x => x.base);
    if (!targetToks.length) return true;

    // Tách chuỗi người dùng ngay cả khi họ viết dính liền không dấu cách (vd: xiexie laoban -> xie xie lao ban)
    let compact = String(raw).normalize('NFC').toLowerCase()
      .replace(/u:/g, 'ü').replace(/v/g, 'ü')
      .replace(/[，。？！、；：“”‘’（）()《》【】—…,.?!;:'"~·\-\s]/g, '');

    let pos = 0;
    const sandhiTones = typeof spokenTones === 'function' ? spokenTones(targetPy, targetHz || '') : [];
    for (let i = 0; i < targetToks.length; i++) {
      const exp = targetToks[i];
      const rem = compact.slice(pos);
      if (!rem) return false;
      // Tìm tiền tố khớp với exp.base (hỗ trợ cả ü và u sau j/q/x/y)
      const altBaseU = exp.base.replace(/v/g, 'u');
      let matchedBaseLen = 0;
      let chunk = '';
      // Quét 1..7 ký tự chữ cái đầu của rem
      const m = rem.match(/^([a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)([0-5])?/);
      if (!m) return false;
      const letters = m[1];
      for (let len = 1; len <= letters.length; len++) {
        const sub = letters.slice(0, len);
        const subBase = stripTone(sub).replace(/ü/g, 'v');
        const subBaseU = subBase.replace(/v/g, 'u');
        if (subBase === exp.base || subBaseU === altBaseU) {
          matchedBaseLen = len;
          chunk = sub;
        }
      }
      if (!matchedBaseLen) return false;
      let consumed = matchedBaseLen;
      let gotTone = toneOf(chunk);
      const nextCh = rem[consumed];
      if (nextCh && /[0-5]/.test(nextCh)) {
        gotTone = +nextCh === 0 ? 5 : +nextCh;
        consumed += 1;
      }
      const sandhiT = sandhiTones[i] || exp.tone;
      // Thanh nhẹ (5) cho phép bỏ dấu hoặc gõ thanh gốc; các thanh 1..4 chấp nhận thanh gốc hoặc biến điệu thực tế
      const toneOk = exp.tone === 5
        ? (gotTone === 5 || gotTone === exp.tone)
        : (gotTone === exp.tone || gotTone === sandhiT);
      if (!toneOk) return false;
      pos += consumed;
    }
    return pos === compact.length;
  }

  function checkDualInput(pyIn, hzIn, item) {
    const targetHan = hanStr(item.hz);
    const gotHan = hanStr(hzIn);
    const hanOk = targetHan.length > 0 && gotHan === targetHan;
    const pyOk = alignPinyinFlexible(pyIn, item.py, item.hz);
    return { ok: hanOk && pyOk, hanOk, pyOk };
  }

  /* ---------- Dải gợi ý chọn chữ Hán từ Pinyin (Web IME không cần cài bộ gõ máy) ---------- */
  function buildHanziCandidates(pyTyped, item) {
    const targetChars = [...new Set([...hanStr(item.hz)])];
    const rawToks = splitPyTokens(pyTyped);
    const bases = rawToks.map(t => stripTone(t.replace(/[0-5]$/g, '')).toLowerCase().replace(/v/g, 'ü'));
    const cands = [];
    const addC = c => { if (c && HAN_CH.test(c) && !cands.includes(c)) cands.push(c); };

    if (bases.length && typeof SYL_INDEX !== 'undefined') {
      // Lấy các âm tiết người dùng vừa gõ (ưu tiên 3 âm tiết cuối để thanh chọn gọn, dễ bấm)
      const recentBases = bases.slice(-4);
      recentBases.forEach(b => {
        const bU = b.replace(/ü/g, 'u');
        for (const key of [b, bU]) {
          const bucket = SYL_INDEX[key];
          if (bucket) {
            [1, 2, 3, 4, 5].forEach(t => {
              (bucket[t] || []).slice(0, 3).forEach(addC);
            });
          }
        }
        // Đảm bảo nếu chữ mục tiêu khớp âm gốc đang gõ thì luôn có mặt trong danh sách ứng viên
        targetChars.forEach(tc => {
          const co = (typeof CHARS !== 'undefined' && CHARS[tc]) || (typeof CHAR_INFO !== 'undefined' && CHAR_INFO[tc]);
          const tcBase = co && co.py ? stripTone(co.py.toLowerCase()) : '';
          if (!tcBase || tcBase === b || tcBase === bU || item.py.toLowerCase().includes(b.replace(/ü/g, 'u'))) {
            addC(tc);
          }
        });
      });
    }

    // Nếu người dùng bật Bàn phím web mà chưa gõ kịp hoặc câu dài: trộn thêm bộ chữ nhiễu cùng cấp để chọn
    if (MS && MS.vkbdOpen && cands.length < 10) {
      targetChars.forEach(addC);
      const poolChars = (typeof FOUNDATION !== 'undefined' && FOUNDATION.length ? FOUNDATION : [...'的一是不了人我在有他这中大来上国个到说们为子和你地出道也时年得就那要下以生会自着去之过家学对可她里后小么心多天而能好都然没日于起还发成事只作当想看文无开手十用主行方又如前所本见经头面公同三已老从动两长知民样现分将外但身些与高意进把法此实回二理美点月明其种声全工己话儿者向情部正名定女问力机给等几很业最间新什打便位因重被走电四第门相次东政海口使教西再平真听世气信北少关并内加化由却代军产入先山五太水万市眼体别处总才场师书比住员九笑性通目华报立马命张活难神数件安表原车白应路期叫死常提感金何更反合放做系计或司利受光王果亲界及今京务制解各任至清物台象记边共风战干接它许八特觉望直服毛林题建南度统色字请交爱让认算论百吃义科怎样老板谢菜钱茶饭买贵']);
      let seed = (item.hz.codePointAt(0) || 7) + (MS.turnSeq || 1) * 13;
      while (cands.length < Math.max(12, targetChars.length + 6)) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        addC(poolChars[seed % poolChars.length]);
      }
    }

    // Xáo trộn ổn định theo câu hiện tại để chữ đúng không nằm cố định ở ô đầu tiên
    let h = (item.hz.codePointAt(0) || 3) + (MS ? MS.turnSeq * 31 : 17);
    const arr = cands.slice(0, 18);
    for (let i = arr.length - 1; i > 0; i--) {
      h = (h * 48271) % 2147483647;
      const j = h % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /* ---------- Lưu Từ hoặc Câu vào Thư mục người dùng (trạng thái Chưa học) ---------- */
  function addItemToUserFolder(folderId, itemObj) {
    const f = S.folders && S.folders[folderId];
    if (!f || !itemObj || !itemObj.hz) return false;
    const hz = String(itemObj.hz).trim();
    const hv = autoHanViet(hz, itemObj.hv);
    const kind = isSentenceHz(hz, itemObj.kind) ? 'sent' : 'word';
    S.wordBank = S.wordBank || {};
    if (!W(hz) || kind === 'sent') {
      S.wordBank[hz] = {
        py: itemObj.py || '',
        hv,
        vi: itemObj.vi || '',
        hsk: itemObj.hsk || 0,
        kind,
      };
    }
    upsertItem({ hz, py: itemObj.py || '', hv, vi: itemObj.vi || '', kind, user: true });
    if (!f.words.includes(hz)) f.words.push(hz);
    // QUAN TRỌNG: Lưu vào thư mục KHÔNG đánh dấu Đã thuộc vào S.wordMemory!
    save();
    return true;
  }

  function openSaveToFolderModal(itemObj) {
    if (!itemObj || !itemObj.hz) return;
    const hz = String(itemObj.hz).trim();
    const local = (typeof W === 'function' && W(hz)) || (typeof RESULTS !== 'undefined' && RESULTS[hz]) || {};
    const merged = {
      hz,
      py: itemObj.py || local.py || '',
      hv: autoHanViet(hz, itemObj.hv || local.hv || ''),
      vi: itemObj.vi || local.vi || '',
      kind: isSentenceHz(hz, itemObj.kind || local.kind) ? 'sent' : 'word',
    };
    window._hfPendingFolderItem = merged;
    const fs = Object.entries(S.folders || {});
    const mastered = isMasteredItem(hz);
    openModal(`<span class="eyebrow">${merged.kind === 'sent' ? 'Lưu câu mới vào Thư mục' : 'Lưu từ mới vào Thư mục'}</span>
      <h2 class="mt hz" style="font-size:${merged.kind === 'sent' ? '1.45rem' : '2.1rem'};line-height:1.3">${esc(merged.hz)}</h2>
      ${merged.py ? `<div class="py">${pyHTML(merged.py)}</div>` : ''}
      ${merged.hv ? `<div class="hv" style="font-size:.92rem">Hán Việt: <b>${esc(merged.hv)}</b></div>` : ''}
      ${merged.vi ? `<p class="muted" style="margin:4px 0 10px">${esc(merged.vi)}</p>` : ''}
      <p class="muted" style="font-size:.82rem;padding:8px 10px;border-radius:9px;background:var(--bg);border:1px solid var(--line)">
        📌 Lưu vào thư mục sẽ ở trạng thái <b>${mastered ? 'Đã thuộc (có sẵn trong lịch ôn)' : 'Chưa học'}</b>. Vào tab <b>Ôn tập → Mở thư mục → Bắt đầu học</b> để luyện qua Thang 5 bước.
      </p>
      <div class="folder-pick mt">${fs.length ? fs.map(([id, f]) => {
        const has = f.words.includes(hz);
        return `<button type="button" class="opt ${has ? 'right' : ''}" data-action="ms-fp-toggle" data-f="${esc(id)}">${has ? '✓ Đã có trong ' : '＋ Lưu vào '}<b>${esc(f.name)}</b> <small class="muted">· ${f.words.length} mục</small></button>`;
      }).join('') : '<p class="muted">Bạn chưa có thư mục nào — tạo nhanh ở ô bên dưới:</p>'}</div>
      <form class="row mt" data-ms-form="folder-create-add">
        <input class="tool-input" style="flex:1" name="name" maxlength="40" placeholder="Tên thư mục mới (vd: Câu giao tiếp hay, Video HSK 2…)" required>
        <button class="btn" type="submit">Tạo & Lưu</button>
      </form>`);
  }
  window.HF_SAVE_TO_FOLDER_MODAL = openSaveToFolderModal;

  /* =========================================================
     KHỞI ĐỘNG PHIÊN HỌC THANG 5 BƯỚC
     ========================================================= */
  function normalizeEntry(w) {
    const hz = String(w.hz || w.zh || '').trim();
    const py = String(w.py || '').trim();
    const vi = String(w.vi || w.vs || '').trim();
    const kind = isSentenceHz(hz, w.kind) ? 'sent' : 'word';
    const hv = autoHanViet(hz, w.hv || '');
    return { hz, py, hv, vi, kind };
  }

  function startMasterySession(cfg) {
    registerAllMasteryItems();
    const allItems = (cfg.items || []).map(normalizeEntry).filter(x => x.hz && x.vi);
    if (!allItems.length) {
      toast('Chưa có mục nào để học trong danh sách này');
      location.hash = cfg.backHref || '#/review';
      return;
    }
    const batches = [];
    for (let i = 0; i < allItems.length; i += 5) batches.push(allItems.slice(i, i + 5));
    VIEW = 'mastery-play';
    MS = {
      title: cfg.title || 'Học từ & câu (Thang 5 bước)',
      subTitle: cfg.subTitle || '',
      backHref: cfg.backHref || '#/',
      backLabel: cfg.backLabel || 'Quay lại',
      onAllComplete: cfg.onAllComplete || null,
      allItems,
      batches,
      bIdx: 0,
      vkbdOpen: !!(S.settings && S.settings.webKbdOpen),
      activeInput: 'py', // 'py' | 'hz'
      turnSeq: 1,
    };
    initMasteryBatch(0);
  }

  function initMasteryBatch(bIdx) {
    if (!MS) return;
    if (bIdx >= MS.batches.length) {
      return finishAllMasteryBatches();
    }
    MS.bIdx = bIdx;
    const rawBatch = MS.batches[bIdx];
    const slots = rawBatch.map((item, idx) => ({
      idx,
      item,
      step: 1, // 1..5, 6 = Đã thuộc
      mistakes: 0,
    }));
    // Lượt đầu tiên ở Bước 1: xáo trộn ngẫu nhiên cả 5 mục, điền hết cả 5 mục mới xét mục nào đúng lên Bước 2
    const initOrder = shuffle(slots.map((_, i) => i));
    Object.assign(MS, {
      slots,
      initialPass: true,
      initOrder,
      initCursor: 0,
      initResults: [], // { slotIdx, ok, pyIn, hzIn }
      initSummaryOpen: false,
      curSlotIdx: initOrder[0],
      lastSlotIdx: -1,
      pyTyped: '',
      hzTyped: '',
      guideOpen: false,
      guideCharIdx: 0,
      guideTraceMode: false,
      mcqOpts: null,
      mcqPicked: null,
      answered: null, // { ok, prevStep, nextStep, msg }
      showListenViHint: false,
    });
    MS.turnSeq++;
    drawMastery();
  }

  function pickNextRandomSlot() {
    const active = MS.slots.filter(s => s.step <= 5);
    if (!active.length) return -1;
    let pool = active;
    if (active.length > 1 && MS.lastSlotIdx >= 0) {
      const diff = active.filter(s => s.idx !== MS.lastSlotIdx);
      if (diff.length) pool = diff;
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return chosen.idx;
  }

  function buildMcqOptions(targetItem, mode) {
    // mode: 'han2vi' (Bước 3) | 'vi2han' (Bước 4)
    const isSent = targetItem.kind === 'sent';
    const pool = [];
    const seenKey = new Set([mode === 'han2vi' ? targetItem.vi : targetItem.hz]);
    const pushCand = x => {
      if (!x || !x.hz || !x.vi) return;
      const k = mode === 'han2vi' ? x.vi : x.hz;
      if (seenKey.has(k) || x.hz === targetItem.hz) return;
      seenKey.add(k);
      pool.push(normalizeEntry(x));
    };
    // Ưu tiên lấy nhiễu từ cùng bài học, sau đó từ kho câu/từ cùng loại
    MS.allItems.filter(x => (x.kind === 'sent') === isSent).forEach(pushCand);
    const D = window.HF_MASTERY_DATA;
    if (isSent && D) {
      D.JOURNEY_SENTENCE_PACKS.forEach(p => p.items.forEach(pushCand));
      D.PRESET_TOPIC_FOLDERS.forEach(f => f.items.filter(i => i.kind === 'sent').forEach(pushCand));
    } else {
      if (D) D.PRESET_TOPIC_FOLDERS.forEach(f => f.items.filter(i => i.kind !== 'sent').forEach(pushCand));
      if (typeof H3 !== 'undefined' && H3[1]) H3[1].slice(0, 80).forEach(pushCand);
    }
    const distractors = shuffle(pool).slice(0, 3);
    return shuffle([targetItem, ...distractors]);
  }

  function renderWritingGuideHTML(item) {
    const chars = [...new Set([...hanStr(item.hz)])];
    if (!chars.length || !window.HF_MASTERY_DATA) return '';
    const idx = Math.max(0, Math.min(MS.guideCharIdx || 0, chars.length - 1));
    const ch = chars[idx];
    const g = window.HF_MASTERY_DATA.buildWritingGuide(ch);
    return `<div class="ms-guide-drawer" role="region" aria-label="Gợi ý cách viết chuẩn giáo trình HSK 3.0">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
        <span style="font-size:.78rem;font-weight:800;color:var(--c1)">📖 GỢI Ý CÁCH VIẾT · CHUẨN GIÁO TRÌNH HSK 3.0 (GF 0025-2021)</span>
        ${g.isCoreHandwrite ? '<span class="ms-status-tag mastered">✍️ Chữ viết tay trọng tâm HSK 3.0</span>' : '<span class="ms-status-tag">🔤 Chữ nhận diện &amp; cấu tạo HSK 3.0</span>'}
      </div>
      <div style="margin-bottom:10px;padding:7px 10px;border-radius:9px;background:var(--card);border:1px solid var(--line);font-size:.86rem">
        Đáp án mẫu Bước 1: <b class="hz" style="font-size:1.25rem">${esc(item.hz)}</b> · ${pyHTML(item.py)}${item.hv ? ` · Hán Việt: <b>${esc(item.hv)}</b>` : ''}
      </div>
      ${chars.length > 1 ? `<div class="ms-guide-tabs" role="tablist" aria-label="Chọn từng chữ để xem cách viết">
        ${chars.map((c, i) => `<button type="button" class="ms-guide-tab hz ${i === idx ? 'on' : ''}" data-ms="guide-char" data-i="${i}">${esc(c)}</button>`).join('')}
      </div>` : ''}
      <div class="ms-guide-grid">
        <div class="ms-writer-wrap">
          <div class="ms-writer-box" id="msGuideWriter" data-ch="${esc(ch)}"></div>
          <div class="row" style="justify-content:center;gap:6px;margin-top:6px">
            <button type="button" class="btn small ${!MS.guideTraceMode ? '' : 'ghost'}" data-ms="guide-anim">▶ Xem nét</button>
            <button type="button" class="btn small ${MS.guideTraceMode ? '' : 'ghost'}" data-ms="guide-trace">✍️ Tập tô</button>
          </div>
          <small class="muted" id="msWriterHint" style="display:block;margin-top:4px;font-size:.74rem">${MS.guideTraceMode ? 'Dùng tay/chuột tô theo nét' : 'Hoạt ảnh thứ tự từng nét'}</small>
        </div>
        <div class="ms-guide-info">
          <h4><span class="hz" style="font-size:1.5rem">${esc(ch)}</span> ${g.py ? pyHTML(g.py) : ''} ${g.hv ? `<span class="hv">· HV: ${esc(g.hv)}</span>` : ''} ${speakBtn(ch)}</h4>
          <ul class="ms-guide-list">
            <li><b>Bộ thủ:</b> ${g.radDesc}</li>
            <li><b>Kết cấu chữ:</b> ${esc(g.structName)}</li>
            <li><b>${esc(g.ruleTitle)}:</b> ${esc(g.ruleDesc)}</li>
            <li><b>Chiết tự ghi nhớ:</b> ${g.decompVi}</li>
          </ul>
        </div>
      </div>
    </div>`;
  }

  function mountGuideWriterIfOpen() {
    msWriter = null;
    const el = $('#msGuideWriter');
    if (!el || typeof makeWriter !== 'function') return;
    const ch = el.dataset.ch;
    if (!ch) return;
    const trace = !!(MS && MS.guideTraceMode);
    makeWriter(el, ch, { size: 160, outline: true, showChar: !trace }).then(w => {
      msWriter = w;
      if (!w || !el.isConnected) return;
      if (!trace) {
        w.loopCharacterAnimation();
      } else {
        w.quiz({
          showHintAfterMisses: 2,
          onMistake: d => { const h = $('#msWriterHint'); if (h) h.textContent = `Nét ${d.strokeNum + 1} chưa đúng hướng — thử lại nhé`; },
          onCorrectStroke: d => { const h = $('#msWriterHint'); if (h) h.textContent = `✓ Đúng nét ${d.strokeNum + 1}`; },
          onComplete: () => { const h = $('#msWriterHint'); if (h) h.textContent = '✓ Đã tô chuẩn thứ tự nét!'; },
        });
      }
    }).catch(() => {});
  }

  function renderWebKeyboardHTML(item, disabled) {
    if (disabled) return '';
    const cands = buildHanziCandidates(MS ? MS.pyTyped : '', item);
    const imeHTML = `<div class="ms-ime-strip">
      <div class="ms-ime-head">
        <span>🔤 <b>Chọn chữ Hán từ Pinyin:</b> ${cands.length ? 'chạm chữ đúng để điền vào ô Chữ Hán' : 'gõ Pinyin ở ô trái (vd: ni3 hao3) để hiện chữ Hán tương ứng'}</span>
        <button type="button" class="btn small ghost" style="padding:2px 8px;font-size:.74rem" data-ms="hz-back">⌫ Xóa 1 chữ Hán</button>
      </div>
      ${cands.length ? `<div class="ms-ime-cands">${cands.map(c => `<button type="button" class="ms-cand-btn hz" data-ms="pick-cand" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    </div>`;

    if (!MS || !MS.vkbdOpen) return imeHTML;

    const rows = [
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ü'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
    ];
    return `${imeHTML}
      <div class="ms-vkbd" role="group" aria-label="Bàn phím Hán và Pinyin trên web">
        <div class="ms-vkbd-top">
          <button type="button" class="ms-vkey tone" data-ms="vk-tone" data-t="1">1 ˉ</button>
          <button type="button" class="ms-vkey tone" data-ms="vk-tone" data-t="2">2 ˊ</button>
          <button type="button" class="ms-vkey tone" data-ms="vk-tone" data-t="3">3 ˇ</button>
          <button type="button" class="ms-vkey tone" data-ms="vk-tone" data-t="4">4 ˋ</button>
          <button type="button" class="ms-vkey tone" data-ms="vk-tone" data-t="5">5 nhẹ</button>
          <button type="button" class="ms-vkey wide" data-ms="vk-space">Cách ␣</button>
          <button type="button" class="ms-vkey wide" data-ms="vk-back">⌫ Pinyin</button>
        </div>
        ${rows.map(r => `<div class="ms-vkbd-row">${r.map(k => `<button type="button" class="ms-vkey" data-ms="vk-key" data-k="${k}">${k}</button>`).join('')}</div>`).join('')}
      </div>`;
  }

  function drawMastery() {
    if (!MS || VIEW !== 'mastery-play') return;
    const totalBatches = MS.batches.length;
    const gradCount = MS.slots.filter(s => s.step > 5).length;

    // Màn tổng kết sau khi điền xong lượt đầu tiên của cả 5 mục ở Bước 1
    if (MS.initSummaryOpen) {
      const rightN = MS.initResults.filter(r => r.ok).length;
      render(`<div class="ms-wrap">
        <div class="ms-top">
          <a class="ms-close" href="${esc(MS.backHref)}" aria-label="Thoát">✕</a>
          <div class="ms-top-info">
            <div class="ms-top-title"><span>${esc(MS.title)} · Lô ${MS.bIdx + 1}/${totalBatches}</span><span>Xong lượt kiểm tra đầu (5 mục)</span></div>
          </div>
        </div>
        <div class="ms-card">
          <span class="ms-badge">Tổng kết Lượt 1 (Bước 1)</span>
          <h2 style="margin:8px 0 6px">Đúng ${rightN}/${MS.slots.length} mục ngay lượt điền đầu tiên</h2>
          <p class="muted" style="margin:0 0 14px;font-size:.9rem">
            Mục điền đúng đã tiến lên <b>Bước 2 (Nghe &amp; Điền)</b>. Mục chưa đúng được giữ ở <b>Bước 1</b> để bạn rèn lại cùng gợi ý viết chữ HSK 3.0. Mọi thứ tự tiếp theo được trộn ngẫu nhiên.
          </p>
          <div class="word-list">
            ${MS.initResults.map(r => {
              const it = MS.slots[r.slotIdx].item;
              return `<div class="word-row" style="align-items:center">
                <span class="hz" style="font-size:1.35rem">${esc(it.hz)}</span>
                <span>${pyHTML(it.py)}${it.hv ? `<br><small class="hv">HV: ${esc(it.hv)}</small>` : ''}</span>
                <span class="vi">${esc(it.vi)}</span>
                <span class="ms-status-tag ${r.ok ? 'mastered' : 'unlearned'}">${r.ok ? '✓ Lên Bước 2' : '↺ Giữ Bước 1'}</span>
              </div>`;
            }).join('')}
          </div>
          <div class="row mt-lg" style="justify-content:flex-end">
            <button type="button" class="btn" id="msContBtn" data-ms="end-init-summary">Tiếp tục luyện ngẫu nhiên →</button>
          </div>
        </div>
      </div>`);
      const cb = $('#msContBtn');
      if (cb) cb.focus();
      return;
    }

    const slot = MS.slots[MS.curSlotIdx];
    if (!slot) return;
    const item = slot.item;
    const isAnswered = !!MS.answered;
    const step = Math.max(1, Math.min(5, isAnswered ? MS.answered.prevStep : slot.step));
    const stepInfo = STEP_META[step] || STEP_META[5];
    const falseHv = falseFriendNoteOf(item.hz);

    // Thanh 5 viên của lô hiện tại
    const batchStripHTML = `<div class="ms-batch-strip" aria-label="Tiến độ 5 mục trong lô">
      ${MS.slots.map((s, idx) => {
        const isDone = s.step > 5;
        const isCur = !MS.initSummaryOpen && idx === MS.curSlotIdx;
        const label = isDone ? s.item.hz : (s.step >= 3 && !isCur ? s.item.hz : `Mục ${idx + 1}`);
        return `<div class="ms-slot ${isDone ? 'done' : ''} ${isCur ? 'active' : ''}">
          <span class="ms-slot-lbl ${isDone || s.step >= 3 ? 'hz' : ''}">${esc(label)}</span>
          <div class="ms-slot-dots">${[1, 2, 3, 4, 5].map(k => `<i class="${isDone || k < s.step ? 'on' : ''}"></i>`).join('')}</div>
          <small class="muted" style="font-size:.68rem">${isDone ? '✓ Đã thuộc' : `Bước ${s.step}/5`}</small>
        </div>`;
      }).join('')}
    </div>`;

    const ladderBarHTML = `<div class="ms-ladder-bar">
      ${[1, 2, 3, 4, 5].map(k => `<span class="ms-step-chip ${k === step ? 'cur' : k < step ? 'pass' : ''}">${esc(STEP_META[k].short)}</span>`).join('')}
      <div class="ms-rule-note">Quy tắc: Đúng <b>+1 bước</b> · Sai ở Bước 2–5 <b>lùi 1 bước</b> · Vượt Bước 5 vào danh sách <b>Đã thuộc</b> (5 mức nhớ, tối đa 12 ngày).</div>
    </div>`;

    let questionBody = '';
    if (step === 1 || step === 2 || step === 5) {
      const canHint = step === 1;
      const isListen = step === 2;
      const isGate = step === 5;

      let promptInner = '';
      if (step === 1) {
        promptInner = `<div class="ms-prompt-lbl">${MS.initialPass ? `Lượt đầu (${MS.initCursor + 1}/${MS.slots.length}) — Nhìn nghĩa tiếng Việt, điền Pinyin & Chữ Hán` : 'Nhìn nghĩa tiếng Việt, điền Pinyin & Chữ Hán'}</div>
          <div class="ms-prompt-vi">“${esc(item.vi)}”</div>
          ${item.hv ? `<span class="ms-hv-pill">Âm Hán Việt: <b>${esc(item.hv)}</b></span>` : ''}
          ${falseHv ? `<div class="ms-false-hv">⚠️ <b>Khác nghĩa Hán Việt:</b> ${falseHv}</div>` : ''}`;
      } else if (isListen) {
        promptInner = `<div class="ms-prompt-lbl">Nghe phát âm và điền lại Pinyin + Chữ Hán (sai sẽ lùi về Bước 1)</div>
          <div class="row" style="justify-content:center;gap:10px;margin:8px 0">
            <button type="button" class="btn" data-speak="${esc(item.hz)}">🔊 Nghe phát âm</button>
            <button type="button" class="btn ghost" data-speak-slow="${esc(item.hz)}">🐢 Nghe chậm</button>
          </div>
          ${MS.showListenViHint || isAnswered
            ? `<div class="muted" style="font-size:.92rem">Nghĩa: <b>${esc(item.vi)}</b>${item.hv ? ` · HV: ${esc(item.hv)}` : ''}</div>`
            : `<button type="button" class="btn small ghost" data-ms="listen-vi-hint">👁 Xem nghĩa tiếng Việt</button>`}`;
      } else if (isGate) {
        promptInner = `<div class="ms-prompt-lbl">🔒 Cổng chốt Đã thuộc — tự điền Pinyin + Chữ Hán KHÔNG mở gợi ý (sai lùi về Bước 4)</div>
          <div class="ms-prompt-vi">“${esc(item.vi)}”</div>`;
      }

      const toolbarHTML = `<div class="ms-toolbar">
        ${canHint
          ? `<button type="button" class="ms-tool-btn ${MS.guideOpen ? 'on' : ''}" data-ms="toggle-guide" ${isAnswered ? 'disabled' : ''}>💡 ${MS.guideOpen ? 'Ẩn gợi ý cách viết HSK 3.0' : 'Gợi ý cách viết (Chuẩn HSK 3.0)'}</button>`
          : `<button type="button" class="ms-tool-btn" disabled title="Chỉ mở gợi ý viết chữ ở Bước 1">🔒 Gợi ý cách viết đã khóa ở Bước ${step}</button>`}
        <button type="button" class="ms-tool-btn ${MS.vkbdOpen ? 'on' : ''}" data-ms="toggle-vkbd" ${isAnswered ? 'disabled' : ''}>⌨️ Bàn phím web: ${MS.vkbdOpen ? 'Đang BẬT' : 'Tắt'}</button>
      </div>`;

      questionBody = `<div class="ms-prompt-box">${promptInner}</div>
        ${toolbarHTML}
        ${canHint && MS.guideOpen ? renderWritingGuideHTML(item) : ''}
        <form data-ms-form="submit-dual">
          <div class="ms-dual-inputs">
            <div class="ms-field">
              <label for="msPyIn"><span>1. Điền Pinyin (có dấu hoặc số 1–4)</span><small>vd: ni3 hao3</small></label>
              <input id="msPyIn" class="ms-input ${MS.activeInput === 'py' ? 'active-focus' : ''}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ Pinyin (vd: ni3 hao3 / nǐ hǎo)…" value="${esc(MS.pyTyped)}" ${isAnswered ? 'disabled' : ''}>
            </div>
            <div class="ms-field">
              <label for="msHzIn"><span>2. Điền Chữ Hán (${hanStr(item.hz).length} chữ)</span><small>chọn ở dải dưới hoặc gõ</small></label>
              <input id="msHzIn" class="ms-input hz-in ${MS.activeInput === 'hz' ? 'active-focus' : ''}" autocomplete="off" spellcheck="false" placeholder="Chọn chữ Hán bên dưới hoặc gõ…" value="${esc(MS.hzTyped)}" ${isAnswered ? 'disabled' : ''}>
            </div>
          </div>
          ${renderWebKeyboardHTML(item, isAnswered)}
          ${!isAnswered ? `<div class="row mt" style="justify-content:flex-end;gap:8px">
            <button type="submit" class="btn">${MS.initialPass ? `Lưu câu trả lời (${MS.initCursor + 1}/${MS.slots.length}) →` : 'Kiểm tra đáp án (Enter)'}</button>
          </div>` : ''}
        </form>`;
    } else if (step === 3 || step === 4) {
      const isH2V = step === 3;
      if (!MS.mcqOpts) MS.mcqOpts = buildMcqOptions(item, isH2V ? 'han2vi' : 'vi2han');
      const promptInner = isH2V
        ? `<div class="ms-prompt-lbl">Nhìn Chữ Hán &amp; Âm Hán Việt → Chọn đúng nghĩa tiếng Việt (sai lùi về Bước 2)</div>
           <div class="ms-prompt-hz hz ${item.kind === 'sent' ? 'sent' : ''}">${esc(item.hz)} ${speakBtn(item.hz)}</div>
           ${item.hv ? `<span class="ms-hv-pill">Cầu nối Hán Việt: <b>${esc(item.hv)}</b></span>` : ''}
           ${falseHv ? `<div class="ms-false-hv">⚠️ <b>Cẩn thận bẫy nghĩa Hán Việt:</b> ${falseHv}</div>` : ''}`
        : `<div class="ms-prompt-lbl">Nhìn Nghĩa tiếng Việt → Chọn đúng ${item.kind === 'sent' ? 'câu tiếng Trung' : 'mặt chữ Hán'} (sai lùi về Bước 3)</div>
           <div class="ms-prompt-vi">“${esc(item.vi)}”</div>
           ${item.hv ? `<span class="ms-hv-pill">Gợi ý Hán Việt: <b>${esc(item.hv)}</b></span>` : ''}`;

      questionBody = `<div class="ms-prompt-box">${promptInner}</div>
        <div class="ms-mcq-grid">
          ${MS.mcqOpts.map((opt, idx) => {
            const isRightOpt = opt.hz === item.hz;
            const cls = isAnswered ? (isRightOpt ? 'ok' : MS.mcqPicked === idx ? 'bad' : '') : '';
            const labelHTML = isH2V
              ? `<span>${esc(opt.vi)}</span>`
              : `<span class="hz" style="font-size:${item.kind === 'sent' ? '1.12rem' : '1.35rem'}">${esc(opt.hz)}</span>`;
            return `<button type="button" class="ms-opt ${cls}" data-ms="pick-mcq" data-i="${idx}" ${isAnswered ? 'disabled' : ''}>
              <span class="ms-opt-key">${idx + 1}</span>${labelHTML}
            </button>`;
          }).join('')}
        </div>`;
    }

    let fbHTML = '';
    if (isAnswered) {
      const a = MS.answered;
      fbHTML = `<div class="ms-fb ${a.ok ? 'ok' : 'bad'}">
        <div style="flex:1;min-width:220px">
          <b>${a.title}</b>
          <div style="margin-top:4px"><span class="hz" style="font-size:1.3rem">${esc(item.hz)}</span> · ${pyHTML(item.py)}${item.hv ? ` · <span class="hv">HV: ${esc(item.hv)}</span>` : ''} ${speakBtn(item.hz)}</div>
          <div class="muted" style="font-size:.88rem">${esc(item.vi)}</div>
          ${falseHv ? `<div style="font-size:.8rem;margin-top:4px;color:var(--c1)">⚠️ ${falseHv}</div>` : ''}
        </div>
        <button type="button" class="btn" id="msNextBtn" data-ms="next-turn">Tiếp tục →</button>
      </div>`;
    }

    const overallDone = MS.bIdx * 5 + gradCount;
    const overallPct = Math.round(overallDone / Math.max(1, MS.allItems.length) * 100);

    render(`<div class="ms-wrap">
      <div class="ms-top">
        <a class="ms-close" href="${esc(MS.backHref)}" aria-label="Thoát">✕</a>
        <div class="ms-top-info">
          <div class="ms-top-title">
            <span>${esc(MS.title)}${totalBatches > 1 ? ` · Lô ${MS.bIdx + 1}/${totalBatches}` : ''}</span>
            <span>Đã thuộc ${gradCount}/${MS.slots.length} mục trong lô</span>
          </div>
          <div class="meter"><i style="width:${overallPct}%"></i></div>
        </div>
      </div>
      ${batchStripHTML}
      ${ladderBarHTML}
      <div class="ms-card">
        <div class="ms-kind-row">
          <span class="ms-badge ${item.kind === 'sent' ? 'sent' : ''} ${step === 5 ? 'gate' : ''}">${item.kind === 'sent' ? '💬 Câu giao tiếp' : '🔤 Từ vựng'} · ${esc(stepInfo.title)}</span>
          <button type="button" class="btn small ghost" data-action="ms-save-folder" data-hz="${esc(item.hz)}" title="Lưu vào thư mục riêng">📁 + Thư mục</button>
        </div>
        ${questionBody}
        ${fbHTML}
      </div>
    </div>`);

    if (step === 1 && MS.guideOpen) mountGuideWriterIfOpen();
    if (!isAnswered && step === 2) speak(item.hz);
    if (!isAnswered && (step === 1 || step === 2 || step === 5)) {
      const targetEl = MS.activeInput === 'hz' ? $('#msHzIn') : $('#msPyIn');
      if (targetEl && !MS.vkbdOpen) {
        targetEl.focus();
        const L = targetEl.value.length;
        targetEl.setSelectionRange(L, L);
      }
    } else if (isAnswered) {
      const nb = $('#msNextBtn');
      if (nb) nb.focus();
    }
  }

  function submitDualStep() {
    if (!MS || MS.answered) return;
    const pyEl = $('#msPyIn'), hzEl = $('#msHzIn');
    if (pyEl) MS.pyTyped = pyEl.value;
    if (hzEl) MS.hzTyped = hzEl.value;
    const slot = MS.slots[MS.curSlotIdx];
    const item = slot.item;
    const res = checkDualInput(MS.pyTyped, MS.hzTyped, item);

    S.totalAttempts = (S.totalAttempts || 0) + 1;
    if (res.ok) S.totalCorrect = (S.totalCorrect || 0) + 1;

    // Nếu đang ở Lượt 1 (điền hết cả 5 mục ở Bước 1 trước khi xét chuyển bước)
    if (MS.initialPass) {
      MS.initResults.push({ slotIdx: slot.idx, ok: res.ok, pyIn: MS.pyTyped, hzIn: MS.hzTyped });
      if (res.ok) {
        slot.step = 2;
        study(3);
      } else {
        slot.step = 1;
        slot.mistakes++;
      }
      save();
      MS.initCursor++;
      if (MS.initCursor < MS.initOrder.length) {
        MS.curSlotIdx = MS.initOrder[MS.initCursor];
        MS.pyTyped = '';
        MS.hzTyped = '';
        MS.guideOpen = false;
        MS.guideCharIdx = 0;
        MS.turnSeq++;
        drawMastery();
      } else {
        MS.initialPass = false;
        MS.initSummaryOpen = true;
        drawMastery();
      }
      return;
    }

    applyStepTransition(slot, res.ok, !res.pyOk && res.hanOk ? 'Chữ Hán đúng nhưng Pinyin/thanh điệu chưa chuẩn' : (!res.hanOk && res.pyOk ? 'Pinyin đúng nhưng mặt Chữ Hán chưa khớp' : ''));
  }

  function pickMcqStep(optIdx) {
    if (!MS || MS.answered || !MS.mcqOpts) return;
    const slot = MS.slots[MS.curSlotIdx];
    const picked = MS.mcqOpts[optIdx];
    if (!picked) return;
    MS.mcqPicked = optIdx;
    const ok = picked.hz === slot.item.hz;
    S.totalAttempts = (S.totalAttempts || 0) + 1;
    if (ok) S.totalCorrect = (S.totalCorrect || 0) + 1;
    applyStepTransition(slot, ok, '');
  }

  function applyStepTransition(slot, ok, detail) {
    const prev = slot.step;
    if (ok) {
      slot.step = prev + 1;
      study(prev === 5 ? 6 : 3);
      if (slot.step > 5) {
        graduateToMastered(slot.item);
        MS.answered = {
          ok: true,
          prevStep: prev,
          nextStep: 6,
          title: '🎉 Chính xác! Mục này đã vượt Bước 5 → Vào danh sách ĐÃ THUỘC (Mức nhớ 1 · hẹn ôn sau 1 ngày)',
        };
      } else {
        MS.answered = {
          ok: true,
          prevStep: prev,
          nextStep: slot.step,
          title: `✓ Chính xác! Tiến lên Bước ${slot.step}/5`,
        };
      }
    } else {
      slot.mistakes++;
      if (typeof recordWeak === 'function') recordWeak(slot.item.hz, false);
      const nextS = prev === 1 ? 1 : prev - 1;
      slot.step = nextS;
      MS.answered = {
        ok: false,
        prevStep: prev,
        nextStep: nextS,
        title: prev === 1
          ? `✗ Chưa đúng${detail ? ` (${detail})` : ''} — Giữ ở Bước 1 để luyện lại`
          : `✗ Chưa đúng${detail ? ` (${detail})` : ''} — Lùi 1 bước về Bước ${nextS}/5`,
      };
    }
    save();
    speak(slot.item.hz);
    drawMastery();
  }

  function advanceNextTurn() {
    if (!MS) return;
    MS.lastSlotIdx = MS.curSlotIdx;
    const nextIdx = pickNextRandomSlot();
    if (nextIdx < 0) {
      // Toàn bộ 5 mục trong lô đã vượt Bước 5!
      return initMasteryBatch(MS.bIdx + 1);
    }
    MS.curSlotIdx = nextIdx;
    MS.pyTyped = '';
    MS.hzTyped = '';
    MS.guideOpen = false;
    MS.guideCharIdx = 0;
    MS.guideTraceMode = false;
    MS.mcqOpts = null;
    MS.mcqPicked = null;
    MS.answered = null;
    MS.showListenViHint = false;
    MS.turnSeq++;
    drawMastery();
  }

  function finishAllMasteryBatches() {
    const doneSession = MS;
    MS = null;
    study(15);
    save();
    if (doneSession.onAllComplete) {
      const handled = doneSession.onAllComplete(doneSession);
      if (handled) return;
    }
    render(`<div class="ms-wrap">
      <div class="card result" style="text-align:center;padding:28px 20px">
        <div style="font-size:2.8rem">🎉</div>
        <h1 style="margin:8px 0">Đã thuộc trọn bộ ${doneSession.allItems.length} mục!</h1>
        <p class="muted">Tất cả từ vựng &amp; câu vừa học đã vượt qua Cổng chốt Bước 5 và được đưa vào <b>Kho Ôn tập (Mức nhớ 1 · ôn lại sau 1 ngày, tăng dần tối đa 12 ngày)</b>.</p>
        <div class="word-list mt" style="text-align:left">
          ${doneSession.allItems.map(it => `<div class="word-row">
            <span class="hz" style="font-size:1.3rem">${esc(it.hz)}</span>
            <span>${pyHTML(it.py)}${it.hv ? `<br><small class="hv">HV: ${esc(it.hv)}</small>` : ''}</span>
            <span class="vi">${esc(it.vi)}</span>
            <span class="ms-status-tag mastered">Đã thuộc · Mức 1 (1 ngày)</span>
          </div>`).join('')}
        </div>
        <div class="row mt-lg" style="justify-content:center;gap:10px;flex-wrap:wrap">
          <a class="btn" href="${esc(doneSession.backHref)}">← ${esc(doneSession.backLabel)}</a>
          <a class="btn ghost" href="#/review">🧠 Mở tab Ôn tập</a>
          <a class="btn ghost" href="#/practice">🎧 Sang Luyện nghe</a>
        </div>
      </div>
    </div>`);
  }

  /* =========================================================
     1. TÍCH HỢP VÀO HÀNH TRÌNH (Từ vựng + Câu giao tiếp qua Thang 5 bước)
     ========================================================= */
  function buildStageMasteryItems(m, includeSentences = true) {
    const items = [];
    const seen = new Set();
    for (const w of (m.words || [])) {
      if (!seen.has(w.hz)) {
        seen.add(w.hz);
        items.push({ kind: 'word', hz: w.hz, py: w.py, hv: autoHanViet(w.hz, w.hv), vi: w.vi || w.vs });
      }
    }
    if (includeSentences) {
      // Kèm thêm 2–3 câu giao tiếp thực tế chứa từ của chính màn đó để người học học cả câu chứ không chỉ từ rời rạc
      const sents = [];
      for (const w of (m.words || [])) {
        if (w.s && w.s.zh && w.s.vi && !seen.has(w.s.zh) && hanStr(w.s.zh).length <= 14) {
          seen.add(w.s.zh);
          sents.push({ kind: 'sent', hz: w.s.zh, py: w.s.py || '', hv: autoHanViet(w.s.zh, ''), vi: w.s.vi });
          if (sents.length >= 3) break;
        }
      }
      items.push(...sents);
    }
    return items;
  }

  function startJourneyStageMastery(code, no) {
    const J = window.JOURNEY_APP;
    if (!J) return;
    if (!J.ready()) {
      render('<div class="empty"><span class="hz">路</span><p>Đang mở bài học Hành trình…</p></div>');
      J.load().then(() => startJourneyStageMastery(code, no)).catch(() => toast('Chưa tải được dữ liệu Hành trình'));
      return;
    }
    const m = J.manOf(code, no);
    if (!m) { location.hash = '#/'; return; }
    const includeSent = !(S.settings && S.settings.journeyWordsOnly === true);
    const items = buildStageMasteryItems(m, includeSent);
    startMasterySession({
      title: `${J.label(m)}${m.topic ? ' · ' + m.topic : ''}`,
      subTitle: includeSent ? 'Từ vựng + Câu giao tiếp trong màn' : 'Từ vựng HSK 3.0',
      backHref: '#/',
      backLabel: 'Về bản đồ Hành trình',
      items,
      onAllComplete: done => {
        J.finishMan(m);
        const nx = J.track().flat[m.g + 1];
        render(`<div class="ms-wrap">
          <div class="card result" style="text-align:center;padding:28px 20px">
            <div style="font-size:2.8rem">🏆</div>
            <h1 style="margin:8px 0">Hoàn thành ${esc(J.label(m))}!</h1>
            <p class="muted">Bạn đã nắm vững ${done.allItems.length} từ &amp; câu qua đủ 5 bước và lưu vào <b>Ôn tập (Mức nhớ 1 · 1 ngày)</b>.</p>
            <div class="row mt-lg" style="justify-content:center;gap:10px;flex-wrap:wrap">
              ${nx ? `<a class="btn" href="#/hoc/${J.href(nx)}">Học màn tiếp theo (${esc(J.label(nx))}) →</a>` : ''}
              <a class="btn ghost" href="#/review">🧠 Xem trong Ôn tập</a>
              <a class="btn ghost" href="#/">🗺️ Về bản đồ Hành trình</a>
            </div>
          </div>
        </div>`);
        return true;
      },
    });
  }

  /* Màn hình danh sách Chặng Câu giao tiếp thực chiến trên Hành trình (#/cau-giao-tiep) */
  function viewJourneySentencesHub() {
    registerAllMasteryItems();
    const packs = (window.HF_MASTERY_DATA && window.HF_MASTERY_DATA.JOURNEY_SENTENCE_PACKS) || [];
    const wordsOnly = !!(S.settings && S.settings.journeyWordsOnly);
    render(`<div class="ms-journey-switch" role="navigation" aria-label="Chế độ Hành trình">
        <a class="ms-jsw-btn" href="#/">🗺️ Bản đồ Màn HSK 3.0 (Từ + Câu)</a>
        <a class="ms-jsw-btn on" href="#/cau-giao-tiep">💬 Chặng Câu giao tiếp thực chiến</a>
      </div>
      <div class="ms-wrap" style="max-width:980px">
        <div class="page-head">
          <div>
            <span class="eyebrow">Hành trình giao tiếp · Thang học 5 bước</span>
            <h1>Học theo Câu giao tiếp thực dụng</h1>
            <p class="lead">Thay vì học từ rời rạc, mỗi bài gồm 5 câu cửa miệng thông dụng nhất (như <span class="hz">你好</span>, <span class="hz">谢谢老板</span>, <span class="hz">太贵了，便宜一点吧</span>) kèm âm Hán Việt từng chữ và gợi ý cách viết chuẩn giáo trình HSK 3.0.</p>
          </div>
        </div>
        <div class="card" style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <span style="font-size:.88rem">⚙️ <b>Tùy chọn khi học trên Bản đồ Màn HSK 3.0:</b> ${wordsOnly ? 'Đang chỉ học Từ vựng' : 'Đang học kết hợp cả Từ vựng + Câu ví dụ thực tế (Khuyên dùng)'}</span>
          <button type="button" class="btn small ghost" data-ms="toggle-journey-sent">${wordsOnly ? 'Bật học kèm Câu trong Màn' : 'Chuyển sang chỉ học Từ'}</button>
        </div>
        <div class="ms-pack-grid">
          ${packs.map(p => {
            const doneCnt = p.items.filter(it => isMasteredItem(it.hz)).length;
            return `<div class="ms-pack-card">
              <div class="ms-pack-head">
                <span class="ms-pack-ic">${p.icon}</span>
                <span class="ms-status-tag ${doneCnt === p.items.length ? 'mastered' : ''}">${esc(p.lv)} · Đã thuộc ${doneCnt}/${p.items.length} câu</span>
              </div>
              <h3 style="margin:2px 0">${esc(p.title)}</h3>
              <p class="muted" style="margin:0;font-size:.86rem;flex:1">${esc(p.desc)}</p>
              <div class="muted hz" style="font-size:.92rem">${p.items.slice(0, 2).map(x => esc(x.hz)).join(' · ')}</div>
              <div class="row mt" style="gap:8px">
                <a class="btn small" href="#/hoc-cau/${esc(p.id)}">▶ ${doneCnt === p.items.length ? 'Luyện lại 5 bước' : 'Bắt đầu học (5 bước)'}</a>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`);
  }

  function startJourneySentencePack(packId) {
    const packs = (window.HF_MASTERY_DATA && window.HF_MASTERY_DATA.JOURNEY_SENTENCE_PACKS) || [];
    const pack = packs.find(x => x.id === packId);
    if (!pack) { location.hash = '#/cau-giao-tiep'; return; }
    startMasterySession({
      title: `${pack.icon} ${pack.title}`,
      subTitle: pack.lv,
      backHref: '#/cau-giao-tiep',
      backLabel: 'Chặng Câu giao tiếp',
      items: pack.items,
    });
  }

  /* =========================================================
     2. TAB ÔN TẬP MỚI (#/review):
        - Lịch ôn 5 Mức độ nhớ (1 -> 2 -> 4 -> 7 -> 12 ngày)
        - Kho Thư mục tự tạo (lưu từ Luyện nghe = Chưa học -> nút Bắt đầu học)
        - Kho Thư mục Chủ đề có sẵn (Nấu ăn, CNTT, Xuất nhập khẩu, Tình yêu...)
     ========================================================= */
  function allMasteredEntries() {
    registerAllMasteryItems();
    const list = [];
    const seen = new Set();
    for (const hz of Object.keys(S.wordMemory || {})) {
      if (seen.has(hz)) continue;
      const w = (typeof W === 'function' && W(hz)) || (S.wordBank && S.wordBank[hz] && { hz, ...S.wordBank[hz] });
      if (w && (w.vi || w.vs)) {
        seen.add(hz);
        list.push(normalizeEntry(w));
      }
    }
    return list;
  }

  function dueMasteredEntries() {
    return allMasteredEntries().filter(it => {
      const wm = S.wordMemory && S.wordMemory[it.hz];
      return typeof wordIsDue === 'function' ? wordIsDue(wm) : !!(wm && (wm.dueAt ? wm.dueAt <= Date.now() : wm.due <= today()));
    });
  }

  function viewUnifiedReviewHub() {
    registerAllMasteryItems();
    VIEW = 'review-hub';
    const mastered = allMasteredEntries();
    const due = dueMasteredEntries();
    const levelCounts = [0, 0, 0, 0, 0];
    mastered.forEach(it => {
      const lv = memLevel5Of(it.hz);
      if (lv >= 1 && lv <= 5) levelCounts[lv - 1]++;
    });
    const maxCnt = Math.max(1, ...levelCounts);
    const userFolders = Object.entries(S.folders || {});
    const topicFolders = (window.HF_MASTERY_DATA && window.HF_MASTERY_DATA.PRESET_TOPIC_FOLDERS) || [];

    const dueHeroHTML = due.length
      ? `<section class="card rv-hero">
          <div class="rv-hero-top">
            <div>
              <span class="eyebrow">Cần ôn hôm nay · 5 Mức độ nhớ (trần 12 ngày)</span>
              <div class="rv-hero-nums">
                <span class="rv-num"><b style="color:var(--c1)">${due.length}</b> <small>mục đến hạn (${due.filter(x => x.kind !== 'sent').length} từ · ${due.filter(x => x.kind === 'sent').length} câu)</small></span>
              </div>
              <p class="muted" style="margin:4px 0 0;font-size:.88rem">Ôn đúng tăng +1 mức nhớ (tối đa Mức 5 = 12 ngày). Ôn sai lùi -1 mức để nhắc lại sớm hơn.</p>
            </div>
          </div>
          <div class="rv-hero-acts mt">
            <a class="btn" href="#/review/run">▶ Bắt đầu Ôn tập (${due.length} mục)</a>
          </div>
        </section>`
      : `<section class="card rv-hero rv-empty">
          <div class="rv-empty-ic" aria-hidden="true">🎋</div>
          <div>
            <h2>Hôm nay không còn từ/câu nào đến hạn ôn!</h2>
            <p class="muted">Đã thuộc tổng cộng <b>${mastered.length}</b> mục (${mastered.filter(x => x.kind !== 'sent').length} từ · ${mastered.filter(x => x.kind === 'sent').length} câu). Bạn có thể mở các <b>Thư mục bên dưới</b> để bấm <b>Bắt đầu học</b> từ/câu mới hoặc học tiếp trên <b>Hành trình</b>.</p>
            <div class="row mt" style="gap:8px;flex-wrap:wrap">
              <a class="btn" href="#/">🗺️ Học tiếp Hành trình</a>
              <a class="btn ghost" href="#/cau-giao-tiep">💬 Học Câu giao tiếp</a>
              <a class="btn ghost" href="#/practice">🎧 Sang Luyện nghe</a>
              ${mastered.length ? `<a class="btn ghost" href="#/review/run/practice">🔄 Ôn sớm tự chọn</a>` : ''}
            </div>
          </div>
        </section>`;

    const boxes5HTML = `<div class="card section">
      <div class="section-head">
        <h3>5 Mức độ nhớ (Đã thuộc: ${mastered.length} mục)</h3>
        <span class="muted">Chu kỳ tối đa 12 ngày giúp từ &amp; câu luôn được giữ nóng</span>
      </div>
      <div class="boxes rot" style="grid-template-columns:repeat(5,minmax(0,1fr))">
        ${levelCounts.map((c, idx) => `<div class="box-col">
          <b>${c}</b>
          <div class="box-bar-wrap"><i style="height:${c ? Math.max(10, Math.round(c / maxCnt * 100)) : 4}%"></i></div>
          <span>${MEM5_NAMES[idx + 1]}<small>${MEM5_LABELS[idx + 1]}</small></span>
        </div>`).join('')}
      </div>
    </div>`;

    const userFoldersHTML = `<div class="card section">
      <div class="section-head" style="flex-wrap:wrap;gap:10px">
        <div>
          <span class="eyebrow">Lưu từ Luyện nghe &amp; Từ điển</span>
          <h3 style="margin:2px 0">📁 Thư mục của bạn (${userFolders.length})</h3>
          <small class="muted">Từ/câu lưu từ Luyện nghe nằm ở trạng thái <b>Chưa học</b> — vào thư mục bấm <b>Bắt đầu học</b> để chạy Thang 5 bước.</small>
        </div>
      </div>
      <form class="row mt" data-action="lf-folder-new">
        <input class="tool-input" style="flex:1;min-width:210px" name="name" maxlength="40" placeholder="Tạo thư mục mới (vd: Từ mới từ Video, Câu khẩu ngữ hay…)" required>
        <button class="btn" type="submit">＋ Tạo thư mục</button>
      </form>
      ${userFolders.length ? `<div class="ms-pack-grid">
        ${userFolders.map(([id, f]) => {
          const items = (f.words || []).map(hz => W(hz) || (S.wordBank && S.wordBank[hz] && { hz, ...S.wordBank[hz] })).filter(Boolean);
          const learnedN = items.filter(w => isMasteredItem(w.hz)).length;
          const unlearnedN = Math.max(0, items.length - learnedN);
          return `<div class="ms-pack-card">
            <div class="ms-pack-head">
              <span class="ms-pack-ic">📁</span>
              <div class="row" style="gap:5px">
                ${unlearnedN ? `<span class="ms-status-tag unlearned">${unlearnedN} chưa học</span>` : ''}
                <span class="ms-status-tag ${learnedN ? 'mastered' : ''}">${learnedN} đã thuộc</span>
              </div>
            </div>
            <h3 style="margin:2px 0"><a href="#/folder/${esc(id)}" style="text-decoration:none;color:inherit">${esc(f.name)}</a></h3>
            <div class="muted hz" style="font-size:.9rem;flex:1">${items.slice(0, 4).map(w => esc(w.hz)).join(' · ') || 'Thư mục trống — hãy thêm từ/câu'}</div>
            <div class="row mt" style="gap:8px;flex-wrap:wrap">
              ${unlearnedN ? `<a class="btn small" href="#/hoc-thu-muc/${esc(id)}">▶ Bắt đầu học (${unlearnedN})</a>` : (items.length ? `<a class="btn small ghost" href="#/hoc-thu-muc/${esc(id)}/all">🔄 Học lại 5 bước</a>` : '')}
              <a class="btn small ghost" href="#/folder/${esc(id)}">Xem &amp; thêm mục →</a>
            </div>
          </div>`;
        }).join('')}
      </div>` : '<p class="muted mt">Chưa có thư mục riêng. Bạn có thể tạo ngay ở trên hoặc bấm vào từ/câu bất kỳ khi xem Video Luyện nghe để lưu về đây.</p>'}
    </div>`;

    const presetTopicsHTML = `<div class="card section">
      <div class="section-head">
        <div>
          <span class="eyebrow">Kho từ &amp; câu chuyên đề biên soạn sẵn</span>
          <h3 style="margin:2px 0">📚 Thư mục Chủ đề có sẵn (Từ vựng + Câu giao tiếp)</h3>
          <small class="muted">Mỗi chủ đề kết hợp cả từ vựng cốt lõi lẫn câu nói thực tế kèm âm Hán Việt.</small>
        </div>
      </div>
      <div class="ms-pack-grid">
        ${topicFolders.map(tf => {
          const learnedN = tf.items.filter(it => isMasteredItem(it.hz)).length;
          const unlearnedN = tf.items.length - learnedN;
          return `<div class="ms-pack-card">
            <div class="ms-pack-head">
              <span class="ms-pack-ic">${tf.icon}</span>
              <div class="row" style="gap:5px">
                ${unlearnedN ? `<span class="ms-status-tag unlearned">${unlearnedN} chưa học</span>` : ''}
                <span class="ms-status-tag ${learnedN ? 'mastered' : ''}">${learnedN}/${tf.items.length} đã thuộc</span>
              </div>
            </div>
            <h3 style="margin:2px 0"><a href="#/topic-folder/${esc(tf.id)}" style="text-decoration:none;color:inherit">${esc(tf.name)}</a></h3>
            <p class="muted" style="margin:0;font-size:.84rem;flex:1">${esc(tf.desc)}</p>
            <div class="row mt" style="gap:8px;flex-wrap:wrap">
              <a class="btn small" href="#/hoc-chu-de/${esc(tf.id)}">▶ ${unlearnedN ? `Bắt đầu học (${unlearnedN})` : 'Luyện lại 5 bước'}</a>
              <a class="btn small ghost" href="#/topic-folder/${esc(tf.id)}">Xem ${tf.items.length} mục</a>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;

    render(`<div class="page-head">
        <div>
          <span class="eyebrow">Kho lưu trữ Từ vựng &amp; Câu · Lịch ôn 5 mức độ nhớ</span>
          <h1>Ôn tập &amp; Kho Thư mục</h1>
          <p class="lead">Nơi gom toàn bộ từ &amp; câu từ <b>Hành trình</b>, các <b>Thư mục tự tạo từ Luyện nghe</b> và <b>Thư mục chủ đề thực tế</b>.</p>
        </div>
      </div>
      ${dueHeroHTML}
      ${boxes5HTML}
      ${userFoldersHTML}
      ${presetTopicsHTML}`);
  }

  /* Chi tiết Thư mục của người dùng (#/folder/:id) — hỗ trợ cả Từ vựng & Câu + nút Bắt đầu học */
  function viewUserFolderDetail(id) {
    registerAllMasteryItems();
    const f = S.folders && S.folders[id];
    if (!f) return viewNotFound();
    const items = (f.words || []).map(hz => W(hz) || (S.wordBank && S.wordBank[hz] && { hz, ...S.wordBank[hz] })).filter(Boolean).map(normalizeEntry);
    const unlearned = items.filter(it => !isMasteredItem(it.hz));
    const learned = items.filter(it => isMasteredItem(it.hz));

    render(`<a href="#/review" class="muted" style="text-decoration:none">← Về Ôn tập &amp; Kho Thư mục</a>
      <div class="lesson-hero mt">
        <div>
          <span class="eyebrow">Thư mục của bạn · ${items.length} mục (${unlearned.length} chưa học · ${learned.length} đã thuộc)</span>
          <h1>📁 ${esc(f.name)}</h1>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            ${unlearned.length ? `<a class="btn" href="#/hoc-thu-muc/${esc(id)}">▶ Bắt đầu học (${unlearned.length} mục chưa học · Thang 5 bước)</a>` : ''}
            ${items.length ? `<a class="btn ${unlearned.length ? 'ghost' : ''}" href="#/hoc-thu-muc/${esc(id)}/all">🔄 Luyện toàn bộ thư mục (5 bước)</a>` : ''}
          </div>
        </div>
        <div class="row" style="align-items:flex-start;gap:8px">
          <button class="btn ghost small" data-action="folder-rename" data-f="${esc(id)}">Đổi tên</button>
          <button class="btn ghost small" style="color:var(--bad);border-color:var(--bad)" data-action="folder-del" data-f="${esc(id)}">Xóa thư mục</button>
        </div>
      </div>

      <div class="grid g2 mt-lg" style="align-items:start">
        <div class="card">
          <h3>Tìm từ trong Từ điển để thêm</h3>
          <input class="tool-input mt" id="fAdd" placeholder="Gõ chữ Hán, Pinyin, Hán Việt hoặc nghĩa tiếng Việt…" autocomplete="off">
          <div id="fAddRes" class="word-list mt"></div>
        </div>
        <form class="card" data-ms-form="folder-add-custom" data-f="${esc(id)}">
          <h3>Thêm nhanh 1 Từ hoặc Câu giao tiếp mới</h3>
          <input class="tool-input hz mt" name="hz" placeholder="Chữ Hán hoặc cả câu (vd: 谢谢老板！)" required>
          <input class="tool-input mt" name="py" placeholder="Pinyin (vd: Xièxie lǎobǎn!)" required>
          <input class="tool-input mt" name="vi" placeholder="Nghĩa tiếng Việt (vd: Cảm ơn ông chủ!)" required>
          <div class="row mt"><button class="btn small" type="submit">＋ Lưu vào thư mục (Chưa học)</button></div>
        </form>
      </div>

      <div class="section">
        <div class="word-list">
          ${items.length ? items.map(it => {
            const lv = memLevel5Of(it.hz);
            return `<div class="word-row" style="align-items:center">
              <span class="hz" style="font-size:${it.kind === 'sent' ? '1.15rem' : '1.45rem'}">${esc(it.hz)}</span>
              <span>${pyHTML(it.py)}${it.hv ? `<br><small class="hv">HV: ${esc(it.hv)}</small>` : ''}</span>
              <span class="vi">${esc(it.vi)} <small class="chip">${it.kind === 'sent' ? 'Câu' : 'Từ'}</small></span>
              <span class="acts" style="display:flex;align-items:center;gap:6px">
                <span class="ms-status-tag ${lv >= 1 ? 'mastered' : 'unlearned'}">${lv >= 1 ? `Đã thuộc · Mức ${lv} (${MEM5_LABELS[lv]})` : 'Chưa học'}</span>
                ${speakBtn(it.hz)}
                <button class="icon-btn" data-action="folder-rm" data-f="${esc(id)}" data-hz="${esc(it.hz)}" title="Bỏ khỏi thư mục">✕</button>
              </span>
            </div>`;
          }).join('') : '<div class="empty"><span class="hz">空</span>Thư mục này chưa có từ hoặc câu nào.</div>'}
        </div>
      </div>`);

    const inp = $('#fAdd'), out = $('#fAddRes');
    if (inp && out && typeof dictSearch === 'function') {
      let tm;
      inp.addEventListener('input', () => {
        clearTimeout(tm);
        tm = setTimeout(async () => {
          const res = (await dictSearch(inp.value)).slice(0, 8);
          out.innerHTML = res.map(r => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">
            <span class="hz" style="font-size:1.25rem">${esc(r.hz)}</span>${pyHTML(r.py)}
            <span class="muted" style="flex:1">${esc(r.vi)}</span>
            <button class="btn small" type="button" data-action="fadd" data-f="${esc(id)}" data-hz="${esc(r.hz)}">＋ Thêm</button>
          </div>`).join('') || (inp.value.trim() ? '<p class="muted">Không tìm thấy.</p>' : '');
        }, 200);
      });
    }
  }

  function startUserFolderMastery(id, mode) {
    registerAllMasteryItems();
    const f = S.folders && S.folders[id];
    if (!f) { location.hash = '#/review'; return; }
    const all = (f.words || []).map(hz => W(hz) || (S.wordBank && S.wordBank[hz] && { hz, ...S.wordBank[hz] })).filter(Boolean).map(normalizeEntry);
    const unlearned = all.filter(it => !isMasteredItem(it.hz));
    const target = (mode === 'all' || !unlearned.length) ? all : unlearned;
    startMasterySession({
      title: `📁 ${f.name}`,
      backHref: `#/folder/${id}`,
      backLabel: `Về thư mục ${f.name}`,
      items: target,
    });
  }

  /* Chi tiết & Học Thư mục Chủ đề có sẵn (#/topic-folder/:id & #/hoc-chu-de/:id) */
  function viewPresetTopicFolder(id) {
    registerAllMasteryItems();
    const list = (window.HF_MASTERY_DATA && window.HF_MASTERY_DATA.PRESET_TOPIC_FOLDERS) || [];
    const tf = list.find(x => x.id === id);
    if (!tf) return viewNotFound();
    const unlearned = tf.items.filter(it => !isMasteredItem(it.hz));
    render(`<a href="#/review" class="muted" style="text-decoration:none">← Về Ôn tập &amp; Kho Thư mục</a>
      <div class="lesson-hero mt">
        <div>
          <span class="eyebrow">${esc(tf.tag)}</span>
          <h1>${tf.icon} ${esc(tf.name)}</h1>
          <p class="muted" style="margin:4px 0 12px">${esc(tf.desc)}</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <a class="btn" href="#/hoc-chu-de/${esc(tf.id)}">▶ ${unlearned.length ? `Bắt đầu học (${unlearned.length} mục chưa học · Thang 5 bước)` : 'Luyện lại toàn bộ (Thang 5 bước)'}</a>
            ${unlearned.length && unlearned.length < tf.items.length ? `<a class="btn ghost" href="#/hoc-chu-de/${esc(tf.id)}/all">🔄 Học lại cả ${tf.items.length} mục</a>` : ''}
          </div>
        </div>
      </div>
      <div class="section">
        <div class="word-list">
          ${tf.items.map(it => {
            const lv = memLevel5Of(it.hz);
            return `<div class="word-row" style="align-items:center">
              <span class="hz" style="font-size:${it.kind === 'sent' ? '1.15rem' : '1.45rem'}">${esc(it.hz)}</span>
              <span>${pyHTML(it.py)}<br><small class="hv">Hán Việt: <b>${esc(it.hv)}</b></small></span>
              <span class="vi">${esc(it.vi)} <small class="chip">${it.kind === 'sent' ? 'Câu giao tiếp' : 'Từ vựng'}</small></span>
              <span class="acts" style="display:flex;align-items:center;gap:6px">
                <span class="ms-status-tag ${lv >= 1 ? 'mastered' : 'unlearned'}">${lv >= 1 ? `Đã thuộc · Mức ${lv} (${MEM5_LABELS[lv]})` : 'Chưa học'}</span>
                ${speakBtn(it.hz)}
                <button class="icon-btn" data-action="ms-save-folder" data-hz="${esc(it.hz)}" title="Sao chép vào thư mục riêng">＋</button>
              </span>
            </div>`;
          }).join('')}
        </div>
      </div>`);
  }

  function startPresetTopicMastery(id, mode) {
    registerAllMasteryItems();
    const list = (window.HF_MASTERY_DATA && window.HF_MASTERY_DATA.PRESET_TOPIC_FOLDERS) || [];
    const tf = list.find(x => x.id === id);
    if (!tf) { location.hash = '#/review'; return; }
    const unlearned = tf.items.filter(it => !isMasteredItem(it.hz));
    const target = (mode === 'all' || !unlearned.length) ? tf.items : unlearned;
    startMasterySession({
      title: `${tf.icon} ${tf.name}`,
      backHref: `#/topic-folder/${tf.id}`,
      backLabel: tf.name,
      items: target,
    });
  }

  /* =========================================================
     PHIÊN ÔN TẬP CHỦ ĐỘNG THEO 5 MỨC ĐỘ NHỚ (#/review/run)
     (Điền lại Chữ Hán + Pinyin không gợi ý -> đúng +1 mức tối đa 12 ngày, sai -1 mức)
     ========================================================= */
  function startReview5Session(practiceMode = false) {
    const due = dueMasteredEntries();
    const pool = (!practiceMode && due.length) ? due : shuffle(allMasteredEntries()).slice(0, 15);
    if (!pool.length) {
      toast('Chưa có mục Đã thuộc nào để ôn — hãy Bắt đầu học 1 bài trước nhé!');
      location.hash = '#/review';
      return;
    }
    VIEW = 'review5-play';
    RV5 = {
      practice: practiceMode || !due.length,
      queue: shuffle(pool).map(item => ({ item, firstTry: true })),
      idx: 0,
      totalFirst: pool.length,
      upgraded: 0,
      dropped: 0,
      pyTyped: '',
      hzTyped: '',
      activeInput: 'py',
      vkbdOpen: !!(S.settings && S.settings.webKbdOpen),
      answered: null,
      turnSeq: 1,
    };
    drawReview5();
  }

  function drawReview5() {
    if (!RV5 || VIEW !== 'review5-play') return;
    if (RV5.idx >= RV5.queue.length) {
      const done = RV5;
      RV5 = null;
      study(12);
      render(`<div class="ms-wrap">
        <div class="card result" style="text-align:center;padding:28px 20px">
          <div style="font-size:2.6rem">🧠</div>
          <h1>Hoàn thành phiên Ôn tập!</h1>
          <p class="muted">${done.practice ? `Đã luyện sớm ${done.totalFirst} mục.` : `Đã tăng mức nhớ cho <b>${done.upgraded}</b> mục và nhắc ôn sớm <b>${done.dropped}</b> mục chưa vững (chu kỳ tối đa 12 ngày).`}</p>
          <div class="row mt-lg" style="justify-content:center;gap:10px">
            <a class="btn" href="#/review">← Về trang Ôn tập</a>
            <a class="btn ghost" href="#/practice">🎧 Sang Luyện nghe</a>
          </div>
        </div>
      </div>`);
      return;
    }

    const q = RV5.queue[RV5.idx];
    const item = q.item;
    const curLv = memLevel5Of(item.hz) || 1;
    const isAnswered = !!RV5.answered;
    // Mượn bộ tạo ứng viên chữ Hán cho bàn phím web
    const prevMS = MS;
    MS = { pyTyped: RV5.pyTyped, vkbdOpen: RV5.vkbdOpen, turnSeq: RV5.turnSeq };
    const kbdHTML = renderWebKeyboardHTML(item, isAnswered);
    MS = prevMS;

    const pctDone = Math.round(RV5.idx / Math.max(1, RV5.queue.length) * 100);
    render(`<div class="ms-wrap">
      <div class="ms-top">
        <a class="ms-close" href="#/review" aria-label="Thoát">✕</a>
        <div class="ms-top-info">
          <div class="ms-top-title">
            <span>Ôn tập 5 mức độ nhớ${RV5.practice ? ' (Ôn tự chọn)' : ''}</span>
            <span>${RV5.idx + 1} / ${RV5.queue.length}</span>
          </div>
          <div class="meter"><i style="width:${pctDone}%"></i></div>
        </div>
      </div>
      <div class="ms-card">
        <div class="ms-kind-row">
          <span class="ms-badge ${item.kind === 'sent' ? 'sent' : ''}">${item.kind === 'sent' ? '💬 Câu đã thuộc' : '🔤 Từ đã thuộc'} · Đang ở Mức ${curLv}/5 (${MEM5_LABELS[curLv]})</span>
          <button type="button" class="ms-tool-btn ${RV5.vkbdOpen ? 'on' : ''}" data-rv5="toggle-vkbd" ${isAnswered ? 'disabled' : ''}>⌨️ Bàn phím web: ${RV5.vkbdOpen ? 'Đang BẬT' : 'Tắt'}</button>
        </div>
        <div class="ms-prompt-box">
          <div class="ms-prompt-lbl">Nhìn nghĩa tiếng Việt → Điền lại Pinyin &amp; Chữ Hán để tăng mức nhớ (tối đa 12 ngày)</div>
          <div class="ms-prompt-vi">“${esc(item.vi)}”</div>
        </div>
        <form data-ms-form="rv5-submit">
          <div class="ms-dual-inputs">
            <div class="ms-field">
              <label for="msPyIn"><span>1. Điền Pinyin</span><small>có dấu hoặc số 1–4</small></label>
              <input id="msPyIn" class="ms-input ${RV5.activeInput === 'py' ? 'active-focus' : ''}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ Pinyin…" value="${esc(RV5.pyTyped)}" ${isAnswered ? 'disabled' : ''}>
            </div>
            <div class="ms-field">
              <label for="msHzIn"><span>2. Điền Chữ Hán</span><small>${hanStr(item.hz).length} chữ</small></label>
              <input id="msHzIn" class="ms-input hz-in ${RV5.activeInput === 'hz' ? 'active-focus' : ''}" autocomplete="off" spellcheck="false" placeholder="Chọn chữ Hán bên dưới hoặc gõ…" value="${esc(RV5.hzTyped)}" ${isAnswered ? 'disabled' : ''}>
            </div>
          </div>
          ${kbdHTML}
          ${!isAnswered ? `<div class="row mt" style="justify-content:flex-end"><button type="submit" class="btn">Kiểm tra (Enter)</button></div>` : ''}
        </form>
        ${isAnswered ? `<div class="ms-fb ${RV5.answered.ok ? 'ok' : 'bad'}">
          <div style="flex:1;min-width:220px">
            <b>${RV5.answered.msg}</b>
            <div style="margin-top:4px"><span class="hz" style="font-size:1.35rem">${esc(item.hz)}</span> · ${pyHTML(item.py)}${item.hv ? ` · <span class="hv">HV: ${esc(item.hv)}</span>` : ''} ${speakBtn(item.hz)}</div>
            <div class="muted" style="font-size:.88rem">${esc(item.vi)}</div>
          </div>
          <button type="button" class="btn" id="msNextBtn" data-rv5="next">Tiếp theo →</button>
        </div>` : ''}
      </div>
    </div>`);

    if (!isAnswered) {
      const el = RV5.activeInput === 'hz' ? $('#msHzIn') : $('#msPyIn');
      if (el && !RV5.vkbdOpen) el.focus();
    } else {
      const nb = $('#msNextBtn');
      if (nb) nb.focus();
    }
  }

  function submitReview5() {
    if (!RV5 || RV5.answered) return;
    const pyEl = $('#msPyIn'), hzEl = $('#msHzIn');
    if (pyEl) RV5.pyTyped = pyEl.value;
    if (hzEl) RV5.hzTyped = hzEl.value;
    const q = RV5.queue[RV5.idx];
    const res = checkDualInput(RV5.pyTyped, RV5.hzTyped, q.item);
    S.totalAttempts = (S.totalAttempts || 0) + 1;
    if (res.ok) S.totalCorrect = (S.totalCorrect || 0) + 1;

    if (q.firstTry && !RV5.practice) {
      const nextLv = gradeReview5(q.item.hz, res.ok);
      if (res.ok) RV5.upgraded++; else RV5.dropped++;
      RV5.answered = {
        ok: res.ok,
        msg: res.ok
          ? `✓ Nhớ chuẩn! Lên Mức nhớ ${nextLv}/5 (hẹn ôn sau ${MEM5_LABELS[nextLv]})`
          : `✗ Chưa chính xác — Hạ về Mức nhớ ${nextLv}/5 (ôn sau ${MEM5_LABELS[nextLv]}) & hỏi lại cuối phiên`,
      };
    } else {
      RV5.answered = {
        ok: res.ok,
        msg: res.ok ? '✓ Chính xác!' : '✗ Chưa khớp — sẽ nhắc lại ở cuối phiên',
      };
    }
    if (!res.ok) {
      RV5.queue.push({ item: q.item, firstTry: false });
    }
    speak(q.item.hz);
    drawReview5();
  }

  /* =========================================================
     SỰ KIỆN BÀN PHÍM WEB, CHỌN CHỮ & ĐĂNG KÝ ROUTE
     ========================================================= */
  function syncDualInputsFromDOM() {
    const pyEl = $('#msPyIn'), hzEl = $('#msHzIn');
    const ctx = VIEW === 'review5-play' ? RV5 : MS;
    if (!ctx) return;
    if (pyEl) ctx.pyTyped = pyEl.value;
    if (hzEl) ctx.hzTyped = hzEl.value;
  }

  function redrawCurrentDual() {
    if (VIEW === 'review5-play') drawReview5();
    else if (VIEW === 'mastery-play') drawMastery();
  }

  document.addEventListener('focusin', e => {
    const ctx = VIEW === 'review5-play' ? RV5 : MS;
    if (!ctx) return;
    if (e.target && e.target.id === 'msPyIn') ctx.activeInput = 'py';
    else if (e.target && e.target.id === 'msHzIn') ctx.activeInput = 'hz';
  });

  document.addEventListener('input', e => {
    const ctx = VIEW === 'review5-play' ? RV5 : MS;
    if (!ctx) return;
    if (e.target && e.target.id === 'msPyIn') {
      ctx.pyTyped = e.target.value;
      // Cập nhật trực tiếp dải ứng viên chữ Hán từ Pinyin mà không làm mất focus ô đang gõ
      const strip = $('.ms-ime-strip');
      const item = VIEW === 'review5-play' ? RV5.queue[RV5.idx].item : MS.slots[MS.curSlotIdx].item;
      if (strip && item) {
        const prevMS = MS;
        if (VIEW === 'review5-play') MS = { pyTyped: RV5.pyTyped, vkbdOpen: RV5.vkbdOpen, turnSeq: RV5.turnSeq };
        const cands = buildHanziCandidates(ctx.pyTyped, item);
        if (VIEW === 'review5-play') MS = prevMS;
        strip.innerHTML = `<div class="ms-ime-head">
          <span>🔤 <b>Chọn chữ Hán từ Pinyin:</b> ${cands.length ? 'chạm chữ đúng để điền vào ô Chữ Hán' : 'gõ Pinyin ở ô trái (vd: ni3 hao3) để hiện chữ Hán tương ứng'}</span>
          <button type="button" class="btn small ghost" style="padding:2px 8px;font-size:.74rem" data-ms="hz-back">⌫ Xóa 1 chữ Hán</button>
        </div>
        ${cands.length ? `<div class="ms-ime-cands">${cands.map(c => `<button type="button" class="ms-cand-btn hz" data-ms="pick-cand" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}`;
      }
    } else if (e.target && e.target.id === 'msHzIn') {
      ctx.hzTyped = e.target.value;
    }
  });

  document.addEventListener('click', e => {
    const msBtn = e.target.closest('[data-ms]');
    if (msBtn) {
      e.preventDefault();
      const act = msBtn.dataset.ms;
      const ctx = VIEW === 'review5-play' ? RV5 : MS;
      syncDualInputsFromDOM();

      if (act === 'toggle-journey-sent') {
        S.settings = S.settings || {};
        S.settings.journeyWordsOnly = !S.settings.journeyWordsOnly;
        save();
        if (location.hash === '#/cau-giao-tiep') viewJourneySentencesHub();
        else router();
        return;
      }
      if (!ctx) return;
      if (act === 'toggle-vkbd') {
        ctx.vkbdOpen = !ctx.vkbdOpen;
        S.settings = S.settings || {};
        S.settings.webKbdOpen = ctx.vkbdOpen;
        save();
        return redrawCurrentDual();
      }
      if (act === 'pick-cand') {
        ctx.hzTyped = (ctx.hzTyped || '') + (msBtn.dataset.c || '');
        const hzEl = $('#msHzIn');
        if (hzEl) hzEl.value = ctx.hzTyped;
        return;
      }
      if (act === 'hz-back') {
        const arr = [...(ctx.hzTyped || '')];
        arr.pop();
        ctx.hzTyped = arr.join('');
        const hzEl = $('#msHzIn');
        if (hzEl) hzEl.value = ctx.hzTyped;
        return;
      }
      if (act === 'vk-key') {
        ctx.pyTyped = (ctx.pyTyped || '') + (msBtn.dataset.k || '');
        return redrawCurrentDual();
      }
      if (act === 'vk-space') {
        ctx.pyTyped = (ctx.pyTyped || '') + ' ';
        return redrawCurrentDual();
      }
      if (act === 'vk-back') {
        ctx.pyTyped = String(ctx.pyTyped || '').slice(0, -1);
        return redrawCurrentDual();
      }
      if (act === 'vk-tone') {
        const t = +msBtn.dataset.t || 5;
        const m = String(ctx.pyTyped || '').match(/([a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)$/i);
        if (m) {
          const base = stripTone(m[1].toLowerCase().replace(/v/g, 'ü'));
          const marked = t === 5 ? base : markSyl(base, t);
          ctx.pyTyped = ctx.pyTyped.slice(0, ctx.pyTyped.length - m[1].length) + marked + ' ';
        } else {
          ctx.pyTyped = (ctx.pyTyped || '') + String(t);
        }
        return redrawCurrentDual();
      }

      if (!MS) return;
      if (act === 'toggle-guide') {
        MS.guideOpen = !MS.guideOpen;
        return drawMastery();
      }
      if (act === 'guide-char') {
        MS.guideCharIdx = +msBtn.dataset.i || 0;
        return drawMastery();
      }
      if (act === 'guide-anim') {
        MS.guideTraceMode = false;
        return drawMastery();
      }
      if (act === 'guide-trace') {
        MS.guideTraceMode = true;
        return drawMastery();
      }
      if (act === 'listen-vi-hint') {
        MS.showListenViHint = true;
        return drawMastery();
      }
      if (act === 'pick-mcq') {
        return pickMcqStep(+msBtn.dataset.i);
      }
      if (act === 'next-turn') {
        return advanceNextTurn();
      }
      if (act === 'end-init-summary') {
        MS.initSummaryOpen = false;
        const nextIdx = pickNextRandomSlot();
        if (nextIdx < 0) return initMasteryBatch(MS.bIdx + 1);
        MS.curSlotIdx = nextIdx;
        MS.pyTyped = '';
        MS.hzTyped = '';
        MS.turnSeq++;
        return drawMastery();
      }
    }

    const rvBtn = e.target.closest('[data-rv5]');
    if (rvBtn && RV5) {
      e.preventDefault();
      syncDualInputsFromDOM();
      if (rvBtn.dataset.rv5 === 'toggle-vkbd') {
        RV5.vkbdOpen = !RV5.vkbdOpen;
        S.settings.webKbdOpen = RV5.vkbdOpen;
        save();
        drawReview5();
      } else if (rvBtn.dataset.rv5 === 'next') {
        RV5.idx++;
        RV5.pyTyped = '';
        RV5.hzTyped = '';
        RV5.answered = null;
        RV5.turnSeq++;
        drawReview5();
      }
    }
  });

  document.addEventListener('submit', e => {
    const mf = e.target && e.target.dataset && e.target.dataset.msForm;
    if (!mf) return;
    e.preventDefault();
    if (mf === 'submit-dual') return submitDualStep();
    if (mf === 'rv5-submit') return submitReview5();
    if (mf === 'folder-create-add') {
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const fid = newFolder(name);
      const pending = window._hfPendingFolderItem;
      if (pending) {
        addItemToUserFolder(fid, pending);
        openSaveToFolderModal(pending);
        toast(`Đã tạo thư mục “${name}” và lưu ở trạng thái Chưa học`);
      }
      return;
    }
    if (mf === 'folder-add-custom') {
      const fid = e.target.dataset.f;
      const fd = new FormData(e.target);
      const hz = String(fd.get('hz') || '').trim();
      const py = String(fd.get('py') || '').trim();
      const vi = String(fd.get('vi') || '').trim();
      if (!hz || !hanStr(hz)) return toast('Hãy nhập ít nhất 1 chữ Hán');
      addItemToUserFolder(fid, { hz, py, vi });
      toast('Đã thêm vào thư mục (trạng thái Chưa học)');
      viewUserFolderDetail(fid);
    }
  });

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (VIEW === 'mastery-play' && MS) {
      if (MS.initSummaryOpen && e.key === 'Enter') {
        e.preventDefault();
        const b = $('#msContBtn');
        if (b) b.click();
        return;
      }
      if (MS.answered && e.key === 'Enter') {
        e.preventDefault();
        advanceNextTurn();
        return;
      }
      const slot = MS.slots[MS.curSlotIdx];
      if (slot && (slot.step === 3 || slot.step === 4) && !MS.answered && /^[1-4]$/.test(e.key)) {
        if (!/INPUT|TEXTAREA/.test(e.target.tagName)) {
          e.preventDefault();
          pickMcqStep(+e.key - 1);
        }
      }
    } else if (VIEW === 'review5-play' && RV5 && RV5.answered && e.key === 'Enter') {
      e.preventDefault();
      RV5.idx++;
      RV5.pyTyped = '';
      RV5.hzTyped = '';
      RV5.answered = null;
      RV5.turnSeq++;
      drawReview5();
    }
  });

  /* Ghi đè ACTIONS & Routes để nối mượt 3 tab */
  Object.assign(ACTIONS, {
    'ms-save-folder': el => {
      const hz = el.dataset.hz || '';
      openSaveToFolderModal({
        hz,
        py: el.dataset.py || '',
        vi: el.dataset.vi || '',
        kind: el.dataset.kind || '',
      });
    },
    'add-folder': el => {
      openSaveToFolderModal({ hz: el.dataset.hz || '' });
    },
    'ms-fp-toggle': el => {
      const fid = el.dataset.f;
      const f = S.folders && S.folders[fid];
      const pending = window._hfPendingFolderItem;
      if (!f || !pending) return;
      if (f.words.includes(pending.hz)) {
        f.words = f.words.filter(x => x !== pending.hz);
        save();
        toast(`Đã gỡ khỏi “${f.name}”`);
      } else {
        addItemToUserFolder(fid, pending);
        toast(`Đã lưu vào “${f.name}” (Chưa học — bấm Bắt đầu học trong thư mục để học)`);
      }
      openSaveToFolderModal(pending);
    },
  });

  /* Ghi đè viewReview, viewFolders, viewFolder & các route học 5 bước */
  viewReview = viewUnifiedReviewHub;
  if (typeof viewFolders === 'function') viewFolders = viewUnifiedReviewHub;
  if (typeof viewFolder === 'function') viewFolder = viewUserFolderDetail;

  routes.unshift(
    [/^hoc\/(\d+)-(\d+)$/, m => startJourneyStageMastery(+m[1], +m[2])],
    [/^cau-giao-tiep\/?$/, () => viewJourneySentencesHub()],
    [/^hoc-cau\/([\w-]+)$/, m => startJourneySentencePack(m[1])],
    [/^review\/?$/, () => viewUnifiedReviewHub()],
    [/^review\/run(?:\/(practice))?$/, m => startReview5Session(m[1] === 'practice')],
    [/^folders\/?$/, () => viewUnifiedReviewHub()],
    [/^folder\/([\w-]+)$/, m => viewUserFolderDetail(m[1])],
    [/^hoc-thu-muc\/([\w-]+)(?:\/(all))?$/, m => startUserFolderMastery(m[1], m[2] || '')],
    [/^topic-folder\/([\w-]+)$/, m => viewPresetTopicFolder(m[1])],
    [/^hoc-chu-de\/([\w-]+)(?:\/(all))?$/, m => startPresetTopicMastery(m[1], m[2] || '')],
  );

  const _prevNavKey = navKey;
  navKey = function (h) {
    if (/^(cau-giao-tiep|hoc-cau|hoc\/)/.test(h)) return 'home';
    if (/^(review|folders?|folder\/|hoc-thu-muc\/|topic-folder\/|hoc-chu-de\/)/.test(h)) return 'review';
    return _prevNavKey(h);
  };

  window.HF_MASTERY = {
    MEM5_DAYS,
    MEM5_NAMES,
    MEM5_LABELS,
    memLevel5Of,
    isMasteredItem,
    graduateToMastered,
    gradeReview5,
    startMasterySession,
    openSaveToFolderModal,
    addItemToUserFolder,
    registerAllMasteryItems,
  };
})();
