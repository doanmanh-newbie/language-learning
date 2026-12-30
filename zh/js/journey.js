/* =========================================================
   HánFlash — Hành trình dạng Saga Map phiêu lưu chia chặng (~10 màn/chặng)
   - Chia chặng theo chủ đề từ vựng: Chặng 0 Nhập môn Pinyin → HSK 1 (5 chặng) → HSK 2 → HSK 3 → HSK 4 / BCT (A) → HSK 5–9.
   - Mỗi chặng có tên, bảng màu Sáng/Tối riêng, cảnh nền nhiều lớp trải rộng hai bên màn hình và cổng kiểm tra cuối chặng.
   - 4 trạng thái nút (khóa · đã mở · hiện tại · hoàn thành 1–3 sao) + kiểu riêng cho màn ôn tập & cổng thử thách.
   - Linh vật Gấu trúc HánFlash đứng tại màn hiện tại + nút "Về bài đang học" + tiêu đề đổi động theo chặng + thu gọn thẻ đáy khi cuộn.
   - Windowed rendering (chỉ render DOM chi tiết cho các chặng gần vùng đang xem).
   - Giữ nguyên 100% dữ liệu bài (saga.json), logic tiến độ (S.saga), SRS, routes và chế độ Dev (?dev=1).
   ========================================================= */
