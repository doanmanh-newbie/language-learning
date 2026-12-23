/* Dựng zh/data/saga.json cho Saga map (Hành trình).
   Chạy:  node tools/build_saga.cjs <đường dẫn complete.min.json>
   Nguồn: complete-hsk-vocabulary (danh sách HSK 2.0 "o1..o3" và HSK 3.0 "n1..n3", thứ hạng tần suất "q"),
          zh/data/hsk.json (pinyin, Hán Việt, nghĩa tiếng Việt), zh/data/sentences.json (câu ví dụ có bản dịch).
   Nguyên tắc sư phạm:
     1. Cấp 1 sắp theo cụm giao tiếp từ cụ thể → trừu tượng (chào hỏi → gia đình → số đếm → học tập → ăn uống → thời gian → vị trí → trợ từ),
        không ném hư từ (的, 了, 就…) lên Màn 1.
     2. Tập từ đã biết (known) tăng lũy tiến theo TỪNG MÀN: câu ví dụ ở màn k chỉ ưu tiên dùng từ của màn 1..k (i + 1),
        đồng thời hạn chế lặp lại cùng một câu mẫu cho nhiều từ trong cùng màn.
     3. Hư từ & từ "bẫy nghĩa Hán Việt" có thêm dòng mẹo ngắn (tip) hiển thị ngay trên thẻ từ. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', 'zh', 'data');
const SRC = process.argv[2];
if (!SRC) { console.error('Thiếu đường dẫn complete.min.json'); process.exit(1); }

const complete = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const hsk = JSON.parse(fs.readFileSync(path.join(ROOT, 'hsk.json'), 'utf8'));
const sent = JSON.parse(fs.readFileSync(path.join(ROOT, 'sentences.json'), 'utf8'));
const H = new Map(hsk.words.map(w => [w[0], w]));
const box = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, '..', 'js', 'data.js'), 'utf8') + ';this.V = VOCAB;', box);
const HAND = new Map(box.V.map(w => [w.hz, w]));

const NGHIA_FILE = path.join(__dirname, 'saga_nghia.tsv');
const NGHIA = new Map(fs.existsSync(NGHIA_FILE) ? fs.readFileSync(NGHIA_FILE, 'utf8').split(/\r?\n/).filter(l => l.includes('\t')).map(l => {
  const [hz, vs, vi] = l.split('\t').map(x => x.trim());
  return [hz, { vs, vi: vi || vs }];
}) : []);
const CAU_FILE = path.join(__dirname, 'saga_cau.tsv');
const CAU = new Map(fs.existsSync(CAU_FILE) ? fs.readFileSync(CAU_FILE, 'utf8').split(/\r?\n/).filter(l => l.includes('\t')).map(l => {
  const [hz, zh, py, vi] = l.split('\t').map(x => x.trim());
  return [hz, { zh, py, vi }];
}) : []);
const VI_FILE = path.join(__dirname, 'saga_vi.tsv');
const VI = new Map(fs.existsSync(VI_FILE) ? fs.readFileSync(VI_FILE, 'utf8').split(/\r?\n/).filter(l => l.includes('\t')).map(l => l.split('\t').map(x => x.trim())) : []);

/* Từ HSK 2.0 không có trong HSK 3.0 (hsk.json) */
const EXTRA = {
  '火车站': ['hỏa xa trạm', 'ga tàu hỏa'], '打篮球': ['đả lam cầu', 'chơi bóng rổ'], '第一': ['đệ nhất', 'thứ nhất'],
  '玩': ['ngoạn', 'chơi'], '羊肉': ['dương nhục', 'thịt cừu'], '表示': ['biểu thị', 'biểu thị, tỏ ý'], '春': ['xuân', 'mùa xuân'],
  '电子': ['điện tử', 'điện tử'], '冬': ['đông', 'mùa đông'], '面条': ['miến điều', 'mì sợi'], '秋': ['thu', 'mùa thu'],
  '数学': ['số học', 'toán học'], '夏': ['hạ', 'mùa hè'], '行李箱': ['hành lý tương', 'va li'], '熊猫': ['hùng miêu', 'gấu trúc'],
  '照相机': ['chiếu tướng cơ', 'máy ảnh'], '放暑假': ['phóng thử giả', 'nghỉ hè'], '猴子': ['hầu tử', 'con khỉ'],
  '垃圾桶': ['lạp ngập thống', 'thùng rác'], '老虎': ['lão hổ', 'con hổ'], '聊天': ['liêu thiên', 'trò chuyện, tán gẫu'],
  '森林': ['sâm lâm', 'rừng rậm'], '亚洲': ['Á châu', 'châu Á'], '长江': ['Trường Giang', 'sông Trường Giang'],
};

