/* =========================================================
   HánFlash — Hành trình dạng Saga map + Chặng Nhập môn + trang "Thêm"
   Bản đồ: Chặng 0 Nhập môn (Pinyin, thanh điệu, biến điệu, nét cơ bản) → 3 cấp thân chung I, II, III (= HSK 1, 2, 3)
           → cổng Sơn Môn → 6 cảnh giới Tu Tiên.
   Dữ liệu: data/saga.json (dựng bằng tools/build_saga.cjs) — hai lộ trình HSK 3.0 và HSK 2.0.
   Mỗi màn từ vựng có 4 bước: N.1 Từ vựng · N.2 Tập viết nét · N.3 Nghe chép & dịch · N.4 Đặt câu (journey-play.js).
   Tiến độ: S.saga = { std:'hsk3'|'hsk2', intro:{ m:0..4, done:{} }, pos:{ hsk3:{m,sub,b} }, mem:{ hz:{ l:1..6, d:ms } }, sect }
   Trí nhớ 6 cấp: 1 Mới học (20 phút) · 2 Biết (10 giờ) · 3 Gần thuộc (1 ngày) · 4 Đã thuộc (3 ngày)
     · 5 Nhớ dai (7 ngày) · 6 Không quên (21 ngày). Sao của màn = cấp nhớ thấp nhất trong màn (tối đa 6).
   ========================================================= */
