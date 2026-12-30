'use strict';
/* =========================================================
   HánFlash — Dữ liệu chuẩn Giáo trình HSK 3.0 (GF 0025-2021):
   1. Tài liệu Gợi ý cách viết chữ Hán bằng tiếng Việt (7 quy tắc bút thuận,
      kết cấu chữ, tên bộ thủ tiếng Việt, chiết tự dễ nhớ & danh mục chữ viết tay HSK 3.0).
   2. Danh mục cảnh báo từ đồng âm Hán Việt khác nghĩa ("bẫy nghĩa").
   3. Bộ chặng Câu giao tiếp thực chiến cho Hành trình (Từ + Câu song hành).
   4. Kho Thư mục Chủ đề có sẵn cho tab Ôn tập (Nấu ăn, CNTT, Xuất nhập khẩu,
      Tình yêu, Công sở, Mua sắm & Đời sống — mỗi thư mục gồm cả Từ vựng & Câu).
   ========================================================= */
window.HF_MASTERY_DATA = (function () {
  /* 7 Quy tắc bút thuận chuẩn Giáo trình HSK 3.0 (GF 0025-2021) */
  const STROKE_RULES_HSK30 = [
    { id: 'r1', title: '① Ngang trước, sổ sau', ex: '十 · 干 · 王', desc: 'Viết các nét ngang (一) từ trái sang phải trước, rồi mới kéo nét sổ (丨) từ trên xuống.' },
    { id: 'r2', title: '② Phẩy trước, mác sau', ex: '人 · 八 · 天', desc: 'Nét phẩy nghiêng trái (丿) viết trước để lấy đà, nét mác nghiêng phải (㇏) viết sau cho chữ vững.' },
    { id: 'r3', title: '③ Trên trước, dưới sau', ex: '三 · 早 · 星', desc: 'Các thành phần xếp theo chiều dọc luôn viết lần lượt từ tầng trên xuống tầng dưới.' },
    { id: 'r4', title: '④ Trái trước, phải sau', ex: '你 · 好 · 明', desc: 'Chữ ghép trái–phải: viết bộ bên trái gọn lại trước, phần bên phải mở rộng viết sau.' },
    { id: 'r5', title: '⑤ Ngoài trước, trong sau', ex: '月 · 同 · 问', desc: 'Chữ có khung bao 2–3 phía (trừ bộ Sước 辶): dựng khung ngoài trước rồi mới điền phần trong.' },
    { id: 'r6', title: '⑥ Vào trước, đóng đáy sau', ex: '口 · 国 · 回', desc: 'Chữ đóng kín 4 phía: viết 3 cạnh ngoài trước → viết nhân bên trong → kéo nét ngang đóng đáy cuối cùng.' },
    { id: 'r7', title: '⑦ Giữa trước, hai bên sau (và 辶 viết cuối)', ex: '小 · 水 · 这', desc: 'Chữ đối xứng viết trục giữa trước rồi tới trái–phải. Riêng chữ có bộ Sước (辶: 这, 道, 远) luôn viết phần trong trước, bộ 辶 sau cùng.' },
  ];

  /* Từ điển tên Bộ thủ & ý nghĩa tiếng Việt chuẩn dễ nhớ */
  const RADICAL_VI = {
    '亻': 'Nhân đứng (con người)', '人': 'Nhân (con người)', '女': 'Nữ (phụ nữ, phái nữ)',
    '子': 'Tử (con cái, trẻ nhỏ)', '口': 'Khẩu (cái miệng, lời ăn tiếng nói)', '囗': 'Vi (vòng vây, biên giới bao quanh)',
    '讠': 'Ngôn (lời nói, ngôn ngữ)', '言': 'Ngôn (lời nói)', '氵': 'Thủy (nước, chất lỏng)',
    '水': 'Thủy (nước)', '冫': 'Băng (nước đá, giá lạnh)', '扌': 'Thủ (bàn tay, động tác tay)',
    '手': 'Thủ (bàn tay)', '忄': 'Tâm đứng (tâm tư, cảm xúc)', '心': 'Tâm (trái tim, suy nghĩ)',
    '木': 'Mộc (cây cối, đồ gỗ)', '林': 'Lâm (rừng cây)', '艹': 'Thảo đầu (cỏ cây, hoa lá)',
    '日': 'Nhật (mặt trời, ngày, thời gian)', '月': 'Nguyệt (mặt trăng, tháng, hoặc bộ Nhục chỉ cơ thể)',
    '火': 'Hỏa (ngọn lửa)', '灬': 'Hỏa bốn chấm (lửa đun nấu bên dưới)', '土': 'Thổ (đất đai, nền đất)',
    '钅': 'Kim (kim loại, tiền bạc)', '金': 'Kim (vàng, kim loại)', '饣': 'Thực (đồ ăn, lương thực)',
    '食': 'Thực (ăn uống)', '宀': 'Miên (mái nhà che chở)', '广': 'Nghiễm (mái hiên, tòa nhà rộng)',
    '厂': 'Hán (sườn núi, nhà xưởng)', '辶': 'Sước (bước đi trên đường)', '走': 'Tẩu (đi bộ, di chuyển)',
    '足': 'Túc (bàn chân)', '车': 'Xa (xe cộ, phương tiện)', '门': 'Môn (cánh cửa)',
    '目': 'Mục (đôi mắt, nhìn ngắm)', '耳': 'Nhĩ (cái tai, lắng nghe)', '见': 'Kiến (nhìn thấy)',
    '贝': 'Bối (vỏ sò cổ, tiền tài, mua bán)', '巾': 'Cân (khăn vải)', '衤': 'Y (quần áo, trang phục)',
    '衣': 'Y (áo quần)', '礻': 'Thị (thờ cúng, lễ nghi, phúc lành)', '疒': 'Nạch (ốm đau, bệnh tật)',
    '⺮': 'Trúc (tre trúc)', '竹': 'Trúc (tre trúc)', '纟': 'Mịch (sợi tơ, gắn kết)',
    '攵': 'Phộc (tay cầm gậy gõ nhẹ, hành động)', '力': 'Lực (sức mạnh)', '刀': 'Đao (con dao)',
    '刂': 'Đao đứng (dao cắt, sắc bén)', '阝': 'Ấp/Phụ (gò đồi hoặc vùng đất, thành phố)',
    '雨': 'Vũ (cơn mưa, thời tiết)', '风': 'Phong (cơn gió)', '马': 'Mã (con ngựa)',
    '鸟': 'Điểu (chim chóc)', '鱼': 'Ngư (con cá)', '犬': 'Khuyển (con chó)',
    '犭': 'Khuyển (thú bốn chân)', '牛': 'Ngưu (con trâu/bò)', '羊': 'Dương (con dê)',
    '虫': 'Trùng (côn trùng)', '田': 'Điền (ruộng đồng)', '山': 'Sơn (núi non)',
    '石': 'Thạch (đá)', '禾': 'Hòa (cây lúa)', '米': 'Mễ (hạt gạo)',
    '页': 'Hiệt (đầu người, trang giấy)', '欠': 'Khiếm (há miệng, thiếu nợ)', '立': 'Lập (đứng thẳng)',
    '穴': 'Huyệt (hang động, khoảng không)', '皿': 'Mãnh (bát đĩa, đồ đựng)', '王': 'Ngọc/Vương (đá quý, vua)',
    '玉': 'Ngọc (viên ngọc quý)', '寸': 'Thốn (tấc tay, chừng mực)', '彳': 'Xích (bước chân trái, đường phố)',
  };

  /* Gợi ý chiết tự tiếng Việt dễ nhớ cho các chữ trọng tâm HSK 3.0 */
  const CHAR_MNEMONICS_VI = {
    '你': 'Bên trái là người (亻), bên phải là 尔 (nhĩ · gợi âm nǐ) → chỉ người đối diện với mình (“bạn”).',
    '好': 'Phụ nữ (女) có con nhỏ (子) ở bên cạnh là điều tốt đẹp, an lành (“hảo” = tốt).',
    '您': 'Đặt chữ bạn (你) ở trên trái tim (心) để thể hiện sự kính trọng (“ngài / thầy cô”).',
    '谢': 'Dùng lời nói (讠) kết hợp tấm thân (身) biết giữ chừng mực (寸) để cảm tạ (“tạ” = cảm ơn).',
    '老': 'Hình ảnh người lớn tuổi tóc dài chống gậy — chỉ bậc trưởng bối, thầy cô hoặc sự dày dạn.',
    '师': 'Bên trái là nét sổ & phẩy gọn, bên phải có khăn/cờ chỉ huy (币) — bậc thầy dẫn dắt.',
    '板': 'Bộ Mộc (木 · gỗ) ghép phần âm 反 (phản → bǎn) → tấm gỗ; 老板 (lão bản) là ông/bà chủ.',
    '我': 'Tay cầm vũ khí cổ (戈) tự bảo vệ mình → đại từ “tôi / mình” (7 nét, chú ý nét phẩy đầu tiên).',
    '是': 'Mặt trời (日) chiếu thẳng chính xác (正) ở dưới → “đúng là, chính là”.',
    '不': 'Một nét ngang chắn trên, chim bay lên chạm trời chưa xuống → từ phủ định “không”.',
    '人': 'Hai nét phẩy và mác tựa vào nhau như dáng người đứng vững trên hai chân.',
    '大': 'Người (人) dang rộng hai cánh tay hết cỡ (一) → “to lớn”.',
    '小': 'Một nét sổ móc ở giữa, hai chấm nhỏ tách sang hai bên → “nhỏ bé”.',
    '口': 'Hình vuông mô phỏng khuôn miệng đang mở (3 nét: sổ trái → ngang gập → đóng đáy).',
    '日': 'Hình mặt trời có một vạch sáng ở giữa (4 nét: vào trong trước rồi mới đóng đáy).',
    '月': 'Hình vầng trăng khuyết (4 nét: phẩy dài bên trái → ngang gập móc → 2 nét ngang trong).',
    '明': 'Mặt trời (日) đứng cạnh mặt trăng (月) → tỏa sáng rực rỡ, minh bạch, ngày mai (明天).',
    '休': 'Con người (亻) tựa lưng vào gốc cây (木) → “nghỉ ngơi”.',
    '看': 'Đưa bàn tay (手 biến thể ở trên) che lên trên con mắt (目) để nhìn ra xa → “nhìn, xem, đọc”.',
    '听': 'Dùng miệng (口) hỏi và tai lắng nghe kỹ lưỡng như cân đong (斤) → “nghe”.',
    '说': 'Lời nói (讠) trao đổi làm người nghe vui lòng (兑) → “nói chuyện”.',
    '话': 'Lời nói (讠) phát ra từ đầu lưỡi (舌) → “lời nói, câu chuyện”.',
    '学': 'Ba chấm sáng tri thức ở trên mái trường (冖), đứa trẻ (子) ngồi dưới học bài → “học”.',
    '生': 'Mầm cây vươn lên khỏi mặt đất (土) đầy sức sống → “sinh sôi, học sinh, cuộc sống”.',
    '国': 'Viên ngọc quý (玉) được bảo vệ trong đường biên giới 4 phía (囗) → “quốc gia, đất nước”.',
    '家': 'Dưới mái nhà (宀) có nuôi heo/gia súc (豕) — biểu tượng an cư thời xưa → “nhà, gia đình”.',
    '水': 'Dòng nước chảy ở giữa (亅), hai bên là bọt nước tung tóe (viết nét giữa trước, trái rồi phải sau).',
    '吃': 'Dùng cái miệng (口) để thưởng thức đồ ăn (乞 gợi âm) → “ăn”.',
    '喝': 'Cái miệng (口) khát nước dưới nắng (日) phải uống ngay → “uống”.',
    '茶': 'Trên là lá cỏ non (艹), giữa là người (人) hái từ cây gỗ (木) dưới đồi → “trà / chè”.',
    '饭': 'Bộ Thực (饣 · đồ ăn) + phần âm 反 (phản → fàn) → “cơm, bữa ăn”.',
    '汤': 'Bộ Thủy (氵 · nước) + phần âm 昜 (dương → tāng) → “canh, súp” (cẩn thận khác nghĩa cổ “thang”).',
    '买': 'Một nét ngang móc như chiếc giỏ đội lên đầu (头) đem đồ về → “mua” (6 nét, không có chữ 十).',
    '卖': 'Có thêm chữ thập (十) trên đầu chữ 买: hàng dư mang ra chợ bán đi → “bán”.',
    '钱': 'Bộ Kim (钅 · kim loại) + hai cây giáo nhỏ (戋 gợi âm qián) bảo vệ kho bạc → “tiền”.',
    '贵': 'Phía dưới có bộ Bối (贝 · tiền tài quý giá) → “đắt, quý giá”.',
    '走': 'Phía trên là mặt đất (土), phía dưới là bàn chân (止) bước đi → “đi bộ, rời đi”.',
    '跑': 'Bàn chân (⻊) cuộn tròn (包 gợi âm pǎo) phóng nhanh → “chạy”.',
    '这': 'Chữ Văn (文) viết trước, bộ Sước (辶 · bước đi) đỡ bên dưới viết sau cùng → “này, đây”.',
    '那': 'Bên trái như bước ngoặt, bên phải bộ Ấp (阝 · vùng đất) → “kia, đó”.',
    '爱': 'Tay (爫) trao yêu thương dưới mái nhà (冖) gửi trọn cho bạn hữu (友) → “yêu, thích”.',
    '想': 'Hình bóng cây (木) hiện trong mắt (目) đặt lên trái tim (心) → “nhớ nhung, suy nghĩ, muốn”.',
    '请': 'Lời nói (讠) trong sáng xanh mát (青 gợi âm qǐng) → “xin mời, làm ơn”.',
    '问': 'Đứng trước cánh cửa (门) mở miệng (口) hỏi thăm → “hỏi” (ngoài 门 trước, trong 口 sau).',
    '回': 'Vòng ngoài lớn (囗) bao vòng trong nhỏ (口) → “quay về” (đóng đáy vòng ngoài cuối cùng).',
  };

  /* 300 chữ viết tay nền tảng Sơ cấp theo chuẩn Giáo trình HSK 3.0 (GF 0025-2021 手写汉字表) */
  const HSK30_HANDWRITING_CHARS = new Set([
    ...'一二三四五六七八九十百千万零个口日月水火木金土人大小上下中左右前后里外男女老少子女爸妈哥姐弟妹夫妻儿友师同学生我你他她它们这那哪谁什怎么多少几岁年时分点半今明昨早晚天星期的了着过吗呢吧啊不没很太真都也还就才只更最和跟比在从到向往对给把被让叫请问说讲读听写看司见知觉想爱喜吃喝买买卖钱块元毛贵便宜好坏新旧快慢长短高低远近冷热忙累饱饿对错白黑红黄蓝绿衣裤鞋帽饭菜茶水牛奶果肉鱼蛋汤面米糖盐药病医家房门窗桌椅床灯书本笔纸字词句课校班店车船飞机路站国城村山河海花草树风雪雨云晴阴电视话网机脑手目耳鼻嘴心身体头脸脚走跑坐站住睡醒开关闭进出上来下回过到去拿放带穿戴洗做工作学习教帮找等用要会能可以应该得想愿希望谢客气再见对不起姓名字号事情东西地方方向问题意思礼貌安全健康快乐高兴漂亮干净清楚容易难简单重要特别一样一起一定一直已经正在马上常常有时候非常'
  ].filter(c => /[\u3400-\u9fff]/.test(c)));

  /* Từ đồng âm Hán Việt khác nghĩa / bẫy nghĩa (False Friends) */
  const FALSE_FRIENDS_HV = {
    '走': 'Hán Việt là “tẩu”, nhưng tiếng Trung hiện đại nghĩa là ĐI BỘ / rời đi (chạy là 跑 pǎo).',
    '汤': 'Hán Việt là “thang”, nhưng nghĩa thông dụng là CANH / SÚP (không phải thuốc thang hay nước sôi).',
    '便宜': 'Hán Việt là “tiện nghi”, nhưng nghĩa là RẺ (đồ tiện nghi dùng 方便 / 设施).',
    '小心': 'Hán Việt là “tiểu tâm”, nghĩa là CẨN THẬN / coi chừng (không phải hẹp hòi).',
    '爱人': 'Hán Việt là “ái nhân”, ở Trung Quốc đại lục dùng chỉ VỢ hoặc CHỒNG hợp pháp (không phải nhân tình).',
    '小姐': 'Hán Việt là “tiểu thư”, nghĩa là CÔ / chị (gọi nhân viên nữ dễ gây hiểu nhầm, nên gọi 美女 hoặc 服务员).',
    '先生': 'Hán Việt là “tiên sinh”, nghĩa là ÔNG / ANH hoặc CHỒNG tôi (我先生).',
    '东西': 'Hán Việt là “đông tây”, ghép lại đọc thanh nhẹ dōngxi nghĩa là ĐỒ ĐẠC / THỨ (không phải hướng đông tây).',
    '意思': 'Hán Việt là “ý tứ”, nghĩa rất rộng: Ý NGHĨA, THÚ VỊ (有意思) hoặc NGẠI QUÁ (不好意思).',
    '手纸': 'Hán Việt là “thủ chỉ”, nghĩa thực tế là GIẤY VỆ SINH (khăn giấy ăn dùng 纸巾).',
    '大方': 'Hán Việt là “đại phương”, nghĩa là HÀO PHÓNG / tự nhiên (không phải phương hướng lớn).',
    '生气': 'Hán Việt là “sinh khí”, nghĩa là TỨC GIẬN (không phải tràn đầy sức sống).',
    '难过': 'Hán Việt là “nan quá”, nghĩa là BUỒN BÃ (khó đi qua dùng 难走).',
    '讨厌': 'Hán Việt là “thảo yếm”, nghĩa là ĐÁNG GHÉT / chán ghét.',
    '随便': 'Hán Việt là “tùy tiện”, thường mang nghĩa tích cực là TÙY Ý / CỨ TỰ NHIÊN (không hẳn chê cẩu thả).',
    '紧张': 'Hán Việt là “khẩn trương”, nghĩa là HỒI HỘP / CĂNG THẲNG (nhanh lên dùng 赶紧).',
    '热闹': 'Hán Việt là “nhiệt náo”, nghĩa là NHỘN NHỊP / ĐÔNG VUI (không phải ồn ào khó chịu).',
    '厉害': 'Hán Việt là “lợi hại”, thường dùng khen GIỎI QUÁ / ĐỈNH THẬT!',
    '工作': 'Hán Việt là “công tác”, nghĩa là CÔNG VIỆC / ĐI LÀM hằng ngày (đi công tác xa là 出差 chūchāi).',
    '检讨': 'Hán Việt là “kiểm thảo”, nghĩa là TỰ KIỂM ĐIỂM lỗi lầm.',
  };

  /* Tự động phân tích quy tắc viết chuẩn Giáo trình HSK 3.0 bằng tiếng Việt cho bất kỳ chữ Hán nào */
  function buildWritingGuide(ch, charObj) {
    const o = charObj || (typeof CHARS !== 'undefined' && CHARS[ch]) || {};
    const decomp = String(o.decomp || '');
    const rad = o.radical || '';
    const radDesc = RADICAL_VI[rad] ? `Bộ <b>${rad}</b> — ${RADICAL_VI[rad]}` : (rad ? `Bộ thủ: <b>${rad}</b>` : 'Chữ độc thể cơ bản');
    const isCoreHandwrite = HSK30_HANDWRITING_CHARS.has(ch);

    let structName = 'Chữ độc thể (独体字)';
    let rule = STROKE_RULES_HSK30[0];
    if (decomp.includes('辶') || decomp.includes('廴') || rad === '辶') {
      structName = 'Bán bao vây góc dưới trái (có bộ Sước 辶)';
      rule = { title: 'Quy tắc HSK 3.0: Trong trước, bộ Sước (辶) sau cùng', desc: 'Viết toàn bộ phần chữ bên trên/phải trước, cuối cùng mới viết bộ Sước (辶: chấm → ngang gập cong → mác kéo dài đỡ đáy).' };
    } else if (decomp.startsWith('⿰')) {
      structName = 'Kết cấu Trái – Phải (左右结构)';
      rule = STROKE_RULES_HSK30[3];
    } else if (decomp.startsWith('⿲')) {
      structName = 'Kết cấu Trái – Giữa – Phải (左中右结构)';
      rule = { title: 'Quy tắc HSK 3.0: Trái → Giữa → Phải', desc: 'Chia chữ làm 3 cột hẹp cân đối, viết lần lượt từ bên trái sang phần giữa rồi kết thúc ở bên phải.' };
    } else if (decomp.startsWith('⿱') || decomp.startsWith('⿳')) {
      structName = 'Kết cấu Trên – Dưới (上下结构)';
      rule = STROKE_RULES_HSK30[2];
    } else if (decomp.startsWith('⿴') || ch === '口' || ch === '日' || ch === '四') {
      structName = 'Kết cấu Bao kín bốn phía (全包围结构)';
      rule = STROKE_RULES_HSK30[5];
    } else if (/^[⿵⿷⿸⿹]/.test(decomp)) {
      structName = 'Kết cấu Bán bao vây (半包围结构)';
      rule = STROKE_RULES_HSK30[4];
    } else if (ch === '小' || ch === '水' || ch === '办' || ch === '永') {
      structName = 'Chữ đối xứng trục giữa';
      rule = STROKE_RULES_HSK30[6];
    } else if (ch === '人' || ch === '八' || ch === '入' || ch === '大' || ch === '天') {
      structName = 'Chữ độc thể nét phẩy – mác';
      rule = STROKE_RULES_HSK30[1];
    }

    // Chiết tự thành phần hoàn toàn bằng tiếng Việt
    let decompVi = CHAR_MNEMONICS_VI[ch] || '';
    if (!decompVi) {
      const cleanParts = [...decomp.replace(/[⿰-⿻？]/g, '')].filter(x => /[\u3400-\u9fff]/.test(x) && x !== ch);
      if (o.type === 'pictophonetic' && o.semantic && o.phonetic) {
        const semInfo = (typeof CHARS !== 'undefined' && CHARS[o.semantic]) || {};
        const phoInfo = (typeof CHARS !== 'undefined' && CHARS[o.phonetic]) || {};
        const semLabel = RADICAL_VI[o.semantic] || (semInfo.vi ? semInfo.vi.split(/[;；,]/)[0] : '');
        const phoLabel = phoInfo.py ? `đọc ${phoInfo.py}${phoInfo.hv ? ' · HV: ' + phoInfo.hv : ''}` : '';
        decompVi = `Chữ hình thanh: phần nghĩa <b>${o.semantic}</b>${semLabel ? ` (${semLabel})` : ''} ghép với phần gợi âm <b>${o.phonetic}</b>${phoLabel ? ` (${phoLabel})` : ''}.`;
      } else if (cleanParts.length >= 2) {
        const partDescs = cleanParts.map(p => {
          const po = (typeof CHARS !== 'undefined' && CHARS[p]) || {};
          const lbl = RADICAL_VI[p] ? RADICAL_VI[p].split(' (')[0] : (po.hv || (po.vi || '').split(/[;；,]/)[0] || '');
          return `<b>${p}</b>${lbl ? ` (${lbl})` : ''}`;
        });
        decompVi = `Ghép từ các thành phần: ${partDescs.join(' + ')} → nghĩa “${(o.vi || '').split(/[;；]/)[0] || ch}”.`;
      } else {
        decompVi = `Chữ cơ bản mang nghĩa “${(o.vi || '').split(/[;；]/)[0] || ch}”${o.hv ? ` (âm Hán Việt: <b>${o.hv}</b>)` : ''}. Quan sát kỹ điểm đặt bút đầu tiên trên khung nét.`;
      }
    }

    return {
      ch,
      py: o.py || '',
      hv: o.hv || '',
      vi: (o.vi || '').split(/[;；]/)[0] || '',
      radDesc,
      structName,
      ruleTitle: rule.title,
      ruleDesc: rule.desc,
      decompVi,
      isCoreHandwrite,
    };
  }

  /* =========================================================
     CHẶNG CÂU GIAO TIẾP THỰC CHIẾN TRONG HÀNH TRÌNH
     (Mỗi bài gồm cả Câu thông dụng & Từ hạt nhân có đầy đủ Hán Việt)
     ========================================================= */
  const JOURNEY_SENTENCE_PACKS = [
    {
      id: 'js-chao-hoi',
      code: 'C1',
      lv: 'HSK 1',
      icon: '👋',
      title: 'Chào hỏi, Cảm ơn & Lịch sự hằng ngày',
      desc: 'Những câu cửa miệng dùng ngay từ ngày đầu gặp người Trung Quốc.',
      items: [
        { kind: 'sent', hz: '你好！', py: 'Nǐ hǎo!', hv: 'Nhĩ hảo', vi: 'Xin chào!' },
        { kind: 'sent', hz: '谢谢老板！', py: 'Xièxie lǎobǎn!', hv: 'Tạ tạ lão bản', vi: 'Cảm ơn ông/bà chủ!' },
        { kind: 'sent', hz: '不客气。', py: 'Bú kèqi.', hv: 'Bất khách khí', vi: 'Đừng khách sáo / Không có chi.' },
        { kind: 'sent', hz: '对不起，没关系。', py: 'Duìbuqǐ, méi guānxi.', hv: 'Đối bất khởi, một quan hệ', vi: 'Xin lỗi — Không sao đâu.' },
        { kind: 'sent', hz: '好久不见，你最近怎么样？', py: 'Hǎojiǔ bú jiàn, nǐ zuìjìn zěnmeyàng?', hv: 'Hảo cửu bất kiến, nhĩ tối cận chẩm ma dạng', vi: 'Lâu rồi không gặp, dạo này bạn thế nào?' },
      ],
    },
    {
      id: 'js-lam-quen',
      code: 'C2',
      lv: 'HSK 1',
      icon: '🤝',
      title: 'Làm quen, Hỏi tên & Kết bạn WeChat',
      desc: 'Giới thiệu bản thân là người Việt Nam và xin kết bạn giữ liên lạc.',
      items: [
        { kind: 'sent', hz: '请问你叫什么名字？', py: 'Qǐngwèn nǐ jiào shénme míngzi?', hv: 'Thỉnh vấn nhĩ khiếu thập ma danh tự', vi: 'Xin hỏi bạn tên là gì?' },
        { kind: 'sent', hz: '我是越南人。', py: 'Wǒ shì Yuènán rén.', hv: 'Ngã thị Việt Nam nhân', vi: 'Tôi là người Việt Nam.' },
        { kind: 'sent', hz: '很高兴认识你！', py: 'Hěn gāoxìng rènshi nǐ!', hv: 'Ngận cao hứng nhận thức nhĩ', vi: 'Rất vui được làm quen với bạn!' },
        { kind: 'sent', hz: '我们可以加个微信吗？', py: 'Wǒmen kěyǐ jiā gè Wēixìn ma?', hv: 'Ngã môn khả dĩ gia cá Vi Tín ma', vi: 'Chúng mình kết bạn WeChat được không?' },
        { kind: 'sent', hz: '请慢一点说。', py: 'Qǐng màn yìdiǎn shuō.', hv: 'Thỉnh mạn nhất điểm thuyết', vi: 'Xin hãy nói chậm một chút.' },
      ],
    },
    {
      id: 'js-mua-sam',
      code: 'C3',
      lv: 'HSK 1–2',
      icon: '🛍️',
      title: 'Hỏi giá, Mặc cả & Quét mã thanh toán',
      desc: 'Đi chợ, mua đồ, trả giá khéo và thanh toán điện thoại.',
      items: [
        { kind: 'sent', hz: '老板，这个多少钱？', py: 'Lǎobǎn, zhège duōshao qián?', hv: 'Lão bản, giá cá đa thiểu tiền', vi: 'Chủ quán ơi, cái này bao nhiêu tiền?' },
        { kind: 'sent', hz: '太贵了，便宜一点吧！', py: 'Tài guì le, piányi yìdiǎn ba!', hv: 'Thái quý liễu, tiện nghi nhất điểm ba', vi: 'Đắt quá rồi, bớt rẻ chút đi!' },
        { kind: 'sent', hz: '可以用手机扫码支付吗？', py: 'Kěyǐ yòng shǒujī sǎomǎ zhīfù ma?', hv: 'Khả dĩ dụng thủ cơ tảo mã chi phó ma', vi: 'Có thể dùng điện thoại quét mã thanh toán không?' },
        { kind: 'sent', hz: '我先看看，谢谢。', py: 'Wǒ xiān kànkan, xièxie.', hv: 'Ngã tiên khán khán, tạ tạ', vi: 'Mình xem qua trước đã, cảm ơn nhé.' },
        { kind: 'sent', hz: '给我拿一个大号的。', py: 'Gěi wǒ ná yí gè dàhào de.', hv: 'Cấp ngã nã nhất cá đại hiệu đích', vi: 'Lấy giúp tôi một cái cỡ lớn.' },
      ],
    },
    {
      id: 'js-an-uong',
      code: 'C4',
      lv: 'HSK 1–2',
      icon: '🍜',
      title: 'Gọi món, Trà sữa & Tính tiền quán ăn',
      desc: 'Chọn độ cay, độ ngọt đá và gọi phục vụ tính tiền tự nhiên.',
      items: [
        { kind: 'sent', hz: '服务员，请给我看一下菜单。', py: 'Fúwùyuán, qǐng gěi wǒ kàn yíxià càidān.', hv: 'Phục vụ viên, thỉnh cấp ngã khán nhất hạ thái đơn', vi: 'Phục vụ ơi, cho tôi xem thực đơn một chút.' },
        { kind: 'sent', hz: '我要一杯奶茶，少冰半糖。', py: 'Wǒ yào yì bēi nǎichá, shǎo bīng bàn táng.', hv: 'Ngã yếu nhất bôi nãi trà, thiểu băng bán đường', vi: 'Cho tôi một ly trà sữa, ít đá nửa đường.' },
        { kind: 'sent', hz: '麻烦不要放太多辣椒。', py: 'Máfan búyào fàng tài duō làjiāo.', hv: 'Ma phiền bất yếu phóng thái đa lạt tiêu', vi: 'Làm ơn đừng bỏ nhiều ớt quá nhé.' },
        { kind: 'sent', hz: '这道菜真好吃！', py: 'Zhè dào cài zhēn hǎochī!', hv: 'Giá đạo thái chân hảo ngật', vi: 'Món ăn này ngon thật đấy!' },
        { kind: 'sent', hz: '服务员，买单！', py: 'Fúwùyuán, mǎidān!', hv: 'Phục vụ viên, mãi đơn', vi: 'Phục vụ ơi, tính tiền!' },
      ],
    },
    {
      id: 'js-di-lai',
      code: 'C5',
      lv: 'HSK 2',
      icon: '🚇',
      title: 'Hỏi đường, Bắt xe & Đi tàu điện ngầm',
      desc: 'Di chuyển tự tin ở thành phố, sân bay và ga tàu.',
      items: [
        { kind: 'sent', hz: '请问地铁站在哪里？', py: 'Qǐngwèn dìtiězhàn zài nǎlǐ?', hv: 'Thỉnh vấn địa thiết trạm tại na lý', vi: 'Xin hỏi ga tàu điện ngầm ở đâu ạ?' },
        { kind: 'sent', hz: '往前走两百米就到了。', py: 'Wǎng qián zǒu liǎngbǎi mǐ jiù dào le.', hv: 'Vãng tiền tẩu lưỡng bách mễ tựu đáo liễu', vi: 'Đi thẳng về phía trước 200 mét là tới.' },
        { kind: 'sent', hz: '师傅，请送我去机场。', py: 'Shīfu, qǐng sòng wǒ qù jīchǎng.', hv: 'Sư phụ, thỉnh tống ngã khứ cơ trường', vi: 'Bác tài ơi, làm ơn chở tôi ra sân bay.' },
        { kind: 'sent', hz: '大概要多长时间？', py: 'Dàgài yào duō cháng shíjiān?', hv: 'Đại khái yếu đa trường thời gian', vi: 'Khoảng bao lâu thời gian thì tới?' },
        { kind: 'sent', hz: '我迷路了，能帮我一下吗？', py: 'Wǒ mílù le, néng bāng wǒ yíxià ma?', hv: 'Ngã mê lộ liễu, năng bang ngã nhất hạ ma', vi: 'Tôi bị lạc đường rồi, có thể giúp tôi một chút không?' },
      ],
    },
    {
      id: 'js-cong-viec',
      code: 'C6',
      lv: 'HSK 2–3',
      icon: '💼',
      title: 'Giao tiếp Công việc & Phản hồi nhanh',
      desc: 'Câu ngắn gọn chuyên nghiệp khi nhắn tin, họp và trao đổi với đối tác.',
      items: [
        { kind: 'sent', hz: '收到，我马上处理。', py: 'Shōudào, wǒ mǎshàng chǔlǐ.', hv: 'Thu đáo, ngã mã thượng xử lý', vi: 'Đã nhận thông tin, tôi xử lý ngay đây.' },
        { kind: 'sent', hz: '辛苦你了！', py: 'Xīnkǔ nǐ le!', hv: 'Tân khổ nhĩ liễu', vi: 'Bạn vất vả rồi! (câu động viên rất hay dùng ở công sở)' },
        { kind: 'sent', hz: '我们明天上午十点开会。', py: 'Wǒmen míngtiān shàngwǔ shí diǎn kāihuì.', hv: 'Ngã môn minh thiên thượng ngọ thập điểm khai hội', vi: '10 giờ sáng mai chúng ta họp nhé.' },
        { kind: 'sent', hz: '这份资料请发到我的邮箱。', py: 'Zhè fèn zīliào qǐng fā dào wǒ de yóuxiāng.', hv: 'Giá phần tư liệu thỉnh phát đáo ngã đích bưu tương', vi: 'Tài liệu này vui lòng gửi vào email của tôi.' },
        { kind: 'sent', hz: '不好意思，今天我要加班。', py: 'Bù hǎoyìsi, jīntiān wǒ yào jiābān.', hv: 'Bất hảo ý tứ, kim thiên ngã yếu gia ban', vi: 'Ngại quá, hôm nay tôi phải tăng ca rồi.' },
      ],
    },
  ];

  /* =========================================================
     THƯ MỤC CHỦ ĐỀ CÓ SẴN TRONG TAB ÔN TẬP
     (Mỗi thư mục kết hợp cả Từ vựng trọng tâm lẫn Câu thực tế + Hán Việt)
     ========================================================= */
  const PRESET_TOPIC_FOLDERS = [
    {
      id: 'nau-an',
      icon: '🍳',
      name: 'Nấu ăn & Ẩm thực',
      tag: 'Đời sống · 12 mục (Từ + Câu)',
      desc: 'Nguyên liệu, gia vị, cách chế biến món Hoa – Việt và câu giao tiếp trong bếp & bàn ăn.',
      items: [
        { kind: 'word', hz: '食材', py: 'shícái', hv: 'thực tài', vi: 'nguyên liệu nấu ăn' },
        { kind: 'word', hz: '调料', py: 'tiáoliào', hv: 'điều liệu', vi: 'gia vị nêm nếm' },
        { kind: 'word', hz: '酱油', py: 'jiàngyóu', hv: 'tương du', vi: 'nước tương / xì dầu' },
        { kind: 'word', hz: '大蒜', py: 'dàsuàn', hv: 'đại toán', vi: 'củ tỏi' },
        { kind: 'word', hz: '辣椒', py: 'làjiāo', hv: 'lạt tiêu', vi: 'quả ớt' },
        { kind: 'word', hz: '炒菜', py: 'chǎocài', hv: 'sao thái', vi: 'xào rau / nấu món ăn' },
        { kind: 'word', hz: '火锅', py: 'huǒguō', hv: 'hỏa oa', vi: 'món lẩu' },
        { kind: 'word', hz: '味道', py: 'wèidao', hv: 'vị đạo', vi: 'hương vị, mùi vị' },
        { kind: 'sent', hz: '这道菜是怎么做的？', py: 'Zhè dào cài shì zěnme zuò de?', hv: 'Giá đạo thái thị chẩm ma tác đích', vi: 'Món này nấu như thế nào vậy?' },
        { kind: 'sent', hz: '少放一点盐，不要太咸。', py: 'Shǎo fàng yìdiǎn yán, búyào tài xián.', hv: 'Thiểu phóng nhất điểm diêm, bất yếu thái hàm', vi: 'Cho ít muối thôi, đừng mặn quá.' },
        { kind: 'sent', hz: '周末我们一起在家吃火锅吧！', py: 'Zhōumò wǒmen yìqǐ zài jiā chī huǒguō ba!', hv: 'Chu mạt ngã môn nhất khởi tại gia ngật hỏa oa ba', vi: 'Cuối tuần tụi mình cùng ăn lẩu ở nhà nhé!' },
        { kind: 'sent', hz: '趁热吃，味道特别香！', py: 'Chèn rè chī, wèidao tèbié xiāng!', hv: 'Sấn nhiệt ngật, vị đạo đặc biệt hương', vi: 'Ăn lúc còn nóng đi, mùi vị thơm cực kỳ!' },
      ],
    },
    {
      id: 'cntt',
      icon: '💻',
      name: 'Công nghệ thông tin (IT)',
      tag: 'Chuyên ngành · 12 mục (Từ + Câu)',
      desc: 'Lập trình, phần mềm, cơ sở dữ liệu, máy chủ, AI và câu trao đổi kỹ thuật với team Trung Quốc.',
      items: [
        { kind: 'word', hz: '软件', py: 'ruǎnjiàn', hv: 'nhuyễn kiện', vi: 'phần mềm (software)' },
        { kind: 'word', hz: '代码', py: 'dàimǎ', hv: 'đại mã', vi: 'mã nguồn (code)' },
        { kind: 'word', hz: '数据库', py: 'shùjùkù', hv: 'số cứ khố', vi: 'cơ sở dữ liệu (database)' },
        { kind: 'word', hz: '服务器', py: 'fúwùqì', hv: 'phục vụ khí', vi: 'máy chủ (server)' },
        { kind: 'word', hz: '接口', py: 'jiēkǒu', hv: 'tiếp khẩu', vi: 'cổng kết nối / API' },
        { kind: 'word', hz: '界面', py: 'jièmiàn', hv: 'giới diện', vi: 'giao diện người dùng (UI)' },
        { kind: 'word', hz: '人工智能', py: 'réngōng zhìnéng', hv: 'nhân công trí năng', vi: 'trí tuệ nhân tạo (AI)' },
        { kind: 'word', hz: '上线', py: 'shàngxiàn', hv: 'thượng tuyến', vi: 'triển khai lên production / go-live' },
        { kind: 'sent', hz: '这个接口返回的数据有问题。', py: 'Zhège jiēkǒu fǎnhuí de shùjù yǒu wèntí.', hv: 'Giá cá tiếp khẩu phản hồi đích số cứ hữu vấn đề', vi: 'Dữ liệu API này trả về đang có lỗi.' },
        { kind: 'sent', hz: '我们已经修复了这个漏洞。', py: 'Wǒmen yǐjīng xiūfù le zhège lòudòng.', hv: 'Ngã môn dĩ kinh tu phục liễu giá cá lậu động', vi: 'Chúng tôi đã vá xong lỗ hổng/bug này rồi.' },
        { kind: 'sent', hz: '新版本什么时候可以上线？', py: 'Xīn bǎnběn shénme shíhou kěyǐ shàngxiàn?', hv: 'Tân bản bổn thập ma thời hậu khả dĩ thượng tuyến', vi: 'Phiên bản mới khi nào có thể deploy lên live?' },
        { kind: 'sent', hz: '请帮我测试一下手机端的界面。', py: 'Qǐng bāng wǒ cèshì yíxià shǒujī duān de jièmiàn.', hv: 'Thỉnh bang ngã trắc thí nhất hạ thủ cơ đoan đích giới diện', vi: 'Nhờ bạn test giúp mình giao diện trên bản điện thoại nhé.' },
      ],
    },
    {
      id: 'xuat-nhap-khau',
      icon: '🚢',
      name: 'Xuất nhập khẩu & Logistics',
      tag: 'Thương mại · 12 mục (Từ + Câu)',
      desc: 'Đàm phán nhà xưởng, báo giá, hải quan, vận đơn, tiến độ giao hàng và hợp đồng.',
      items: [
        { kind: 'word', hz: '报价', py: 'bàojià', hv: 'báo giá', vi: 'báo giá (quotation)' },
        { kind: 'word', hz: '订单', py: 'dìngdān', hv: 'định đơn', vi: 'đơn đặt hàng' },
        { kind: 'word', hz: '样品', py: 'yàngpǐn', hv: 'dạng phẩm', vi: 'hàng mẫu (sample)' },
        { kind: 'word', hz: '交货期', py: 'jiāohuòqī', hv: 'giao hóa kỳ', vi: 'thời hạn giao hàng (lead time)' },
        { kind: 'word', hz: '报关', py: 'bàoguān', hv: 'báo quan', vi: 'khai báo hải quan' },
        { kind: 'word', hz: '提单', py: 'tídān', hv: 'đề đơn', vi: 'vận đơn (Bill of Lading)' },
        { kind: 'word', hz: '运费', py: 'yùnfèi', hv: 'vận phí', vi: 'cước phí vận chuyển' },
        { kind: 'word', hz: '仓库', py: 'cāngkù', hv: 'thương khố', vi: 'kho hàng / kho bãi' },
        { kind: 'sent', hz: '请发给我最新的产品报价单。', py: 'Qǐng fā gěi wǒ zuìxīn de chǎnpǐn bàojiàdān.', hv: 'Thỉnh phát cấp ngã tối tân đích sản phẩm báo giá đơn', vi: 'Vui lòng gửi cho tôi bảng báo giá sản phẩm mới nhất.' },
        { kind: 'sent', hz: '最小起订量是多少？', py: 'Zuìxiǎo qǐdìngliàng shì duōshao?', hv: 'Tối tiểu khởi định lượng thị đa thiểu', vi: 'Số lượng đặt hàng tối thiểu (MOQ) là bao nhiêu?' },
        { kind: 'sent', hz: '这批货什么时候可以发货？', py: 'Zhè pī huò shénme shíhou kěyǐ fāhuò?', hv: 'Giá phê hóa thập ma thời hậu khả dĩ phát hóa', vi: 'Lô hàng này khi nào có thể xuất kho gửi đi?' },
        { kind: 'sent', hz: '请先寄两个样品给我们确认质量。', py: 'Qǐng xiān jì liǎng gè yàngpǐn gěi wǒmen quèrèn zhìliàng.', hv: 'Thỉnh tiên ký lưỡng cá dạng phẩm cấp ngã môn xác nhận chất lượng', vi: 'Vui lòng gửi trước 2 mẫu hàng để chúng tôi xác nhận chất lượng.' },
      ],
    },
    {
      id: 'tinh-yeu',
      icon: '❤️',
      name: 'Tình yêu & Hẹn hò',
      tag: 'Cảm xúc · 12 mục (Từ + Câu)',
      desc: 'Từ vựng và những câu bày tỏ tình cảm, hẹn hò, quan tâm người thương tự nhiên nhất.',
      items: [
        { kind: 'word', hz: '喜欢', py: 'xǐhuan', hv: 'hỷ hoan', vi: 'thích, mến' },
        { kind: 'word', hz: '约会', py: 'yuēhuì', hv: 'ước hội', vi: 'hẹn hò' },
        { kind: 'word', hz: '想念', py: 'xiǎngniàn', hv: 'tưởng niệm', vi: 'nhớ nhung' },
        { kind: 'word', hz: '温柔', py: 'wēnróu', hv: 'ôn nhu', vi: 'dịu dàng, ấm áp' },
        { kind: 'word', hz: '浪漫', py: 'làngmàn', hv: 'lãng mạn', vi: 'lãng mạn' },
        { kind: 'word', hz: '拥抱', py: 'yōngbào', hv: 'ung bão', vi: 'ôm ấp, cái ôm' },
        { kind: 'word', hz: '照顾', py: 'zhàogu', hv: 'chiếu cố', vi: 'chăm sóc, quan tâm' },
        { kind: 'word', hz: '一辈子', py: 'yíbèizi', hv: 'nhất bối tử', vi: 'cả một đời' },
        { kind: 'sent', hz: '我好想你，你到家了吗？', py: 'Wǒ hǎo xiǎng nǐ, nǐ dào jiā le ma?', hv: 'Ngã hảo tưởng nhĩ, nhĩ đáo gia liễu ma', vi: 'Anh/em nhớ bạn lắm, bạn đã về tới nhà chưa?' },
        { kind: 'sent', hz: '这个周末你有空跟我约会吗？', py: 'Zhège zhōumò nǐ yǒukòng gēn wǒ yuēhuì ma?', hv: 'Giá cá chu mạt nhĩ hữu không căn ngã ước hội ma', vi: 'Cuối tuần này bạn có rảnh đi hẹn hò với mình không?' },
        { kind: 'sent', hz: '天冷了，记得多穿一点衣服。', py: 'Tiān lěng le, jìde duō chuān yìdiǎn yīfu.', hv: 'Thiên lãnh liễu, ký đắc đa xuyên nhất điểm y phục', vi: 'Trời lạnh rồi, nhớ mặc thêm áo ấm nhé.' },
        { kind: 'sent', hz: '遇见你是我最幸运的事。', py: 'Yùjiàn nǐ shì wǒ zuì xìngyùn de shì.', hv: 'Ngộ kiến nhĩ thị ngã tối hạnh vận đích sự', vi: 'Gặp được bạn là điều may mắn nhất của mình.' },
      ],
    },
    {
      id: 'cong-so',
      icon: '🏢',
      name: 'Công sở & Văn phòng',
      tag: 'Đi làm · 12 mục (Từ + Câu)',
      desc: 'Họp hành, báo cáo tiến độ, xin nghỉ phép, lương thưởng và phối hợp phòng ban.',
      items: [
        { kind: 'word', hz: '同事', py: 'tóngshì', hv: 'đồng sự', vi: 'đồng nghiệp' },
        { kind: 'word', hz: '部门', py: 'bùmén', hv: 'bộ môn', vi: 'phòng ban' },
        { kind: 'word', hz: '会议', py: 'huìyì', hv: 'hội nghị', vi: 'cuộc họp' },
        { kind: 'word', hz: '汇报', py: 'huìbào', hv: 'hối báo', vi: 'báo cáo công việc' },
        { kind: 'word', hz: '请假', py: 'qǐngjià', hv: 'thỉnh giả', vi: 'xin nghỉ phép' },
        { kind: 'word', hz: '加班', py: 'jiābān', hv: 'gia ban', vi: 'tăng ca, làm thêm giờ' },
        { kind: 'word', hz: '工资', py: 'gōngzī', hv: 'công tư', vi: 'tiền lương' },
        { kind: 'word', hz: '效率', py: 'xiàolǜ', hv: 'hiệu suất', vi: 'hiệu suất làm việc' },
        { kind: 'sent', hz: '老板，我想请一天病假。', py: 'Lǎobǎn, wǒ xiǎng qǐng yì tiān bìngjià.', hv: 'Lão bản, ngã tưởng thỉnh nhất thiên bệnh giả', vi: 'Sếp ơi, em muốn xin nghỉ ốm một ngày.' },
        { kind: 'sent', hz: '项目进度目前一切正常。', py: 'Xiàngmù jìndù mùqián yíqiè zhèngcháng.', hv: 'Hạng mục tiến độ mục tiền nhất thiết chính thường', vi: 'Tiến độ dự án hiện tại mọi thứ đều bình thường.' },
        { kind: 'sent', hz: '有问题我们随时沟通。', py: 'Yǒu wèntí wǒmen suíshí gōutōng.', hv: 'Hữu vấn đề ngã môn tùy thời câu thông', vi: 'Có vấn đề gì chúng ta trao đổi bất cứ lúc nào nhé.' },
        { kind: 'sent', hz: '谢谢大家的配合！', py: 'Xièxie dàjiā de pèihé!', hv: 'Tạ tạ đại gia đích phối hợp', vi: 'Cảm ơn sự phối hợp của tất cả mọi người!' },
      ],
    },
    {
      id: 'doi-song',
      icon: '🛒',
      name: 'Mua sắm Online & Đời sống',
      tag: 'Đời sống · 12 mục (Từ + Câu)',
      desc: 'Đặt hàng Taobao, nhận chuyển phát nhanh (shipper), đổi trả hàng và khuyến mãi.',
      items: [
        { kind: 'word', hz: '网购', py: 'wǎnggòu', hv: 'võng cấu', vi: 'mua sắm trực tuyến' },
        { kind: 'word', hz: '快递', py: 'kuàidì', hv: 'khoái đệ', vi: 'chuyển phát nhanh / bưu kiện' },
        { kind: 'word', hz: '包邮', py: 'bāoyóu', hv: 'bao bưu', vi: 'miễn phí vận chuyển (freeship)' },
        { kind: 'word', hz: '打折', py: 'dǎzhé', hv: 'đả chiết', vi: 'giảm giá, chiết khấu' },
        { kind: 'word', hz: '退货', py: 'tuìhuò', hv: 'thoái hóa', vi: 'trả hàng hoàn tiền' },
        { kind: 'word', hz: '好评', py: 'hǎopíng', hv: 'hảo bình', vi: 'đánh giá tốt (5 sao)' },
        { kind: 'word', hz: '客服', py: 'kèfú', hv: 'khách phục', vi: 'chăm sóc khách hàng' },
        { kind: 'word', hz: '收货地址', py: 'shōuhuò dìzhǐ', hv: 'thu hóa địa chỉ', vi: 'địa chỉ nhận hàng' },
        { kind: 'sent', hz: '你好，你的快递到了！', py: 'Nǐ hǎo, nǐ de kuàidì dào le!', hv: 'Nhĩ hảo, nhĩ đích khoái đệ đáo liễu', vi: 'Chào bạn, kiện hàng chuyển phát nhanh của bạn tới rồi!' },
        { kind: 'sent', hz: '麻烦放在门口的快递柜里。', py: 'Máfan fàng zài ménkǒu de kuàidìguì lǐ.', hv: 'Ma phiền phóng tại môn khẩu đích khoái đệ quỹ lý', vi: 'Phiền anh để vào tủ nhận hàng ở ngoài cổng giúp nhé.' },
        { kind: 'sent', hz: '这件衣服大小不合适，我想换货。', py: 'Zhè jiàn yīfu dàxiǎo bù héshì, wǒ xiǎng huànhuò.', hv: 'Giá kiện y phục đại tiểu bất hợp thích, ngã tưởng hoán hóa', vi: 'Chiếc áo này kích cỡ không vừa, tôi muốn đổi sang mẫu/cỡ khác.' },
        { kind: 'sent', hz: '满两百块可以包邮吗？', py: 'Mǎn liǎngbǎi kuài kěyǐ bāoyóu ma?', hv: 'Mãn lưỡng bách khối khả dĩ bao bưu ma', vi: 'Mua đủ 200 tệ có được freeship không shop?' },
      ],
    },
  ];

  return {
    STROKE_RULES_HSK30,
    RADICAL_VI,
    CHAR_MNEMONICS_VI,
    HSK30_HANDWRITING_CHARS,
    FALSE_FRIENDS_HV,
    JOURNEY_SENTENCE_PACKS,
    PRESET_TOPIC_FOLDERS,
    buildWritingGuide,
  };
})();