/* Mẹo ngữ pháp & cảnh báo "bẫy nghĩa Hán Việt" gắn trực tiếp lên thẻ từ */
const TIPS = {
  '吗': 'Đặt cuối câu trần thuật để tạo câu hỏi Có/Không: 你好吗？ (Bạn khỏe không?)',
  '很': 'Trước tính từ làm vị ngữ thường thêm 很 (không nhất thiết dịch là “rất”): 我很好 = Tôi khỏe.',
  '不': 'Phủ định hiện tại/tương lai hoặc thói quen. Trước thanh 4 đọc biến điệu thành bú (不是 bú shì).',
  '的': 'A + 的 + B = B của A (ngược trật tự tiếng Việt): 我的老师 = thầy/cô của tôi.',
  '个': 'Lượng từ phổ biến nhất, đứng giữa số/chỉ định và danh từ: 一个人 (một người), 这个 (cái này).',
  '一': 'Đứng một mình/đếm đọc yī; trước thanh 4 đọc yí (一个 yí ge); trước thanh 1, 2, 3 đọc yì (一起 yìqǐ).',
  '两': 'Dùng 两 (chứ không dùng 二) khi đếm số lượng trước lượng từ: 两个人 = hai người.',
  '几': 'Hỏi số lượng nhỏ (thường dưới 10): 几个人？ (mấy người?), 几岁？ (mấy tuổi?).',
  '会': 'Đứng trước động từ: “biết làm” (do học được): 我会说汉语 = Tôi biết nói tiếng Trung.',
  '在': '① Động từ “ở”: 我在家 (Tôi ở nhà). ② Phó từ “đang”: 我在看书 (Tôi đang đọc sách).',
  '没': 'Phủ định của 有 (没有 = không có) hoặc phủ định việc chưa xảy ra trong quá khứ (没去 = đã không đi).',
  '没有': '“Không có” hoặc “chưa”: 我没有钱 (Tôi không có tiền), 他没有来 (Anh ấy chưa đến).',
  '了': 'Động từ + 了 = hành động đã hoàn thành; cuối câu + 了 = tình huống mới vừa thay đổi.',
  '呢': 'Đặt sau danh từ để hỏi ngược lại “còn… thì sao?”: 我很好，你呢？ (Tôi khỏe, còn bạn?).',
  '吧': 'Đặt cuối câu để rủ rê, đề nghị nhẹ nhàng (“nhé, đi”): 我们走吧！ (Chúng ta đi thôi!).',
  '也': '“Cũng” — luôn đứng TRƯỚC động từ/tính từ: 我也是学生 (Tôi cũng là học sinh).',
  '都': '“Đều” — luôn đứng SAU chủ ngữ và TRƯỚC động từ: 我们都是学生.',
  '和': 'Nối hai danh từ/đại từ (“và, với”), KHÔNG dùng để nối hai mệnh đề/câu.',
  '就': 'Nhấn mạnh việc xảy ra sớm, nhanh hoặc ngay sau điều kiện (“thì, liền, ngay”): 我马上就来.',
  '想': 'Trước động từ = “muốn” (我想喝茶); trước người/vật = “nhớ” hoặc “nghĩ” (我想家).',
  '要': 'Trước động từ = “muốn / phải / sắp” (我要去学校); trước danh từ = “lấy, cần” (我要一杯茶).',
  '太': '太 + tính từ + 了 = “…quá!”: 太好了！ (Tốt quá!), 太贵了！ (Đắt quá!).',
  '怎么': 'Trước động từ để hỏi cách thức hoặc nguyên nhân: 这个字怎么读？ (Chữ này đọc thế nào?).',
  '多少': 'Hỏi số lượng bất kỳ (thường >10) hoặc giá tiền: 多少钱？ (Bao nhiêu tiền?).',
  '本': 'Lượng từ cho sách, vở, từ điển: 一本书 (một quyển sách).',
  '张': 'Lượng từ cho vật có mặt phẳng (giấy, bàn, vé, ảnh): 一张票 (một tấm vé).',
  '着': 'Động từ + 着 diễn tả trạng thái đang tiếp diễn/duy trì: 门开着 (Cửa đang mở).',
  '过': 'Động từ + 过 diễn tả trải nghiệm “đã từng”: 我去过北京 (Tôi từng đi Bắc Kinh).',
  '得': 'Động từ + 得 + mức độ: 说得很好 (Nói rất hay). Khác với 的 (của).',
  '地': 'Tính từ + 地 + động từ (“một cách…”): 高兴地说 (vui vẻ nói).',
  '比': 'So sánh hơn: A + 比 + B + tính từ: 今天比昨天冷 (Hôm nay lạnh hơn hôm qua).',
  '把': 'Câu chữ 把: đưa tân ngữ lên trước động từ để nhấn mạnh cách xử lý: 请把门关上.',
  '被': 'Câu bị động: A + 被 (+ B) + động từ: 我的茶被他喝了.',
  '走': '⚠ Bẫy Hán Việt: “tẩu” trong tiếng Trung là ĐI BỘ / RỜI ĐI, không phải “chạy” (chạy là 跑 pǎo).',
  '跑': '“Chạy” (Hán Việt: bào). Đừng nhầm với 走 (đi bộ).',
  '便宜': '⚠ Bẫy Hán Việt: đọc piányi = RẺ (giá rẻ), không phải “tiện nghi”.',
  '东西': '⚠ Nghĩa đen “đông tây”, nhưng nghĩa thường dùng là ĐỒ ĐẠC, ĐỒ VẬT (买东西 = mua đồ).',
  '意思': 'Nghĩa là “ý nghĩa, thú vị” (有意思 = thú vị), khác sắc thái “ý tứ” tiếng Việt.',
  '先生': 'Nghĩa là “ông, ngài, chồng”, không chỉ nghĩa “thầy giáo”.',
  '小姐': 'Nghĩa là “cô, tiểu thư” (xưng hô lịch sự), dùng cẩn thận theo ngữ cảnh.',
};