(function () {
  const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
  const IV = [0, DAY, 2 * DAY, 4 * DAY, 7 * DAY, 12 * DAY];
  const MEM_NAMES = ['Chưa học', 'Mức 1 · 1 ngày', 'Mức 2 · 2 ngày', 'Mức 3 · 4 ngày', 'Mức 4 · 7 ngày', 'Mức 5 · 12 ngày'];
  const SUB_NAMES = ['Từ vựng', 'Nghe hiểu & Pinyin', 'Đặt câu & Luyện nói'];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const BLOCK_AT = 6;
  const IS_LOCAL_DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (IS_LOCAL_DEV && /[?&]dev=1(?:&|$)/.test(location.search)) { try { sessionStorage.setItem('hf_dev_mode', '1'); } catch (e) {} }
  if (!IS_LOCAL_DEV) { try { sessionStorage.removeItem('hf_dev_mode'); } catch (e) {} }
  const isPreview = () => IS_LOCAL_DEV && (
    /[?&]dev=1(?:&|$)/.test(location.search)
    || (function () { try { return sessionStorage.getItem('hf_dev_mode') === '1'; } catch (e) { return false; } })()
  );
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

  /* Bảng chủ đề chặng (~10 màn/chặng) bám sát nhóm từ vựng thực tế của từng cấp */
  const CHAPTER_THEMES = {
    1: [
      { name: 'Lớp học đầu tiên', sub: 'Chào hỏi, gia đình, số đếm & bữa ăn', theme: 'school', region: 'truong' },
      { name: 'Phố chợ & Mua sắm', sub: 'Thời gian, hỏi giá, đi lại cơ bản', theme: 'market', region: 'truong' },
      { name: 'Nhịp sống hằng ngày', sub: 'Sinh hoạt, gặp gỡ, giao tiếp quanh nhà', theme: 'park', region: 'truong' },
      { name: 'Sân bay & Du lịch', sub: 'Hỏi đường, phương hướng, chuyến bay', theme: 'airport', region: 'truong' },
      { name: 'Cuối tuần & Tổng kết', sub: 'Kỳ nghỉ, lịch hẹn & ôn chuẩn HSK 1', theme: 'campus', region: 'truong' },
    ],
    2: [
      { name: 'Giảng đường Đại học', sub: 'Môn học, thư viện & bạn cùng lớp', theme: 'campus', region: 'daihoc' },
      { name: 'Phố Trà sữa & Ẩm thực', sub: 'Gọi món, khẩu vị & hẹn cuối tuần', theme: 'market', region: 'daihoc' },
      { name: 'Tàu cao tốc & Ga phố', sub: 'Di chuyển liên tỉnh, đặt vé & khách sạn', theme: 'airport', region: 'daihoc' },
      { name: 'Công viên & Sức khỏe', sub: 'Thể thao, bệnh viện, thói quen & sở thích', theme: 'city', region: 'daihoc' },
      { name: 'Ký túc xá & Đời sống', sub: 'Đồ dùng, thời tiết & sinh hoạt', theme: 'school', region: 'daihoc' },
      { name: 'Cầu đá & Dạo hồ', sub: 'Kể chuyện, so sánh & trao đổi', theme: 'park', region: 'daihoc' },
      { name: 'Mùa thi & Bứt phá HSK 2', sub: 'Ôn luyện tổng hợp trước khi lên cấp 3', theme: 'campus', region: 'daihoc' },
    ],
    3: [
      { name: 'Ngày đầu đi làm', sub: 'Đồng nghiệp, phòng ban & lịch họp', theme: 'office', region: 'vanphong' },
      { name: 'Nhịp sống Đô thị', sub: 'Thông báo, y tế, kế hoạch & giải quyết việc', theme: 'city', region: 'vanphong' },
      { name: 'Phố ăn uống giờ trưa', sub: 'Tán gẫu, cảm xúc & trải nghiệm', theme: 'market', region: 'vanphong' },
      { name: 'Sân bay & Công tác xa', sub: 'Chuyến bay, hội thảo & tiếp khách', theme: 'airport', region: 'vanphong' },
      { name: 'Vườn trúc cuối tuần', sub: 'Văn hóa, du lịch & thói quen sống', theme: 'bamboo', region: 'vanphong' },
      { name: 'Phòng họp & Thuyết trình', sub: 'Trình bày ý kiến, nguyên nhân – kết quả', theme: 'office', region: 'vanphong' },
      { name: 'Thương lượng & Hợp tác', sub: 'Điều kiện, thỏa thuận & xử lý sự cố', theme: 'harbor', region: 'vanphong' },
      { name: 'Quảng trường Thành phố', sub: 'Tin tức, công nghệ & xã hội', theme: 'city', region: 'vanphong' },
      { name: 'Cửa ngõ Sơn Môn HSK 3', sub: 'Hoàn thiện nền tảng trước nhánh chuyên sâu', theme: 'bamboo', region: 'vanphong' },
    ],
    4: [
      { name: 'Rừng trúc Chuyên sâu', sub: 'Diễn đạt lập luận & nối câu phức', theme: 'bamboo', region: 'tre' },
      { name: 'Phỏng vấn & Sự nghiệp', sub: 'Hồ sơ, kinh nghiệm & kỹ năng làm việc', theme: 'office', region: 'tre' },
      { name: 'Thương trường & Phố thị', sub: 'Kinh tế, tiêu dùng & truyền thông', theme: 'market', region: 'tre' },
      { name: 'Hành trình Xuyên tỉnh', sub: 'Khám phá địa lý, tàu cao tốc & phong tục', theme: 'airport', region: 'tre' },
      { name: 'Hồ sen & Tâm giao', sub: 'Cảm xúc tinh tế, khuyên nhủ & tranh luận', theme: 'park', region: 'tre' },
      { name: 'Khoa học & Đô thị mới', sub: 'Công nghệ, môi trường & sức khỏe', theme: 'city', region: 'tre' },
      { name: 'Thư viện Cổ văn', sub: 'Thành ngữ phổ thông & văn viết chuẩn', theme: 'campus', region: 'tre' },
      { name: 'Cảng lớn & Giao thương', sub: 'Phân tích ưu nhược điểm & giải pháp', theme: 'harbor', region: 'tre' },
      { name: 'Đỉnh cao HSK 4', sub: 'Chặng nước rút sẵn sàng thi chứng chỉ', theme: 'peak', region: 'tre' },
    ],
    bct: [
      { name: 'BCT · Giao tiếp Công sở', sub: 'Chức danh, tiếp khách, điện thoại & lịch hẹn', theme: 'office', region: 'vanphong' },
      { name: 'BCT · Họp hành & Công tác', sub: 'Email, báo cáo, sân bay & nhà máy', theme: 'airport', region: 'vanphong' },
      { name: 'BCT · Báo giá & Xuất cảng', sub: 'Hợp đồng, kho vận, hóa đơn & giao hàng', theme: 'harbor', region: 'vanphong' },
    ],
  };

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
          const L = { code: li + 1, roman: ROMAN[li], n: lv.n, mans: [], isBct, tag: isBct ? 'BCT (A)' : `HSK ${li + 1}`, shortCode: isBct ? 'BCT' : `H${li + 1}` };
          lv.man.forEach((ids, k) => {
            const topic = (lv.topics && lv.topics[k]) || '';
            /* Đánh số màn nối tiếp xuyên suốt từ Cấp I → II → III → IV (m.no = flat.length + 1),
               giữ m.lvNo = k + 1 để URL #/hoc/<cấp>-<lvNo> và tiến độ cũ tương thích 100%. */
            const m = { g: flat.length, lv: L, k, lvNo: k + 1, no: flat.length + 1, topic, words: ids.map(i => words[i]) };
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

  /* ---------- Tiến độ & trí nhớ (giữ nguyên 100% cấu trúc S.saga) ---------- */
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
    return idx === g.m + 1 || !introActive() || isPreview() ? 'todo' : 'lock';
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
  function pos() {
    const g = st(), t = track();
    let base = g.pos[g.std];
    if (!base || !t || base.m < 0) base = g.pos[g.std] = { m: 0, sub: 1, b: 0 };
    if (t && base.m >= t.core) {
      const bk = `${g.std}+${sectKey()}`;
      if (!g.pos[bk]) {
        g.pos[bk] = base.m > t.core && base.m <= t.flat.length
          ? { m: base.m, sub: base.sub || 1, b: base.b || 0 }
          : { m: t.core, sub: 1, b: 0 };
        base.m = t.core; base.sub = 1; base.b = 0;
      }
      let bp = g.pos[bk];
      if (bp.m < t.core || bp.m > t.flat.length) bp = g.pos[bk] = { m: t.core, sub: 1, b: 0 };
      if (!bp.sub || bp.sub < 1) bp.sub = 1;
      else if (bp.sub > SUB_NAMES.length) bp.sub = SUB_NAMES.length;
      return bp;
    }
    if (!base.sub || base.sub < 1) base.sub = 1;
    else if (base.sub > SUB_NAMES.length) base.sub = SUB_NAMES.length;
    return base;
  }
  const mem = hz => st().mem[hz] || null;
  const now = () => Date.now();
  function setMem(hz, l, at = now()) {
    l = Math.max(1, Math.min(5, l));
    const m = st().mem[hz] = { l, d: at + IV[l] };
    S.wordMemory[hz] = { box: Math.min(4, l - 1), lv5: l, due: fmtDate(new Date(m.d)), dueAt: m.d };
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
    /* Đảm bảo chỉ có ĐÚNG 1 màn 'now' trên toàn bản đồ: khi đang ở Nhập môn Pinyin thì HSK 1 Màn 1 là 'todo' */
    if (introActive()) return (m.g === 0 || isPreview()) ? 'todo' : 'lock';
    const p = pos();
    if (m.g < p.m) return 'done';
    if (m.g === p.m) return 'now';
    return m.g === p.m + 1 || isPreview() ? 'todo' : 'lock';
  }
  const manStars = m => m.words.reduce((s, w) => Math.min(s, (mem(w.hz) || { l: 0 }).l), 5);
  /* Quy đổi thang trí nhớ 1..5 thành 1..3 sao hiển thị trên node hoàn thành */
  const stars3 = m => {
    const l = manStars(m);
    if (l >= 4) return 3;
    if (l >= 2) return 2;
    return l >= 1 || m.g < pos().m ? 1 : 0;
  };
  const dueWordsOf = m => m.words.filter(w => isDue(w.hz));
  const dueMans = () => (track() ? track().flat.filter(m => m.g <= pos().m && dueWordsOf(m).length) : []);
  const nextDueAt = () => { let t = Infinity; for (const m of track().flat) for (const w of m.words) { const x = mem(w.hz); if (x && x.d < t) t = x.d; } return t; };
  function blocked() {
    if (introActive() || isPreview()) return false;
    const p = pos(), cur = track().flat[p.m];
    if (!cur || p.sub > 1 || p.b > 0 || manStarted(cur)) return false;
    return dueMans().length >= BLOCK_AT;
  }
  const manOf = (code, lvNo) => { const L = track() && track().levels[code - 1]; return L ? L.mans[lvNo - 1] || null : null; };
  const manBySeq = seq => (track() && track().flat[seq - 1]) || null;
  const label = m => `${m.lv.isBct ? 'BCT' : m.lv.tag} · Màn ${m.no}`;
  const href = m => `${m.lv.code}-${m.lvNo}`;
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
    load, ready: () => !!DATA, track, pos, st, mem, isDue, manState, manStars, stars3, manStarted, dueWordsOf, dueMans, blocked, manOf, manBySeq, label, href,
    learned, known, promote, keep, drop, savePos, finishMan, skipTo, placeAt,
    INTRO_MANS, introActive, introState, finishIntro, skipIntro,
    get PREVIEW() { return isPreview(); }, IV, MEM_NAMES, SUB_NAMES, ROMAN, BLOCK_AT, nextDueAt,
  };

  /* ---------- Chia danh sách màn thành các Chặng ~10 màn theo chủ đề ---------- */
  const LATER_LEVELS = [
    { lvKey: 'H5', tag: 'HSK 5', name: 'Trung cấp 2 · Đọc báo & Công việc', sub: '1.059 từ HSK 5 · kho thẻ & ngữ pháp có sẵn', theme: 'office', go: '#/roadmap/hsk/5', goLabel: 'Mở bộ từ HSK 5 →', bctName: 'BCT (B) · Đàm phán thương mại', bctGo: '#/practice/topic/work', bctGoLabel: 'Luyện đề BCT →' },
    { lvKey: 'H6', tag: 'HSK 6', name: 'Thành thạo công việc', sub: '1.123 từ HSK 6 · thảo luận chuyên sâu', theme: 'bamboo', go: '#/roadmap/hsk/6', goLabel: 'Mở bộ từ HSK 6 →', bctName: 'Hội thoại thương mại nâng cao', bctGo: '#/work/scenes', bctGoLabel: 'Mở 10 tình huống →' },
    { lvKey: 'H7+', tag: 'HSK 7–9', name: 'Đỉnh cao Học thuật & Chuyên ngành', sub: '5.606 từ HSK 7–9', theme: 'peak', go: '#/roadmap/hsk/7', goLabel: 'Mở kho từ HSK 7–9 →' },
  ];

  function buildChapters(T, g, inIntro) {
    const chaps = [];
    let chapNo = 0;
    const isBct = sectKey() === 'bct';

    // Chặng 0 · Nhập môn Pinyin
    chaps.push({
      id: 'chap-0', no: 0, lvKey: 'P0', lvTag: 'Nhập môn',
      title: 'Chặng 0 · Cổng làng Pinyin',
      sub: '4 màn nền móng · 4 thanh điệu, ü, bật hơi, biến điệu & nét chữ',
      theme: 'sunrise', kind: 'intro', mans: INTRO_MANS,
      hasActive: inIntro,
      gate: { title: 'Cổng vào HSK 1', sub: 'Hoàn thành 4 màn Pinyin hoặc bỏ qua nếu đã biết', act: inIntro ? 'skip-intro' : 'scroll-h1', label: inIntro ? 'Vào thẳng HSK 1 →' : 'Tới Chặng 1 ↑' },
    });

    // Các cấp chơi được (HSK 1–4 hoặc HSK 1–3 + BCT A), mỗi chặng ~10 màn
    const activeG = pos().m;
    for (const L of T.levels) {
      const specs = L.isBct ? CHAPTER_THEMES.bct : (CHAPTER_THEMES[L.code] || CHAPTER_THEMES[4]);
      const nMans = L.mans.length;
      const numChaps = Math.max(1, Math.min(specs.length, Math.round(nMans / 10)));
      const baseSize = Math.floor(nMans / numChaps);
      const extra = nMans % numChaps;
      let cursor = 0;
      for (let c = 0; c < numChaps; c++) {
        chapNo++;
        const take = baseSize + (c < extra ? 1 : 0);
        const slice = L.mans.slice(cursor, cursor + take);
        cursor += take;
        const sp = specs[c % specs.length];
        const firstNo = slice[0].no, lastNo = slice[slice.length - 1].no;
        const isLastOfLevel = c === numChaps - 1;
        const hasActive = !inIntro && slice.some(m => m.g === activeG);
        const mockId = L.isBct ? 'bct' : `hsk${L.code}`;
        chaps.push({
          id: `chap-${L.shortCode}-${c + 1}`,
          no: chapNo,
          lvKey: L.shortCode,
          lvCode: L.code,
          lvTag: L.tag,
          isBct: L.isBct,
          isFirstOfLevel: c === 0,
          isBranchStart: L.code === 4 && c === 0,
          title: `Chặng ${chapNo} · ${sp.name}`,
          sub: `${L.tag} · Màn ${firstNo}–${lastNo} · ${sp.sub}`,
          theme: sp.theme,
          kind: 'world',
          mans: slice,
          hasActive,
          gate: isLastOfLevel
            ? { title: `Cổng Thử thách ${L.tag}`, sub: 'Thi thử 3 kỹ năng Nghe · Đọc · Viết hoặc luyện hội thoại ứng dụng', href: `#/thithu/${mockId}`, label: `Thi thử ${L.tag} →`, extraHref: L.isBct ? '#/practice/topic/work' : `#/roadmap/grammar/${L.code}`, extraLabel: L.isBct ? '🎧 Nghe BCT' : `法 Ngữ pháp ${L.tag}`, boss: true }
            : { title: `Mốc cuối Chặng ${chapNo}`, sub: `Ôn nhanh từ vựng Màn ${firstNo}–${lastNo} & củng cố ngữ pháp ${L.tag}`, href: `#/on/${href(slice[slice.length - 1])}`, label: 'Ôn chốt chặng →', extraHref: c % 2 === 0 ? `#/roadmap/grammar/${L.code}` : '#/practice/topic/video', extraLabel: c % 2 === 0 ? `法 Ngữ pháp ${L.tag}` : '🎧 Nghe chép', boss: false },
        });
      }
    }

    // Các cấp cao hơn (H5, H6, H7+) — hiển thị rõ là Kho học liệu nâng cao (không gắn số màn giả)
    for (const lt of LATER_LEVELS) {
      chapNo++;
      const useBct = isBct && lt.bctName;
      chaps.push({
        id: `chap-${lt.lvKey}`, no: chapNo, lvKey: lt.lvKey, lvTag: lt.tag,
        title: `${lt.tag} · ${useBct ? lt.bctName : lt.name}`,
        sub: lt.sub, theme: lt.theme, kind: 'later',
        mans: [
          { no: '词', title: `Thẻ từ ${lt.tag}`, go: useBct ? lt.bctGo : lt.go },
          { no: '法', title: `Ngữ pháp ${lt.tag}`, go: `#/roadmap/grammar/${lt.lvKey === 'H5' ? 5 : 6}` },
          { no: '听', title: `Nghe chép & Đọc`, go: '#/practice' },
        ],
        hasActive: false,
        gate: { title: `Kho học liệu ${lt.tag}`, sub: 'Mở bộ thẻ từ, ngữ pháp & bài luyện chuyên sâu (chưa chia màn Saga)', href: useBct ? lt.bctGo : lt.go, label: useBct ? lt.bctGoLabel : lt.goLabel, boss: false },
      });
    }
    return chaps;
  }

  /* ---------- Hình học đường cong & Render theo cửa sổ nhìn (Windowed Rendering) ---------- */
  const pt = (t, dir, cycles, amp = 26) => ({
    x: 50 + dir * amp * Math.sin(t * Math.PI * 2 * cycles),
    y: 100 - t * 100,
  });
  const trail = (dir, cycles, amp = 26) => {
    let d = '';
    const steps = Math.max(40, cycles * 32);
    for (let k = 0; k <= steps; k++) {
      const q = pt(k / steps, dir, cycles, amp);
      d += (k ? 'L' : 'M') + q.x.toFixed(2) + ' ' + q.y.toFixed(2);
    }
    return d;
  };
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dueIn = ms => { const d = ms - now(); if (d <= 0) return 'bây giờ'; if (d < HOUR) return `${Math.ceil(d / MIN)} phút nữa`; if (d < DAY) return `${Math.round(d / HOUR)} giờ nữa`; return `${Math.round(d / DAY)} ngày nữa`; };

  const LOCK_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
  const CHECK_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>`;
  const STAR_SVG = on => `<svg viewBox="0 0 20 20" width="13" height="13" fill="${on ? '#f59e0b' : 'rgba(148,163,184,.45)'}" aria-hidden="true"><path d="M10 1.6l2.5 5.1 5.6.8-4.1 4 .97 5.6L10 14.4 5.03 17.1 6 11.5l-4.1-4 5.6-.8L10 1.6z"/></svg>`;
  const starsRowHTML = n => `<span class="hj-stars" aria-label="${n}/3 sao">${[1, 2, 3].map(k => STAR_SVG(k <= n)).join('')}</span>`;

  let CHAPTER_MAP = new Map();
  let VIEW_OBS = null, NOW_OBS = null, TOP_OBS = null, SCROLL_CLEANUP = null;

  function cleanupObservers() {
    if (VIEW_OBS) { VIEW_OBS.disconnect(); VIEW_OBS = null; }
    if (NOW_OBS) { NOW_OBS.disconnect(); NOW_OBS = null; }
    if (TOP_OBS) { TOP_OBS.disconnect(); TOP_OBS = null; }
    if (SCROLL_CLEANUP) { SCROLL_CLEANUP(); SCROLL_CLEANUP = null; }
  }

  function renderChapterInner(C, g, T, p, inIntro) {
    const A = window.SAGA_ASSETS;
    const n = C.mans.length;
    const cycles = Math.max(1, Math.round(n / 5.5));
    const dir = C.no % 2 === 0 ? 1 : -1;
    const dPath = trail(dir, cycles, 25);

    let propsHTML = '';
    const stonesHTML = C.mans.map((m, k) => {
      const t = (k + .55) / (n + .15);
      const q = pt(t, dir, cycles, 25);
      const ps = `left:${q.x.toFixed(2)}%;top:${q.y.toFixed(2)}%`;
      const sideCls = q.x > 52 ? 'l' : 'r';

      // Lớp 2: đặt cụm landmark minh họa xen kẽ hai bên khoảng trống đường cong
      if (A && (k % 2 === 0 || n <= 4)) {
        const r = rnd((C.no + 5) * 997 + k * 53 + 17);
        const px = q.x > 50 ? 10 + 5 * r() : 85 + 5 * r();
        const py = Math.max(8, Math.min(92, q.y + (r() - .5) * 3));
        propsHTML += A.propHTML(C.theme, k + C.no, px, py, 82 + Math.round(r() * 20));
      }

      if (C.kind === 'intro') {
        const ss = introState(m.no);
        const mascotSide = sideCls === 'l' ? 'r' : 'l';
        const mascot = ss === 'now' && A ? A.mascotHTML(C.theme, mascotSide) : '';
        return `<button type="button" class="hj-stone ${ss}" data-intro="${m.no}" style="${ps}" aria-label="Nhập môn ${m.code}: ${esc(m.title)}">
          ${mascot}
          <span class="hj-num">${ss === 'done' ? CHECK_SVG : ss === 'lock' ? LOCK_SVG : m.code}</span>
          ${ss === 'done' ? starsRowHTML(3) : ''}
          ${ss === 'now' ? '<span class="hj-you">Bạn ở đây</span>' : ''}
          <span class="hj-words ${sideCls}" aria-hidden="true">${esc(m.preview)}</span>
        </button>`;
      }
      if (C.kind === 'later') {
        return `<button type="button" class="hj-stone todo later" data-go="${esc(m.go)}" style="${ps}" aria-label="${esc(m.title)}">
          <span class="hj-num${m.no >= 100 ? ' d3' : ''}">${m.no}</span>
          <span class="hj-words ${sideCls}" aria-hidden="true">${esc(m.title)}</span>
        </button>`;
      }

      const ss = manState(m);
      const st3 = ss === 'done' ? stars3(m) : 0;
      const due = (ss === 'done' || ss === 'now') && dueWordsOf(m).length > 0;
      const previewTxt = m.topic ? m.topic : m.words.slice(0, 3).map(w => w.hz).join(' ');
      const mascotSide = sideCls === 'l' ? 'r' : 'l';
      const mascot = ss === 'now' && A ? A.mascotHTML(C.theme, mascotSide) : '';
      const said = ss === 'done' ? `đã xong, ${st3}/3 sao${due ? ', đến hạn ôn' : ''}` : ss === 'now' ? `đang học, bước ${p.sub}/${SUB_NAMES.length}` : ss === 'todo' ? 'đã mở' : 'đang khóa';
      return `<button type="button" class="hj-stone ${ss}${due ? ' due' : ''}" data-man="${href(m)}" style="${ps}" aria-label="Màn ${m.no}${m.topic ? ' (' + esc(m.topic) + ')' : ''}, ${said}">
        ${mascot}
        <span class="hj-num${m.no >= 100 ? ' d3' : ''}">${ss === 'done' && !due ? CHECK_SVG : ss === 'lock' ? LOCK_SVG : m.no}</span>
        ${ss === 'done' ? starsRowHTML(st3) : ''}
        ${due ? '<span class="hj-due" aria-hidden="true">⏰ Ôn</span>' : ''}
        ${ss === 'now' ? '<span class="hj-you">Bạn ở đây</span>' : ''}
        <span class="hj-words ${sideCls}" aria-hidden="true">${esc(previewTxt)}</span>
      </button>`;
    }).join('');

    const backdrop = A ? A.chapterBackdropSVG(C.theme, C.no) : '';
    const gate = C.gate;
    const gateBtn = gate.act === 'skip-intro'
      ? `<button type="button" class="hj-gate-btn" data-jh="skip-intro">${esc(gate.label)}</button>`
      : gate.act === 'scroll-h1'
      ? `<button type="button" class="hj-gate-btn" data-scroll-lv="H1">${esc(gate.label)}</button>`
      : `<div class="row" style="gap:6px;flex-wrap:wrap">${gate.extraHref ? `<a class="hj-gate-btn ghost" href="${gate.extraHref}" style="background:var(--hj-card);color:var(--hj-ink);border:1.5px solid var(--hj-card-border);box-shadow:none">${esc(gate.extraLabel)}</a>` : ''}<a class="hj-gate-btn" href="${gate.href}">${esc(gate.label)}</a></div>`;

    const branchSwitch = C.isBranchStart ? `<div class="hj-sect" role="group" aria-label="Chọn nhánh chuyên sâu">
      <button type="button" data-sect="bct" aria-pressed="${sectKey() === 'bct'}"><b>💼 Công việc · BCT (A)</b><small>329 từ thương mại · 25 màn công sở</small></button>
      <button type="button" data-sect="hsk" aria-pressed="${sectKey() === 'hsk'}"><b>🎓 Chứng chỉ HSK 4</b><small>${TR[g.std].levels[3].n} từ HSK 4 · ${TR[g.std].levels[3].mans.length} màn</small></button>
    </div>` : '';

    return `<div class="hj-bg-scene" aria-hidden="true">${backdrop}</div>
      <div class="hj-lane">
        <div class="hj-gate-arch ${gate.boss ? 'boss' : ''}">
          <span class="hj-gate-ic" aria-hidden="true">${gate.boss ? '⛩' : '🚩'}</span>
          <span class="hj-gate-txt"><b>${esc(gate.title)}</b><small>${esc(gate.sub)}</small></span>
          ${gateBtn}
        </div>
        ${branchSwitch}
        <div class="hj-body" style="height:${C.bodyH}px">
          <div class="hj-layer-props" aria-hidden="true">${propsHTML}</div>
          <div class="hj-layer-path"><svg class="hj-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="hj-road-casing" d="${dPath}"/><path class="hj-road-line" d="${dPath}"/></svg></div>
          <div class="hj-layer-nodes">${stonesHTML}</div>
        </div>
        <div class="hj-head-wrap">
          <button type="button" class="hj-head" data-scroll-chap="${esc(C.id)}">
            <span class="hj-seal" aria-hidden="true">${esc(C.lvKey)}</span>
            <span class="hj-head-txt">
              <b>${esc(C.title)}</b>
              <small>${esc(C.sub)}</small>
            </span>
            <span class="hj-head-meta">
              ${A ? A.worldThumbHTML(C.theme) : ''}
            </span>
          </button>
        </div>
      </div>`;
  }

  function hydrateChapter(sec, g, T, p, inIntro) {
    if (!sec || sec.dataset.hydrated === '1') return;
    const C = CHAPTER_MAP.get(sec.dataset.chapId);
    if (!C) return;
    sec.innerHTML = renderChapterInner(C, g, T, p, inIntro);
    sec.dataset.hydrated = '1';
  }

  function scrollToLevel(lvKey) {
    const matches = $$(`.hj-chap[data-lv-key="${lvKey}"]`);
    const sec = matches[matches.length - 1];
    if (!sec) return;
    // Hydrate ngay trước khi cuộn để tránh nhảy bố cục
    hydrateChapter(sec, st(), track(), pos(), introActive());
    sec.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  function scrollToCurrent(behavior = 'smooth') {
    const activeSec = document.querySelector('.hj-chap[data-active-chap="1"]');
    if (activeSec) hydrateChapter(activeSec, st(), track(), pos(), introActive());
    const n = document.querySelector('.hj-stone.now') || activeSec;
    if (n) n.scrollIntoView({ block: 'center', behavior });
  }

  function viewJourney() {
    cleanupObservers();
    if (!DATA) {
      render(`<div class="empty"><span class="hz">路</span><h2>Đang mở bản đồ…</h2></div>`);
      const here = location.hash;
      return load().then(() => { if (location.hash === here) viewJourney(); })
        .catch(() => render(`<div class="empty"><span class="hz">路</span><h2>Chưa tải được hành trình</h2><p>Kiểm tra mạng rồi tải lại trang.</p></div>`));
    }
    const g = st(), T = track(), p = pos(), done = p.m >= T.flat.length, inIntro = introActive();
    const cur = T.flat[Math.min(p.m, T.flat.length - 1)], lv = cur.lv;
    const chaps = buildChapters(T, g, inIntro);
    CHAPTER_MAP = new Map();
    const activeIdx = Math.max(0, chaps.findIndex(c => c.hasActive));
    chaps.forEach((C, idx) => {
      C.idx = idx;
      C.bodyH = Math.max(290, C.mans.length * 86 + 64);
      CHAPTER_MAP.set(C.id, C);
    });

    const dues = dueMans(), block = blocked();
    const gotStars = T.flat.reduce((s, m) => s + (m.g < p.m || manStarted(m) ? stars3(m) : 0), 0);
    const streakNow = typeof currentStreak === 'function' ? currentStreak() : (S.streak || 0);
    const imCur = inIntro ? INTRO_MANS[g.intro.m] : null;
    const activeChap = chaps[activeIdx] || chaps[0];
    const matchVideoLv = inIntro ? 1 : (lv.isBct ? 3 : Math.max(1, Math.min(3, lv.code || 1)));

    // Danh sách nút thanh cấp độ thống nhất theo dữ liệu thật: P0, H1, H2, H3, H4/BCT, H5, H6, H7+
    const railItems = [
      { key: 'P0', label: 'P0', title: 'Chặng 0 · Nhập môn Pinyin' },
      ...T.levels.map(L => ({ key: L.shortCode, label: L.shortCode, title: `${L.tag} (${L.n} từ · ${L.mans.length} màn)` })),
      ...LATER_LEVELS.map(L => ({ key: L.lvKey, label: L.lvKey, title: `${L.tag} · ${L.name}` })),
    ];

    const nSub = SUB_NAMES.length;
    const groups = Math.ceil(cur.words.length / 5);
    const prog = inIntro ? Math.round(g.intro.m / INTRO_MANS.length * 100)
      : done ? 100 : Math.round(((p.sub - 1) + (p.sub === 1 ? (p.b || 0) / groups : 0)) / nSub * 100);
    const steps = `<div class="hj-prog" role="progressbar" aria-label="Tiến độ màn" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${prog}"><i style="width:${prog}%"></i></div>`;
    const firstDue = dues[0];
    const goText = inIntro ? `Nhập môn ${imCur.code} · ${imCur.title}`
      : done ? `Đã xong ${T.name} (${lv.tag})` : `${label(cur)}${cur.topic ? ' · ' + cur.topic : ''}`;
    const goSub = inIntro ? `Màn ${imCur.no}/${INTRO_MANS.length} · Pinyin & nét chữ`
      : done ? 'Ôn lại các màn để đạt 3 sao' : block ? `🔒 ${dues.length} màn đến hạn ôn — ôn trước để mở mới`
      : 'Thang 5 bước · Từ vựng + Câu + Hán Việt → lưu vào Ôn tập';
    const cta = inIntro ? `<a class="hj-btn go" href="#/nhapmon/${imCur.no}">${g.intro.m > 0 ? 'Học tiếp' : 'Học Pinyin'}</a>`
      : block ? `<a class="hj-btn go" href="#/review/run">Ôn đến hạn</a>`
      : done ? (firstDue ? `<a class="hj-btn go" href="#/review/run">Ôn ngay</a>` : '')
      : `<a class="hj-btn go" href="#/hoc/${href(cur)}">${p.sub > 1 || p.b > 0 ? 'Học tiếp' : 'Bắt đầu'}</a>`;
    const nd = !dues.length && T.flat.some(m => manStarted(m)) ? nextDueAt() : Infinity;

    // Render các chặng theo thứ tự từ cao xuống thấp (đáy là Chặng 0, cuộn lên là leo đỉnh)
    const chapsHTML = chaps.slice().reverse().map(C => {
      const eager = Math.abs(C.idx - activeIdx) <= 1;
      const pCol = window.SAGA_ASSETS ? window.SAGA_ASSETS.palOf(C.theme) : { acc: '#3f8f54', sky1: '#e6f5dc', sky2: '#d5ecc7' };
      const estH = C.bodyH + 178;
      return `<section class="hj-chap theme-${C.theme}" data-chap-id="${esc(C.id)}" data-lv-key="${esc(C.lvKey)}" data-chap-title="${esc(C.title)}" data-chap-sub="${esc(C.sub)}" data-active-chap="${C.hasActive ? '1' : '0'}" data-hydrated="${eager ? '1' : '0'}" style="--c:${pCol.acc};min-height:${estH}px">
        ${eager ? renderChapterInner(C, g, T, p, inIntro) : `<div class="hj-lane"><div class="hj-body" style="height:${C.bodyH}px"></div><div class="hj-head-wrap"><button type="button" class="hj-head" data-scroll-chap="${esc(C.id)}"><span class="hj-seal">${esc(C.lvKey)}</span><span class="hj-head-txt"><b>${esc(C.title)}</b><small>${esc(C.sub)}</small></span></button></div></div>`}
      </section>`;
    }).join('');

    const hasSagaProg = !!(S.saga && (S.saga.intro?.m || Object.values(S.saga.pos || {}).some(x => x && (x.m > 0 || x.sub > 1 || x.b > 0))));
    const hasOtherProg = !!(S.xp || S.streak || Object.keys(S.dictationDone || {}).length || Object.keys(S.dcProgress || {}).length || Object.keys(S.wordMemory || {}).length);
    const showOnboard = !S.onboarded && !hasSagaProg && !hasOtherProg;
    const onboardHTML = showOnboard ? `<div class="hj-onboard-backdrop" id="hjOnboard" role="dialog" aria-modal="true" aria-labelledby="hjObTitle">
      <div class="hj-onboard-scrim" data-jh-onboard="dismiss"></div>
      <section class="hj-onboard">
        <div class="hj-onboard-head">
          <div>
            <span class="hj-onboard-kicker">Chào mừng tới HánFlash</span>
            <h2 id="hjObTitle">Bạn muốn bắt đầu từ đâu?</h2>
          </div>
          <button type="button" class="hj-onboard-close" data-jh-onboard="dismiss" aria-label="Đóng">✕</button>
        </div>
        <div class="hj-onboard-grid">
          <a class="hj-onboard-opt" href="#/nhapmon/1" data-jh-onboard="zero">
            <span class="hj-ob-ic hz">零</span>
            <span><b>Mới bắt đầu từ con số 0</b><small>4 màn Pinyin, 4 thanh điệu &amp; nét chữ cơ bản</small></span>
            <span class="hj-ob-go" aria-hidden="true">→</span>
          </a>
          <a class="hj-onboard-opt" href="#/dauvao" data-jh-onboard="placement">
            <span class="hj-ob-ic hz">级</span>
            <span><b>Đã biết sơ HSK 1–3 (Xếp lớp 3 phút)</b><small>Kiểm tra nhanh để mở thẳng đúng chặng của bạn</small></span>
            <span class="hj-ob-go" aria-hidden="true">→</span>
          </a>
          <a class="hj-onboard-opt" href="#/practice/topic/youtube" data-jh-onboard="video">
            <span class="hj-ob-ic">▶</span>
            <span><b>Xem Video &amp; Nghe chép ngay</b><small>Luyện tai qua clip thực tế HSK 1–5 có phụ đề</small></span>
            <span class="hj-ob-go" aria-hidden="true">→</span>
          </a>
        </div>
      </section>
    </div>` : '';

    render(`<div class="hj" data-region="${inIntro ? 'truong' : (lv.isBct ? 'vanphong' : ['truong', 'daihoc', 'vanphong', 'tre'][lv.code - 1] || 'truong')}">
      ${onboardHTML}
      <header class="hj-top">
        <div class="hj-brand">
          <span class="hj-seal" id="hjTopSeal" aria-hidden="true">${esc(activeChap.lvKey)}</span>
          <span><b id="hjTopTitle">${esc(activeChap.title)}</b><small id="hjTopSub">${esc(activeChap.sub)}</small></span>
        </div>
        <div class="hj-stats">
          <a class="hj-pill hj-pill-vid" href="#/practice/video/hsk${matchVideoLv}" title="Mở Video &amp; Nghe chép khớp cấp độ HSK ${matchVideoLv}">▶ Video HSK ${matchVideoLv}</a>
          <span class="hj-pill" title="Chuỗi ngày học">🔥 ${streakNow}</span>
          <span class="hj-pill" title="Tổng sao (1–3 sao/màn)">⭐ ${gotStars}</span>
        </div>
      </header>
      <h1 class="sr-only">Hành trình ${T.name}</h1>

      <div class="hj-toolbar">
        <div class="ms-journey-switch" style="margin:0 0 8px;padding:0;justify-content:flex-start">
          <a class="ms-jsw-btn on" href="#/">🗺️ Bản đồ Màn HSK 3.0 (Từ + Câu)</a>
          <a class="ms-jsw-btn" href="#/cau-giao-tiep">💬 Học theo Câu giao tiếp (你好 · 谢谢老板…)</a>
        </div>
        <div class="hj-std" role="group" aria-label="Chọn chuẩn HSK">${Object.entries(STDS).map(([k, n]) => `<button type="button" data-std="${k}" aria-pressed="${g.std === k}">${n}</button>`).join('')}</div>
        <a class="hj-video-cta" href="#/practice/video/hsk${matchVideoLv}">
          <span class="hj-video-cta-ic" aria-hidden="true">▶</span>
          <span class="hj-video-cta-txt"><b>Video &amp; Nghe chép HSK ${matchVideoLv}</b><small>${matchVideoLv <= 2 ? 'Clip ngắn 10–20 câu khớp cấp độ · nhặt từ vào Ôn tập' : 'Video thực tế · nghe chép & đo tiến bộ theo tuần'}</small></span>
          <span class="hj-video-cta-go" aria-hidden="true">→</span>
        </a>
        ${inIntro ? `<div class="hj-duebar calm">👋 Mới học? Học 4 màn Pinyin hoặc <button type="button" class="hj-inline-link" data-jh="skip-intro">vào thẳng HSK 1</button> · <a class="hj-inline-link" href="#/dauvao">🎯 Xếp lớp 3 phút →</a></div>`
          : dues.length ? `<a class="hj-duebar ${block ? 'block' : ''}" href="${block ? '#/review/session/active/15' : `#/on/${href(firstDue)}`}">⏰ ${dues.length} màn đến hạn ôn${block ? ' · bấm ôn nhanh 15 từ để mở khóa ngay' : ` · ôn ${label(firstDue)}`} →</a>`
          : nd < Infinity ? `<p class="hj-duebar calm">Lần ôn tới: ${dueIn(nd)}</p>` : ''}
      </div>

      <nav class="hj-rail" aria-label="Nhảy nhanh theo cấp độ">${railItems.slice().reverse().map(r => `<button type="button" data-scroll-lv="${esc(r.key)}" class="${r.key === activeChap.lvKey ? 'on' : ''}" title="${esc(r.title)}">${esc(r.label)}</button>`).join('')}</nav>

      <div class="hj-world">${chapsHTML}</div>

      <button type="button" class="hj-back-now" id="hjBackNow" hidden aria-label="Về bài đang học">📍 Về bài đang học</button>

      <div class="hj-go" id="hjGoBar">
        <span class="hj-ic hz" aria-hidden="true">${inIntro ? '拼' : esc(cur.words[0].hz.slice(0, 1))}</span>
        <button type="button" class="hj-got" ${inIntro ? `data-intro-info="${imCur.no}"` : `data-info="${href(cur)}"`} aria-label="Xem nội dung bài đang học">
          <b>${esc(goText)}</b>
          <small>${esc(goSub)}</small>
          ${steps}
        </button>
        ${cta}
      </div>
    </div>`);

    // 1. Windowed hydration: chỉ render SVG & node của các chặng gần khung nhìn
    const chapEls = $$('.hj-chap');
    if ('IntersectionObserver' in window) {
      VIEW_OBS = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (en.isIntersecting) hydrateChapter(en.target, st(), track(), pos(), introActive());
        }
      }, { rootMargin: '1100px 0px' });
      chapEls.forEach(el => VIEW_OBS.observe(el));
    }

    // 2. Đồng bộ tiêu đề động & rail cấp độ theo chặng nằm gần giữa màn hình nhất + tự thu gọn thẻ đáy khi người dùng cuộn
    const syncHeaderByScroll = () => {
      const mid = window.innerHeight * 0.42;
      let best = null, bestDist = Infinity;
      for (const el of chapEls) {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        const dist = (r.top <= mid && r.bottom >= mid) ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
        if (dist < bestDist) { bestDist = dist; best = el; }
      }
      if (!best) return;
      const seal = $('#hjTopSeal'), tt = $('#hjTopTitle'), sub = $('#hjTopSub');
      if (seal) seal.textContent = best.dataset.lvKey;
      if (tt) tt.textContent = best.dataset.chapTitle;
      if (sub) sub.textContent = best.dataset.chapSub;
      $$('.hj-rail button').forEach(b => b.classList.toggle('on', b.dataset.scrollLv === best.dataset.lvKey));
    };

    // 3. Nút nổi "Về bài đang học" khi node hiện tại ra khỏi khung nhìn
    if ('IntersectionObserver' in window) {
      const nowNode = $('.hj-stone.now');
      const backBtn = $('#hjBackNow');
      if (nowNode && backBtn) {
        NOW_OBS = new IntersectionObserver(entries => {
          const vis = entries[0] && entries[0].isIntersecting;
          backBtn.hidden = !!vis;
        }, { threshold: 0.1 });
        NOW_OBS.observe(nowNode);
      }
    }

    // Cuộn ngay đến màn hiện tại (nơi Linh vật Gấu trúc đứng), sau đó mới lắng nghe cuộn của người dùng
    scrollToCurrent('instant');
    let lastY = window.scrollY, raf = 0, idleTm = null, readyScroll = false;
    const goBar = $('#hjGoBar');
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        syncHeaderByScroll();
        if (!readyScroll || !goBar) return;
        const y = window.scrollY;
        if (Math.abs(y - lastY) > 14) {
          goBar.classList.add('compact');
          lastY = y;
        }
        clearTimeout(idleTm);
        idleTm = setTimeout(() => {
          if (goBar && !goBar.matches(':hover')) goBar.classList.remove('compact');
        }, 1800);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    SCROLL_CLEANUP = () => { window.removeEventListener('scroll', onScroll); clearTimeout(idleTm); if (raf) cancelAnimationFrame(raf); };
    requestAnimationFrame(() => {
      scrollToCurrent('instant');
      syncHeaderByScroll();
      setTimeout(() => { lastY = window.scrollY; readyScroll = true; }, 220);
    });
  }

  function viewMore() {
    const items = [
      ['#/tools', '练', 'Phòng luyện 15 kỹ năng', 'Thanh điệu, zh/z, chữ dễ nhầm, viết trí nhớ, BCT'],
      ['#/tools/pitch', '声', 'Đường cong thanh điệu', 'Thu âm & soi cao độ so với 4 thanh chuẩn'],
      ['#/doc', '藏', 'Tàng Kinh Các · Bài đọc', 'Truyện & đoạn chat WeChat HSK 1–4, chạm tra từ'],
      ['#/thithu', '考', 'Xếp lớp & Thi thử', 'Xếp lớp 3 phút · Thi thử Nghe – Đọc – Viết'],
      ['#/nhapmon/1', '拼', 'Nhập môn Pinyin & Nét chữ', '4 thanh, ü, bật hơi, zh/ch/sh, biến điệu'],
      ['#/alphabet', '表', 'Bảng ghép âm Pinyin', 'Thanh mẫu × vận mẫu bấm nghe 4 thanh'],
      ['#/roadmap/grammar/1', '法', 'Ngữ pháp HSK 1–6', 'Cấu trúc ngắn gọn, ví dụ & bài tập 3 mức'],
      ['#/work', '工', 'Tiếng Trung công việc', '156 từ công sở & 10 tình huống hội thoại'],
      ['#/folders', '夹', 'Thư mục từ riêng', 'Tạo bộ từ theo công việc, dán danh sách'],
      ['#/chars', '字', '100 chữ Hán nền tảng', 'Cấu tạo hình thanh & tập viết từng chữ'],
      ['#/guide', '道', 'Cách học & ghi nhớ', '7 nguyên tắc nhớ lâu cho người Việt'],
      ['#/settings', '设', 'Cài đặt & Đồng bộ', 'Tài khoản, sáng/tối, xuất tiến độ'],
      ['#/about', '信', 'Giới thiệu & Phím tắt', 'Về HánFlash & quyền riêng tư'],
    ];
    render(`<div class="jm"><h1>Học liệu &amp; Mở rộng</h1>
      <div class="jm-grid">${items.map(([h, hz, t, s]) => `<a class="card jm-item" href="${h}"><span class="hz">${hz}</span><span><b>${t}</b><small>${s}</small></span></a>`).join('')}</div></div>`);
  }

  document.addEventListener('click', e => {
    if (!e.target.closest('.hj') || !DATA) return;
    const ob = e.target.closest('[data-jh-onboard]');
    if (ob) {
      const path = ob.dataset.jhOnboard || 'dismiss';
      S.onboarded = true;
      save();
      if (window.HF_TRACK) window.HF_TRACK('onboarding_pick', { path });
      const box = document.getElementById('hjOnboard');
      if (path === 'dismiss') {
        e.preventDefault();
        if (box) box.remove();
      } else if (box) {
        box.hidden = true;
      }
      return;
    }
    if (e.target.closest('#hjBackNow')) return scrollToCurrent('smooth');
    const goBar = e.target.closest('#hjGoBar.compact');
    if (goBar && !e.target.closest('a, button')) { goBar.classList.remove('compact'); return; }
    if (e.target.closest('[data-jh="skip-intro"]')) {
      skipIntro(); toast('Đã mở Chặng 1 · HSK 1! Bạn vẫn có thể xem lại Pinyin bất cứ lúc nào.');
      return viewJourney();
    }
    const sd = e.target.closest('[data-std]');
    if (sd) { st().std = sd.dataset.std; save(); return viewJourney(); }
    const sb = e.target.closest('[data-sect]');
    if (sb) {
      st().sect = sb.dataset.sect; save();
      toast(st().sect === 'bct' ? 'Đã chuyển Cấp 4 sang nhánh Công việc · BCT (A)' : 'Đã chuyển Cấp 4 sang nhánh Chứng chỉ HSK 4');
      viewJourney();
      return scrollToLevel(st().sect === 'bct' ? 'BCT' : 'H4');
    }
    const sl = e.target.closest('[data-scroll-lv]');
    if (sl) return scrollToLevel(sl.dataset.scrollLv);
    const sc = e.target.closest('[data-scroll-chap]');
    if (sc) {
      const el = document.querySelector(`.hj-chap[data-chap-id="${sc.dataset.scrollChap}"]`);
      if (el) { hydrateChapter(el, st(), track(), pos(), introActive()); el.scrollIntoView({ behavior: 'smooth', block: 'end' }); }
      return;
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
    if (introActive() && m.g === 0 && !isPreview()) {
      return `<button class="hj-btn ghost" data-sheet-skip-intro="${href(m)}">Đã biết Pinyin → Học ngay màn này</button>`;
    }
    if (s === 'done') return `<a class="hj-btn go" href="#/on/${href(m)}">Ôn lại màn này</a>`;
    if (s === 'now') return blocked() ? `<a class="hj-btn go" href="#/review/session/active/15">⏰ Ôn nhanh 15 từ để mở khóa →</a>`
      : `<a class="hj-btn go" href="#/hoc/${href(m)}">${p.sub > 1 || p.b > 0 ? 'Học tiếp' : 'Học ngay'}</a>`;
    if (isPreview()) return `<a class="hj-btn go" href="#/hoc/${href(m)}">Học thử (Dev)</a>`;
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
      <header><span class="hj-seal" aria-hidden="true">P0</span><span><b id="hj-sheet-t">Nhập môn ${im.code} · ${esc(im.title)}</b><small>${esc(im.sub)}</small></span>
        ${ss === 'done' ? starsRowHTML(3) : ''}<button type="button" class="hj-sheet-x" aria-label="Đóng">✕</button></header>
      <ol class="hj-sheet-steps"><li><b>1</b> Nghe & đối chiếu âm</li><li><b>2</b> Luyện phân biệt</li><li><b>3</b> ${im.writes ? 'Cầm bút viết 5 chữ' : 'Tập gõ Pinyin'}</li></ol>
      <ul class="hj-sheet-words">${im.cards.map(c => `<li style="grid-column:1/-1"><span class="hz">${esc(c.hz)}</span><small>${esc(c.py)} · ${esc(c.badge)}</small><span class="vs">${esc(c.vi.split('\n')[0])}</span></li>`).join('')}</ul>
      <div class="hj-sheet-act">${ss === 'lock' && !isPreview() ? `<p class="hj-note">🔒 Hoàn thành màn N${no - 1} trước để mở màn này</p>` : `<a class="hj-btn go" href="#/nhapmon/${no}">${ss === 'done' ? 'Ôn lại màn này' : 'Học ngay →'}</a>`}</div></div>`;
    document.body.appendChild(el);
    el.querySelector('.hj-sheet-x').focus();
  }
  function showSheet(m) {
    if (!m) return;
    closeSheet();
    const ss = manState(m), st3 = ss === 'done' ? stars3(m) : 0;
    const el = document.createElement('div');
    el.className = 'hj-sheet';
    el.innerHTML = `<div class="hj-sheet-in" role="dialog" aria-modal="true" aria-labelledby="hj-sheet-t">
      <header><span class="hj-seal" aria-hidden="true">${esc(m.lv.shortCode)}</span>
        <span><b id="hj-sheet-t">${label(m)}${m.topic ? ' · ' + esc(m.topic) : ''}</b><small>${m.lv.tag} · ${m.words.length} từ mới${ss === 'done' ? ` · ${st3}/3 sao` : ''}</small></span>
        ${ss === 'done' ? starsRowHTML(st3) : ''}
        <button type="button" class="hj-sheet-x" aria-label="Đóng">✕</button></header>
      <ol class="hj-sheet-steps">${SUB_NAMES.map((n, k) => `<li><b>${m.no}.${k + 1}</b> ${n}</li>`).join('')}</ol>
      <ul class="hj-sheet-words">${m.words.map(w => `<li data-action="word" data-hz="${esc(w.hz)}" style="cursor:pointer" title="Bấm để xem bộ thủ & nét chữ"><span class="hz">${esc(w.hz)}</span><small>${pyHTML(w.py)}</small><span class="vs">${esc(w.vs)}${w.tip ? ' 💡' : ''}</span></li>`).join('')}</ul>
      <div class="hj-sheet-act" style="gap:8px;flex-wrap:wrap"><a class="hj-btn ghost" href="#/practice/video/hsk${m.lv.isBct ? 3 : Math.max(1, Math.min(3, m.lv.code || 1))}">▶ Video HSK ${m.lv.isBct ? 3 : Math.max(1, Math.min(3, m.lv.code || 1))}</a>${sheetAction(m)}</div></div>`;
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
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeSheet();
      const ob = document.getElementById('hjOnboard');
      if (ob) {
        S.onboarded = true; save();
        if (window.HF_TRACK) window.HF_TRACK('onboarding_pick', { path: 'dismiss' });
        ob.remove();
      }
    }
  });
  window.addEventListener('hashchange', () => { closeSheet(); cleanupObservers(); });

  load().catch(() => {});
  routes.unshift([/^$/, viewJourney], [/^them$/, viewMore], [/^homnay$/, () => viewHome()],
    [/^hoc\/(\d+)$/, m => {
      const go = () => { const target = manBySeq(+m[1]); location.hash = target ? `#/hoc/${href(target)}` : '#/'; };
      DATA ? go() : load().then(go).catch(() => { location.hash = '#/'; });
    }],
    [/^hoc\/\d+\.\d+$/, () => { location.hash = '#/'; }]);
  navKey = h => !h || /^(hoc|on|nhay|nhapmon|viet-man)\//.test(h) ? 'home'
    : /^tools\/dict/.test(h) ? 'dict'
    : /^review/.test(h) ? 'review'
    : /^(practice|tools|quiz\/deck|dauvao|thithu|doc)/.test(h) ? 'practice'
    : 'them';
})();