(function () {
  const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
  const IV = [0, 20 * MIN, 10 * HOUR, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  const MEM_NAMES = ['Chưa học', 'Mới học', 'Biết', 'Gần thuộc', 'Đã thuộc', 'Nhớ dai', 'Không quên'];
  const SUB_NAMES = ['Từ vựng', 'Tập viết nét', 'Nghe chép & dịch', 'Đặt câu'];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const BLOCK_AT = 4;
  const PREVIEW = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const STDS = { hsk3: 'HSK 3.0', hsk2: 'HSK 2.0' };

  /* Chặng 0 · Nhập môn Pinyin, Thanh điệu & Nét chữ (4 màn thực hành cho người mới bắt đầu) */
  const INTRO_MANS = [
    {
      no: 1, code: 'N1', title: '4 thanh điệu & nguyên âm ü',
      sub: 'Nghe 4 thanh cao–lên–trầm–rơi · quy tắc ü (gõ bằng phím v)',
      preview: 'ā á ǎ à · nǚ lǜ',
      cards: [
        { badge: 'Thanh 1 · ā', hz: '妈', py: 'mā', vi: 'mẹ · cao và ngang đều, giữ hơi phẳng như nốt nhạc kéo dài', ex: [['妈', 'mā', 'mẹ'], ['一', 'yī', 'một'], ['高', 'gāo', 'cao']] },
        { badge: 'Thanh 2 · á', hz: '麻', py: 'má', vi: 'vừng/tê · đi từ vừa lên cao dứt khoát (gần dấu sắc “má?”)', ex: [['麻', 'má', 'tê, gai'], ['人', 'rén', 'người'], ['来', 'lái', 'đến']] },
        { badge: 'Thanh 3 · ǎ', hz: '马', py: 'mǎ', vi: 'con ngựa · hạ giọng xuống thấp rồi hơi nhấc lên (đừng lên cao như dấu hỏi)', ex: [['马', 'mǎ', 'ngựa'], ['你', 'nǐ', 'bạn'], ['好', 'hǎo', 'tốt']] },
        { badge: 'Thanh 4 · à', hz: '骂', py: 'mà', vi: 'mắng · rơi mạnh và nhanh từ cao xuống thấp (dứt khoát hơn dấu huyền)', ex: [['骂', 'mà', 'mắng'], ['是', 'shì', 'là'], ['去', 'qù', 'đi']] },
        { badge: 'Nguyên âm ü (= phím v)', hz: '女', py: 'nǚ', vi: 'Tròn môi như “u” nhưng phát âm “i” (gần “uy”). Khi gõ bàn phím dùng chữ v: nv3 → nǚ, lv4 → lǜ.', ex: [['女', 'nǚ', 'nữ (≠ 努 nǔ)'], ['绿', 'lǜ', 'xanh lá (≠ 路 lù)'], ['旅', 'lǚ', 'du lịch (≠ 鲁 lǔ)']] },
      ],
      mcqs: [
        { prompt: 'Nghe âm và chọn đúng thanh của “mā” (妈 · mẹ)', speak: '妈', hz: '妈', opts: ['mā (thanh 1 · cao ngang)', 'má (thanh 2 · đi lên)', 'mǎ (thanh 3 · trầm xuống)'], ans: 0 },
        { prompt: 'Nghe âm và chọn đúng thanh của “mǎ” (马 · ngựa)', speak: '马', hz: '马', opts: ['mā (thanh 1)', 'mǎ (thanh 3 · trầm thấp)', 'mà (thanh 4 · rơi mạnh)'], ans: 1 },
        { prompt: 'Nghe âm và chọn đúng thanh của “shì” (是 · là)', speak: '是', hz: '是', opts: ['shī (thanh 1)', 'shí (thanh 2)', 'shì (thanh 4 · rơi dứt khoát)'], ans: 2 },
        { prompt: 'Nghe âm và chọn đúng chữ: tròn môi “nǚ” (女 · nữ) hay “nǔ” (努)?', speak: '女', hz: '女', opts: ['女 nǚ (tròn môi ü)', '努 nǔ (âm u thường)', '你 nǐ (âm i)'], ans: 0 },
        { prompt: 'Từ “màu xanh lá” (绿) phát âm đúng là gì?', speak: '绿', hz: '绿', opts: ['lǜ (âm ü tròn môi · gõ lv4)', 'lù (giống chữ 路 · con đường)', 'lǔ (thanh 3)'], ans: 0 },
        { prompt: 'Khi gõ Pinyin trên bàn phím máy tính/điện thoại, chữ gì dùng thay cho “ü”?', speak: '女', opts: ['Chữ v (ví dụ: nv3 → nǚ, lv4 → lǜ)', 'Chữ u (nu3, lu4)', 'Chữ w'], ans: 0 },
      ],
      dicts: [
        { hz: '妈', py: 'mā', vi: 'mẹ · gõ ma1', hint: 'Gõ chữ cái không dấu + số thanh 1..4: ma1' },
        { hz: '好', py: 'hǎo', vi: 'tốt, khỏe · gõ hao3', hint: 'Thanh 3 → thêm số 3 sau âm tiết: hao3' },
        { hz: '女', py: 'nǚ', vi: 'nữ · dùng phím v thay cho ü: gõ nv3', hint: 'Nhớ: ü gõ bằng phím v → nv3' },
        { hz: '绿', py: 'lǜ', vi: 'xanh lá · gõ lv4', hint: 'ü + thanh 4 → gõ lv4' },
      ],
    },
    {
      no: 2, code: 'N2', title: 'Bật hơi (b/p, d/t, g/k) & nhóm j q x',
      sub: 'Phân biệt bật hơi và quy tắc j, q, x đi với ü bỏ dấu hai chấm',
      preview: 'b/p · d/t · j q x',
      cards: [
        { badge: 'b vs p · d vs t', hz: '爸', py: 'bà', vi: 'b đọc như “p” KHÔNG bật hơi (爸 bà = bố); p bật luồng hơi mạnh ra miệng (怕 pà = sợ). Tương tự: d = “t” (大 dà), còn t = “th” bật hơi (他 tā).', ex: [['爸', 'bà', 'bố (không bật hơi)'], ['怕', 'pà', 'sợ (bật hơi mạnh)'], ['大', 'dà', 'to (như t)'], ['他', 'tā', 'anh ấy (như th)']] },
        { badge: 'g · k · h', hz: '哥', py: 'gē', vi: 'g đọc như “c/k” không bật hơi (哥 gē = anh); k đọc như “kh” bật hơi mạnh (看 kàn); h ở giữa “h” và “kh” (好 hǎo).', ex: [['哥', 'gē', 'anh trai'], ['看', 'kàn', 'nhìn, đọc'], ['喝', 'hē', 'uống']] },
        { badge: 'j · q · x (mặt lưỡi)', hz: '去', py: 'qù', vi: 'j = “ch” nhẹ không bật hơi (家 jiā); q = “ch” BẬT HƠI mạnh (七 qī); x = “x” mặt lưỡi (西 xī). Đặc biệt: sau j, q, x, y chữ u LUÔN đọc là ü (去 qù = q + ü)!', ex: [['家', 'jiā', 'nhà'], ['七', 'qī', 'số 7 (bật hơi)'], ['谢谢', 'xiè xie', 'cảm ơn'], ['去', 'qù', 'đi (đọc tròn môi qü)']] },
      ],
      mcqs: [
        { prompt: 'Chữ “他 tā” (anh ấy) có phụ âm đầu t đọc gần âm nào trong tiếng Việt?', speak: '他', hz: '他', opts: ['Như “th” có bật hơi (“tha”)', 'Như “t” không bật hơi', 'Như “đ”'], ans: 0 },
        { prompt: 'Nghe và phân biệt: máy đang đọc “爸 bà” (không bật hơi) hay “怕 pà” (bật hơi)?', speak: '怕', hz: '怕', opts: ['怕 pà (bật hơi mạnh)', '爸 bà (không bật hơi)', '妈 mā'], ans: 0 },
        { prompt: 'Nghe và chọn đúng âm bật hơi “七 qī” (số 7) hay “鸡 jī”?', speak: '七', hz: '七', opts: ['七 qī (bật hơi)', '鸡 jī (không bật hơi)', '西 xī'], ans: 0 },
        { prompt: 'Trong chữ “去 qù” (đi), nguyên âm u thực chất được phát âm thế nào?', speak: '去', hz: '去', opts: ['Đọc tròn môi như ü (vì đứng sau j, q, x, y thì ü bỏ dấu hai chấm)', 'Đọc như u trong “tu”', 'Đọc như ơ'], ans: 0 },
        { prompt: 'Từ “谢谢 xiè xie” có âm tiết thứ hai không mang dấu thanh — đó là gì?', speak: '谢谢', hz: '谢谢', opts: ['Thanh nhẹ (đọc ngắn, nhẹ; khi gõ có thể bỏ số thanh)', 'Thanh 1', 'In thiếu dấu'], ans: 0 },
      ],
      dicts: [
        { hz: '他', py: 'tā', vi: 'anh ấy · gõ ta1', hint: 't bật hơi + thanh 1: ta1' },
        { hz: '看', py: 'kàn', vi: 'nhìn, đọc · gõ kan4', hint: 'k bật hơi + thanh 4: kan4' },
        { hz: '去', py: 'qù', vi: 'đi · sau q viết u như bình thường: qu4', hint: 'Sau j, q, x, y viết u (không viết v): qu4' },
        { hz: '谢谢', py: 'xiè xie', vi: 'cảm ơn · thanh nhẹ bỏ số hoặc gõ 5: xie4xie', hint: 'Thanh nhẹ không cần số: gõ xie4 xie' },
      ],
    },
    {
      no: 3, code: 'N3', title: 'Âm uốn lưỡi (zh ch sh r) & âm mũi (-n/-ng)',
      sub: 'Điểm người Việt dễ nhầm nhất: zh/z · ch/c · sh/s · n/l · -n/-ng',
      preview: 'zh/z · sh/s · -n/-ng',
      cards: [
        { badge: 'zh · ch · sh · r (uốn lưỡi)', hz: '是', py: 'shì', vi: 'Uốn cong đầu lưỡi lên vòm miệng: zh gần “tr” (知 zhī), ch = “tr” bật hơi (吃 chī = ăn), sh = “s” nặng (是 shì = là), r = “r” mềm (人 rén = người). Lưu ý: chữ i sau zh/ch/sh/r đọc như “ư”!', ex: [['知', 'zhī', 'biết (đọc gần trư)'], ['吃', 'chī', 'ăn (trư bật hơi)'], ['是', 'shì', 'là (sư rơi mạnh)'], ['人', 'rén', 'người']] },
        { badge: 'z · c · s (đầu lưỡi thẳng)', hz: '四', py: 'sì', vi: 'Lưỡi để THẲNG sau răng cửa: z = “dz/ch” nhẹ (字 zì = chữ), c = “ts” bật hơi mạnh (菜 cài = món ăn), s = “x” nhẹ (四 sì = số 4). Chữ i sau z/c/s cũng đọc như “ư”!', ex: [['字', 'zì', 'chữ'], ['菜', 'cài', 'rau, món ăn'], ['四', 'sì', 'số 4 (≠ 是 shì)']] },
        { badge: 'n / l & đuôi -n / -ng', hz: '名字', py: 'míng zi', vi: 'n ra hơi mũi (你 nǐ), l ra hai bên lưỡi (里 lǐ). Đuôi -n khép đầu lưỡi (山 shān = núi, 心 xīn = tim), đuôi -ng mở cuống lưỡi (伤 shāng, 星 xīng; eng đọc như “âng”, ing như “inh”, ong như “ung”).', ex: [['你', 'nǐ', 'bạn (≠ 里 lǐ)'], ['山', 'shān', 'núi (-n)'], ['中', 'zhōng', 'trung (ong đọc như ung)']] },
      ],
      mcqs: [
        { prompt: 'Nghe phân biệt: “是 shì” (uốn lưỡi) hay “四 sì” (lưỡi thẳng)?', speak: '是', hz: '是', opts: ['是 shì (uốn lưỡi · là)', '四 sì (lưỡi thẳng · số 4)'], ans: 0 },
        { prompt: 'Nghe phân biệt: “四 sì” (số 4) hay “是 shì” (là)?', speak: '四', hz: '四', opts: ['四 sì (lưỡi thẳng · số 4)', '是 shì (uốn lưỡi · là)'], ans: 0 },
        { prompt: 'Nghe phân biệt bật hơi uốn lưỡi: “吃 chī” (ăn) hay “七 qī” (số 7)?', speak: '吃', hz: '吃', opts: ['吃 chī (uốn lưỡi, i đọc như ư)', '七 qī (mặt lưỡi, i đọc là i)'], ans: 0 },
        { prompt: 'Nghe phân biệt đuôi mũi: “心 xīn” (-n) hay “星 xīng” (-ng)?', speak: '星', hz: '星', opts: ['星 xīng (đuôi -ng · ngôi sao)', '心 xīn (đuôi -n · trái tim)'], ans: 0 },
        { prompt: 'Âm tiết “zhōng” (中 · trung) có vận mẫu -ong đọc gần âm nào tiếng Việt?', speak: '中', hz: '中', opts: ['Đọc gần “ung” (trung)', 'Đọc như “ông” khép môi', 'Đọc như “ăng”'], ans: 0 },
      ],
      dicts: [
        { hz: '是', py: 'shì', vi: 'là · gõ shi4', hint: 'Uốn lưỡi sh + i + thanh 4: shi4' },
        { hz: '人', py: 'rén', vi: 'người · gõ ren2', hint: 'r + en + thanh 2: ren2' },
        { hz: '什么', py: 'shén me', vi: 'cái gì · gõ shen2me', hint: 'me là thanh nhẹ, không cần gõ số: shen2me' },
        { hz: '名字', py: 'míng zi', vi: 'tên · gõ ming2zi', hint: 'ming (thanh 2) + zi (thanh nhẹ): ming2zi' },
      ],
    },
    {
      no: 4, code: 'N4', title: 'Biến điệu (3+3, 一, 不) & Cầm bút viết nét',
      sub: 'Vì sao 你好 đọc ní hǎo · 7 quy tắc bút thuận · tự tay viết 5 chữ đầu tiên',
      preview: 'ní hǎo · 一 十 人 口 中',
      cards: [
        { badge: 'Quy tắc 1 · Hai thanh 3 (3+3 → 2+3)', hz: '你好', py: 'nǐ hǎo', vi: 'Hai thanh 3 đi liền nhau: chữ đầu tự động đọc lên thành THANH 2 để không bị nghẹn cổ! Ví dụ: 你好 viết nǐ hǎo nhưng đọc là “ní hǎo”; 很好 viết hěn hǎo nhưng đọc “hén hǎo”.', ex: [['你好', 'nǐ hǎo', 'đọc: ní hǎo'], ['很好', 'hěn hǎo', 'đọc: hén hǎo'], ['可以', 'kě yǐ', 'đọc: ké yǐ']] },
        { badge: 'Quy tắc 2 · Biến điệu của 不 và 一', hz: '不是', py: 'bù shì', vi: '• 不 (bù) đứng trước THANH 4 đổi thành thanh 2 (bú): 不是 → bú shì, 不客气 → bú kèqi.\n• 一 (yī) đứng một mình/đếm số đọc yī; trước thanh 4 đọc yí (一个 → yí ge); trước thanh 1, 2, 3 đọc yì (一起 → yìqǐ).', ex: [['不是', 'bù shì', 'đọc: bú shì'], ['不客气', 'bù kè qi', 'đọc: bú kè qi'], ['一个', 'yī gè', 'đọc: yí gè'], ['一起', 'yī qǐ', 'đọc: yì qǐ']] },
        { badge: 'Quy tắc 3 · Bút thuận chữ Hán', hz: '十', py: 'shí', vi: 'Chữ Hán viết theo thứ tự cố định giúp chữ cân đối và máy nhận dạng đúng:\n① Ngang trước, sổ sau (十) · ② Phẩy trước, mác sau (人) · ③ Trên trước, dưới sau (三) · ④ Trái trước, phải sau (你) · ⑤ Ngoài trước, trong sau, đóng cửa cuối cùng (口, 回).', ex: [['一', 'yī', '1 nét ngang: trái → phải'], ['十', 'shí', 'ngang trước, sổ sau'], ['人', 'rén', 'phẩy trước, mác sau'], ['口', 'kǒu', 'sổ trái → ngang gập → đóng đáy']] },
      ],
      mcqs: [
        { prompt: 'Khi giao tiếp thực tế, từ “你好” (nǐ hǎo) được phát âm như thế nào?', speak: '你好', hz: '你好', opts: ['ní hǎo (thanh 2 + thanh 3)', 'Giữ nguyên hai thanh 3 nặng', 'nì hào (hai thanh 4)'], ans: 0 },
        { prompt: 'Từ “不是” (không phải · bù + shì) khi nói đọc thành gì?', speak: '不是', hz: '不是', opts: ['bú shì (vì shì là thanh 4 nên bù đổi thành bú)', 'bù shì (giữ thanh 4)', 'bū shì'], ans: 0 },
        { prompt: 'Trong bài Nghe chép của HánFlash, gặp từ có biến điệu (như 不客气, 一起) bạn gõ thế nào?', speak: '不客气', opts: ['Gõ thanh gốc (bu4ke4qi) HOẶC thanh biến điệu (bu2ke4qi) đều được tính ĐÚNG!', 'Chỉ được gõ thanh gốc', 'Chỉ được gõ không dấu'], ans: 0 },
        { prompt: 'Khi viết chữ “十” (thập · số 10), nét nào viết trước?', speak: '十', hz: '十', opts: ['Nét ngang (一) viết trước, nét sổ (丨) viết sau', 'Nét sổ trước, nét ngang sau'], ans: 0 },
        { prompt: 'Khi viết chữ “人” (nhân · người), thứ tự đúng là gì?', speak: '人', hz: '人', opts: ['Nét phẩy (丿 trái) trước, nét mác (㇏ phải) sau', 'Nét mác trước, nét phẩy sau'], ans: 0 },
      ],
      writes: [
        { c: '一', py: 'yī', hv: 'nhất', vi: 'một · kéo 1 nét ngang từ trái sang phải' },
        { c: '十', py: 'shí', hv: 'thập', vi: 'mười · ngang trước, sổ thẳng từ trên xuống sau' },
        { c: '人', py: 'rén', hv: 'nhân', vi: 'người · phẩy sang trái trước, mác sang phải sau' },
        { c: '口', py: 'kǒu', hv: 'khẩu', vi: 'miệng · sổ trái → ngang gập → nét ngang đóng đáy cuối cùng' },
        { c: '中', py: 'zhōng', hv: 'trung', vi: 'ở giữa · viết khung 口 trước, sổ dài xuyên giữa sau cùng' },
      ],
    },
  ];

  let DATA = null, loading = null;
  const TR = {};

  function prepare(d) {
    const words = d.words.map(([hz, py, hv, vs, vi, si, tip]) => {
      const s = si >= 0 && d.sents[si];
      return { hz, py, hv, vs, vi: vi || vs, tip: tip || '', s: s ? { zh: s[0], py: s[1], vi: s[2], tiles: s[3].split('|'), en: s[4] || '' } : null };
    });
    const bctLv = d.sects && d.sects.bct && d.sects.bct.levels && d.sects.bct.levels[0];
    for (const [key, t] of Object.entries(d.tracks)) {
      const coreRaw = t.levels.slice(0, 3);
      const coreCount = coreRaw.reduce((sum, lv) => sum + lv.man.length, 0);
      const variants = [['hsk', t.levels], ['bct', bctLv ? [...coreRaw, bctLv] : t.levels]];
      for (const [sk, rawLevels] of variants) {
        const flat = [];
        const levels = rawLevels.map((lv, li) => {
          const isBct = !!lv.topics || /^BCT/i.test(lv.tag || '');
          const L = { code: li + 1, roman: ROMAN[li], n: lv.n, mans: [], isBct, tag: isBct ? 'BCT (A)' : `HSK ${li + 1}` };
          lv.man.forEach((ids, k) => {
            const topic = (lv.topics && lv.topics[k]) || '';
            const m = { g: flat.length, lv: L, k, no: k + 1, topic, words: ids.map(i => words[i]) };
            L.mans.push(m); flat.push(m);
          });
          return L;
        });
        TR[`${key}+${sk}`] = { name: t.name, levels, flat, core: coreCount };
      }
      TR[key] = TR[`${key}+hsk`];
    }
    DATA = d;
  }
  function load() {
    if (DATA) return Promise.resolve(DATA);
    return loading || (loading = fetch('data/saga.json?v=s7').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { prepare(d); return d; }).catch(e => { loading = null; throw e; }));
  }

  /* ---------- Tiến độ & trí nhớ ---------- */
  function st() {
    if (!S.saga) S.saga = { std: 'hsk3', pos: {}, mem: {}, sect: (S.journey && S.journey.sect) || 'hsk' };
    const g = S.saga; g.pos = g.pos || {}; g.mem = g.mem || {};
    if (!STDS[g.std]) g.std = 'hsk3';
    if (!g.intro) {
      const started = Object.keys(g.mem).length > 0 || Object.values(g.pos).some(p => p && (p.m > 0 || p.sub > 1 || p.b > 0));
      g.intro = { m: started ? INTRO_MANS.length : 0, done: {} };
    }
    g.intro.done = g.intro.done || {};
    return g;
  }
  const introActive = () => st().intro.m < INTRO_MANS.length;
  const introState = no => {
    const g = st().intro, idx = no - 1;
    if (g.done[no] || idx < g.m) return 'done';
    if (idx === g.m) return 'now';
    return idx === g.m + 1 || !introActive() || PREVIEW ? 'todo' : 'lock';
  };
  function finishIntro(no) {
    const g = st().intro;
    g.done[no] = true;
    if (g.m === no - 1) g.m = Math.min(INTRO_MANS.length, no);
    save();
    if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();
  }
  function skipIntro() {
    st().intro.m = INTRO_MANS.length;
    save();
  }

  const sectKey = () => st().sect === 'bct' ? 'bct' : 'hsk';
  const track = () => TR[`${st().std}+${sectKey()}`] || TR[st().std];
  /* Thân chung Cấp I–III dùng chung g.pos[std]; từ Cấp IV trở đi mỗi nhánh (HSK 4 vs BCT A) giữ vị trí riêng
     trong g.pos[std + '+hsk'] và g.pos[std + '+bct'] để đổi nhánh lúc nào cũng không mất tiến độ nhánh kia. */
  function pos() {
    const g = st(), t = track();
    let base = g.pos[g.std];
    if (!base || !t || base.m < 0) base = g.pos[g.std] = { m: 0, sub: 1, b: 0 };
    if (t && base.m >= t.core) {
      const bk = `${g.std}+${sectKey()}`;
      if (!g.pos[bk]) {
        // Di chuyển tiến độ Cấp IV cũ (nếu có) vào đúng nhánh đang chọn; nhánh còn lại bắt đầu từ màn đầu Cấp IV
        g.pos[bk] = base.m > t.core && base.m <= t.flat.length
          ? { m: base.m, sub: base.sub || 1, b: base.b || 0 }
          : { m: t.core, sub: 1, b: 0 };
        base.m = t.core; base.sub = 1; base.b = 0;
      }
      let bp = g.pos[bk];
      if (bp.m < t.core || bp.m > t.flat.length) bp = g.pos[bk] = { m: t.core, sub: 1, b: 0 };
      if (!bp.sub || bp.sub < 1 || bp.sub > SUB_NAMES.length) bp.sub = 1;
      return bp;
    }
    if (!base.sub || base.sub < 1 || base.sub > SUB_NAMES.length) base.sub = 1;
    return base;
  }
  const mem = hz => st().mem[hz] || null;
  const now = () => Date.now();
  function setMem(hz, l, at = now()) {
    l = Math.max(1, Math.min(6, l));
    const m = st().mem[hz] = { l, d: at + IV[l] };
    S.wordMemory[hz] = { box: Math.min(7, l - 1), due: fmtDate(new Date(m.d)), dueAt: m.d };
    if (typeof updateBadge === 'function') updateBadge();
    return m;
  }
  function learned(hz) { const m = mem(hz); if (!m || m.l < 1) setMem(hz, 1); }
  function known(hz) { const m = mem(hz); if (!m || m.l < 3) setMem(hz, 3); }
  function promote(hz) { const m = mem(hz); setMem(hz, (m ? m.l : 0) + 1); }
  function keep(hz) { const m = mem(hz); setMem(hz, m ? m.l : 1); }
  function drop(hz) { const m = mem(hz); setMem(hz, (m ? m.l : 2) - 1); }

  const isDue = hz => { const m = mem(hz); return !!m && m.d <= now(); };
  const manStarted = m => m.words.some(w => mem(w.hz));
  function manState(m) {
    if (introActive() && !PREVIEW) return m.g === 0 ? 'todo' : 'lock';
    const p = pos();
    if (m.g < p.m) return 'done';
    if (m.g === p.m) return 'now';
    return m.g === p.m + 1 || PREVIEW ? 'todo' : 'lock';
  }
  const manStars = m => m.words.reduce((s, w) => Math.min(s, (mem(w.hz) || { l: 0 }).l), 6);
  const dueWordsOf = m => m.words.filter(w => isDue(w.hz));
  const dueMans = () => (track() ? track().flat.filter(m => m.g <= pos().m && dueWordsOf(m).length) : []);
  const nextDueAt = () => { let t = Infinity; for (const m of track().flat) for (const w of m.words) { const x = mem(w.hz); if (x && x.d < t) t = x.d; } return t; };
  function blocked() {
    if (introActive()) return false;
    const p = pos(), cur = track().flat[p.m];
    if (!cur || p.sub > 1 || p.b > 0 || manStarted(cur)) return false;
    return dueMans().length >= BLOCK_AT;
  }
  const manOf = (code, no) => { const L = track() && track().levels[code - 1]; return L ? L.mans[no - 1] || null : null; };
  const label = m => `${m.lv.isBct ? 'BCT' : m.lv.roman} · Màn ${m.no}`;
  const href = m => `${m.lv.code}-${m.no}`;
  function savePos(o) {
    const g = st(), t = track(), curP = pos();
    Object.assign(curP, o);
    if (t && curP.m >= t.core && g.pos[g.std] === curP) {
      const bk = `${g.std}+${sectKey()}`;
      g.pos[bk] = { m: curP.m, sub: curP.sub || 1, b: curP.b || 0 };
      g.pos[g.std] = { m: t.core, sub: 1, b: 0 };
    }
    save();
  }
  function finishMan(m) {
    if (introActive()) st().intro.m = INTRO_MANS.length;
    const p = pos(), t = track();
    if (m.g === p.m) savePos({ m: Math.min(t.flat.length, p.m + 1), sub: 1, b: 0 });
    else save();
    if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();
  }
  function skipTo(code) {
    st().intro.m = INTRO_MANS.length;
    const t = track(), L = t && t.levels[code - 1];
    if (!L) return;
    if (L.mans[0].g >= t.core) {
      const g = st();
      g.pos[g.std] = { m: t.core, sub: 1, b: 0 };
      g.pos[`${g.std}+${sectKey()}`] = { m: L.mans[0].g, sub: 1, b: 0 };
      save();
    } else {
      savePos({ m: L.mans[0].g, sub: 1, b: 0 });
    }
  }

  function placeAt(code, manNo = 1, seedPrev = true) {
    const g = st(), t = track();
    if (!t) return;
    if (code <= 0) {
      g.intro = { m: 0, done: {} };
      savePos({ m: 0, sub: 1, b: 0 });
      return;
    }
    g.intro.m = INTRO_MANS.length;
    const L = t.levels[Math.min(code - 1, t.levels.length - 1)];
    if (!L || !L.mans.length) return;
    const targetMan = L.mans[Math.max(0, Math.min(manNo - 1, L.mans.length - 1))];
    if (seedPrev) {
      // Rải lịch ôn SRS nhẹ nhàng (từ 2 đến 14 ngày tới) cho vốn từ các màn trước đó để tránh dồn ứ ngày đầu
      const prevWords = t.flat.slice(0, targetMan.g).flatMap(m => m.words);
      const base = now();
      prevWords.forEach((w, idx) => {
        if (!mem(w.hz)) {
          const offsetDays = 2 + (idx % 13);
          const dueAt = base + offsetDays * DAY;
          g.mem[w.hz] = { l: 3, d: dueAt };
          S.wordMemory[w.hz] = { box: 2, due: fmtDate(new Date(dueAt)), dueAt };
        }
      });
    }
    if (targetMan.g >= t.core) {
      g.pos[g.std] = { m: t.core, sub: 1, b: 0 };
      g.pos[`${g.std}+${sectKey()}`] = { m: targetMan.g, sub: 1, b: 0 };
      save();
    } else {
      savePos({ m: targetMan.g, sub: 1, b: 0 });
    }
    if (typeof updateBadge === 'function') updateBadge();
  }

  window.JOURNEY_APP = {
    load, ready: () => !!DATA, track, pos, st, mem, isDue, manState, manStars, manStarted, dueWordsOf, dueMans, blocked, manOf, label, href,
    learned, known, promote, keep, drop, savePos, finishMan, skipTo, placeAt,
    INTRO_MANS, introActive, introState, finishIntro, skipIntro,
    PREVIEW, IV, MEM_NAMES, SUB_NAMES, ROMAN, BLOCK_AT, nextDueAt,
  };

  /* ---------- Trang chủ: bản đồ dạng các dải thế giới xếp chồng ---------- */
  const INTRO_WORLD = { place: 'Nhập môn Pinyin & Nét chữ', c: '#d47a2a', bg: ['#d47a2a', '#9c5218'], region: 'truong' };
  const WORLDS = [
    { place: 'Trường học', m: [1, 3], c: '#5bae5e', bg: ['#4f9a63', '#2f6f47'], region: 'truong' },
    { place: 'Đại học', m: [4, 7], c: '#c94f3d', bg: ['#c0614a', '#8e3b2d'], region: 'daihoc' },
    { place: 'Văn phòng', m: [8, 14], c: '#2f7fc1', bg: ['#3a7cb8', '#23527e'], region: 'vanphong' },
    { place: 'Chuyên sâu', m: [15, 19], c: '#3f7f75', bg: ['#3f7f75', '#285750'], region: 'tre', bctPlace: 'Thương mại BCT (A)', bctM: [15, 17] },
  ];
  const GATE_DEF = { kind: 'gate', name: 'Cổng phân nhánh', hz: 'Chọn hướng chuyên sâu', seal: '门', c: '#b8452e', tint: '#7d8f86',
    hsk: { sub: 'Xong HSK 1–3 · Chọn nhánh Công việc/BCT hoặc HSK 4–9', m: [14, 14] } };
  const Rl = (name, hz, seal, c, tint, hsk, bct) => ({ kind: 'realm', name, hz, seal, c, tint, hsk, bct });
  const LATER = [
    Rl('V · Trung cấp 2', 'HSK 5 · BCT (B)', '五', '#3f7f9f', '#5f8fa8',
      { title: 'V · HSK 5 (Trung cấp 2)', sub: '1.059 từ HSK 5 · đọc báo & làm việc', m: [20, 27], go: '#/roadmap/hsk/5', goLabel: 'Mở bộ từ & ngữ pháp HSK 5 →' },
      { title: 'BCT (B) · Thương mại & Đàm phán', sub: 'Báo giá, đơn hàng, nhà máy & đề BCT', m: [18, 25], go: '#/practice/bct', goLabel: 'Luyện ngay kiểu đề BCT →' }),
    Rl('VI · Trung cấp 3', 'HSK 6', '六', '#c08a2a', '#b8935a',
      { title: 'VI · HSK 6 (Thành thạo công việc)', sub: '1.123 từ HSK 6 · thảo luận chuyên sâu', m: [28, 36], go: '#/roadmap/hsk/6', goLabel: 'Mở kho từ HSK 6 →' },
      { title: 'Hội thoại thương mại nâng cao', sub: '10 tình huống đàm phán & tiếp khách', m: [26, 32], go: '#/work/scenes', goLabel: 'Luyện 10 tình huống hội thoại →' }),
    Rl('VII–IX · Cao cấp', 'HSK 7–9', '高', '#5d6a96', '#6b7aa6',
      { title: 'VII–IX · HSK 7–9 (Cao cấp)', sub: '5.606 từ chuyên ngành & học thuật', m: [37, 60], go: '#/roadmap/hsk/7', goLabel: 'Mở kho từ HSK 7–9 →' }),
  ];
  const GATE_STEPS = ['Ôn tổng hợp HSK 1–3', 'Chọn hướng Công việc hoặc HSK', 'Vào chặng chuyên sâu'];
  const ym = m => { const y = Math.floor(m / 12), r = m % 12; return [y && `${y} năm`, r && `${r} tháng`].filter(Boolean).join(' '); };
  const when = ([a, b]) => a === b ? `Mốc tháng ${a}` : `Tháng ${a}–${b}`;
  const sectOf = () => st().sect === 'bct' ? 'bct' : 'hsk';
  const laterInfo = t => sectOf() === 'bct' && t.bct ? t.bct : t.hsk;
  /* Đường cong liên tục xuyên suốt các chặng:
     Mọi chặng đều đi vào chính giữa đáy (50, 100) và đi ra chính giữa đỉnh (50, 0)
     với tiếp tuyến thẳng đứng (sin(2π·cycles·t) = 0 tại t=0 và t=1), nên đường đi nối liền 100% giữa mọi chặng. */
  const cyclesOf = n => Math.max(1, Math.round(n / 6));
  const pt = (t, dir, cycles, amp = 24) => ({
    x: 50 + dir * amp * Math.sin(t * Math.PI * 2 * cycles),
    y: 100 - t * 100,
  });
  const trail = (dir, cycles, amp = 24) => {
    let d = '';
    const steps = Math.max(48, cycles * 36);
    for (let k = 0; k <= steps; k++) {
      const q = pt(k / steps, dir, cycles, amp);
      d += (k ? 'L' : 'M') + q.x.toFixed(2) + ' ' + q.y.toFixed(2);
    }
    return d;
  };
  const PROP_SETS = [
    [['pencil-simple', '#d97706'], ['book-open', '#2f7fc1'], ['backpack', '#c94f3d'], ['chalkboard', '#2f7d4f'], ['star', '#d99b12'], ['tree', '#2f8f4e']],
    [['graduation-cap', '#6b4f3b'], ['books', '#b84a39'], ['laptop', '#3d6fa8'], ['coffee', '#8b5a2b'], ['lamp', '#c48a14'], ['tree', '#2f8f4e']],
    [['briefcase', '#3b5ba5'], ['buildings', '#2f6ca3'], ['laptop', '#3d6fa8'], ['calendar-blank', '#b8452e'], ['trophy', '#c48a14'], ['plant', '#2f7d6e']],
  ];
  const prop = ([name, color], x, y, size, tilt) => (window.SAGA_ICONS || {})[name]
    ? `<span class="hj-prop" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${size}px;--ic:${color};transform:translate(-50%,-50%) rotate(${tilt}deg)" aria-hidden="true"><svg viewBox="0 0 256 256" fill="currentColor">${SAGA_ICONS[name]}</svg></span>` : '';
  function decoFor(li, k, q) {
    if (k % 3 !== 1) return '';
    const r = rnd(li * 1000 + k * 37 + 11), set = PROP_SETS[Math.max(0, li)] || PROP_SETS[0];
    const x = q.x > 50 ? 9 + 4 * r() : 87 + 4 * r();
    const y = Math.max(8, Math.min(92, q.y + (r() - .5) * 2));
    return prop(set[Math.floor(r() * set.length)], x, y, 26 + Math.round(r() * 8), Math.round((r() - .5) * 16));
  }
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function peaks(r, base, h, n, fill, op, id) {
    let d = `M-5 ${base}`, x = -5;
    for (let k = 0; k < n; k++) {
      const w = 110 / n * (.7 + .6 * r()), ph = h * (.45 + .55 * r()), px = x + w * (.35 + .3 * r());
      d += ` C${(x + w * .2).toFixed(1)} ${(base - ph * .2).toFixed(1)} ${(px - w * .12).toFixed(1)} ${(base - ph).toFixed(1)} ${px.toFixed(1)} ${(base - ph).toFixed(1)}`;
      d += ` C${(px + w * .1).toFixed(1)} ${(base - ph * .9).toFixed(1)} ${(x + w * .8).toFixed(1)} ${(base - ph * .15).toFixed(1)} ${(x + w).toFixed(1)} ${base}`;
      x += w;
    }
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fill}" stop-opacity="${op}"/><stop offset=".55" stop-color="${fill}" stop-opacity="${op * .45}"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></linearGradient><path d="${d} L105 ${base + 30} L-5 ${base + 30}Z" fill="url(#${id})"/>`;
  }
  function inkArt(t, i) {
    const r = rnd(i * 97 + 13), id = 'hjk' + i;
    const gate = t.kind === 'gate' ? `<g transform="translate(50 47) scale(.42)" fill="#2b2622"><rect x="-17" y="-13" width="2.2" height="17"/><rect x="14.8" y="-13" width="2.2" height="17"/><rect x="-7" y="-10" width="1.6" height="14"/><rect x="5.4" y="-10" width="1.6" height="14"/><path d="M-22 -14 Q0 -19 22 -14 L20 -12 Q0 -16 -20 -12Z"/><rect x="-15" y="-10" width="30" height="1.6"/><rect x="-4" y="-9" width="8" height="4" fill="#b8452e"/></g>` : '';
    const pines = Array.from({ length: 6 }, () => {
      const x = 4 + 92 * r(), y = 50 + 5 * r(), s = .6 + .6 * r();
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"><path d="M0 0V-6" stroke="#2b2622" stroke-width=".35"/><path d="M-2.4 -2 0 -4 2.4 -2ZM-1.9 -3.6 0 -5.6 1.9 -3.6ZM-1.2 -5 0 -6.8 1.2 -5Z"/></g>`;
    }).join('');
    return `<svg class="hj-ink" viewBox="0 0 100 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="56" fill="#efe7d4"/>
      <circle cx="${(68 + 18 * r()).toFixed(1)}" cy="${(9 + 4 * r()).toFixed(1)}" r="3.2" fill="#c4452c" opacity=".8"/>
      ${peaks(r, 26, 18, 4, t.tint, .55, id + 'a')}${peaks(r, 38, 20, 5, t.tint, .8, id + 'b')}${peaks(r, 52, 16, 6, '#2e2c2a', .85, id + 'c')}
      ${gate}<g fill="#2b2622" opacity=".85">${pines}</g></svg>`;
  }
  const dueIn = ms => { const d = ms - now(); if (d <= 0) return 'bây giờ'; if (d < HOUR) return `${Math.ceil(d / MIN)} phút nữa`; if (d < DAY) return `${Math.round(d / HOUR)} giờ nữa`; return `${Math.round(d / DAY)} ngày nữa`; };

  let open = undefined, lastLv = null, lastStd = null; // open: -1 = Nhập môn, 0..2 = cấp I..III, 3+ = xem trước, null = thu gọn
  function setOpen(i) {
    open = i;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || calm) { viewJourney(); return Promise.resolve(); }
    document.documentElement.classList.add('jh-vt');
    const t = document.startViewTransition(viewJourney);
    t.ready.catch(() => {});
    return t.finished.finally(() => document.documentElement.classList.remove('jh-vt'));
  }

  function viewJourney() {
    if (!DATA) {
      render(`<div class="empty"><span class="hz">路</span><h2>Đang mở bản đồ…</h2></div>`);
      const here = location.hash;
      return load().then(() => { if (location.hash === here) viewJourney(); })
        .catch(() => render(`<div class="empty"><span class="hz">路</span><h2>Chưa tải được hành trình</h2><p>Kiểm tra mạng rồi tải lại trang.</p></div>`));
    }
    const g = st(), T = track(), p = pos(), done = p.m >= T.flat.length, inIntro = introActive();
    const cur = T.flat[Math.min(p.m, T.flat.length - 1)], lv = cur.lv, curI = inIntro ? -1 : lv.code - 1, nL = T.levels.length;
    if (lastStd !== g.std) { open = inIntro ? -1 : null; lastStd = g.std; lastLv = null; }
    if (open === undefined) open = inIntro ? -1 : null;
    if (lastLv !== curI) { if (lastLv != null && open != null) open = curI; lastLv = curI; }
    const W0 = inIntro ? INTRO_WORLD : (WORLDS[lv.code - 1] || WORLDS[3]);
    const introDoneCount = INTRO_MANS.filter(x => g.intro.done[x.no]).length;
    const got = T.flat.reduce((s, m) => s + (m.g < p.m || manStarted(m) ? manStars(m) : 0), 0);
    const lvStars = L => L.mans.reduce((s, m) => s + (m.g < p.m || manStarted(m) ? manStars(m) : 0), 0);
    const lvState = i => i === -1 ? (inIntro ? 'now' : 'done')
      : i === -2 ? (curI >= 3 ? 'done' : curI === 2 ? 'todo' : 'lock')
      : (inIntro ? (i === 0 ? 'todo' : PREVIEW ? 'todo' : 'lock') : i < curI ? 'done' : i === curI ? 'now' : PREVIEW ? 'todo' : 'lock');
    const dues = dueMans(), block = blocked();
    const tiers = [
      { kind: 'intro', i: -1 },
      ...T.levels.slice(0, 3).map((l, i) => ({ kind: 'world', l, i })),
      { ...GATE_DEF, i: -2 },
      ...T.levels.slice(3).map((l, k) => ({ kind: 'world', l, i: 3 + k, isBranch: true })),
      ...LATER.map((t, k) => ({ ...t, i: nL + k })),
    ];

    const lockSvg = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
    const checkSvg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>`;
    const chevSvg = isOpen => `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(${isOpen ? 180 : 0}deg);transition:transform .2s"><path d="M5 8l5 5 5-5"/></svg>`;

    const tier = X => {
      const i = X.i, isOpen = open === i, dir = (i % 2 === 0 ? 1 : -1), s = lvState(i);
      const roadSvg = dPath => `<svg class="hj-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="hj-road-casing" d="${dPath}"/><path class="hj-road-line" d="${dPath}"/></svg>`;

      if (X.kind === 'intro') {
        const L = INTRO_MANS, n = L.length, cycles = 1;
        let deco = '';
        const stones = isOpen ? L.map((im, k) => {
          const t = (k + .5) / n, q = pt(t, dir, cycles, 22), ps = `left:${q.x.toFixed(2)}%;top:${q.y.toFixed(2)}%`;
          const ss = introState(im.no);
          deco += decoFor(0, k, q);
          const sideCls = q.x > 52 ? 'l' : 'r';
          const words = `<span class="hj-words ${sideCls}" aria-hidden="true">${esc(im.preview)}</span>`;
          return `<button class="hj-stone ${ss}" data-intro="${im.no}" style="${ps}" aria-label="Nhập môn ${im.code}: ${esc(im.title)}">
            <span class="hj-num">${ss === 'done' ? checkSvg : ss === 'lock' ? lockSvg : im.code}</span>
            ${ss === 'now' ? '<span class="hj-you">Bắt đầu ở đây</span>' : ''}${words}</button>`;
        }).join('') : [0.28, 0.5, 0.72].map(t => {
          const q = pt(t, dir, 1, 14);
          return `<i class="hj-pebble ${s}" style="left:${q.x.toFixed(1)}%;top:${q.y.toFixed(1)}%"></i>`;
        }).join('');
        const dPath = isOpen ? trail(dir, cycles, 22) : trail(dir, 1, 14);
        return `<section class="hj-tier ${isOpen ? 'open' : 'folded'} ${s} world intro" data-tier="-1" style="--c:${INTRO_WORLD.c};--n:${n}">
          <div class="hj-head-wrap">
            <button class="hj-head" data-lv="-1" aria-expanded="${isOpen}">
              <span class="hj-seal brush" aria-hidden="true">拼</span>
              <span class="hj-head-txt">
                <b>0 · ${INTRO_WORLD.place}</b>
                <small>4 màn thực hành · 4 thanh, ü, bật hơi, biến điệu & nét chữ</small>
              </span>
              <span class="hj-head-meta">
                <span class="hj-meta-pill">${inIntro ? `${introDoneCount}/4 màn` : '✓ Xong'}</span>
                <span class="hj-chev">${chevSvg(isOpen)}</span>
              </span>
            </button>
            ${isOpen && inIntro ? `<div class="hj-head-act"><button class="hj-gate" data-jh="skip-intro">⛩ Đã biết Pinyin? Vào thẳng I · HSK 1 →</button></div>` : ''}
          </div>
          <div class="hj-body">
            <div class="hj-trail">${roadSvg(dPath)}${deco}${stones}</div>
          </div>
        </section>`;
      }

      const real = X.kind === 'world';
      const L = real ? X.l.mans : Array.from({ length: X.kind === 'gate' ? 3 : 5 }, (_, k) => ({ no: `${X.seal}${k + 1}`, title: X.kind === 'gate' ? GATE_STEPS[k] : `${X.name} · phần ${k + 1}` }));
      const W = real ? WORLDS[i] || WORLDS[3] : {};
      const placeName = real ? (X.l.isBct && W.bctPlace ? W.bctPlace : W.place) : '';
      const months = real ? (X.l.isBct && W.bctM ? W.bctM : W.m) : [14, 14];
      const inf = real ? { sub: `${X.l.tag} · ${X.l.n} từ · ${L.length} màn`, m: months } : laterInfo(X);
      const n = L.length, cycles = isOpen ? cyclesOf(n) : 1, amp = isOpen ? 24 : 14;
      let deco = '';
      const stones = isOpen ? Array.from({ length: n }, (_, k) => {
        const t = (k + .5) / n, q = pt(t, dir, cycles, amp), ps = `left:${q.x.toFixed(2)}%;top:${q.y.toFixed(2)}%`;
        const m = L[k];
        const sideCls = q.x > 52 ? 'l' : 'r';
        if (X.kind === 'gate') {
          return `<button class="hj-stone ${curI >= 3 ? 'done' : 'todo'}" data-gate-step="${k + 1}" style="${ps}" aria-label="${esc(m.title)}"><span class="hj-num">${curI >= 3 ? checkSvg : k + 1}</span><span class="hj-words ${sideCls}" aria-hidden="true">${esc(m.title)}</span></button>`;
        }
        if (!real) return `<button class="hj-stone todo later" data-go="${esc(inf.go || '#/work')}" style="${ps}" aria-label="${esc(m.title)}"><span class="hj-num">${k + 1}</span></button>`;
        const ss = manState(m), stars = manStars(m), due = (ss === 'done' || ss === 'now') && dueWordsOf(m).length;
        const previewTxt = m.topic ? m.topic : m.words.slice(0, 3).map(w => w.hz).join(' ');
        const words = `<span class="hj-words ${sideCls}" aria-hidden="true">${esc(previewTxt)}</span>`;
        deco += decoFor(i, k, q);
        const said = ss === 'done' ? `đã xong, ${stars}/6 sao${due ? ', cần ôn' : ''}` : ss === 'now' ? `đang học, bước ${p.sub}/${SUB_NAMES.length}` : ss === 'todo' ? 'màn tiếp theo' : 'chưa mở';
        return `<button class="hj-stone ${ss}${due ? ' due' : ''}" data-man="${href(m)}" style="${ps}" aria-label="Màn ${m.no}${m.topic ? ' (' + esc(m.topic) + ')' : ''}, ${said}">
          <span class="hj-num">${ss === 'done' && !due ? checkSvg : ss === 'lock' ? lockSvg : m.no}</span>
          ${ss === 'done' ? `<span class="hj-st" aria-hidden="true">★${stars}</span>` : ''}
          ${due ? '<span class="hj-due" aria-hidden="true">Ôn</span>' : ''}
          ${ss === 'now' ? '<span class="hj-you">Bạn ở đây</span>' : ''}${words}</button>`;
      }).join('') : [0.28, 0.5, 0.72].map(t => {
        const q = pt(t, dir, 1, 14);
        return `<i class="hj-pebble ${s}" style="left:${q.x.toFixed(1)}%;top:${q.y.toFixed(1)}%"></i>`;
      }).join('');

      const title = real ? `${X.l.roman} · ${placeName}` : (inf.title || `${X.name} · ${X.hz}`);
      const seal = real ? (X.l.isBct ? '商' : X.l.roman) : X.seal;
      const nx = real && T.levels[i + 1];
      const lockedBadge = real && !(i <= Math.max(0, curI) + 1 || PREVIEW);
      const metaRight = real ? `★ ${lvStars(X.l)}/${L.length * 6}` : X.kind === 'gate' ? (sectOf() === 'bct' ? 'BCT' : 'HSK 4') : when(inf.m).replace(/^(Tháng|Mốc tháng) /, 'T');

      const sect = (isOpen && X.kind === 'gate') || (isOpen && X.isBranch) ? `<div class="hj-sect" role="group" aria-label="Chọn nhánh chuyên sâu">
          <button data-sect="bct" aria-pressed="${sectOf() === 'bct'}"><b>💼 Công việc · BCT (A)</b><small>329 từ thương mại · 25 màn công sở</small></button>
          <button data-sect="hsk" aria-pressed="${sectOf() === 'hsk'}"><b>🎓 Chứng chỉ HSK 4</b><small>${TR[g.std].levels[3].n} từ HSK 4 · ${TR[g.std].levels[3].mans.length} màn</small></button></div>` : '';
      const laterCta = isOpen && !real && inf.go ? `<div class="hj-head-act"><a class="hj-gate" href="${inf.go}" style="text-decoration:none">${esc(inf.goLabel || 'Mở học liệu có sẵn →')}</a></div>` : '';
      const jumpCta = isOpen && nx && i === curI ? `<div class="hj-head-act"><button class="hj-gate" data-jh="gate">⛩ Thi nhảy cóc sang ${nx.roman} · ${nx.tag}</button></div>` : '';

      return `<section class="hj-tier ${isOpen ? 'open' : 'folded'} ${s} ${X.kind}${X.isBranch ? ' branch' : ''}" data-tier="${i}" style="--c:${real ? W.c : X.c};--n:${n}">
        <div class="hj-head-wrap">
          <button class="hj-head ${lockedBadge ? 'locked' : ''}" data-lv="${i}" aria-expanded="${isOpen}">
            <span class="hj-seal brush" aria-hidden="true">${lockedBadge ? lockSvg : seal}</span>
            <span class="hj-head-txt">
              <b>${title}</b>
              <small>${inf.sub} · ${when(inf.m)}</small>
            </span>
            <span class="hj-head-meta">
              <span class="hj-meta-pill">${metaRight}</span>
              <span class="hj-chev">${chevSvg(isOpen)}</span>
            </span>
          </button>
          ${sect}${laterCta}${jumpCta}
        </div>
        <div class="hj-body">
          <div class="hj-trail">${roadSvg(trail(dir, cycles, amp))}${deco}${stones}</div>
        </div>
      </section>`;
    };

    const imCur = inIntro ? INTRO_MANS[g.intro.m] : null;
    const nSub = SUB_NAMES.length;
    const groups = Math.ceil(cur.words.length / 5);
    const prog = inIntro ? Math.round(g.intro.m / INTRO_MANS.length * 100)
      : done ? 100 : Math.round(((p.sub - 1) + (p.sub === 1 ? (p.b || 0) / groups : 0)) / nSub * 100);
    const steps = `<div class="hj-prog" role="progressbar" aria-label="Tiến độ màn" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${prog}"><i style="width:${prog}%"></i></div>`;
    const firstDue = dues[0];
    const goText = inIntro ? `Nhập môn ${imCur.code} · ${imCur.title}`
      : done ? `Đã xong ${T.name} (${lv.tag})` : `${label(cur)}${cur.topic ? ' · ' + cur.topic : ''} · ${cur.words.length} từ`;
    const goSub = inIntro ? `Màn ${imCur.no}/${INTRO_MANS.length} · Pinyin, thanh điệu & nét chữ`
      : done ? 'Ôn lại các màn để giữ sao' : block ? `🔒 ${dues.length} màn đến hạn ôn — ôn trước để mở màn mới`
      : `Bước ${p.sub}/${nSub} · ${cur.no}.${p.sub} ${SUB_NAMES[p.sub - 1]}${p.sub === 1 && p.b ? ` · nhóm ${p.b + 1}/${groups}` : ''}`;
    const cta = inIntro ? `<a class="hj-btn go" href="#/nhapmon/${imCur.no}">${g.intro.m > 0 ? 'Học tiếp' : 'Học Pinyin'}</a>`
      : block || done ? (firstDue ? `<a class="hj-btn go" href="#/on/${href(firstDue)}">Ôn ${label(firstDue)}</a>` : '')
      : `<a class="hj-btn go" href="#/hoc/${href(cur)}">${p.sub > 1 || p.b > 0 ? 'Học tiếp' : 'Bắt đầu'}</a>`;
    const nd = !dues.length && T.flat.some(m => manStarted(m)) ? nextDueAt() : Infinity;
    const streakNow = typeof currentStreak === 'function' ? currentStreak() : (S.streak || 0);

    render(`<div class="hj" data-region="${W0.region}">
      <header class="hj-top"><div class="hj-brand"><span class="hj-seal brush" aria-hidden="true">${inIntro ? '拼' : (lv.isBct ? '商' : lv.roman)}</span><span><b>${inIntro ? '0 · Nhập môn Pinyin' : `${lv.roman} · ${lv.tag}`}</b><small>${inIntro ? `Màn ${imCur.no}/${INTRO_MANS.length} · Nền móng` : `${done ? 'Hoàn thành' : `Màn ${cur.no}/${lv.mans.length}`} · ${T.name}`}</small></span></div>
        <div class="hj-stats"><span class="hj-pill" title="Chuỗi ngày học">🔥 ${streakNow}</span><span class="hj-pill" title="Tổng sao (mỗi màn tối đa 6)">⭐ ${got}</span></div></header>
      <h1 class="sr-only">Hành trình ${T.name}: ${inIntro ? 'Nhập môn Pinyin' : `cấp ${lv.roman} (HSK ${lv.code})`}</h1>
      <div class="hj-std" role="group" aria-label="Chọn chuẩn HSK">${Object.entries(STDS).map(([k, n]) => `<button data-std="${k}" aria-pressed="${g.std === k}">${n}</button>`).join('')}</div>
      ${inIntro ? `<div class="hj-duebar calm">👋 Mới học tiếng Trung? Học 4 màn Pinyin & nét chữ bên dưới — hoặc <button class="hj-inline-link" data-jh="skip-intro">vào thẳng HSK 1</button> · <a class="hj-inline-link" href="#/dauvao">🎯 Kiểm tra trình độ (3 phút) →</a></div>`
        : dues.length ? `<a class="hj-duebar ${block ? 'block' : ''}" href="#/on/${href(firstDue)}">⏰ ${dues.length} màn đến hạn ôn${block ? ' · phải ôn trước khi học màn mới' : ` · ôn ${label(firstDue)}`} →</a>`
        : nd < Infinity ? `<p class="hj-duebar calm">Lần ôn tới: ${dueIn(nd)}</p>` : ''}
      <nav class="hj-rail" aria-label="Chọn chặng">${tiers.slice().reverse().map(X => `<button data-lv="${X.i}" class="${X.i === open ? 'on' : ''} ${lvState(X.i)} ${X.kind === 'intro' ? 'world' : X.kind}" title="${X.kind === 'intro' ? '0 · Nhập môn Pinyin & Nét chữ' : X.kind === 'world' ? `${X.l.roman} · ${X.l.tag}` : X.name}">${X.kind === 'intro' ? '拼' : X.kind === 'world' ? (X.l.isBct ? '商' : X.l.roman) : X.seal}</button>`).join('')}</nav>
      <div class="hj-world">${tiers.slice().reverse().map(tier).join('')}</div>
      <div class="hj-go">
        <span class="hj-ic hz" aria-hidden="true">${inIntro ? '拼' : esc(cur.words[0].hz.slice(0, 1))}</span>
        <button class="hj-got" ${inIntro ? `data-intro-info="${imCur.no}"` : `data-info="${href(cur)}"`} aria-label="Xem nội dung màn hiện tại">
          <b>${esc(goText)}</b>
          <small>${esc(goSub)}</small>
          ${steps}
        </button>
        ${cta}
      </div>
    </div>`);

    const world = $('.hj-world');
    const focus = () => {
      const ob = open != null && world.querySelector(`.hj-tier[data-tier="${open}"]`);
      const n = ob ? ob.querySelector('.hj-stone.now') || ob : world.querySelector(`.hj-tier[data-tier="${curI}"]`);
      if (n) n.scrollIntoView({ block: 'center', behavior: 'instant' });
    };
    focus(); requestAnimationFrame(focus);
  }

  function viewMore() {
    const items = [
      ['#/doc', '藏', 'Tàng Kinh Các · Bài đọc ngắn', '10 truyện & đoạn chat WeChat HSK 1–4, BCT (chạm tra từ)'],
      ['#/thithu', '考', 'Kiểm tra đầu vào & Đề thi thử', 'Xếp lớp thích ứng 3 phút · Thi thử Nghe – Đọc – Viết'],
      ['#/nhapmon/1', '拼', 'Nhập môn Pinyin & Nét chữ', '4 thanh, ü, bật hơi, zh/ch/sh, biến điệu'],
      ['#/alphabet', '表', 'Bảng ghép âm Pinyin', 'Thanh mẫu × vận mẫu bấm để nghe 4 thanh'],
      ['#/roadmap/grammar/1', '法', 'Ngữ pháp HSK 1–6', 'Giải thích cấu trúc, ví dụ và bài tập 3 mức'],
      ['#/work', '工', 'Tiếng Trung công việc', '156 từ công sở & 10 tình huống hội thoại'],
      ['#/folders', '夹', 'Thư mục từ riêng', 'Tạo bộ từ theo công việc, dán danh sách'],
      ['#/chars', '字', '100 chữ Hán nền tảng', 'Học cấu tạo hình thanh & viết từng chữ'],
      ['#/tutor', '聊', 'Gia sư hội thoại AI', 'Luyện hội thoại theo tình huống HSK 1–3'],
      ['#/guide', '道', 'Cách học & ghi nhớ', '7 nguyên tắc nhớ lâu cho người Việt'],
      ['#/settings', '设', 'Cài đặt & Đồng bộ', 'Tài khoản, giao diện sáng/tối, xuất tiến độ'],
      ['#/about', '信', 'Giới thiệu & Phím tắt', 'Về HánFlash'],
    ];
    render(`<div class="jm"><h1>Học liệu & Mở rộng</h1><p class="muted">Ngữ pháp, tiếng Trung công sở, bảng Pinyin, kho từ riêng và cài đặt.</p>
      <div class="jm-grid">${items.map(([h, hz, t, s]) => `<a class="card jm-item" href="${h}"><span class="hz">${hz}</span><span><b>${t}</b><small>${s}</small></span></a>`).join('')}</div></div>`);
  }

  document.addEventListener('click', e => {
    if (!e.target.closest('.hj') || !DATA) return;
    const T = track(), p = pos(), inIntro = introActive();
    const curI = inIntro ? -1 : T.flat[Math.min(p.m, T.flat.length - 1)].lv.code - 1;
    if (e.target.closest('[data-jh="skip-intro"]')) {
      skipIntro(); open = 0; toast('Đã mở Cấp I · HSK 1! Bạn vẫn có thể xem lại Nhập môn Pinyin bất cứ lúc nào.');
      return viewJourney();
    }
    if (e.target.closest('[data-jh="fold"]')) return setOpen(open === curI ? null : curI);
    const sd = e.target.closest('[data-std]');
    if (sd) { st().std = sd.dataset.std; save(); return viewJourney(); }
    const cta = e.target.closest('.hj-btn.go');
    if (cta && open !== curI) { e.preventDefault(); const h = cta.getAttribute('href');
      return setOpen(curI).then(() => { location.hash = h; }); }
    if (e.target.closest('[data-jh="gate"]')) { const nx = T.levels[Math.max(0, curI) + 1]; if (nx) location.hash = `#/nhay/${nx.code}`; return; }
    const sb = e.target.closest('[data-sect]');
    if (sb) {
      st().sect = sb.dataset.sect; save();
      toast(st().sect === 'bct' ? 'Đã chuyển Cấp IV sang nhánh Tiếng Trung Công việc · BCT (A)' : 'Đã chuyển Cấp IV sang nhánh Chứng chỉ HSK 4');
      return setOpen(open === -2 ? 3 : open);
    }
    const gs = e.target.closest('[data-gate-step]');
    if (gs) return setOpen(3);
    const b = e.target.closest('[data-lv]');
    if (b) {
      const i = +b.dataset.lv;
      if (i === -1 || i === -2) return setOpen(open === i ? null : i);
      const L = T.levels[i];
      if (!L || i <= curI || PREVIEW) return setOpen(open === i ? null : i);
      if (inIntro && i === 0) return setOpen(open === 0 ? null : 0);
      if (i === curI + 1) { location.hash = `#/nhay/${L.code}`; return; }
      return toast(`🔒 Cấp ${L.roman} (${L.tag}) mở sau cấp ${T.levels[i - 1].roman} — hoặc mở từng cấp để thi nhảy cóc`);
    }
    const introStone = e.target.closest('[data-intro]');
    if (introStone) return showIntroSheet(+introStone.dataset.intro);
    const nd = e.target.closest('.hj-stone');
    if (!nd) return;
    if (nd.classList.contains('later')) { location.hash = nd.dataset.go || '#/work'; return; }
    const [c, no] = nd.dataset.man.split('-').map(Number);
    return showSheet(manOf(c, no));
  });

  function sheetAction(m) {
    const T = track(), p = pos(), s = manState(m);
    if (introActive() && m.g === 0 && !PREVIEW) {
      return `<button class="hj-btn ghost" data-sheet-skip-intro="${href(m)}">Đã biết Pinyin → Học ngay màn này</button>`;
    }
    if (s === 'done') return `<a class="hj-btn go" href="#/on/${href(m)}">Ôn lại màn này</a>`;
    if (s === 'now') return blocked() ? `<p class="hj-note">🔒 Có ${dueMans().length} màn đến hạn ôn — ôn trước rồi học màn mới</p>`
      : `<a class="hj-btn go" href="#/hoc/${href(m)}">${p.sub > 1 || p.b > 0 ? 'Học tiếp' : 'Bắt đầu học'}</a>`;
    if (PREVIEW) return `<a class="hj-btn go" href="#/hoc/${href(m)}">Học thử</a>`;
    return `<p class="hj-note">🔒 ${s === 'todo' ? `Học xong ${label(T.flat[p.m])} để mở màn này` : 'Màn này mở khi bạn học tới đó'}</p>`;
  }
  function closeSheet() { const el = document.querySelector('.hj-sheet'); if (el) el.remove(); }
  function showIntroSheet(no) {
    const im = INTRO_MANS[no - 1];
    if (!im) return;
    closeSheet();
    const ss = introState(no);
    const el = document.createElement('div');
    el.className = 'hj-sheet';
    el.innerHTML = `<div class="hj-sheet-in" role="dialog" aria-modal="true" aria-labelledby="hj-sheet-t">
      <header><span class="hj-seal brush" aria-hidden="true">拼</span><span><b id="hj-sheet-t">Nhập môn ${im.code} · ${esc(im.title)}</b><small>${esc(im.sub)}</small></span>
        <button class="hj-sheet-x" aria-label="Đóng">✕</button></header>
      <ol class="hj-sheet-steps"><li><b>1</b> Nghe & đối chiếu âm</li><li><b>2</b> Luyện phân biệt</li><li><b>3</b> ${im.writes ? 'Cầm bút viết 5 chữ' : 'Tập gõ Pinyin'}</li></ol>
      <ul class="hj-sheet-words">${im.cards.map(c => `<li style="grid-column:1/-1"><span class="hz">${esc(c.hz)}</span><small>${esc(c.badge)}</small><span class="vs">${esc(c.vi.split('\n')[0])}</span></li>`).join('')}</ul>
      <div class="hj-sheet-act">${ss === 'lock' && !PREVIEW ? `<p class="hj-note">🔒 Hoàn thành màn N${no - 1} trước để mở màn này</p>` : `<a class="hj-btn go" href="#/nhapmon/${no}">${ss === 'done' ? 'Ôn lại màn này' : 'Bắt đầu học →'}</a>`}</div></div>`;
    document.body.appendChild(el);
    el.querySelector('.hj-sheet-x').focus();
  }
  function showSheet(m) {
    if (!m) return;
    closeSheet();
    const el = document.createElement('div');
    el.className = 'hj-sheet';
    el.innerHTML = `<div class="hj-sheet-in" role="dialog" aria-modal="true" aria-labelledby="hj-sheet-t">
      <header><span class="hj-seal brush" aria-hidden="true">${m.lv.isBct ? '商' : m.lv.roman}</span><span><b id="hj-sheet-t">${label(m)}${m.topic ? ' · ' + esc(m.topic) : ''}</b><small>${m.lv.tag} · ${m.words.length} từ mới</small></span>
        <button class="hj-sheet-x" aria-label="Đóng">✕</button></header>
      <ol class="hj-sheet-steps">${SUB_NAMES.map((n, k) => `<li><b>${m.no}.${k + 1}</b> ${n}</li>`).join('')}</ol>
      <ul class="hj-sheet-words">${m.words.map(w => `<li data-action="word" data-hz="${esc(w.hz)}" style="cursor:pointer" title="Bấm để xem bộ thủ & nét chữ"><span class="hz">${esc(w.hz)}</span><small>${pyHTML(w.py)}</small><span class="vs">${esc(w.vs)}${w.tip ? ' 💡' : ''}</span></li>`).join('')}</ul>
      <div class="hj-sheet-act">${sheetAction(m)}</div></div>`;
    document.body.appendChild(el);
    el.querySelector('.hj-sheet-x').focus();
  }
  document.addEventListener('click', e => {
    const sk = e.target.closest('[data-sheet-skip-intro]');
    if (sk) { const h = sk.dataset.sheetSkipIntro; closeSheet(); skipIntro(); location.hash = `#/hoc/${h}`; return; }
    const iInfo = e.target.closest('.hj [data-intro-info]');
    if (iInfo) return showIntroSheet(+iInfo.dataset.introInfo);
    const info = e.target.closest('.hj [data-info]');
    if (info) { const [c, no] = info.dataset.info.split('-').map(Number); return showSheet(manOf(c, no)); }
    const sh = document.querySelector('.hj-sheet');
    if (sh && (e.target === sh || e.target.closest('.hj-sheet-x') || e.target.closest('.hj-sheet a'))) closeSheet();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  window.addEventListener('hashchange', closeSheet);

  load().catch(() => {});
  routes.unshift([/^$/, viewJourney], [/^them$/, viewMore], [/^homnay$/, () => viewHome()],
    [/^hoc\/\d+\.\d+$/, () => { location.hash = '#/'; }]);
  navKey = h => !h || /^(hoc|on|nhay|nhapmon)\//.test(h) ? 'home'
    : /^tools\/dict/.test(h) ? 'dict'
    : /^review/.test(h) ? 'review'
    : /^(practice|tools|quiz\/deck|dauvao|thithu|doc)/.test(h) ? 'practice'
    : 'them';
})();