/* Trình tự từ vựng Cấp 1 theo sư phạm: đi từ giao tiếp cụ thể tới cấu trúc câu */
const STARTER_ORDER = [
  // Màn 1: Chào hỏi & Tự giới thiệu đầu tiên
  '我', '你', '您', '好', '是', '人', '叫', '什么', '名字', '谢谢',
  // Màn 2: Lịch sự, Phủ định & Câu hỏi Có/Không (吗, 很, 不)
  '吗', '很', '不', '不客气', '对不起', '没关系', '请', '再见', '他', '她',
  // Màn 3: Gia đình, Trường lớp & Sở hữu (的)
  '我们', '你们', '他们', '她们', '的', '爸爸', '妈妈', '儿子', '女儿', '家', '家人', '朋友', '老师', '学生', '同学',
  // Màn 4–5: Số đếm, Tuổi tác & Lượng từ đầu tiên (个)
  '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '零', '两', '百', '个', '几', '岁', '多', '大', '小',
  // Màn 6–7: Đất nước, Ngôn ngữ & Đọc viết (会)
  '中国', '北京', '汉语', '中文', '说', '说话', '听', '看', '读', '写', '字', '汉字', '书', '学', '学习', '认识', '会',
  // Màn 8: Ăn uống & Sở thích (想, 要, 太)
  '吃', '喝', '水', '茶', '米饭', '菜', '水果', '苹果', '饭', '早饭', '午饭', '晚饭', '想', '要', '喜欢', '爱', '太',
  // Màn 9–10: Thời gian & Lịch trình
  '今天', '明天', '昨天', '现在', '年', '月', '日', '号', '星期', '天', '点', '分', '半', '时候', '早上', '上午', '中午', '下午', '晚上',
  // Màn 11–12: Vị trí, Đi lại & Tồn tại (在, 有, 没)
  '在', '有', '没', '没有', '这', '那', '哪', '这儿', '那儿', '哪儿', '这里', '那里', '哪里', '上', '下', '里',
  '去', '来', '回', '回来', '学校', '商店', '医院', '公司',
  // Màn 13+: Hoàn thành, Trợ từ & Mua sắm (了, 呢, 吧, 和, 也, 都, 就)
  '了', '呢', '吧', '和', '也', '都', '就', '谁', '怎么', '怎么样', '多少', '钱', '块', '买', '做', '工作',
];
const STARTER_RANK = new Map(STARTER_ORDER.map((w, i) => [w, i]));

/* Ngân hàng câu sơ cấp chuẩn i+1 cho các màn đầu (chỉ được chọn khi mọi từ trong câu đã mở hoặc tối đa 0 từ lạ) */
const EARLY_SENTS = [
  ['你好！', 'Nǐ hǎo!', 'Xin chào!'],
  ['您好！', 'Nín hǎo!', 'Chào ngài!'],
  ['谢谢你！', 'Xièxie nǐ!', 'Cảm ơn bạn!'],
  ['谢谢您！', 'Xièxie nín!', 'Cảm ơn ngài!'],
  ['你是好人。', 'Nǐ shì hǎo rén.', 'Bạn là người tốt.'],
  ['我是好人。', 'Wǒ shì hǎo rén.', 'Tôi là người tốt.'],
  ['你好，我是好人。', 'Nǐ hǎo, wǒ shì hǎo rén.', 'Xin chào, tôi là người tốt.'],
  ['你叫什么？', 'Nǐ jiào shénme?', 'Bạn tên là gì?'],
  ['你叫什么名字？', 'Nǐ jiào shénme míngzi?', 'Bạn tên là gì?'],
  ['什么名字？', 'Shénme míngzi?', 'Tên gì?'],
  ['你好吗？', 'Nǐ hǎo ma?', 'Bạn khỏe không?'],
  ['我很好，谢谢！', 'Wǒ hěn hǎo, xièxie!', 'Tôi rất khỏe, cảm ơn!'],
  ['我不是他。', 'Wǒ bú shì tā.', 'Tôi không phải là anh ấy.'],
  ['他很好。', 'Tā hěn hǎo.', 'Anh ấy rất khỏe.'],
  ['她不是我。', 'Tā bú shì wǒ.', 'Cô ấy không phải là tôi.'],
  ['谢谢你！不客气。', 'Xièxie nǐ! Bú kèqi.', 'Cảm ơn bạn! Không có gì.'],
  ['对不起！没关系。', 'Duìbuqǐ! Méi guānxi.', 'Xin lỗi! Không sao đâu.'],
  ['不，没关系。', 'Bù, méi guānxi.', 'Không, không sao đâu.'],
  ['对不起，请！', 'Duìbuqǐ, qǐng!', 'Xin lỗi, xin mời!'],
  ['再见，谢谢您！', 'Zàijiàn, xièxie nín!', 'Tạm biệt, cảm ơn ngài!'],
  ['他是我们的爸爸。', 'Tā shì wǒmen de bàba.', 'Ông ấy là bố của chúng tôi.'],
  ['你们好，谢谢你们！', 'Nǐmen hǎo, xièxie nǐmen!', 'Chào các bạn, cảm ơn các bạn!'],
  ['他们是好人。', 'Tāmen shì hǎo rén.', 'Họ là người tốt.'],
  ['她们好吗？她们很好。', 'Tāmen hǎo ma? Tāmen hěn hǎo.', 'Các cô ấy khỏe không? Các cô ấy rất khỏe.'],
  ['几个学生？三个学生。', 'Jǐ ge xuésheng? Sān ge xuésheng.', 'Mấy học sinh? Ba học sinh.'],
  ['他是老师吗？', 'Tā shì lǎoshī ma?', 'Anh ấy là thầy giáo phải không?'],
  ['她是我妈妈。', 'Tā shì wǒ māma.', 'Bà ấy là mẹ tôi.'],
  ['他是我爸爸。', 'Tā shì wǒ bàba.', 'Ông ấy là bố tôi.'],
  ['她是我的女儿。', 'Tā shì wǒ de nǚ’ér.', 'Con bé là con gái của tôi.'],
  ['他是我的儿子。', 'Tā shì wǒ de érzi.', 'Cậu ấy là con trai của tôi.'],
  ['我们是好朋友。', 'Wǒmen shì hǎo péngyou.', 'Chúng tôi là bạn tốt.'],
  ['你们是学生吗？', 'Nǐmen shì xuésheng ma?', 'Các bạn là học sinh phải không?'],
  ['他们是我的同学。', 'Tāmen shì wǒ de tóngxué.', 'Họ là bạn cùng lớp của tôi.'],
  ['她们是老师。', 'Tāmen shì lǎoshī.', 'Các cô ấy là giáo viên.'],
  ['我们是一家人。', 'Wǒmen shì yì jiārén.', 'Chúng tôi là người một nhà.'],
  ['我的家很好。', 'Wǒ de jiā hěn hǎo.', 'Nhà của tôi rất tốt.'],
  ['我有一个好朋友。', 'Wǒ yǒu yí ge hǎo péngyou.', 'Tôi có một người bạn tốt.'],
  ['一个老师，两个学生。', 'Yí ge lǎoshī, liǎng ge xuésheng.', 'Một giáo viên, hai học sinh.'],
  ['一二三，三个人。', 'Yī èr sān, sān ge rén.', 'Một hai ba, ba người.'],
  ['四个人，五个朋友。', 'Sì ge rén, wǔ ge péngyou.', 'Bốn người, năm người bạn.'],
  ['六个人，七个学生。', 'Liù ge rén, qī ge xuésheng.', 'Sáu người, bảy học sinh.'],
  ['八个人，九个同学。', 'Bā ge rén, jiǔ ge tóngxué.', 'Tám người, chín bạn học.'],
  ['十个人，一百个学生。', 'Shí ge rén, yìbǎi ge xuésheng.', 'Mười người, một trăm học sinh.'],
  ['一零二，三个人。', 'Yī líng èr, sān ge rén.', 'Một không hai, ba người.'],
  ['你儿子几岁？', 'Nǐ érzi jǐ suì?', 'Con trai bạn mấy tuổi?'],
  ['我女儿五岁。', 'Wǒ nǚ’ér wǔ suì.', 'Con gái tôi năm tuổi.'],
  ['你多大？我二十岁。', 'Nǐ duō dà? Wǒ èrshí suì.', 'Bạn bao nhiêu tuổi? Tôi hai mươi tuổi.'],
  ['我家不大，很小。', 'Wǒ jiā bú dà, hěn xiǎo.', 'Nhà tôi không to, rất nhỏ.'],
  ['我是中国人。', 'Wǒ shì Zhōngguó rén.', 'Tôi là người Trung Quốc.'],
  ['我朋友是北京人。', 'Wǒ péngyou shì Běijīng rén.', 'Bạn tôi là người Bắc Kinh.'],
  ['我会说汉语。', 'Wǒ huì shuō Hànyǔ.', 'Tôi biết nói tiếng Trung.'],
  ['他会说中文。', 'Tā huì shuō Zhōngwén.', 'Anh ấy biết nói tiếng Trung.'],
  ['请听老师说话。', 'Qǐng tīng lǎoshī shuōhuà.', 'Xin hãy nghe thầy cô nói.'],
  ['我喜欢看书。', 'Wǒ xǐhuan kàn shū.', 'Tôi thích đọc sách.'],
  ['这个汉字怎么读？', 'Zhège Hànzì zěnme dú?', 'Chữ Hán này đọc thế nào?'],
  ['我会读这个字。', 'Wǒ huì dú zhège zì.', 'Tôi biết đọc chữ này.'],
  ['我会写汉字。', 'Wǒ huì xiě Hànzì.', 'Tôi biết viết chữ Hán.'],
  ['我们学习汉语。', 'Wǒmen xuéxí Hànyǔ.', 'Chúng tôi học tiếng Trung.'],
  ['我想学中文。', 'Wǒ xiǎng xué Zhōngwén.', 'Tôi muốn học tiếng Trung.'],
  ['很高兴认识你！', 'Hěn gāoxìng rènshi nǐ!', 'Rất vui được làm quen với bạn!'],
  ['我认识你的老师。', 'Wǒ rènshi nǐ de lǎoshī.', 'Tôi quen thầy giáo của bạn.'],
  ['我想喝水。', 'Wǒ xiǎng hē shuǐ.', 'Tôi muốn uống nước.'],
  ['爸爸爱喝茶。', 'Bàba ài hē chá.', 'Bố thích uống trà.'],
  ['我们吃米饭。', 'Wǒmen chī mǐfàn.', 'Chúng tôi ăn cơm.'],
  ['妈妈做的菜太好了！', 'Māma zuò de cài tài hǎo le!', 'Món mẹ nấu ngon quá!'],
  ['中国菜很好吃。', 'Zhōngguó cài hěn hǎo chī.', 'Món Trung Quốc rất ngon.'],
  ['我喜欢吃水果和苹果。', 'Wǒ xǐhuan chī shuǐguǒ hé píngguǒ.', 'Tôi thích ăn hoa quả và táo.'],
  ['我要吃早饭。', 'Wǒ yào chī zǎofàn.', 'Tôi muốn ăn sáng.'],
  ['我们吃午饭，不吃晚饭。', 'Wǒmen chī wǔfàn, bù chī wǎnfàn.', 'Chúng tôi ăn trưa, không ăn tối.'],
  ['我爱我的爸爸妈妈。', 'Wǒ ài wǒ de bàba māma.', 'Tôi yêu bố mẹ của tôi.'],
  ['今天星期几？', 'Jīntiān xīngqī jǐ?', 'Hôm nay là thứ mấy?'],
  ['明天是五月十号。', 'Míngtiān shì wǔ yuè shí hào.', 'Ngày mai là mùng 10 tháng 5.'],
  ['昨天是星期日。', 'Zuótiān shì xīngqīrì.', 'Hôm qua là Chủ nhật.'],
  ['现在上午八点十分。', 'Xiànzài shàngwǔ bā diǎn shí fēn.', 'Bây giờ là 8 giờ 10 phút sáng.'],
  ['中午十二点半吃午饭。', 'Zhōngwǔ shí’èr diǎn bàn chī wǔfàn.', '12 giờ rưỡi trưa ăn cơm trưa.'],
  ['早上好！晚上见！', 'Zǎoshang hǎo! Wǎnshang jiàn!', 'Chào buổi sáng! Tối gặp nhé!'],
  ['你什么时候去学校？', 'Nǐ shénme shíhou qù xuéxiào?', 'Khi nào bạn đi đến trường?'],
  ['下午三点我在家。', 'Xiàwǔ sān diǎn wǒ zài jiā.', '3 giờ chiều tôi ở nhà.'],
  ['今年是二零二六年。', 'Jīnnián shì èr líng èr liù nián.', 'Năm nay là năm 2026.'],
  ['我的书在桌子上。', 'Wǒ de shū zài zhuōzi shàng.', 'Sách của tôi ở trên bàn.'],
  ['老师在学校里。', 'Lǎoshī zài xuéxiào lǐ.', 'Thầy giáo ở trong trường.'],
  ['这儿没有商店。', 'Zhèr méiyǒu shāngdiàn.', 'Ở đây không có cửa hàng.'],
  ['你的朋友在哪儿？', 'Nǐ de péngyou zài nǎr?', 'Bạn của bạn ở đâu?'],
  ['他在医院工作。', 'Tā zài yīyuàn gōngzuò.', 'Anh ấy làm việc ở bệnh viện.'],
  ['妈妈去商店买水果了。', 'Māma qù shāngdiàn mǎi shuǐguǒ le.', 'Mẹ đi cửa hàng mua hoa quả rồi.'],
  ['爸爸六点回家了。', 'Bàba liù diǎn huí jiā le.', 'Bố 6 giờ đã về nhà rồi.'],
  ['我很好，你呢？', 'Wǒ hěn hǎo, nǐ ne?', 'Tôi rất khỏe, còn bạn thì sao?'],
  ['我们一起去学校吧！', 'Wǒmen yìqǐ qù xuéxiào ba!', 'Chúng ta cùng đi đến trường nhé!'],
  ['我和你都是学生。', 'Wǒ hé nǐ dōu shì xuésheng.', 'Tôi và bạn đều là học sinh.'],
  ['我也是中国人。', 'Wǒ yě shì Zhōngguó rén.', 'Tôi cũng là người Trung Quốc.'],
  ['这个苹果多少钱？五块。', 'Zhège píngguǒ duōshao qián? Wǔ kuài.', 'Quả táo này bao nhiêu tiền? Năm tệ.'],
  ['他是我爸爸，你认识谁？', 'Tā shì wǒ bàba, nǐ rènshi shéi?', 'Ông ấy là bố tôi, bạn quen ai?'],
  ['今天天气怎么样？', 'Jīntiān tiānqì zěnmeyàng?', 'Hôm nay thời tiết thế nào?'],
  ['我现在就去公司。', 'Wǒ xiànzài jiù qù gōngsī.', 'Tôi đi tới công ty ngay bây giờ.'],
];

const HAN = /^[\u3400-\u9fff]+$/;
const DICT = new Set([...H.keys(), ...complete.map(w => w.s)].filter(s => HAN.test(s)));
const short = vi => {
  const s = String(vi || '').split(/[;；]/)[0].replace(/^~\s*/, '').trim();
  const bare = s.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  return bare.length >= 2 ? bare : s.replace(/[()]/g, '').trim();
};
const isFunc = vi => /^\s*\(/.test(String(vi || '')) || /trợ từ|lượng từ|giới từ|phó từ|liên từ/.test(String(vi || '').split(/[;；]/)[0]);

function metaOf(c) {
  const h = H.get(c.s), ex = EXTRA[c.s], hand = HAND.get(c.s), fix = NGHIA.get(c.s);
  const py = h ? h[1] : c.f[0].i.y;
  const hv = hand ? hand.hv : h ? h[2] : ex ? ex[0] : '';
  const vi = h ? (h[3] || h[5]) : ex ? ex[1] : c.f[0].m[0];
  if (!h && !ex) console.warn('thiếu nghĩa tiếng Việt:', c.s);
  return {
    hz: c.s, py, hv,
    vs: fix ? fix.vs : hand ? hand.vi : short(vi),
    vi: fix ? fix.vi : hand ? hand.vi : vi,
    tip: TIPS[c.s] || '',
    func: isFunc(vi),
    q: c.q || 99999,
  };
}

/* Tách câu thành ô chữ (khớp dài nhất theo từ điển), giữ từ đích thành một ô */
function segment(zh, target) {
  const clean = zh.replace(/[^\u3400-\u9fff]/g, '');
  const parts = clean.split(target), out = [];
  const greedy = s => {
    let i = 0;
    while (i < s.length) {
      let L = Math.min(4, s.length - i);
      while (L > 1 && !DICT.has(s.slice(i, i + L))) L--;
      out.push(s.slice(i, i + L));
      i += L;
    }
  };
  parts.forEach((p, k) => { greedy(p); if (k < parts.length - 1) out.push(target); });
  return out;
}

const SHORT = [];
sent.sentences.forEach((s, i) => {
  const n = s[0].replace(/[^\u3400-\u9fff]/g, '').length;
  if (n >= 2 && n <= 16 && !/[A-Za-z0-9]/.test(s[0])) SHORT.push(i);
});

const SENTS = [], SI = new Map();
function internSent(zh, py, vi, tiles, en = '') {
  const key = zh + '|' + tiles.join('|');
  if (!SI.has(key)) { SI.set(key, SENTS.length); SENTS.push([zh, py, vi, tiles.join('|'), vi ? '' : en]); }
  return SI.get(key);
}

function unknownCount(tiles, target, known) {
  return tiles.filter(t => t !== target && !known.has(t) && ![...t].every(ch => known.has(ch))).length;
}

function pickSentence(w, known, usedInMan) {
  const mine = CAU.get(w.hz);
  const cands = [];
  const consider = (zh, py, vi, en, bonus = 0, relax = false) => {
    if ((!vi && !en) || (!relax && /[A-Za-z0-9]/.test(zh)) || !zh.includes(w.hz)) return;
    const tiles = segment(zh, w.hz), n = zh.replace(/[^\u3400-\u9fff]/g, '').length;
    if (!relax && (tiles.length < 2 || tiles.length > 9 || n > 18)) return;
    if (tiles.length < 1) return;
    const unk = unknownCount(tiles, w.hz, known);
    const reused = usedInMan && usedInMan.has(zh) ? 9 : 0;
    // Câu không có tiếng Việt bị phạt nặng (+500) để không bao giờ đè lên câu có bản dịch Việt
    const score = (vi ? 0 : 500) + unk * 14 + reused + Math.abs(n - 7) + (tiles.length > 6 ? 2 : 0) + bonus;
    cands.push({ score, unk, hasVi: !!vi, zh, py, vi, en, tiles });
  };

  for (const [zh, py, vi] of EARLY_SENTS) if (zh.includes(w.hz)) consider(zh, py, vi, '', -2);
  if (mine) consider(mine.zh, mine.py, mine.vi, '', -4, true);
  const own = sent.byWord[w.hz] || [];
  for (const id of own) {
    const [zh, py, vi0, en] = sent.sentences[id];
    consider(zh, py, vi0 || VI.get(zh) || '', en, 0);
  }
  if (!cands.some(c => c.hasVi && c.unk === 0)) {
    const extra = SHORT.filter(i => sent.sentences[i][0].includes(w.hz) && !own.includes(i)).slice(0, 80);
    for (const id of extra) {
      const [zh, py, vi0, en] = sent.sentences[id];
      consider(zh, py, vi0 || VI.get(zh) || '', en, 1);
    }
  }
  if (!cands.length) return -1;
  cands.sort((a, b) => a.score - b.score);
  const best = cands[0];
  if (usedInMan) usedInMan.add(best.zh);
  return internSent(best.zh, best.py, best.vi, best.tiles, best.en);
}

const WORDS = [], WI = new Map();
function internWord(w, sentIdx) {
  const key = w.hz + '|' + sentIdx;
  if (WI.has(key)) return WI.get(key);
  const id = WORDS.length;
  WORDS.push({ ...w, sent: sentIdx });
  WI.set(key, id);
  return id;
}

/* Sắp xếp từ trong cấp:
   - Cấp 1 (n1 / o1): ưu tiên STARTER_ORDER theo cụm giao tiếp, phần còn lại rải đều hư từ để không dồn cục.
   - Cấp 2–3: theo tần suất thông dụng, đẩy nhẹ hư từ khó khỏi nhóm đầu của cấp. */
function orderLevel(list, isLv1) {
  const items = list.map(metaOf);
  if (isLv1) {
    items.sort((a, b) => {
      const ra = STARTER_RANK.has(a.hz) ? STARTER_RANK.get(a.hz) : 1e5 + a.q + (a.func ? 800 : 0);
      const rb = STARTER_RANK.has(b.hz) ? STARTER_RANK.get(b.hz) : 1e5 + b.q + (b.func ? 800 : 0);
      return ra - rb;
    });
  } else {
    items.sort((a, b) => (a.q + (a.func ? 350 : 0)) - (b.q + (b.func ? 350 : 0)));
  }
  return items;
}

const diff = w => (w.func ? 2 : 0) + (w.hv ? 0 : 1) + (w.hz.length >= 3 ? 1 : 0) + (w.q > 3000 ? 1 : 0);

function buildLevel(tag, known) {
  const isLv1 = tag === 'n1' || tag === 'o1';
  const items = orderLevel(complete.filter(c => c.l.includes(tag)), isLv1);
  // Cố định tối đa 10 từ/màn (2 nhóm × 5 từ) ở mọi cấp để mỗi màn gọn ~5–7 phút, không kéo dài 15 từ.
  const batches = [];
  for (let k = 0; k < items.length; k += 5) batches.push(items.slice(k, k + 5));
  const rawMans = [];
  let cur = [];
  for (const b of batches) {
    cur.push(...b);
    if (cur.length >= 10) { rawMans.push(cur); cur = []; }
  }
  if (cur.length) {
    if (cur.length < 6 && rawMans.length) rawMans[rawMans.length - 1].push(...cur);
    else rawMans.push(cur);
  }

  // Tăng tập từ đã biết (known) LŨY TIẾN THEO TỪNG MÀN rồi mới chọn câu ví dụ cho màn đó!
  const mans = rawMans.map(manWords => {
    manWords.forEach(w => { known.add(w.hz); [...w.hz].forEach(ch => known.add(ch)); });
    const usedInMan = new Set();
    return manWords.map(w => internWord(w, pickSentence(w, known, usedInMan)));
  });
  return { n: items.length, man: mans };
}

const TRACKS = {};
for (const [key, name, tags] of [['hsk3', 'HSK 3.0', ['n1', 'n2', 'n3', 'n4']], ['hsk2', 'HSK 2.0', ['o1', 'o2', 'o3', 'o4']]]) {
  const known = new Set();
  TRACKS[key] = { name, levels: tags.map(tag => buildLevel(tag, known)) };
}

/* Nhánh Công việc / BCT(A) sau Cổng phân nhánh (nối tiếp Cấp III của cả hai chuẩn HSK 3.0 & HSK 2.0):
   Đọc từ tools/saga_bct.txt — mỗi dòng "## tháng | chủ đề" mở một màn chủ đề thương mại thực tế. */
const SECTS = { bct: { name: 'Thương Minh · BCT', levels: [] } };
{
  const WORK = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'work.json'), 'utf8')).words.map(w => [w[0], w]));
  const CHARS = JSON.parse(fs.readFileSync(path.join(ROOT, 'chars.json'), 'utf8')).chars;
  const known = new Set();
  // Đưa vốn từ thân chung HSK 1–3 vào tập từ đã biết trước khi vào BCT(A)
  for (let lv = 0; lv < 3; lv++) {
    for (const m of TRACKS.hsk3.levels[lv].man) for (const wid of m) {
      const w = WORDS[wid]; known.add(w.hz); [...w.hz].forEach(ch => known.add(ch));
    }
  }
  const rawMans = [], topics = [];
  for (const line of fs.readFileSync(path.join(__dirname, 'saga_bct.txt'), 'utf8').split(/\r?\n/)) {
    if (line.startsWith('##')) {
      const parts = line.replace(/^##\s*/, '').split('|').map(s => s.trim());
      topics.push(parts[1] || parts[0] || '');
      rawMans.push([]);
      continue;
    }
    const [hz, py, hv] = line.trim().split('|').map(s => s.trim());
    if (!hz || hz.startsWith('#')) continue;
    const k = WORK.get(hz);
    const autoHv = [...hz].map(c => (CHARS[c] && CHARS[c][1]) || '').filter(Boolean).join(' ');
    if (!H.has(hz)) EXTRA[hz] = [hv || (k ? k[2] : autoHv), (NGHIA.get(hz) && NGHIA.get(hz).vi) || (k ? k[3] : '')];
    DICT.add(hz);
    const w = metaOf({ s: hz, q: 0, f: [{ i: { y: py || (k ? k[1] : '') }, m: [(NGHIA.get(hz) && NGHIA.get(hz).vi) || ''] }] });
    if (py && !H.has(hz)) w.py = py;
    if (hv && !w.hv) w.hv = hv;
    rawMans[rawMans.length - 1].push(w);
  }
  const mans = rawMans.map(manWords => {
    manWords.forEach(w => { known.add(w.hz); [...w.hz].forEach(ch => known.add(ch)); });
    const usedInMan = new Set();
    return manWords.map(w => internWord(w, pickSentence(w, known, usedInMan)));
  });
  SECTS.bct.levels.push({ realm: 'BCT (A)', tag: 'BCT(A)', n: mans.reduce((s, m) => s + m.length, 0), topics, man: mans });
}

const out = {
  v: 1,
  fields: ['hz', 'py', 'hv', 'vs', 'vi', 'sent', 'tip'],
  tracks: TRACKS,
  sects: SECTS,
  words: WORDS.map(w => {
    const row = [w.hz, w.py, w.hv, w.vs, w.vi === w.vs ? '' : w.vi, w.sent];
    if (w.tip) row.push(w.tip);
    return row;
  }),
  sents: SENTS,
};
fs.writeFileSync(path.join(ROOT, 'saga.json'), JSON.stringify(out));
for (const [k, t] of Object.entries(TRACKS)) {
  console.log(k, t.levels.map((l, i) => `HSK${i + 1}: ${l.n} từ / ${l.man.length} màn`).join(' | '));
}
for (const [k, t] of Object.entries(SECTS)) {
  console.log(k, t.levels.map(l => `${l.tag}: ${l.n} từ / ${l.man.length} màn`).join(' | '));
}
console.log('mục từ', WORDS.length, 'câu', SENTS.length, 'không có câu', WORDS.filter(w => w.sent < 0).length,
  'câu thiếu tiếng Việt', SENTS.filter(s => !s[2]).length, 'KB', Math.round(fs.statSync(path.join(ROOT, 'saga.json')).size / 1024));
