/* =========================================================
   HánFlash — Phòng Nghe Chép Tiếng Trung (#/practice)
   Cảm hứng từ DailyDictation, cải tiến riêng cho tiếng Trung:
     • Luồng bàn phím 0 cần chuột: tự phát → Ctrl phát lại → Enter kiểm tra → Enter câu tiếp.
     • Nhập tự do 3 chế độ (Chữ Hán · Pinyin+số · Phím Pinyin) + 🎤 nhập giọng nói.
     • Chẩn đoán 3 màu từng từ/âm tiết: Xanh (đúng), Vàng (sai thanh điệu), Đỏ (thiếu/sai).
     • Hé gợi ý 2 tầng kiểu Trung: hé đúng 1 cụm từ tiếp theo + ô ☐☐ đúng số chữ + tùy chọn hé Pinyin trước.
     • Chạm tra Từ điển & lưu SRS 1 chạm ở cả tab Nghe chép lẫn Bản chép đầy đủ (Full Transcript).
     • Tích hợp 🎤 Nhại câu (Shadowing) ngay sau khi chép đúng.
     • 3 nguồn bài: 24 bài tích hợp sẵn (HSK 1–4, Công việc, Vlog) · Tự nhập MP3+SRT/VTT · Nhúng YouTube/Bilibili.
   ========================================================= */
(function () {
  const HAN_CH = /[\u3400-\u9fff]/;
  const PUNCT_RE = /[\s，。？！、；：“”‘’（）()《》【】—…,.?!;:'"~·\-]/g;
  const DC_SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* 4 bài Vlog đời sống phong cách Bilibili/Douyin (HSK 1–3) */
  const VLOG_LESSONS = [
    {
      id: 'vlog-tra-sua',
      lv: 'HSK 1',
      cat: 'vlog',
      src: 'Vlog ngắn',
      title: 'Gọi trà sữa ít đường ít đá',
      zhTitle: '点一杯少糖少冰的奶茶',
      summary: 'Đoạn hội thoại nhanh ở quầy trà sữa — luyện bắt số lượng, độ ngọt và thanh toán.',
      mins: 2,
      lines: [
        { spk: '店员', zh: '你好，请问今天想喝点什么？', py: 'Nǐ hǎo, qǐngwèn jīntiān xiǎng hē diǎn shénme?', vi: 'Xin chào, hôm nay bạn muốn uống gì ạ?', segs: ['你好', '，', '请问', '今天', '想', '喝', '点', '什么', '？'] },
        { spk: '小安', zh: '我要一杯珍珠奶茶，大杯的。', py: 'Wǒ yào yì bēi zhēnzhū nǎichá, dà bēi de.', vi: 'Cho mình một cốc trà sữa trân châu, cỡ lớn.', segs: ['我', '要', '一杯', '珍珠', '奶茶', '，', '大杯', '的', '。'] },
        { spk: '店员', zh: '好的，要热的还是冰的？甜度怎么选？', py: 'Hǎo de, yào rè de háishi bīng de? Tiándù zěnme xuǎn?', vi: 'Dạ vâng, bạn uống nóng hay đá? Độ ngọt chọn thế nào ạ?', segs: ['好的', '，', '要', '热', '的', '还是', '冰', '的', '？', '甜度', '怎么', '选', '？'] },
        { spk: '小安', zh: '少冰，半糖就可以了，谢谢。', py: 'Shǎo bīng, bàn táng jiù kěyǐ le, xièxie.', vi: 'Ít đá, nửa đường là được rồi, cảm ơn.', segs: ['少冰', '，', '半糖', '就', '可以', '了', '，', '谢谢', '。'] },
        { spk: '店员', zh: '一共十八块钱，请在这边扫码付款。', py: 'Yígòng shíbā kuài qián, qǐng zài zhèbiān sǎomǎ fùkuǎn.', vi: 'Tổng cộng 18 tệ, mời bạn quét mã thanh toán bên này ạ.', segs: ['一共', '十八', '块', '钱', '，', '请', '在', '这边', '扫码', '付款', '。'] },
      ],
    },
    {
      id: 'vlog-cho-dem',
      lv: 'HSK 2',
      cat: 'vlog',
      src: 'Vlog ngắn',
      title: 'Dạo chợ đêm ăn đồ nướng',
      zhTitle: '逛夜市吃烧烤',
      summary: 'Review nhanh quán ăn đêm sôi động — luyện nghe từ vựng ẩm thực và cảm xúc tự nhiên.',
      mins: 3,
      lines: [
        { spk: '主播', zh: '晚上九点，我终于来到这家很火的夜市了！', py: 'Wǎnshang jiǔ diǎn, wǒ zhōngyú láidào zhè jiā hěn huǒ de yèshì le!', vi: '9 giờ tối, cuối cùng mình cũng tới được khu chợ đêm siêu hot này rồi!', segs: ['晚上', '九点', '，', '我', '终于', '来到', '这家', '很火', '的', '夜市', '了', '！'] },
        { spk: '主播', zh: '你看，前面排了这么长的队，味道一定不错。', py: 'Nǐ kàn, qiánmiàn pái le zhème cháng de duì, wèidào yídìng búcuò.', vi: 'Bạn xem kìa, phía trước xếp hàng dài thế này, hương vị chắc chắn rất ổn.', segs: ['你', '看', '，', '前面', '排', '了', '这么', '长', '的', '队', '，', '味道', '一定', '不错', '。'] },
        { spk: '主播', zh: '老板，给我来五串羊肉串，不要太辣。', py: 'Lǎobǎn, gěi wǒ lái wǔ chuàn yángròuchuàn, búyào tài là.', vi: 'Ông chủ ơi, cho cháu 5 xiên thịt cừu nướng, đừng cay quá nhé.', segs: ['老板', '，', '给', '我', '来', '五串', '羊肉串', '，', '不要', '太', '辣', '。'] },
        { spk: '主播', zh: '趁热吃一口，外焦里嫩，真的太香了！', py: 'Chèn rè chī yì kǒu, wài jiāo lǐ nèn, zhēnde tài xiāng le!', vi: 'Ăn nóng một miếng, ngoài giòn trong mềm, thật sự quá thơm luôn!', segs: ['趁热', '吃', '一口', '，', '外焦里嫩', '，', '真的', '太', '香', '了', '！'] },
        { spk: '主播', zh: '如果你周末有空，一定要和朋友来尝一尝。', py: 'Rúguǒ nǐ zhōumò yǒukòng, yídìng yào hé péngyou lái cháng yì cháng.', vi: 'Nếu cuối tuần bạn rảnh, nhất định phải rủ bạn bè tới thử một lần nhé.', segs: ['如果', '你', '周末', '有空', '，', '一定', '要', '和', '朋友', '来', '尝一尝', '。'] },
      ],
    },
    {
      id: 'vlog-goc-hoc-tap',
      lv: 'HSK 2',
      cat: 'vlog',
      src: 'Vlog ngắn',
      title: 'Một buổi tối tự học tiếng Trung',
      zhTitle: '我的中文自学日常',
      summary: 'Chia sẻ thói quen tự học 30 phút mỗi tối — tốc độ vừa phải, câu gần gũi người học.',
      mins: 3,
      lines: [
        { spk: '小琳', zh: '很多朋友问我，每天下班后怎么坚持学中文。', py: 'Hěn duō péngyou wèn wǒ, měitiān xiàbān hòu zěnme jiānchí xué Zhōngwén.', vi: 'Nhiều bạn hỏi mình mỗi ngày sau khi tan làm làm sao kiên trì học tiếng Trung.', segs: ['很多', '朋友', '问', '我', '，', '每天', '下班', '后', '怎么', '坚持', '学', '中文', '。'] },
        { spk: '小琳', zh: '其实我每天只花三十分钟，但从来不间断。', py: 'Qíshí wǒ měitiān zhǐ huā sānshí fēnzhōng, dàn cónglái bù jiànduàn.', vi: 'Thực ra mỗi ngày mình chỉ dành 30 phút, nhưng chưa bao giờ bỏ ngang.', segs: ['其实', '我', '每天', '只', '花', '三十分钟', '，', '但', '从来', '不', '间断', '。'] },
        { spk: '小琳', zh: '前十五分钟我用来听写，把没听懂的词记下来。', py: 'Qián shíwǔ fēnzhōng wǒ yònglái tīngxiě, bǎ méi tīngdǒng de cí jì xiàlái.', vi: '15 phút đầu mình dùng để nghe chép, ghi lại những từ chưa nghe rõ.', segs: ['前', '十五分钟', '我', '用来', '听写', '，', '把', '没', '听懂', '的', '词', '记', '下来', '。'] },
        { spk: '小琳', zh: '后十五分钟跟着音频大声读，模仿说话的语调。', py: 'Hòu shíwǔ fēnzhōng gēnzhe yīnpín dàshēng dú, mófǎng shuōhuà de yǔdiào.', vi: '15 phút sau đọc to theo audio, bắt chước ngữ điệu nói.', segs: ['后', '十五分钟', '跟着', '音频', '大声', '读', '，', '模仿', '说话', '的', '语调', '。'] },
        { spk: '小琳', zh: '坚持三个月以后，你会发现自己真的听得懂了。', py: 'Jiānchí sān gè yuè yǐhòu, nǐ huì fāxiàn zìjǐ zhēnde tīngdedǒng le.', vi: 'Kiên trì sau 3 tháng, bạn sẽ thấy mình thực sự nghe hiểu được rồi đấy.', segs: ['坚持', '三个月', '以后', '，', '你', '会', '发现', '自己', '真的', '听得懂', '了', '。'] },
      ],
    },
    {
      id: 'vlog-hoi-duong',
      lv: 'HSK 3',
      cat: 'vlog',
      src: 'Vlog ngắn',
      title: 'Phỏng vấn đường phố: Cuối tuần bạn làm gì?',
      zhTitle: '街头采访：周末你喜欢做什么？',
      summary: 'Phỏng vấn nhanh người trẻ ở thành phố về cách thư giãn cuối tuần.',
      mins: 3,
      lines: [
        { spk: '记者', zh: '打扰一下，可以问你一个小问题吗？', py: 'Dǎrǎo yíxià, kěyǐ wèn nǐ yí gè xiǎo wèntí ma?', vi: 'Xin lỗi làm phiền chút, mình có thể hỏi bạn một câu nhỏ không?', segs: ['打扰', '一下', '，', '可以', '问', '你', '一个', '小', '问题', '吗', '？'] },
        { spk: '路人', zh: '当然可以，你问吧。', py: 'Dāngrán kěyǐ, nǐ wèn ba.', vi: 'Tất nhiên là được, bạn cứ hỏi đi.', segs: ['当然', '可以', '，', '你', '问', '吧', '。'] },
        { spk: '记者', zh: '平时工作那么忙，周末你一般怎么放松自己？', py: 'Píngshí gōngzuò nàme máng, zhōumò nǐ yìbān zěnme fàngsōng zìjǐ?', vi: 'Ngày thường đi làm bận vậy, cuối tuần bạn thường thư giãn thế nào?', segs: ['平时', '工作', '那么', '忙', '，', '周末', '你', '一般', '怎么', '放松', '自己', '？'] },
        { spk: '路人', zh: '天气好的时候我会去公园跑步，或者约朋友喝咖啡。', py: 'Tiānqì hǎo de shíhou wǒ huì qù gōngyuán pǎobù, huòzhě yuē péngyou hē kāfēi.', vi: 'Lúc thời tiết đẹp mình sẽ ra công viên chạy bộ, hoặc hẹn bạn đi uống cà phê.', segs: ['天气', '好', '的', '时候', '我', '会', '去', '公园', '跑步', '，', '或者', '约', '朋友', '喝', '咖啡', '。'] },
        { spk: '路人', zh: '如果下雨的话，就待在家里看电影、听听播客。', py: 'Rúguǒ xiàyǔ de huà, jiù dāi zài jiālǐ kàn diànyǐng, tīngting bōkè.', vi: 'Nếu trời mưa thì ở nhà xem phim, nghe chút podcast thôi.', segs: ['如果', '下雨', '的话', '，', '就', '待', '在', '家里', '看', '电影', '、', '听听', '播客', '。'] },
      ],
    },
  ];

  /* 3 bài Hội thoại tình huống thực tế 2 vai (8 câu/bài, phát âm phân vai) */
  const VIDEO_LESSONS = [
    {
      id: 'vid-chao-hoi-hsk1',
      lv: 'HSK 1',
      cat: 'video',
      src: 'Hội thoại 2 vai',
      title: 'Hội thoại chào hỏi & làm quen bạn mới',
      zhTitle: '日常打招呼与认识新朋友',
      summary: '8 câu hội thoại thực tế 2 nhân vật làm quen, hỏi quốc tịch và kết bạn WeChat — phân biệt giọng 2 vai rõ ràng.',
      mins: 4,
      lines: [
        { spk: 'A', start: 0, end: 5, zh: '你好！请问你叫什么名字？', py: 'Nǐ hǎo! Qǐngwèn nǐ jiào shénme míngzi?', vi: 'Xin chào! Cho hỏi bạn tên là gì?', segs: ['你好', '！', '请问', '你', '叫', '什么', '名字', '？'] },
        { spk: 'B', start: 5, end: 11, zh: '我叫大卫，很高兴认识你。', py: 'Wǒ jiào Dàwèi, hěn gāoxìng rènshi nǐ.', vi: 'Mình tên là David, rất vui được làm quen với bạn.', segs: ['我', '叫', '大卫', '，', '很', '高兴', '认识', '你', '。'] },
        { spk: 'A', start: 11, end: 17, zh: '你是哪国人？来中国多久了？', py: 'Nǐ shì nǎ guó rén? Lái Zhōngguó duōjiǔ le?', vi: 'Bạn là người nước nào? Đến Trung Quốc bao lâu rồi?', segs: ['你', '是', '哪', '国', '人', '？', '来', '中国', '多久', '了', '？'] },
        { spk: 'B', start: 17, end: 24, zh: '我是越南人，我来这里学习汉语半年了。', py: 'Wǒ shì Yuènán rén, wǒ lái zhèlǐ xuéxí Hànyǔ bànnián le.', vi: 'Mình là người Việt Nam, mình tới đây học tiếng Hán được nửa năm rồi.', segs: ['我', '是', '越南', '人', '，', '我', '来', '这里', '学习', '汉语', '半年', '了', '。'] },
        { spk: 'A', start: 24, end: 30, zh: '你的汉语说得真不错！你在哪儿学习？', py: 'Nǐ de Hànyǔ shuō de zhēn búcuò! Nǐ zài nǎr xuéxí?', vi: 'Tiếng Hán của bạn nói khá lắm! Bạn học ở đâu vậy?', segs: ['你', '的', '汉语', '说', '得', '真', '不错', '！', '你', '在', '哪儿', '学习', '？'] },
        { spk: 'B', start: 30, end: 37, zh: '我在语言大学上课，每天上午都有课。', py: 'Wǒ zài yǔyán dàxué shàngkè, měitiān shàngwǔ dōu yǒu kè.', vi: 'Mình học ở Đại học Ngôn ngữ, sáng nào cũng có tiết.', segs: ['我', '在', '语言', '大学', '上课', '，', '每天', '上午', '都', '有', '课', '。'] },
        { spk: 'A', start: 37, end: 44, zh: '我们可以加个微信吗？以后常联系。', py: 'Wǒmen kěyǐ jiā gè Wēixìn ma? Yǐhòu cháng liánxì.', vi: 'Chúng mình kết bạn WeChat nhé? Sau này thường xuyên liên lạc.', segs: ['我们', '可以', '加', '个', '微信', '吗', '？', '以后', '常', '联系', '。'] },
        { spk: 'B', start: 44, end: 50, zh: '当然可以，周末有空我们一起喝咖啡吧！', py: 'Dāngrán kěyǐ, zhōumò yǒukòng wǒmen yìqǐ hē kāfēi ba!', vi: 'Tất nhiên rồi, cuối tuần rảnh tụi mình cùng đi uống cà phê nhé!', segs: ['当然', '可以', '，', '周末', '有空', '我们', '一起', '喝', '咖啡', '吧', '！'] },
      ],
    },
    {
      id: 'vid-goi-mon-hsk2',
      lv: 'HSK 2',
      cat: 'video',
      src: 'Hội thoại 2 vai',
      title: 'Đi nhà hàng gọi món & thanh toán',
      zhTitle: '在餐厅点菜与买单',
      summary: '8 câu tình huống gọi món, hỏi độ cay, đồ uống và thanh toán QR giữa phục vụ và khách hàng.',
      mins: 4,
      lines: [
        { spk: '服务员', start: 0, end: 5, zh: '欢迎光临！请问几位？', py: 'Huānyíng guānglín! Qǐngwèn jǐ wèi?', vi: 'Chào mừng quý khách! Xin hỏi đi mấy người ạ?', segs: ['欢迎光临', '！', '请问', '几', '位', '？'] },
        { spk: '顾客', start: 5, end: 11, zh: '我们两位，想找一个靠窗的位置。', py: 'Wǒmen liǎng wèi, xiǎng zhǎo yí gè kàochuāng de wèizhi.', vi: 'Chúng tôi hai người, muốn tìm chỗ ngồi cạnh cửa sổ.', segs: ['我们', '两', '位', '，', '想', '找', '一个', '靠窗', '的', '位置', '。'] },
        { spk: '服务员', start: 11, end: 18, zh: '好的，这是菜单，我们店的宫保鸡丁很受欢迎。', py: 'Hǎo de, zhè shì càidān, wǒmen diàn de gōngbǎo jīdīng hěn shòu huānyíng.', vi: 'Vâng đây là thực đơn, món gà Kung Pao của quán rất được ưa chuộng.', segs: ['好的', '，', '这', '是', '菜单', '，', '我们', '店', '的', '宫保鸡丁', '很', '受欢迎', '。'] },
        { spk: '顾客', start: 18, end: 25, zh: '那就来一份宫保鸡丁，麻烦少放一点儿辣椒。', py: 'Nà jiù lái yí fèn gōngbǎo jīdīng, máfan shǎo fàng yìdiǎnr làjiāo.', vi: 'Vậy cho một phần gà Kung Pao, phiền cho ít ớt một chút nhé.', segs: ['那', '就', '来', '一份', '宫保鸡丁', '，', '麻烦', '少', '放', '一点儿', '辣椒', '。'] },
        { spk: '服务员', start: 25, end: 31, zh: '没问题，还需要点什么汤或者饮料吗？', py: 'Méi wèntí, hái xūyào diǎn shénme tāng huòzhě yǐnliào ma?', vi: 'Không vấn đề gì, quý khách có muốn gọi thêm canh hay đồ uống không?', segs: ['没问题', '，', '还', '需要', '点', '什么', '汤', '或者', '饮料', '吗', '？'] },
        { spk: '顾客', start: 31, end: 38, zh: '再来一碗西红柿鸡蛋汤和两杯热茶。', py: 'Zài lái yì wǎn xīhóngshì jīdàn tāng hé liǎng bēi rè chá.', vi: 'Cho thêm một bát canh trứng cà chua và hai cốc trà nóng.', segs: ['再', '来', '一碗', '西红柿', '鸡蛋', '汤', '和', '两杯', '热茶', '。'] },
        { spk: '服务员', start: 38, end: 44, zh: '好的，菜马上就来，请稍等一下。', py: 'Hǎo de, cài mǎshàng jiù lái, qǐng shāoděng yíxià.', vi: 'Dạ vâng, món sẽ ra ngay, mời quý khách đợi một chút ạ.', segs: ['好的', '，', '菜', '马上', '就', '来', '，', '请', '稍等', '一下', '。'] },
        { spk: '顾客', start: 44, end: 51, zh: '服务员，麻烦买单，可以用手机支付吗？', py: 'Fúwùyuán, máfan mǎidān, kěyǐ yòng shǒujī zhīfù ma?', vi: 'Phục vụ ơi, tính tiền giúp nhé, có thanh toán bằng điện thoại được không?', segs: ['服务员', '，', '麻烦', '买单', '，', '可以', '用', '手机', '支付', '吗', '？'] },
      ],
    },
    {
      id: 'vid-du-lich-hsk3',
      lv: 'HSK 3',
      cat: 'video',
      src: 'Hội thoại 2 vai',
      title: 'Hỏi đường & đi tàu điện ngầm ở Bắc Kinh',
      zhTitle: '在北京坐地铁与问路',
      summary: '8 câu tình huống thực tế ở ga tàu điện ngầm: chuyển tuyến, mua vé và hỏi lối ra.',
      mins: 4,
      lines: [
        { spk: '游客', start: 0, end: 6, zh: '打扰一下，请问去天安门应该坐几号线地铁？', py: 'Dǎrǎo yíxià, qǐngwèn qù Tiān\'ānmén yīnggāi zuò jǐ hào xiàn dìtiě?', vi: 'Xin lỗi làm phiền, đi Thiên An Môn nên đi tuyến tàu điện số mấy?', segs: ['打扰', '一下', '，', '请问', '去', '天安门', '应该', '坐', '几号线', '地铁', '？'] },
        { spk: '路人', start: 6, end: 13, zh: '你可以先坐二号线，然后在复兴门换乘一号线。', py: 'Nǐ kěyǐ xiān zuò èr hào xiàn, ránhòu zài Fùxīngmén huànchéng yī hào xiàn.', vi: 'Bạn có thể đi tuyến số 2 trước, sau đó chuyển sang tuyến số 1 ở Phục Hưng Môn.', segs: ['你', '可以', '先', '坐', '二号线', '，', '然后', '在', '复兴门', '换乘', '一号线', '。'] },
        { spk: '游客', start: 13, end: 19, zh: '大概需要坐几站？要多长时间？', py: 'Dàgài xūyào zuò jǐ zhàn? Yào duō cháng shíjiān?', vi: 'Khoảng mấy trạm ạ? Mất bao lâu thời gian?', segs: ['大概', '需要', '坐', '几', '站', '？', '要', '多长', '时间', '？'] },
        { spk: '路人', start: 19, end: 26, zh: '一共五站，二十分钟左右就能到。', py: 'Yígòng wǔ zhàn, èrshí fēnzhōng zuǒyòu jiù néng dào.', vi: 'Tổng cộng 5 trạm, khoảng 20 phút là tới nơi.', segs: ['一共', '五', '站', '，', '二十分钟', '左右', '就', '能', '到', '。'] },
        { spk: '游客', start: 26, end: 33, zh: '请问在哪里买票？可以直接刷手机吗？', py: 'Qǐngwèn zài nǎlǐ mǎipiào? Kěyǐ zhíjiē shuā shǒujī ma?', vi: 'Cho hỏi mua vé ở đâu ạ? Có quẹt trực tiếp điện thoại được không?', segs: ['请问', '在', '哪里', '买票', '？', '可以', '直接', '刷', '手机', '吗', '？'] },
        { spk: '路人', start: 33, end: 40, zh: '自动售票机就在左边，也可以用支付宝扫码进站。', py: 'Zìdòng shòupiàojī jiù zài zuǒbiān, yě kěyǐ yòng Zhīfùbǎo sǎomǎ jìnzhàn.', vi: 'Máy bán vé tự động ở ngay bên trái, cũng có thể dùng Alipay quét mã vào ga.', segs: ['自动', '售票机', '就', '在', '左边', '，', '也', '可以', '用', '支付宝', '扫码', '进站', '。'] },
        { spk: '游客', start: 40, end: 46, zh: '下车以后从哪个出口出去最近？', py: 'Xiàchē yǐhòu cóng nǎge chūkǒu chūqù zuì jìn?', vi: 'Xuống tàu xong đi từ lối ra nào là gần nhất ạ?', segs: ['下车', '以后', '从', '哪个', '出口', '出去', '最近', '？'] },
        { spk: '路人', start: 46, end: 52, zh: '从东口出去，往前走两百米就看到了。', py: 'Cóng dōngkǒu chūqù, wǎng qián zǒu liǎngbǎi mǐ jiù kàndào le.', vi: 'Đi từ cửa Đông ra, đi thẳng 200 mét là thấy ngay.', segs: ['从', '东口', '出去', '，', '往前', '走', '两百米', '就', '看到', '了', '。'] },
      ],
    },
  ];

  /* Topic Nâng cao: Kiểm tra Nghe hiểu (nghe liền mạch cả đoạn & trả lời câu hỏi trắc nghiệm) */
  const VIDEO_QUIZ_LESSONS = [
    {
      id: 'vq-thuong-hai-hsk3',
      lv: 'HSK 3 · Nâng cao',
      cat: 'video-quiz',
      topic: 'video-quiz',
      kind: 'video-quiz',
      src: 'Đề nghe hiểu',
      title: 'Nghe hiểu HSK 3: Một ngày làm việc tại Thượng Hải',
      zhTitle: '听力测试：在上海的工作日',
      summary: 'Nghe liền mạch bài nói 7 câu và trả lời 5 câu hỏi nghe hiểu chi tiết — bấm vào mốc đáp án để nghe lại đúng câu chứng cứ.',
      mins: 5,
      dur: 60,
      lines: [
        { spk: '小陈', start: 0, end: 8, zh: '大家好，我叫小陈，我在上海一家科技公司做产品经理。', py: 'Dàjiā hǎo, wǒ jiào Xiǎo Chén, wǒ zài Shànghǎi yì jiā kējì gōngsī zuò chǎnpǐn jīnglǐ.', vi: 'Chào mọi người, mình là Tiểu Trần, mình làm quản lý sản phẩm tại một công ty công nghệ ở Thượng Hải.', segs: ['大家好', '，', '我', '叫', '小陈', '，', '我', '在', '上海', '一家', '科技', '公司', '做', '产品', '经理', '。'] },
        { spk: '小陈', start: 8, end: 16, zh: '每天早上七点半出门，坐四十分钟地铁到公司。', py: 'Měitiān zǎoshang qī diǎn bàn chūmén, zuò sìshí fēnzhōng dìtiě dào gōngsī.', vi: 'Mỗi sáng 7 giờ rưỡi ra khỏi nhà, đi tàu điện ngầm 40 phút tới công ty.', segs: ['每天', '早上', '七点半', '出门', '，', '坐', '四十分钟', '地铁', '到', '公司', '。'] },
        { spk: '小陈', start: 16, end: 25, zh: '上午九点我们团队开早会，讨论这周的新功能和用户反馈。', py: 'Shàngwǔ jiǔ diǎn wǒmen tuánduì kāi zǎohuì, tǎolùn zhè zhōu de xīn gōngnéng hé yònghù fǎnkuì.', vi: '9 giờ sáng nhóm mình họp đầu ngày, thảo luận tính năng mới tuần này và phản hồi người dùng.', segs: ['上午', '九点', '我们', '团队', '开', '早会', '，', '讨论', '这周', '的', '新', '功能', '和', '用户', '反馈', '。'] },
        { spk: '小陈', start: 25, end: 34, zh: '中午我一般不点外卖，而是和同事去楼下的面馆吃午饭。', py: 'Zhōngwǔ wǒ yìbān bù diǎn wàimài, érshì hé tóngshì qù lóuxià de miànguǎn chī wǔfàn.', vi: 'Buổi trưa mình thường không gọi đồ ăn ngoài mà cùng đồng nghiệp xuống quán mì dưới tầng ăn trưa.', segs: ['中午', '我', '一般', '不', '点', '外卖', '，', '而是', '和', '同事', '去', '楼下', '的', '面馆', '吃', '午饭', '。'] },
        { spk: '小陈', start: 34, end: 44, zh: '下午两点到五点是最忙的时候，要和设计师、工程师一起测试。', py: 'Xiàwǔ liǎng diǎn dào wǔ diǎn shì zuì máng de shíhou, yào hé shèjìshī, gōngchéngshī yìqǐ cèshì.', vi: '2 giờ đến 5 giờ chiều là lúc bận nhất, phải cùng designer và kỹ sư kiểm thử.', segs: ['下午', '两点', '到', '五点', '是', '最忙', '的', '时候', '，', '要', '和', '设计师', '、', '工程师', '一起', '测试', '。'] },
        { spk: '小陈', start: 44, end: 52, zh: '下班以后，我每周三和周五晚上会去健身房锻炼一个小时。', py: 'Xiàbān yǐhòu, wǒ měi zhōusān hé zhōuwǔ wǎnshang huì qù jiànshēnfáng duànliàn yí gè xiǎoshí.', vi: 'Sau giờ làm, tối thứ Tư và thứ Sáu hàng tuần mình sẽ tới phòng gym tập 1 tiếng.', segs: ['下班', '以后', '，', '我', '每', '周三', '和', '周五', '晚上', '会', '去', '健身房', '锻炼', '一个', '小时', '。'] },
        { spk: '小陈', start: 52, end: 60, zh: '虽然工作节奏很快，但能学到很多新东西，我还是很喜欢。', py: 'Suīrán gōngzuò jiézòu hěn kuài, dàn néng xuédào hěn duō xīn dōngxi, wǒ háishi hěn xǐhuan.', vi: 'Tuy nhịp độ công việc rất nhanh, nhưng học được nhiều thứ mới nên mình vẫn rất thích.', segs: ['虽然', '工作', '节奏', '很', '快', '，', '但', '能', '学到', '很多', '新', '东西', '，', '我', '还是', '很', '喜欢', '。'] },
      ],
      qs: [
        {
          q: 'Tiểu Trần hiện đang làm công việc gì ở Thượng Hải?',
          opts: ['Kỹ sư phần mềm', 'Quản lý sản phẩm (产品经理)', 'Nhà thiết kế', 'Giáo viên tiếng Trung'],
          ans: 1, at: [0, 8],
          quoteZh: '我在上海一家科技公司做产品经理。',
          quotePy: 'Wǒ zài Shànghǎi yì jiā kējì gōngsī zuò chǎnpǐn jīnglǐ.',
          exp: 'Ngay câu mở đầu nhân vật giới thiệu làm 产品经理 (quản lý sản phẩm) tại công ty công nghệ.',
        },
        {
          q: 'Tiểu Trần mất bao lâu để đi tàu điện ngầm tới công ty?',
          opts: ['20 phút', '30 phút', '40 phút', '1 tiếng'],
          ans: 2, at: [8, 16],
          quoteZh: '每天早上七点半出门，坐四十分钟地铁到公司。',
          quotePy: 'Měitiān zǎoshang qī diǎn bàn chūmén, zuò sìshí fēnzhōng dìtiě dào gōngsī.',
          exp: 'Đoạn 0:08–0:16 nêu rõ: 坐四十分钟地铁 (đi tàu điện ngầm 40 phút).',
        },
        {
          q: 'Buổi trưa Tiểu Trần thường ăn ở đâu?',
          opts: ['Gọi đồ ăn ngoài (外卖) về văn phòng', 'Xuống quán mì dưới tầng cùng đồng nghiệp', 'Tự mang cơm từ nhà', 'Đi ăn ở trung tâm thương mại'],
          ans: 1, at: [25, 34],
          quoteZh: '中午我一般不点外卖，而是和同事去楼下的面馆吃午饭。',
          quotePy: 'Zhōngwǔ wǒ yìbān bù diǎn wàimài, érshì hé tóngshì qù lóuxià de miànguǎn chī wǔfàn.',
          exp: 'Chú ý cấu trúc 不是…而是… (không phải… mà là…): không gọi 外卖 mà đi 楼下的面馆.',
        },
        {
          q: 'Tiểu Trần đi phòng gym vào những tối nào trong tuần?',
          opts: ['Thứ Hai và Thứ Tư', 'Thứ Ba và Thứ Năm', 'Thứ Tư và Thứ Sáu', 'Cuối tuần'],
          ans: 2, at: [44, 52],
          quoteZh: '我每周三和周五晚上会去健身房锻炼一个小时。',
          quotePy: 'Wǒ měi zhōusān hé zhōuwǔ wǎnshang huì qù jiànshēnfáng duànliàn yí gè xiǎoshí.',
          exp: '周三 (thứ Tư) và 周五 (thứ Sáu) mỗi tối tập 1 tiếng.',
        },
        {
          q: 'Cảm nhận chung của Tiểu Trần về công việc hiện tại là gì?',
          opts: ['Muốn nghỉ việc vì quá áp lực', 'Nhịp độ nhanh nhưng học được nhiều nên vẫn rất thích', 'Công việc quá nhàn chán', 'Chỉ làm tạm thời vài tháng'],
          ans: 1, at: [52, 60],
          quoteZh: '虽然工作节奏很快，但能学到很多新东西，我还是很喜欢。',
          quotePy: 'Suīrán gōngzuò jiézòu hěn kuài, dàn néng xuédào hěn duō xīn dōngxi, wǒ háishi hěn xǐhuan.',
          exp: 'Câu kết dùng 虽然…但… nhấn mạnh dù nhanh nhưng học được nhiều và vẫn rất thích.',
        },
      ],
    },
    {
      id: 'vq-phong-van-hsk4',
      lv: 'HSK 4 · Nâng cao',
      cat: 'video-quiz',
      topic: 'video-quiz',
      kind: 'video-quiz',
      src: 'Đề nghe hiểu',
      title: 'Nghe hiểu HSK 4: Cuộc họp xử lý đơn hàng gấp',
      zhTitle: '听力测试：紧急订单处理会议',
      summary: 'Bài kiểm tra nghe hiểu cấp HSK 4 (2 vai Giám đốc Vương & Tiểu Lý) — tình huống công sở thực tế về tiến độ giao hàng.',
      mins: 5,
      dur: 54,
      lines: [
        { spk: '王经理', start: 0, end: 9, zh: '各位好，今天临时开会是因为客户希望把这批货提前三天交。', py: 'Gèwèi hǎo, jīntiān línshí kāihuì shì yīnwèi kèhù xīwàng bǎ zhè pī huò tíqián sān tiān jiāo.', vi: 'Chào mọi người, hôm nay họp gấp vì khách hàng muốn giao lô hàng này sớm hơn 3 ngày.', segs: ['各位', '好', '，', '今天', '临时', '开会', '是', '因为', '客户', '希望', '把', '这批', '货', '提前', '三天', '交', '。'] },
        { spk: '小李', start: 9, end: 18, zh: '工厂那边的机器正在维修，明天下午才能恢复生产。', py: 'Gōngchǎng nàbiān de jīqì zhèngzài wéixiū, míngtiān xiàwǔ cái néng huīfù shēngchǎn.', vi: 'Máy móc bên nhà máy đang bảo trì, chiều mai mới khôi phục sản xuất được.', segs: ['工厂', '那边', '的', '机器', '正在', '维修', '，', '明天', '下午', '才', '能', '恢复', '生产', '。'] },
        { spk: '王经理', start: 18, end: 27, zh: '那我们仓库里还有多少现货？能不能先发一半过去？', py: 'Nà wǒmen cāngkù lǐ hái yǒu duōshao xiànhuò? Néng bu néng xiān fā yíbàn guòqù?', vi: 'Vậy trong kho mình còn bao nhiêu hàng sẵn? Có thể giao trước một nửa không?', segs: ['那', '我们', '仓库', '里', '还', '有', '多少', '现货', '？', '能', '不', '能', '先', '发', '一半', '过去', '？'] },
        { spk: '小李', start: 27, end: 36, zh: '仓库里有六百件，正好是订单总量的一半，明天上午就能发出。', py: 'Cāngkù lǐ yǒu liùbǎi jiàn, zhènghǎo shì dìngdān zǒngliàng de yíbàn, míngtiān shàngwǔ jiù néng fāchū.', vi: 'Trong kho có 600 chiếc, đúng bằng một nửa tổng đơn hàng, sáng mai có thể xuất đi ngay.', segs: ['仓库', '里', '有', '六百', '件', '，', '正好', '是', '订单', '总量', '的', '一半', '，', '明天', '上午', '就', '能', '发出', '。'] },
        { spk: '王经理', start: 36, end: 45, zh: '太好了！剩下的六百件请物流部安排空运，费用由公司承担。', py: 'Tài hǎo le! Shèngxià de liùbǎi jiàn qǐng wùliúbù ānpái kōngyùn, fèiyòng yóu gōngsī chéngdān.', vi: 'Tuyệt vời! 600 chiếc còn lại nhờ bộ phận logistics thu xếp vận chuyển đường hàng không, chi phí công ty chịu.', segs: ['太好了', '！', '剩下', '的', '六百', '件', '请', '物流部', '安排', '空运', '，', '费用', '由', '公司', '承担', '。'] },
        { spk: '小李', start: 45, end: 54, zh: '明白，我现在就给客户发邮件确认这个分批发货的方案。', py: 'Míngbai, wǒ xiànzài jiù gěi kèhù fā yóujiàn quèrèn zhège fēnpī fāhuò de fāng\'àn.', vi: 'Rõ ạ, bây giờ em sẽ gửi email cho khách hàng xác nhận phương án giao làm 2 đợt này ngay.', segs: ['明白', '，', '我', '现在', '就', '给', '客户', '发', '邮件', '确认', '这个', '分批', '发货', '的', '方案', '。'] },
      ],
      qs: [
        {
          q: 'Vì sao Giám đốc Vương triệu tập cuộc họp gấp hôm nay?',
          opts: ['Khách hàng muốn hủy đơn hàng', 'Khách hàng muốn giao hàng sớm hơn 3 ngày', 'Kho hàng bị mất điện', 'Giá nguyên liệu tăng đột ngột'],
          ans: 1, at: [0, 9],
          quoteZh: '客户希望把这批货提前三天交。',
          quotePy: 'Kèhù xīwàng bǎ zhè pī huò tíqián sān tiān jiāo.',
          exp: '提前三天交 = giao sớm hơn 3 ngày.',
        },
        {
          q: 'Khi nào nhà máy mới khôi phục sản xuất được?',
          opts: ['Tối nay', 'Sáng mai', 'Chiều mai', 'Tuần sau'],
          ans: 2, at: [9, 18],
          quoteZh: '明天下午才能恢复生产。',
          quotePy: 'Míngtiān xiàwǔ cái néng huīfù shēngchǎn.',
          exp: 'Máy đang bảo trì (正在维修), tới 明天下午 (chiều mai) mới khôi phục sản xuất.',
        },
        {
          q: 'Tổng số lượng của cả đơn hàng là bao nhiêu chiếc?',
          opts: ['300 chiếc', '600 chiếc', '1.200 chiếc', '2.000 chiếc'],
          ans: 2, at: [27, 36],
          quoteZh: '仓库里有六百件，正好是订单总量的一半。',
          quotePy: 'Cāngkù lǐ yǒu liùbǎi jiàn, zhènghǎo shì dìngdān zǒngliàng de yíbàn.',
          exp: 'Câu hỏi suy luận kiểu HSK 4: 600 chiếc đúng bằng một nửa (一半) → tổng đơn là 1.200 chiếc!',
        },
        {
          q: '600 chiếc còn lại sẽ được vận chuyển bằng cách nào và ai trả phí?',
          opts: ['Đường biển, khách hàng trả', 'Đường hàng không (空运), công ty chịu phí', 'Đường bộ, chia đôi chi phí', 'Khách hàng tự tới lấy'],
          ans: 1, at: [36, 45],
          quoteZh: '剩下的六百件请物流部安排空运，费用由公司承担。',
          quotePy: 'Shèngxià de liùbǎi jiàn qǐng wùliúbù ānpái kōngyùn, fèiyòng yóu gōngsī chéngdān.',
          exp: '安排空运 (thu xếp đường hàng không) và 费用由公司承担 (chi phí do công ty chịu).',
        },
        {
          q: 'Tiểu Lý sẽ làm gì ngay sau cuộc họp?',
          opts: ['Tới nhà máy sửa máy', 'Gửi email cho khách xác nhận phương án giao hàng theo đợt', 'Đi ra sân bay gửi hàng', 'Gọi điện cho bộ phận kế toán'],
          ans: 1, at: [45, 54],
          quoteZh: '我现在就给客户发邮件确认这个分批发货的方案。',
          quotePy: 'Wǒ xiànzài jiù gěi kèhù fā yóujiàn quèrèn zhège fēnpī fāhuò de fāng\'àn.',
          exp: '发邮件确认分批发货的方案 = gửi email xác nhận phương án giao chia đợt.',
        },
      ],
    },
  ];

  /* 4 mảng lớn: Video · Thi cử (HSK 1–9, BCT) · Audio · Tự tải */
  const MAIN_TABS = [
    { id: 'youtube', icon: '▶️', label: 'Video', img: 'img/listening/cat-video.jpg', desc: 'Luyện nghe chép trực tiếp trên video thực tế theo chủ đề.' },
    { id: 'exam', icon: '🏆', label: 'Thi cử', img: 'img/listening/cat-exam.jpg', desc: 'Đề nghe hiểu chuẩn HSK 1 → 9 & BCT.' },
    { id: 'audio', icon: '🎧', label: 'Audio', img: 'img/listening/cat-audio.jpg', desc: 'Luyện nghe chép & Podcast theo 4 chủ đề.' },
    { id: 'custom', icon: '📂', label: 'Tự tải', img: 'img/listening/cat-custom.jpg', desc: 'Bài nghe MP3+SRT và video cá nhân của bạn.' },
  ];
  const SUBTOPICS = [
    { id: 'all', label: 'Tất cả' },
    { id: 'daily', label: '💬 Hằng ngày' },
    { id: 'work', label: '💼 Công sở' },
    { id: 'vlog', label: '🎬 Vlog' },
    { id: 'gaming', label: '🎮 Gaming' },
  ];
  const EXAM_LEVELS = [
    { id: 'all', label: 'Tất cả cấp' },
    { id: 'hsk1', label: 'HSK 1' },
    { id: 'hsk2', label: 'HSK 2' },
    { id: 'hsk3', label: 'HSK 3' },
    { id: 'hsk4', label: 'HSK 4' },
    { id: 'hsk5', label: 'HSK 5' },
    { id: 'hsk6', label: 'HSK 6' },
    { id: 'hsk79', label: 'HSK 7–9' },
    { id: 'bct', label: 'BCT' },
  ];
  const TOPICS_META = [
    { slug: 'youtube', group: 'youtube', tab: 'youtube', sub: 'all', icon: '▶️', name: 'Video thực tế', lv: 'HSK 3–5', desc: 'Video thực tế chia đoạn ~10 phút kèm câu hỏi hiểu bài.' },
    { slug: 'video', group: 'audio', tab: 'audio', sub: 'daily', icon: '🎭', name: 'Hội thoại tình huống thực tế (2 vai)', lv: 'HSK 1–3', desc: 'Nghe chép hội thoại thực tế phân 2 vai nhân vật.' },
    { slug: 'video-quiz', group: 'exam', tab: 'exam', sub: 'all', icon: '🏆', name: 'Thi cử · Kiểm tra Nghe hiểu', lv: 'HSK 1–9 · BCT', desc: 'Đề nghe hiểu trắc nghiệm chuẩn HSK 1 → HSK 7–9 & BCT.' },
    { slug: 'vlog', group: 'audio', tab: 'audio', sub: 'vlog', icon: '🎬', name: 'Vlog & Đời sống ngắn', lv: 'HSK 1–3', desc: 'Vlog trà sữa, chợ đêm, tự học, phỏng vấn đường phố.' },
    { slug: 'gaming', group: 'audio', tab: 'audio', sub: 'gaming', icon: '🎮', name: 'Gaming & Esports', lv: 'HSK 2–4', desc: 'Leo rank, chạy bo sinh tồn, bình luận Esports.' },
    { slug: 'chat', group: 'audio', tab: 'audio', sub: 'daily', icon: '💬', name: 'Hội thoại WeChat hằng ngày', lv: 'HSK 1–4', desc: 'Nhắn tin và trò chuyện thực tế.' },
    { slug: 'story', group: 'audio', tab: 'audio', sub: 'daily', icon: '📖', name: 'Truyện ngắn phân cấp', lv: 'HSK 1–4', desc: 'Truyện ngắn luyện nghe liền mạch.' },
    { slug: 'work', group: 'audio', tab: 'audio', sub: 'work', icon: '💼', name: 'Tiếng Trung Công sở & BCT', lv: 'HSK 3–4 · BCT', desc: 'Họp hành, báo giá, đặt hàng, nhà máy, phỏng vấn.' },
    { slug: 'custom', group: 'custom', tab: 'custom', sub: 'all', icon: '📂', name: 'Thư mục của tôi', lv: 'Cá nhân', desc: 'Bài nghe tự nhập theo thư mục riêng.' },
  ];

  let READERS_CACHE = null;
  let YT_LESSONS_CACHE = null;
  let DC = null; // active dictation session state
  let VQ = null; // active video listening comprehension quiz state
  let CUR_TOPIC = null;
  let activeAudio = null;
  let ytPlayer = null;
  let ytVideoId = null;
  let ytReady = false;
  let ytSegEnd = null;
  let ytSegCallback = null;
  let pendingYTPlay = null;
  let ytApiPromise = null;
  let audioStopTimer = null;
  let replayTimer = null;
  let progRAF = null;
  let playState = { playing: false, startAt: 0, dur: 2.5, elapsed: 0, segStart: 0, segEnd: 2.5 };
  let dcSR = null;
  let LOCAL_BLOBS = {}; // id -> objectURL for uploaded MP3 in current session
  let vqSeqRunId = 0;   // cancellation token for sequential audio quiz playback

  /* ---------- IndexedDB lưu bền file Audio MP3 tự nhập (không mất khi F5) ---------- */
  function openAudioDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no-idb'));
      const req = indexedDB.open('hanflash_audio_v1', 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('blobs')) req.result.createObjectStore('blobs'); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function idbSaveAudio(id, blob) {
    return openAudioDB().then(db => new Promise((res, rej) => {
      const tx = db.transaction('blobs', 'readwrite');
      tx.objectStore('blobs').put(blob, id);
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    })).catch(() => false);
  }
  function idbGetAudio(id) {
    return openAudioDB().then(db => new Promise((res, rej) => {
      const tx = db.transaction('blobs', 'readonly');
      const r = tx.objectStore('blobs').get(id);
      r.onsuccess = () => res(r.result || null);
      r.onerror = () => rej(r.error);
    })).catch(() => null);
  }
  function idbDeleteAudio(id) {
    return openAudioDB().then(db => new Promise(res => {
      const tx = db.transaction('blobs', 'readwrite');
      tx.objectStore('blobs').delete(id);
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    })).catch(() => false);
  }

  /* Xác định chỉ số giọng theo vai nhân vật để hội thoại 2 vai nghe phân biệt rõ */
  function speakerIndexOf(lesson, line) {
    if (!lesson || !line || !line.spk) return 0;
    const spks = [];
    for (const ln of (lesson.lines || [])) {
      if (ln.spk && !spks.includes(ln.spk)) spks.push(ln.spk);
    }
    const idx = spks.indexOf(line.spk);
    return idx >= 0 ? idx : 0;
  }

  function dcCfg() {
    S.dictationCfg = Object.assign(
      { replayKey: 'Control', autoReplay: 0, replayDelay: 1.2, rate: 0.85, showTips: true, showHintNow: true, hintPyFirst: false, showFull: false, easyMode: false },
      S.dictationCfg || {}
    );
    return S.dictationCfg;
  }
  function dcProgress() {
    S.dictationDone = S.dictationDone || {};
    return S.dictationDone;
  }
  function customList() {
    S.customDictations = Array.isArray(S.customDictations) ? S.customDictations : [];
    return S.customDictations;
  }
  function dcFolders() {
    S.dcFolders = Array.isArray(S.dcFolders) ? S.dcFolders : [];
    return S.dcFolders;
  }
  let HUB_TAB = 'youtube'; // 'youtube' | 'exam' | 'audio' | 'custom'
  let HUB_SUB = 'all';  // examLv or subtopic or folderId
  let HUB_LV = 'auto';  // 'auto' | 'all' | 'hsk1' | 'hsk2' | 'hsk3' | 'hsk4' | 'hsk5'
  let IMP_PRE = { tab: 'custom', sub: 'daily', folderId: '' };
  let dcRecObj = null, dcRecStream = null, dcRecTimer = null;

  function learnerHskLevel() {
    try {
      if (window.JOURNEY_APP && JOURNEY_APP.ready()) {
        if (JOURNEY_APP.introActive()) return 1;
        const T = JOURNEY_APP.track(), p = JOURNEY_APP.pos();
        const cur = T && T.flat && T.flat[Math.min(p.m, T.flat.length - 1)];
        if (cur && cur.lv) return cur.lv.isBct ? 3 : Math.max(1, Math.min(3, cur.lv.code || 1));
      }
    } catch (e) {}
    return 1;
  }
  function lessonHskNum(item) {
    const m = String((item && item.lv) || '').match(/HSK\s*(\d)/i);
    return m ? +m[1] : 9;
  }
  window.HF_ACTIVE_VIDEO_LESSON = () => (VIEW === 'dictation-play' && DC && DC.lesson) ? DC.lesson.id : ((VIEW === 'video-quiz' && VQ && VQ.lesson) ? VQ.lesson.id : '');

  function allExamLessons() {
    const extra = (window.HF_LISTENING_DATA && Array.isArray(window.HF_LISTENING_DATA.EXAMS)) ? window.HF_LISTENING_DATA.EXAMS : [];
    const base = VIDEO_QUIZ_LESSONS.map(v => ({
      ...v,
      examLv: v.id.includes('hsk3') ? 'hsk3' : 'hsk4',
      section: 'exam',
      topic: 'exam',
    }));
    const order = { hsk1: 1, hsk2: 2, hsk3: 3, hsk4: 4, hsk5: 5, hsk6: 6, hsk79: 7, bct: 8 };
    return [...extra.map(x => ({ ...x, section: 'exam', topic: 'exam' })), ...base]
      .sort((a, b) => (order[a.examLv] || 9) - (order[b.examLv] || 9));
  }

  function loadReaders() {
    if (READERS_CACHE) return Promise.resolve(READERS_CACHE);
    return fetch('data/readers.json?v=1')
      .then(r => (r.ok ? r.json() : []))
      .then(arr => { READERS_CACHE = Array.isArray(arr) ? arr : []; return READERS_CACHE; })
      .catch(() => []);
  }

  function loadYTLessons() {
    if (YT_LESSONS_CACHE) return Promise.resolve(YT_LESSONS_CACHE);
    return fetch('data/yt-lessons.json?v=2')
      .then(r => (r.ok ? r.json() : []))
      .then(arr => { YT_LESSONS_CACHE = Array.isArray(arr) ? arr : []; return YT_LESSONS_CACHE; })
      .catch(() => []);
  }

  function autoSeg(zh) {
    const s = String(zh || '');
    const out = [];
    let i = 0;
    while (i < s.length) {
      if (!HAN_CH.test(s[i])) { out.push(s[i]); i++; continue; }
      let matched = '';
      if (typeof W === 'function') {
        for (let len = 4; len >= 2; len--) {
          const sub = s.slice(i, i + len);
          if (sub.length === len && W(sub)) { matched = sub; break; }
        }
      }
      if (matched) { out.push(matched); i += matched.length; }
      else { out.push(s[i]); i++; }
    }
    return out;
  }

  function buildCatalog(readers, ytLessons) {
    const list = [];
    // 1. Đề thi cử Nghe hiểu (HSK 1–6, HSK 7–9 & BCT)
    allExamLessons().forEach(v => list.push(v));
    // 1B. Video thực tế chia đoạn ~10 phút kèm câu hỏi hiểu bài sau video
    (ytLessons || YT_LESSONS_CACHE || []).forEach(v => list.push({
      ...v,
      section: 'youtube',
      subtopic: v.subtopic || 'daily',
      topic: 'youtube',
    }));
    // 2. Audio: Hội thoại 2 vai (Hằng ngày)
    VIDEO_LESSONS.forEach(v => list.push({ ...v, section: 'audio', subtopic: 'daily', topic: 'video' }));
    // 3. Audio: 4 Vlog đời sống ngắn
    VLOG_LESSONS.forEach(v => list.push({ ...v, section: 'audio', subtopic: 'vlog', topic: 'vlog' }));
    // 4. Audio: Gaming & Esports
    const gaming = (window.HF_LISTENING_DATA && Array.isArray(window.HF_LISTENING_DATA.GAMING)) ? window.HF_LISTENING_DATA.GAMING : [];
    gaming.forEach(g => list.push({ ...g, section: 'audio', subtopic: 'gaming', topic: 'gaming' }));
    // 5. Audio: 10 truyện & WeChat từ readers.json (HSK 1–4 & BCT)
    (readers || []).forEach(r => {
      const isBct = /^BCT/i.test(r.lv || '');
      const topic = isBct ? 'work' : (r.kind === 'chat' ? 'chat' : 'story');
      list.push({
        id: 'rd-' + r.id,
        lv: r.lv || 'HSK 1',
        cat: isBct ? 'work' : (r.lv || 'HSK 1').toLowerCase().replace(/\s+/g, ''),
        section: 'audio',
        subtopic: isBct ? 'work' : 'daily',
        topic,
        src: r.kind === 'chat' ? 'WeChat' : 'Truyện ngắn',
        title: r.title,
        zhTitle: r.zhTitle,
        summary: r.summary,
        mins: r.mins || 3,
        lines: (r.lines || []).map(l => ({
          spk: l.spk || '',
          zh: l.zh,
          py: l.py || '',
          vi: l.vi || '',
          segs: l.segs && l.segs.length ? l.segs : autoSeg(l.zh),
        })),
      });
    });
    // 6. Audio: 10 tình huống Công việc (WORK_SCENES)
    if (typeof WORK_SCENES !== 'undefined' && Array.isArray(WORK_SCENES)) {
      WORK_SCENES.forEach(sc => {
        list.push({
          id: 'wk-' + sc.id,
          lv: 'Công việc',
          cat: 'work',
          section: 'audio',
          subtopic: 'work',
          topic: 'work',
          src: 'Hội thoại công sở',
          title: sc.title || sc.name || sc.id,
          zhTitle: sc.zh || (sc.lines && sc.lines[0] && sc.lines[0][0]) || '',
          summary: sc.sub || sc.desc || sc.note || 'Tình huống giao tiếp công sở thực tế.',
          mins: 2,
          lines: (sc.lines || []).map(l => ({
            spk: '',
            zh: l[0],
            py: l[1] || '',
            vi: l[2] || '',
            segs: autoSeg(l[0]),
          })),
        });
      });
    }
    // 7. Bài tự nhập (MP3+SRT / YouTube / Bilibili)
    customList().forEach(c => list.unshift({
      ...c,
      section: c.video ? 'youtube' : 'custom',
      subtopic: c.subtopic || 'daily',
      folderId: c.folderId || '',
      topic: 'custom',
    }));
    return list;
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60), r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }
  function updateAudioBarUI(cur, dur, playing) {
    const fill = $('#dcProgFill'), tm = $('#dcTime'), pb = $('#dcPlayToggle');
    const p = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
    if (fill) fill.style.width = p.toFixed(1) + '%';
    if (tm) tm.textContent = `${fmtSec(cur)} / ${fmtSec(dur)}`;
    if (pb) pb.textContent = playing ? '⏸' : '▶';
  }
  function stopProgressRAF() {
    if (progRAF) { cancelAnimationFrame(progRAF); progRAF = null; }
    playState.playing = false;
  }
  function startProgressRAF(durSec, getCurFn) {
    stopProgressRAF();
    playState = { playing: true, startAt: performance.now(), dur: Math.max(0.8, durSec), elapsed: 0 };
    const tick = () => {
      if (!playState.playing) return;
      const cur = getCurFn ? getCurFn() : (performance.now() - playState.startAt) / 1000;
      playState.elapsed = Math.min(playState.dur, Math.max(0, cur));
      updateAudioBarUI(playState.elapsed, playState.dur, true);
      if (playState.elapsed < playState.dur) progRAF = requestAnimationFrame(tick);
    };
    progRAF = requestAnimationFrame(tick);
  }

  /* ---------- YouTube IFrame API (liên kết 2 chiều với thanh tiến độ) ---------- */
  function ensureYTApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(resolve => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') prev();
        resolve(window.YT);
      };
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        document.head.appendChild(s);
      }
      setTimeout(() => resolve(window.YT || null), 6000);
    });
    return ytApiPromise;
  }
  function destroyYTPlayer() {
    if (ytPlayer) {
      try { ytPlayer.destroy(); } catch (e) {}
      ytPlayer = null;
    }
    ytVideoId = null;
    ytReady = false;
    ytSegEnd = null;
    ytSegCallback = null;
    pendingYTPlay = null;
  }
  function mountYTPlayer(videoId, initialStartSec = 0) {
    if (!videoId) return;
    const host = $('#dcYtPlayer');
    if (!host) return;
    if (ytPlayer && ytVideoId === videoId && host.querySelector('iframe')) return;
    const savedPending = pendingYTPlay;
    destroyYTPlayer();
    pendingYTPlay = savedPending;
    ytVideoId = videoId;
    ensureYTApi().then(YT => {
      if (!YT || !YT.Player || !$('#dcYtPlayer') || ytVideoId !== videoId) return;
      ytPlayer = new YT.Player('dcYtPlayer', {
        videoId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, start: Math.max(0, Math.floor(initialStartSec || 0)) },
        events: {
          onReady: () => {
            ytReady = true;
            if (pendingYTPlay) {
              const p = pendingYTPlay;
              pendingYTPlay = null;
              ytSeekAndPlay(p.start, p.end, p.rate, p.onEnd);
            } else if (initialStartSec > 0) {
              try { ytPlayer.cueVideoById({ videoId, startSeconds: Math.max(0, initialStartSec) }); } catch (e) {}
            }
          },
          onStateChange: ev => {
            if (ev.data === 1) { // PLAYING -> đồng bộ thanh tiến độ theo YouTube!
              startYTSyncLoop();
            } else if (ev.data === 2 || ev.data === 0) {
              stopProgressRAF();
              const cur = ytPlayer && ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : 0;
              updateAudioBarUI(Math.max(0, cur - playState.segStart), playState.dur, false);
            }
          },
        },
      });
    });
  }
  function startYTSyncLoop() {
    stopProgressRAF();
    playState.playing = true;
    const tick = () => {
      if (!playState.playing || !ytPlayer || !ytReady || typeof ytPlayer.getCurrentTime !== 'function') return;
      const cur = ytPlayer.getCurrentTime();
      if (VIEW === 'video-quiz' && VQ) {
        const dur = Math.max(1, ytPlayer.getDuration ? (ytPlayer.getDuration() || VQ.lesson.video.dur || 60) : 60);
        playState.segStart = 0; playState.dur = dur;
        updateAudioBarUI(cur, dur, true);
        if (ytSegEnd != null && cur >= ytSegEnd) {
          ytSegEnd = null;
          try { ytPlayer.pauseVideo(); } catch (e) {}
          stopProgressRAF();
          updateAudioBarUI(cur, dur, false);
          return;
        }
      } else if (VIEW === 'dictation-play' && DC) {
        const line = DC.lines[DC.i];
        const isQuizSeek = DC.tab === 'quiz' && playState.dur > 0 && playState.segEnd > playState.segStart;
        const segStart = isQuizSeek ? playState.segStart : (typeof line.start === 'number' ? line.start : 0);
        const segEnd = isQuizSeek ? playState.segEnd : (typeof line.end === 'number' ? line.end : (segStart + 5));
        const segDur = Math.max(1, segEnd - segStart);
        playState.segStart = segStart; playState.segEnd = segEnd; playState.dur = segDur;
        updateAudioBarUI(Math.max(0, Math.min(segDur, cur - segStart)), segDur, true);
        if (ytSegEnd != null && cur >= ytSegEnd) {
          const cb = ytSegCallback;
          ytSegEnd = null;
          ytSegCallback = null;
          try { ytPlayer.pauseVideo(); } catch (e) {}
          stopProgressRAF();
          updateAudioBarUI(segDur, segDur, false);
          if (typeof cb === 'function') cb();
          return;
        }
      }
      progRAF = requestAnimationFrame(tick);
    };
    progRAF = requestAnimationFrame(tick);
  }
  function ytSeekAndPlay(startSec, endSec = null, rate = null, onEnd = null) {
    if (!ytPlayer || !ytReady) return false;
    try {
      if (rate && typeof ytPlayer.setPlaybackRate === 'function') ytPlayer.setPlaybackRate(rate);
      ytSegEnd = endSec;
      ytSegCallback = onEnd || null;
      if (endSec != null && endSec > startSec) {
        playState.segStart = startSec;
        playState.segEnd = endSec;
        playState.dur = Math.max(1, endSec - startSec);
      }
      ytPlayer.seekTo(Math.max(0, startSec), true);
      ytPlayer.playVideo();
      startYTSyncLoop();
      return true;
    } catch (e) { return false; }
  }

  function stopPlayback() {
    vqSeqRunId++;
    stopProgressRAF();
    ytSegEnd = null;
    ytSegCallback = null;
    pendingYTPlay = null;
    if (replayTimer) { clearTimeout(replayTimer); replayTimer = null; }
    if (audioStopTimer) { clearTimeout(audioStopTimer); audioStopTimer = null; }
    if (activeAudio) { try { activeAudio.pause(); } catch (e) {} }
    if (ytPlayer && ytReady) { try { ytPlayer.pauseVideo(); } catch (e) {} }
    if (typeof stopAudio === 'function') stopAudio();
    updateAudioBarUI(0, playState.dur || 2, false);
  }
  function stopDcSR() {
    if (dcSR) { try { dcSR.abort(); } catch (e) {} dcSR = null; }
  }
  function stopDcRec(revokeClip = false) {
    if (dcRecTimer) { clearTimeout(dcRecTimer); dcRecTimer = null; }
    if (dcRecObj) { try { if (dcRecObj.state === 'recording') dcRecObj.stop(); } catch (e) {} dcRecObj = null; }
    if (dcRecStream) { try { dcRecStream.getTracks().forEach(t => t.stop()); } catch (e) {} dcRecStream = null; }
    if (DC) {
      DC.recActive = false;
      if (revokeClip && DC.recClip) {
        try { URL.revokeObjectURL(DC.recClip); } catch (e) {}
        DC.recClip = null; DC.recF0 = null;
      }
    }
  }
  function playDcClip(cb) {
    if (!DC || !DC.recClip) { cb && cb(); return; }
    const a = new Audio(DC.recClip);
    a.onended = () => cb && cb();
    a.onerror = () => cb && cb();
    a.play().catch(() => cb && cb());
  }
  function startDcRec() {
    if (!DC) return;
    if (dcRecObj && dcRecObj.state === 'recording') { try { dcRecObj.stop(); } catch (e) {} return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      toast('Trình duyệt không hỗ trợ thu âm micro');
      return;
    }
    stopPlayback(); stopDcSR();
    const curLineIdx = DC.i;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      if (!DC || DC.i !== curLineIdx || VIEW !== 'dictation-play') { stream.getTracks().forEach(t => t.stop()); return; }
      dcRecStream = stream;
      const mr = new MediaRecorder(stream), chunks = [];
      dcRecObj = mr;
      DC.recActive = true;
      mr.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      mr.onstop = () => {
        if (dcRecTimer) { clearTimeout(dcRecTimer); dcRecTimer = null; }
        stream.getTracks().forEach(t => t.stop());
        if (dcRecStream === stream) dcRecStream = null;
        if (dcRecObj === mr) dcRecObj = null;
        if (!DC || DC.i !== curLineIdx || VIEW !== 'dictation-play') return;
        DC.recActive = false;
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        if (DC.recClip) { try { URL.revokeObjectURL(DC.recClip); } catch (e) {} }
        DC.recClip = URL.createObjectURL(blob);
        DC.recF0 = [];
        if (typeof markDay === 'function') markDay('pron');
        drawDictationPlay(false);
        if (window.HF_PITCH && window.HF_PITCH.extractF0FromBlob) {
          window.HF_PITCH.extractF0FromBlob(blob).then(freqs => {
            if (!DC || DC.i !== curLineIdx || VIEW !== 'dictation-play') return;
            DC.recF0 = freqs;
            const cv = $('#dcPitchCv');
            if (cv) window.HF_PITCH.drawFreeContour(cv, freqs);
          });
        }
      };
      mr.start();
      const maxMs = Math.min(18000, Math.max(4000, hanCharsOf(DC.lines[DC.i].zh).length * 700 + 2500));
      dcRecTimer = setTimeout(() => { if (mr.state === 'recording') mr.stop(); }, maxMs);
      drawDictationPlay(false);
    }).catch(() => {
      stopDcRec(false);
      toast('Chưa được cấp quyền micro — hãy cho phép trình duyệt thu âm');
      drawDictationPlay(false);
    });
  }

  function playLineAudio(lesson, line, rate, onEnd, offsetRatio = 0) {
    stopPlayback();
    const r = rate || dcCfg().rate || 0.85;
    const blobUrl = LOCAL_BLOBS[lesson.id] || lesson.audioUrl;
    // 1. Bài có YouTube & timestamp -> phát trực tiếp YouTube đúng đoạn (hoặc xếp hàng chờ IFrame sẵn sàng, không nhảy sang giọng đọc máy)
    if (lesson.video && lesson.video.kind === 'yt' && typeof line.start === 'number') {
      const segStart = line.start;
      const segEnd = typeof line.end === 'number' ? line.end : (segStart + 5);
      const segDur = Math.max(1, segEnd - segStart);
      playState.segStart = segStart; playState.segEnd = segEnd; playState.dur = segDur;
      const targetStart = segStart + offsetRatio * segDur;
      if (ytPlayer && ytReady) {
        ytSeekAndPlay(targetStart, segEnd, r, onEnd);
      } else {
        pendingYTPlay = { start: targetStart, end: segEnd, rate: r, onEnd };
      }
      return;
    }
    // 2. Bài có file MP3/M4A cục bộ
    if (blobUrl && typeof line.start === 'number') {
      if (!activeAudio || activeAudio.dataset.src !== blobUrl) {
        activeAudio = new Audio(blobUrl);
        activeAudio.dataset.src = blobUrl;
      }
      activeAudio.playbackRate = Math.max(0.5, Math.min(2, r));
      const rawDur = Math.max(0.8, (line.end || (line.start + 3)) - line.start);
      const startAt = line.start + offsetRatio * rawDur;
      activeAudio.currentTime = Math.max(0, startAt);
      const segDur = rawDur / activeAudio.playbackRate;
      const leftDur = Math.max(0.3, (line.end - startAt) / activeAudio.playbackRate);
      playState.segStart = line.start; playState.segEnd = line.end; playState.dur = segDur;
      activeAudio.play().catch(() => { if (typeof speak === 'function') speak(line.zh, r); });
      startProgressRAF(segDur, () => activeAudio ? (activeAudio.currentTime - line.start) / activeAudio.playbackRate : 0);
      audioStopTimer = setTimeout(() => {
        if (activeAudio) activeAudio.pause();
        stopProgressRAF();
        updateAudioBarUI(segDur, segDur, false);
        onEnd && onEnd();
      }, leftDur * 1000 + 120);
      return;
    }
    // 3. Fallback / bài TTS tích hợp sẵn (có phân biệt giọng 2 vai nhân vật)
    const estSec = Math.max(1.2, [...String(line.zh || '')].length * 0.24 / r);
    const voiceIdx = speakerIndexOf(lesson, line);
    playState.segStart = 0; playState.segEnd = estSec; playState.dur = estSec;
    startProgressRAF(estSec);
    if (typeof speakThen === 'function') {
      speakThen(line.zh, () => {
        stopProgressRAF();
        updateAudioBarUI(estSec, estSec, false);
        onEnd && onEnd();
      }, r, { voiceIdx });
    } else if (typeof speak === 'function') {
      speak(line.zh, r);
      audioStopTimer = setTimeout(() => {
        stopProgressRAF();
        updateAudioBarUI(estSec, estSec, false);
        onEnd && onEnd();
      }, estSec * 1000);
    }
  }

  function playWithAutoReplay(lesson, line, rate) {
    const cfg = dcCfg();
    let left = Math.max(0, +cfg.autoReplay || 0);
    const run = () => {
      if (!DC || DC.lesson.id !== lesson.id || DC.lines[DC.i] !== line || DC.done) return;
      playLineAudio(lesson, line, rate, () => {
        if (left > 0 && DC && !DC.done && DC.lines[DC.i] === line) {
          left--;
          replayTimer = setTimeout(run, Math.max(400, (+cfg.replayDelay || 1.2) * 1000));
        }
      });
    };
    run();
  }

  /* ---------- Phân tích & Chấm điểm câu tiếng Trung (3 màu + Hé gợi ý 1 từ) ---------- */
  function hanCharsOf(s) {
    return [...String(s || '')].filter(c => HAN_CH.test(c));
  }
  function wordSegsOf(line) {
    const raw = line.segs && line.segs.length ? line.segs : autoSeg(line.zh);
    return raw.filter(seg => HAN_CH.test(seg));
  }
  function splitPySyllables(py) {
    return String(py || '')
      .normalize('NFC')
      .replace(/[，。？！、；：“”‘’（）()《》【】—…,.?!;:'"~·\-]/g, ' ')
      .replace(/u:/gi, 'ü')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }
  function tokenizeUserPinyin(str) {
    let s = String(str || '').normalize('NFC').toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü');
    s = s.replace(/[，。？！、；：“”‘’（）()《》【】—…,.?!;:'"~·\-]/g, ' ');
    // Tách âm tiết dính liền có số thanh: wo3jin1tian1 -> wo3 jin1 tian1
    s = s.replace(/([a-zü]+)([0-5])/g, '$1$2 ');
    return s.trim().split(/\s+/).filter(Boolean);
  }
  function pyTokensFromTarget(line) {
    // Tách Pinyin theo từng chữ Hán: ưu tiên line.py -> từ ghép trong từ điển W(seg) (tránh lỗi đa âm 多音字) -> CHARS
    const hz = hanCharsOf(line.zh);
    const raw = splitPySyllables(line.py);
    if (raw.length === hz.length) return raw;
    const out = [];
    const segs = wordSegsOf(line);
    for (const seg of segs) {
      const segChars = hanCharsOf(seg);
      const w = segChars.length >= 2 && typeof W === 'function' ? W(seg) : null;
      const wSyls = w && w.py ? splitPySyllables(w.py) : [];
      if (wSyls.length === segChars.length) {
        out.push(...wSyls);
      } else {
        for (const c of segChars) {
          const o = (typeof CHARS !== 'undefined' && CHARS[c]) || (typeof CHAR_INFO !== 'undefined' && CHAR_INFO[c]);
          out.push(o && o.py ? o.py : '');
        }
      }
    }
    return out.length === hz.length ? out : hz.map(c => {
      const o = (typeof CHARS !== 'undefined' && CHARS[c]) || (typeof CHAR_INFO !== 'undefined' && CHAR_INFO[c]);
      return o && o.py ? o.py : '';
    });
  }

  /* Chuẩn hóa biến thể khẩu ngữ tương đương (哪儿↔哪里, 一点儿↔一点, 一块儿↔一起...) */
  function normColloquialHan(s) {
    return String(s || '')
      .replace(/哪儿/g, '哪里')
      .replace(/这儿/g, '这里')
      .replace(/那儿/g, '那里')
      .replace(/一点儿/g, '一点')
      .replace(/一块儿/g, '一起');
  }

  /* So khớp chuỗi LCS (tránh lỗi thiếu 1 từ ở đầu làm đỏ rực cả câu phía sau) */
  function alignLCS(target, user, eqFn) {
    const m = target.length, n = user.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = eqFn(target[i], user[j], i) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const matched = new Array(m).fill(-1);
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (eqFn(target[i], user[j], i)) { matched[i] = j; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return matched;
  }

  /* Chọn từ khóa trọng tâm cho chế độ Dễ (Nghe điền từ khóa) */
  function pickClozeTarget(line) {
    const segs = wordSegsOf(line);
    const preferred = segs.filter(s => hanCharsOf(s).length >= 2 && (typeof W !== 'function' || W(s)));
    const pool = preferred.length ? preferred : segs.filter(s => hanCharsOf(s).length >= 2);
    const chosen = pool.length ? pool[Math.floor(pool.length / 2)] : (segs[segs.length - 1] || '');
    const tSyls = pyTokensFromTarget(line);
    const idx = line.zh.indexOf(chosen);
    const beforeLen = idx > 0 ? hanCharsOf(line.zh.slice(0, idx)).length : 0;
    const chosenLen = hanCharsOf(chosen).length;
    const py = tSyls.slice(beforeLen, beforeLen + chosenLen).join(' ');
    return { hz: chosen, py };
  }

  function gradeDictationLine(input, line) {
    const raw = String(input || '').trim();
    const segs = wordSegsOf(line);
    const targetHan = hanCharsOf(line.zh);
    const userHan = hanCharsOf(raw);

    // 1. Người dùng nhập Chữ Hán -> dùng LCS để thiếu 1 chữ không làm lệch cả câu sau (chấp nhận biến thể khẩu ngữ 哪儿/哪里...)
    if (userHan.length > 0) {
      const normEq = normColloquialHan(targetHan.join('')) === normColloquialHan(userHan.join(''));
      if (normEq) {
        return { exact: true, mode: 'han', prefChars: targetHan.length, diag: targetHan.map(ch => ({ ch, st: 'ok' })), segs, targetHan, score: 1 };
      }
      const aligned = alignLCS(targetHan, userHan, (t, u) => t === u);
      let matchChars = 0, prefChars = 0, prefBroken = false;
      const diag = [];
      for (let i = 0; i < targetHan.length; i++) {
        if (aligned[i] >= 0) {
          matchChars++;
          if (!prefBroken) prefChars++;
          diag.push({ ch: targetHan[i], st: 'ok' });
        } else {
          prefBroken = true;
          diag.push({ ch: '☐', exp: targetHan[i], st: 'bad' });
        }
      }
      const exact = matchChars === targetHan.length && userHan.length <= targetHan.length + 1;
      return { exact, mode: 'han', prefChars, diag, segs, targetHan, score: targetHan.length ? matchChars / targetHan.length : 1 };
    }

    // 2. Người dùng nhập Pinyin -> dùng LCS theo âm gốc (base syllable), sau đó kiểm tra thanh điệu từng khớp
    const uToks = tokenizeUserPinyin(raw);
    const tSyls = pyTokensFromTarget(line);
    const baseOf = s => (typeof stripTone === 'function' ? stripTone(String(s || '').toLowerCase().replace(/[0-5]$/g, '')) : String(s || '').toLowerCase().replace(/[0-5]$/g, ''));
    const aligned = alignLCS(tSyls, uToks, (t, u, idx) => {
      if (t && typeof pinyinMatch === 'function' && pinyinMatch(u, t, targetHan[idx])) return true;
      const tb = baseOf(t), ub = baseOf(u);
      return !!(tb && ub && tb === ub);
    });
    const diag = [];
    let okCount = 0, toneWarn = 0, prefChars = 0, prefBroken = false;
    for (let i = 0; i < targetHan.length; i++) {
      const expPy = tSyls[i] || '';
      const ui = aligned[i];
      if (ui < 0) {
        prefBroken = true;
        diag.push({ ch: '☐', exp: expPy || targetHan[i], st: 'bad' });
        continue;
      }
      const got = uToks[ui];
      const exactSyl = expPy && typeof pinyinMatch === 'function' && pinyinMatch(got, expPy, targetHan[i]);
      if (exactSyl) {
        okCount++;
        if (!prefBroken) prefChars++;
        diag.push({ ch: got, exp: expPy, st: 'ok' });
      } else {
        toneWarn++;
        prefBroken = true;
        diag.push({ ch: got, exp: expPy, st: 'tone' });
      }
    }
    const exact = okCount === targetHan.length && uToks.length <= targetHan.length + 1;
    return { exact, mode: 'py', prefChars, diag, toneWarn, segs, targetHan, score: targetHan.length ? (okCount + toneWarn * 0.5) / targetHan.length : 1 };
  }

  function buildMaskedHintHTML(line, gradeRes, { showFull = false, pyFirst = false } = {}) {
    if (showFull) {
      return `<div class="dc-mask-full"><span class="hz">${esc(line.zh)}</span><small>${esc(line.py)}</small></div>`;
    }
    const segs = wordSegsOf(line);
    const tSyls = pyTokensFromTarget(line);
    let cursor = 0, revealedNext = false;
    const parts = [];
    for (const seg of segs) {
      const len = hanCharsOf(seg).length;
      const segPy = tSyls.slice(cursor, cursor + len).join(' ');
      if (cursor + len <= gradeRes.prefChars) {
        parts.push(`<span class="dc-m-ok hz">${esc(seg)}</span>`);
      } else if (!revealedNext) {
        revealedNext = true;
        const showTxt = pyFirst && segPy ? `<span class="dc-m-next py">${esc(segPy)}</span>` : `<span class="dc-m-next hz">${esc(seg)}</span>`;
        parts.push(showTxt);
      } else {
        parts.push(`<span class="dc-m-hide" aria-label="${len} chữ ẩn">${'☐'.repeat(len)}</span>`);
      }
      cursor += len;
    }
    return `<div class="dc-mask">${parts.join(' ')}</div>`;
  }

  function clickableLineHTML(line) {
    const segs = line.segs && line.segs.length ? line.segs : autoSeg(line.zh);
    return segs.map(t => HAN_CH.test(t)
      ? `<button type="button" class="sg-tok dc-tok" data-action="word" data-hz="${esc(t)}" title="Bấm tra từ “${esc(t)}”">${esc(t)}</button>`
      : esc(t)).join('');
  }

  /* ---------- Parse SRT / VTT / Văn bản tự nhập ---------- */
  function parseTimeSec(t) {
    const m = String(t || '').trim().match(/(?:(\d+):)?(\d+):(\d+)[,.](\d+)/);
    if (!m) return 0;
    return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4].padEnd(3, '0').slice(0, 3)) / 1000;
  }
  function parseSubtitleText(text) {
    const raw = String(text || '').replace(/\r/g, '').trim();
    if (!raw) return [];
    const blocks = raw.split(/\n{2,}/);
    const out = [];
    for (const b of blocks) {
      const ls = b.split('\n').map(x => x.trim()).filter(Boolean);
      const tIdx = ls.findIndex(x => x.includes('-->'));
      if (tIdx >= 0) {
        const [a, c] = ls[tIdx].split('-->');
        const start = parseTimeSec(a), end = parseTimeSec(c);
        const body = ls.slice(tIdx + 1).filter(x => !/^WEBVTT/i.test(x));
        const zh = body.find(x => HAN_CH.test(x)) || body[0] || '';
        const vi = body.length > 1 && body[1] !== zh ? body[1] : '';
        if (zh) out.push({ zh, py: '', vi, start, end, segs: autoSeg(zh) });
      }
    }
    if (out.length) return out;
    // Plain text fallback: mỗi dòng 1 câu tiếng Trung
    return raw.split('\n').map(x => x.trim()).filter(x => HAN_CH.test(x)).map(zh => ({
      zh, py: '', vi: '', segs: autoSeg(zh),
    }));
  }
  function parseVideoEmbed(url) {
    const u = String(url || '').trim();
    if (!u) return null;
    const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
    if (yt) return { kind: 'yt', id: yt[1], url: u, embed: `https://www.youtube.com/embed/${yt[1]}?rel=0` };
    const bv = u.match(/(BV[0-9A-Za-z]{8,14})/);
    if (bv) return { kind: 'bili', id: bv[1], url: u, embed: `https://player.bilibili.com/player.html?bvid=${bv[1]}&high_quality=1&danmaku=0` };
    const dy = u.match(/douyin\.com\/(?:video|note)\/(\d+)/) || (/v\.douyin\.com\//i.test(u) ? [u, 'douyin'] : null);
    if (dy) return { kind: 'douyin', id: dy[1], url: u, embed: '' };
    if (/\.(mp4|webm|m4v)(\?|$)/i.test(u)) return { kind: 'mp4', id: '', url: u, embed: u };
    if (/^https?:\/\//i.test(u)) return { kind: 'ext', id: '', url: u, embed: '' };
    return null;
  }

  /* =========================================================
     1. PHÒNG LUYỆN NGHE 4 MẢNG — MẪU 1 CINEMA GRID (#/practice)
        ▶️ Video · 🏆 Thi cử · 🎧 Audio · 📂 Tự tải
     ========================================================= */
  const BUNDLED_YT_IDS = new Set([
    'QsIZAfU4ysw', 'MYQrQvbR8Vk', 'GbDCWkTeOgA', '1QkAGR0U-EU',
    'MnYyAdatuSM', 'jB6KNMGOqgc', 'X5zOXc6NjV4', 'NhtD-UpYZjQ',
  ]);
  function lessonThumbOf(item) {
    if (item && item.video && item.video.kind === 'yt' && item.video.id) {
      if (BUNDLED_YT_IDS.has(item.video.id)) return { src: `img/listening/yt-${item.video.id}.jpg`, fallback: 'img/listening/cat-video.jpg' };
      return { src: `https://i.ytimg.com/vi/${encodeURIComponent(item.video.id)}/hqdefault.jpg`, fallback: 'img/listening/cat-custom.jpg' };
    }
    if (item && (item.section === 'exam' || item.kind === 'video-quiz')) {
      const lv = item.examLv || '';
      if (lv === 'hsk1' || lv === 'hsk2') return { src: 'img/listening/exam-hsk12.jpg' };
      if (lv === 'hsk3' || lv === 'hsk4') return { src: 'img/listening/exam-hsk34.jpg' };
      if (lv === 'hsk5' || lv === 'hsk6') return { src: 'img/listening/exam-hsk56.jpg' };
      if (lv === 'hsk79') return { src: 'img/listening/exam-hsk79.jpg' };
      if (lv === 'bct') return { src: 'img/listening/exam-bct.jpg' };
      return { src: 'img/listening/cat-exam.jpg' };
    }
    if (item && item.section === 'audio') {
      const st = item.subtopic || 'daily';
      const id = String(item.id || '');
      if (st === 'vlog') return { src: id.includes('cho-dem') ? 'img/listening/audio-nightmarket.jpg' : 'img/listening/audio-vlog.jpg' };
      if (st === 'gaming') return { src: 'img/listening/audio-gaming.jpg' };
      if (st === 'work') return { src: 'img/listening/audio-work.jpg' };
      if (id.includes('du-lich') || id.includes('subway') || id.includes('tau')) return { src: 'img/listening/audio-subway.jpg' };
      if (item.cat === 'story' || id.includes('story') || id.includes('truyen')) return { src: 'img/listening/audio-story.jpg' };
      return { src: 'img/listening/audio-daily.jpg' };
    }
    if (item && item.cat === 'custom') return { src: 'img/listening/cat-custom.jpg' };
    return { src: 'img/listening/cat-audio.jpg' };
  }
  function lessonDurLabel(item) {
    if (item && item.video && typeof item.video.partStart === 'number' && typeof item.video.partEnd === 'number') {
      const span = Math.max(10, Math.round(item.video.partEnd - item.video.partStart));
      return fmtSec(span);
    }
    if (item && typeof item.dur === 'number' && item.dur > 0) return fmtSec(item.dur);
    return `~${(item && item.mins) || 3}p`;
  }

  function seriesKeyOf(item) {
    if (!item) return '';
    if (item.section === 'youtube' && item.video && item.video.id) return 'yt-' + item.video.id;
    const m = String(item.title || '').match(/^(.+?)\s*\(Phần\s*\d+\/\d+/i);
    if (m) return 'part-' + item.section + '-' + m[1].trim().toLowerCase();
    return 'single-' + item.id;
  }

  function cleanSeriesTitle(title) {
    return String(title || '')
      .replace(/\s*\(Phần\s*\d+\/\d+[^)]*\)\s*:?\s*/i, ': ')
      .replace(/:\s*$/, '')
      .trim();
  }

  function extractPartSubtitle(title, idx, total) {
    const m = String(title || '').match(/\(Phần\s*(\d+\/\d+[^)]*)\)\s*:?\s*(.*)$/i);
    if (m) {
      const rest = (m[2] || '').trim();
      return rest ? `Phần ${idx + 1}: ${rest}` : `Phần ${m[1]}`;
    }
    return total > 1 ? `Phần ${idx + 1}: ${title}` : title;
  }

  /* Gom các video/bài bị chia nhỏ thành 1 thẻ Series lớn duy nhất (26 thẻ video -> 8 thẻ Series) */
  function groupItemsIntoSeries(items, doneMap) {
    const map = new Map();
    const groups = [];
    for (const item of items) {
      const key = seriesKeyOf(item);
      let g = map.get(key);
      if (!g) {
        g = { key, parts: [] };
        map.set(key, g);
        groups.push(g);
      }
      g.parts.push(item);
    }
    return groups.map(g => {
      const parts = g.parts.slice().sort((a, b) => {
        const sa = (a.video && typeof a.video.partStart === 'number') ? a.video.partStart : 0;
        const sb = (b.video && typeof b.video.partStart === 'number') ? b.video.partStart : 0;
        return sa - sb;
      });
      const first = parts[0];
      const totalLines = parts.reduce((s, p) => s + (p.lines ? p.lines.length : 0), 0);
      const doneLines = parts.reduce((s, p) => {
        const pr = (doneMap && doneMap[p.id]) || { done: 0 };
        return s + Math.min(p.lines.length, pr.done || 0);
      }, 0);
      const totalQs = parts.reduce((s, p) => s + ((p.qs && p.qs.length) || 0), 0);
      let totalSec = 0;
      parts.forEach(p => {
        if (p.video && typeof p.video.partStart === 'number' && typeof p.video.partEnd === 'number') {
          totalSec += Math.max(10, p.video.partEnd - p.video.partStart);
        } else if (typeof p.dur === 'number' && p.dur > 0) {
          totalSec += p.dur;
        } else {
          totalSec += ((p.mins || 3) * 60);
        }
      });
      // Chọn phần đang học dở hoặc phần đầu tiên chưa xong để mở ngay đúng chỗ
      const resumePart = parts.find(p => {
        const pr = (doneMap && doneMap[p.id]) || { done: 0 };
        return (pr.done || 0) < p.lines.length;
      }) || first;
      const baseTitle = parts.length > 1
        ? (String(first.title || '').split(/\s*\(Phần\s*\d+\/\d+[^)]*\)/i)[0].trim() || cleanSeriesTitle(first.title))
        : first.title;
      return {
        ...first,
        seriesKey: g.key,
        parts,
        partCount: parts.length,
        resumeId: resumePart.id,
        seriesTitle: baseTitle,
        totalLines,
        doneLines,
        totalQs,
        totalDurLabel: fmtSec(Math.round(totalSec)),
      };
    });
  }

  async function viewDictationHub() {
    stopPlayback(); stopDcSR();
    DC = null; CUR_TOPIC = null; VIEW = 'dictation-hub';
    render(`<div class="empty"><span class="hz">听</span><h2>Đang mở Phòng Luyện Nghe…</h2></div>`);
    const [readers, ytLessons] = await Promise.all([loadReaders(), loadYTLessons()]);
    if (VIEW !== 'dictation-hub') return;
    const all = buildCatalog(readers, ytLessons);
    const doneMap = dcProgress();
    const folders = dcFolders();
    const curUserLv = learnerHskLevel();
    const activeLvFilter = HUB_TAB === 'youtube' ? (HUB_LV === 'auto' ? 'all' : HUB_LV) : 'all';

    // Lọc danh sách bài theo tab chính + gom các phần nhỏ của cùng 1 video về 1 thẻ Series lớn
    const rawTabItems = all.filter(x => {
      if (HUB_TAB === 'exam') return x.section === 'exam';
      if (HUB_TAB === 'audio') return x.section === 'audio';
      if (HUB_TAB === 'youtube') return x.section === 'youtube';
      return x.cat === 'custom';
    });
    const tabItems = groupItemsIntoSeries(rawTabItems, doneMap);
    let filtered = tabItems.filter(x => {
      if (HUB_TAB === 'youtube' && activeLvFilter !== 'all') {
        const want = activeLvFilter === 'hsk4' ? [4, 5, 6] : [+activeLvFilter.replace('hsk', '')];
        if (!want.includes(lessonHskNum(x))) return false;
      }
      if (HUB_SUB === 'all') return true;
      if (HUB_TAB === 'exam') return x.examLv === HUB_SUB;
      if (HUB_TAB === 'audio' || HUB_TAB === 'youtube') return (x.subtopic || 'daily') === HUB_SUB;
      if (HUB_TAB === 'custom') return HUB_SUB === '_unfiled' ? !x.folderId : x.folderId === HUB_SUB;
      return true;
    });
    // Ưu tiên bài đúng cấp độ hiện tại lên đầu trang Luyện nghe (HSK 1–3)
    const targetLvNum = (HUB_TAB === 'youtube' && activeLvFilter !== 'all') ? (+activeLvFilter.replace('hsk', '') || curUserLv) : curUserLv;
    if (HUB_TAB === 'youtube' || HUB_TAB === 'audio' || (HUB_TAB === 'exam' && HUB_SUB === 'all')) {
      filtered = filtered.slice().sort((a, b) => {
        const aLv = lessonHskNum(a), bLv = lessonHskNum(b);
        const aMatch = aLv === targetLvNum ? 0 : 1, bMatch = bLv === targetLvNum ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
        return Math.abs(aLv - targetLvNum) - Math.abs(bLv - targetLvNum);
      });
    }

    // Thanh lọc con cho từng mảng
    let subBarHTML = '';
    if (HUB_TAB === 'exam') {
      subBarHTML = `<div class="dc-tabs" role="tablist" aria-label="Chọn cấp thi">${EXAM_LEVELS.map(lv => {
        const cnt = lv.id === 'all' ? tabItems.length : tabItems.filter(x => x.examLv === lv.id).length;
        return `<button type="button" class="dc-tab ${HUB_SUB === lv.id ? 'on' : ''}" data-hub-sub="${lv.id}">${esc(lv.label)} <small>(${cnt})</small></button>`;
      }).join('')}</div>`;
    } else if (HUB_TAB === 'audio' || HUB_TAB === 'youtube') {
      const lvBarHTML = HUB_TAB === 'youtube' ? `<div class="dc-lv-bar" role="group" aria-label="Lọc cấp độ video">
        ${[['all', 'Tất cả cấp'], ['hsk1', 'HSK 1'], ['hsk2', 'HSK 2'], ['hsk3', 'HSK 3'], ['hsk4', 'HSK 4+']].map(([id, lbl]) => {
          const cnt = id === 'all' ? tabItems.length : tabItems.filter(x => id === 'hsk4' ? lessonHskNum(x) >= 4 : lessonHskNum(x) === +id.replace('hsk', '')).length;
          return `<button type="button" class="hf-opt-pill ${activeLvFilter === id ? 'on' : ''}" data-hub-lv="${id}">${lbl} (${cnt})</button>`;
        }).join('')}
      </div>` : '';
      subBarHTML = `${lvBarHTML}<div class="dc-tabs" role="tablist" aria-label="Chọn chủ đề">${SUBTOPICS.map(st => {
        const cnt = st.id === 'all' ? tabItems.length : tabItems.filter(x => (x.subtopic || 'daily') === st.id).length;
        return `<button type="button" class="dc-tab ${HUB_SUB === st.id ? 'on' : ''}" data-hub-sub="${st.id}">${esc(st.label)} <small>(${cnt})</small></button>`;
      }).join('')}</div>`;
    } else {
      const unfiledCnt = tabItems.filter(x => !x.folderId).length;
      subBarHTML = `<div class="dc-tabs" role="tablist" aria-label="Thư mục tự tải">
        <button type="button" class="dc-tab ${HUB_SUB === 'all' ? 'on' : ''}" data-hub-sub="all">📂 Tất cả (${tabItems.length})</button>
        ${folders.map(f => {
          const cnt = tabItems.filter(x => x.folderId === f.id).length;
          return `<span class="dc-folder-chip">
            <button type="button" class="dc-tab ${HUB_SUB === f.id ? 'on' : ''}" data-hub-sub="${esc(f.id)}">📁 ${esc(f.name)} (${cnt})</button>
            <button type="button" class="dc-folder-del" data-dc="del-folder" data-fid="${esc(f.id)}" title="Xóa thư mục">✕</button>
          </span>`;
        }).join('')}
        ${unfiledCnt ? `<button type="button" class="dc-tab ${HUB_SUB === '_unfiled' ? 'on' : ''}" data-hub-sub="_unfiled">Chưa phân loại (${unfiledCnt})</button>` : ''}
        <button type="button" class="dc-tab dc-tab-add" data-dc="new-folder">＋ Tạo thư mục</button>
      </div>`;
    }

    const subLabelOf = st => (SUBTOPICS.find(x => x.id === st) || { label: '' }).label;
    const renderLessonCard = item => {
      const totalLines = item.totalLines || item.lines.length;
      const doneLines = item.doneLines != null ? item.doneLines : ((doneMap[item.id] || {}).done || 0);
      const pctNum = Math.min(100, Math.round(doneLines / Math.max(1, totalLines) * 100));
      const isDone = pctNum >= 100;
      const isCustom = item.cat === 'custom';
      const isExam = item.kind === 'video-quiz';
      const totalQs = item.totalQs != null ? item.totalQs : ((item.qs && item.qs.length) || 0);
      const hasPostQuiz = !isExam && totalQs > 0;
      const openId = item.resumeId || item.id;
      const mainHref = isExam ? `#/practice/video-quiz/${esc(openId)}` : `#/practice/listen/${esc(openId)}`;
      const folderObj = item.folderId ? folders.find(f => f.id === item.folderId) : null;
      const isLvMatch = lessonHskNum(item) === curUserLv;
      const thumb = lessonThumbOf(item);
      const durLbl = item.partCount > 1 ? item.totalDurLabel : lessonDurLabel(item);
      const displayTitle = item.seriesTitle || item.title;
      const metaLeft = isExam
        ? `${totalQs} câu hỏi · ${totalLines} câu`
        : `${item.partCount > 1 ? `<b>${item.partCount} phần</b> · ` : ''}${totalLines} câu${folderObj ? ` · 📁 ${esc(folderObj.name)}` : ''}`;
      const rightTag = hasPostQuiz
        ? `<a class="dc-quiz-tag" href="#/practice/listen-quiz/${esc(openId)}" title="Mở Panel lớn & trả lời câu hỏi">📝 ${totalQs} câu hỏi</a>`
        : isExam
        ? `<a class="dc-quiz-tag" href="#/practice/listen/${esc(openId)}" title="Nghe chép từng câu">✍️ Chép</a>`
        : isDone
        ? `<span class="dc-done-tag">✓ Xong</span>`
        : pctNum > 0
        ? `<span class="dc-pct-tag">${pctNum}%</span>`
        : '';
      return `<article class="dc-mcard ${isDone ? 'done' : ''}">
        <a class="dc-thumb" href="${mainHref}">
          <img src="${esc(thumb.src)}" alt="${esc(displayTitle)}" loading="lazy"${thumb.fallback ? ` onerror="this.onerror=null;this.src='${esc(thumb.fallback)}'"` : ''}>
          <span class="dc-thumb-lv">${esc(item.lv)}${isLvMatch ? ' ★' : ''}</span>
          ${item.partCount > 1 ? `<span class="dc-thumb-parts">📺 ${item.partCount} phần</span>` : ''}
          <span class="dc-thumb-dur">${esc(durLbl)}</span>
          <span class="dc-thumb-play" aria-hidden="true"><span>▶</span></span>
          ${pctNum > 0 ? `<span class="dc-thumb-prog"><i style="width:${pctNum}%"></i></span>` : ''}
        </a>
        <div class="dc-mbody">
          <a class="dc-mtitle" href="${mainHref}">${esc(displayTitle)}</a>
          <div class="dc-mmeta">
            <span>${metaLeft}</span>
            ${rightTag}
          </div>
          ${isCustom ? `<div class="dc-custom-bar">
            ${folders.length ? `<select class="dc-speed" data-dc-move="${esc(item.id)}" title="Chuyển vào thư mục" aria-label="Thư mục"><option value="">Chưa phân loại</option>${folders.map(f => `<option value="${esc(f.id)}" ${item.folderId === f.id ? 'selected' : ''}>📁 ${esc(f.name)}</option>`).join('')}</select>` : '<span></span>'}
            <button type="button" class="btn small ghost" data-dc="del-custom" data-id="${esc(item.id)}" title="Xóa bài tự nhập">✕ Xóa</button>
          </div>` : ''}
        </div>
      </article>`;
    };

    const emptyHTML = HUB_TAB === 'youtube'
      ? `<div class="card empty" style="padding:28px 18px">
          <span class="hz">影</span>
          <h2>Chưa có video${HUB_SUB !== 'all' ? ' ở mục ' + esc(subLabelOf(HUB_SUB)) : ''}</h2>
          <p class="muted" style="max-width:48ch;margin:6px auto 14px">Dán link video Bilibili, Douyin, YouTube hoặc MP4 + phụ đề (.srt / lời thoại) để luyện nghe chép theo đúng chủ đề bạn thích.</p>
          <button type="button" class="btn" data-dc="open-import" data-imp-tab="youtube" data-imp-sub="${esc(HUB_SUB === 'all' ? 'daily' : HUB_SUB)}">＋ Thêm Video / MP3 →</button>
        </div>`
      : HUB_TAB === 'custom'
      ? `<div class="card empty" style="padding:28px 18px">
          <span class="hz">夹</span>
          <h2>Thư mục này chưa có bài nghe nào</h2>
          <p class="muted" style="max-width:48ch;margin:6px auto 14px">Tải file MP3 + phụ đề SRT từ máy (lưu bền trong trình duyệt) hoặc dán link YouTube / Bilibili để học tài liệu riêng.</p>
          <button type="button" class="btn" data-dc="open-import" data-imp-tab="custom" data-imp-folder="${esc(HUB_SUB === 'all' || HUB_SUB === '_unfiled' ? '' : HUB_SUB)}">＋ Thêm Video / MP3 →</button>
        </div>`
      : `<div class="card empty"><span class="hz">听</span><h2>Chưa có bài trong bộ lọc này</h2></div>`;

    const tabCountLabelOf = id => {
      const sub = all.filter(x => id === 'exam' ? x.section === 'exam' : id === 'audio' ? x.section === 'audio' : id === 'youtube' ? x.section === 'youtube' : x.cat === 'custom');
      const grouped = groupItemsIntoSeries(sub, doneMap);
      if (id === 'youtube' && grouped.length < sub.length) return `${grouped.length} video (${sub.length} phần)`;
      return `${grouped.length} bài`;
    };

    render(`<div class="dc-hub">
      <header class="dc-hub-top">
        <h1>Luyện nghe</h1>
        <div class="dc-hub-acts">
          <a class="btn small ghost" href="#/tools">🎯 15 kỹ năng</a>
          <button type="button" class="btn small" data-dc="open-import" data-imp-tab="${esc(HUB_TAB)}" data-imp-sub="${esc(HUB_SUB === 'all' ? 'daily' : HUB_SUB)}" data-imp-folder="${esc(HUB_TAB === 'custom' && HUB_SUB !== 'all' && HUB_SUB !== '_unfiled' ? HUB_SUB : '')}">＋ Thêm Video / MP3</button>
        </div>
      </header>

      <nav class="dc-cats" role="tablist" aria-label="4 mảng luyện nghe">
        ${MAIN_TABS.map(t => `<button type="button" role="tab" aria-selected="${HUB_TAB === t.id}" class="dc-cat ${HUB_TAB === t.id ? 'on' : ''}" data-hub-tab="${t.id}">
          <img src="${t.img}" alt="${esc(t.label)}" loading="lazy">
          <span><b>${esc(t.label)}</b><small>${tabCountLabelOf(t.id)}</small></span>
        </button>`).join('')}
      </nav>

      ${subBarHTML}

      ${filtered.length ? `<div class="dc-card-grid">${filtered.map(renderLessonCard).join('')}</div>` : `<div class="mt">${emptyHTML}</div>`}
    </div>`);
  }

  /* Route cũ #/practice/topic/:slug -> tự điều hướng mượt vào đúng Tab + Bộ lọc con */
  async function viewDictationTopic(slug) {
    const meta = TOPICS_META.find(t => t.slug === slug);
    if (meta) {
      HUB_TAB = meta.tab || 'audio';
      HUB_SUB = meta.sub || 'all';
    } else if (MAIN_TABS.some(t => t.id === slug)) {
      HUB_TAB = slug;
      HUB_SUB = 'all';
    } else {
      HUB_TAB = 'audio';
      HUB_SUB = 'all';
    }
    return viewDictationHub();
  }

  /* =========================================================
     2. TRÌNH NGHE CHÉP & FULL TRANSCRIPT (#/practice/listen/:id)
     ========================================================= */
  async function viewDictationPlay(id, initialTab = 'dict') {
    stopPlayback(); stopDcSR(); stopDcRec(true); destroyYTPlayer();
    VIEW = 'dictation-play';
    const [readers, ytLessons] = await Promise.all([loadReaders(), loadYTLessons()]);
    const all = buildCatalog(readers, ytLessons);
    const lesson = all.find(x => x.id === id);
    if (!lesson) { toast('Không tìm thấy bài nghe này'); location.hash = '#/practice'; return; }
    if (lesson.hasLocalAudio && !LOCAL_BLOBS[lesson.id]) {
      const blob = await idbGetAudio(lesson.id);
      if (blob) LOCAL_BLOBS[lesson.id] = URL.createObjectURL(blob);
    }
    if (VIEW !== 'dictation-play') return;
    if (lesson.section === 'youtube') {
      HUB_TAB = 'youtube';
    }
    // Gom toàn bộ các Phần nhỏ của cùng một Video/Series vào chung 1 trang Panel bự
    const sKey = seriesKeyOf(lesson);
    const siblings = all.filter(x => seriesKeyOf(x) === sKey).sort((a, b) => {
      const sa = (a.video && typeof a.video.partStart === 'number') ? a.video.partStart : 0;
      const sb = (b.video && typeof b.video.partStart === 'number') ? b.video.partStart : 0;
      return sa - sb;
    });
    if (window.HF_TRACK) window.HF_TRACK('video_open', { id: lesson.id, section: lesson.section || lesson.cat || 'audio', lv: lesson.lv || '' });
    const pr = dcProgress()[lesson.id] || { done: 0, idx: 0 };
    const startIdx = Math.max(0, Math.min(pr.idx || 0, lesson.lines.length - 1));
    const hasQs = Array.isArray(lesson.qs) && lesson.qs.length > 0;
    DC = {
      lesson,
      siblings: siblings.length ? siblings : [lesson],
      lines: lesson.lines,
      i: startIdx,
      tab: (initialTab === 'quiz' && hasQs) ? 'quiz' : 'dict', // 'dict' | 'full' | 'quiz'
      typed: '',
      checked: null,
      done: false,
      skipped: false,
      finished: false,
      missedWords: [],
      directOk: 0,
      firstTryOk: 0,
      lineMeta: {},
      savedWords: [],
      logged: false,
      showSettings: false,
      sr: null,
      srListening: false,
      recActive: false,
      recClip: null,
      recF0: null,
      trLayers: { hz: true, py: true, vi: true },
      trLoop: false,
      trAutoScroll: true,
      quizPicks: {},
      quizSubmitted: false,
    };
    drawDictationPlay(DC.tab === 'dict');
  }

  function renderPartsSelectorHTML(L, siblings) {
    if (!siblings || siblings.length <= 1) return '';
    const doneMap = dcProgress();
    return `<div class="dc-parts-box" id="dcPartsBox">
      <div class="dc-parts-head">
        <span>📺 CÁC PHẦN TRONG VIDEO NÀY (${siblings.length} PHẦN)</span>
        <span>Chuyển phần ngay trong Panel</span>
      </div>
      <div class="dc-parts-list">
        ${siblings.map((p, idx) => {
          const pr = doneMap[p.id] || { done: 0 };
          const pct = Math.min(100, Math.round((pr.done || 0) / Math.max(1, p.lines.length) * 100));
          const isCur = p.id === L.id;
          const pStart = (p.video && typeof p.video.partStart === 'number') ? p.video.partStart : ((p.lines[0] && p.lines[0].start) || 0);
          const pEnd = (p.video && typeof p.video.partEnd === 'number') ? p.video.partEnd : ((p.lines[p.lines.length - 1] && p.lines[p.lines.length - 1].end) || 0);
          const timeRange = pEnd > pStart ? `${fmtSec(pStart)}–${fmtSec(pEnd)} · ` : '';
          return `<button type="button" class="dc-part-btn ${isCur ? 'on' : ''}" data-dc="switch-part" data-id="${esc(p.id)}">
            <span class="dc-part-num">${idx + 1}</span>
            <span class="dc-part-info">
              <b>${esc(extractPartSubtitle(p.title, idx, siblings.length))}</b>
              <small>${timeRange}${p.lines.length} câu${p.qs && p.qs.length ? ` · ${p.qs.length} câu hỏi` : ''}</small>
            </span>
            <span class="dc-part-stat ${pct >= 100 ? 'done' : ''}">${pct >= 100 ? '✓ Xong' : pct > 0 ? pct + '%' : 'Mở'}</span>
          </button>`;
        }).join('')}
      </div>
    </div>`;
  }

  function switchPartInBigPanel(nextId) {
    if (!DC || !DC.siblings) return;
    const target = DC.siblings.find(x => x.id === nextId);
    if (!target || target.id === DC.lesson.id) return;
    stopPlayback(); stopDcSR(); stopDcRec(true);
    const sameYT = !!(DC.lesson.video && target.video && DC.lesson.video.kind === 'yt' && target.video.kind === 'yt' && DC.lesson.video.id === target.video.id);
    if (!sameYT) destroyYTPlayer();
    const pr = dcProgress()[target.id] || { done: 0, idx: 0 };
    const startIdx = Math.max(0, Math.min(pr.idx || 0, target.lines.length - 1));
    const keepTab = DC.tab === 'quiz' && !(target.qs && target.qs.length) ? 'dict' : DC.tab;
    Object.assign(DC, {
      lesson: target,
      lines: target.lines,
      i: startIdx,
      tab: keepTab,
      typed: '',
      checked: null,
      done: false,
      skipped: false,
      finished: false,
      missedWords: [],
      directOk: 0,
      firstTryOk: 0,
      lineMeta: {},
      savedWords: [],
      logged: false,
      sr: null,
      srListening: false,
      quizPicks: {},
      quizSubmitted: false,
    });
    try { history.replaceState(null, '', `#/practice/listen/${encodeURIComponent(target.id)}`); } catch (e) {}
    drawDictationPlay(DC.tab === 'dict');
    if (sameYT && DC.tab !== 'dict') {
      const s0 = (target.lines[startIdx] && typeof target.lines[startIdx].start === 'number')
        ? target.lines[startIdx].start
        : ((target.video && target.video.partStart) || 0);
      ytSeekAndPlay(s0, s0 + 6, dcCfg().rate);
    }
  }

  function drawDictationPlay(autoPlay = false) {
    if (!DC || VIEW !== 'dictation-play') return;
    const L = DC.lesson, line = DC.lines[DC.i], cfg = dcCfg();
    const siblings = DC.siblings || [L];
    const curPartIdx = Math.max(0, siblings.findIndex(x => x.id === L.id));
    const nextPart = curPartIdx >= 0 && curPartIdx + 1 < siblings.length ? siblings[curPartIdx + 1] : null;
    const total = DC.lines.length;
    const speeds = [0.5, 0.65, 0.75, 0.85, 1.0, 1.15, 1.25];
    const lessonPct = Math.round(((DC.i + (DC.done ? 1 : 0)) / Math.max(1, total)) * 100);
    const estLineDur = Math.max(1.2, [...String(line.zh || '')].length * 0.24 / (+cfg.rate || 0.85));
    const isYT = !!(L.video && L.video.kind === 'yt' && L.video.id);
    const hasVideo = !!(L.video && (L.video.embed || L.video.url || isYT));
    const hasMultiParts = siblings.length > 1;
    const useBigSplit = hasVideo || hasMultiParts;
    const topicMeta = TOPICS_META.find(t => t.slug === L.topic) || TOPICS_META[0];
    const lineDur = typeof line.start === 'number' && typeof line.end === 'number'
      ? Math.max(1, line.end - line.start) : estLineDur;
    const videoInnerHTML = isYT
      ? `<div class="dc-video-wrap"><div id="dcYtPlayer"></div></div>`
      : (L.video && L.video.kind === 'mp4')
      ? `<div class="dc-video-wrap"><video src="${esc(L.video.embed)}" controls playsinline style="width:100%;height:100%;object-fit:contain"></video></div>`
      : (L.video && L.video.embed)
      ? `<div class="dc-video-wrap"><iframe src="${esc(L.video.embed)}" title="${esc(L.title)}" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>`
      : (L.video && L.video.url)
      ? `<div style="padding:18px;border-radius:14px;background:var(--bg);border:1px solid var(--line);text-align:center"><div style="font-size:2rem">🎬</div><p class="muted" style="margin:6px 0 10px;font-size:.86rem">Nền tảng này không cho nhúng trực tiếp — mở video ở tab mới hoặc dùng thanh Audio bên cạnh để nghe chép.</p><a class="btn small" href="${esc(L.video.url)}" target="_blank" rel="noopener noreferrer">Mở video gốc ↗</a></div>`
      : '';
    const embedHTML = useBigSplit
      ? `<div class="dc-video-box">
          ${videoInnerHTML}
          ${hasVideo ? `<small class="muted" style="display:block;margin-top:6px">🎥 ${isYT ? 'Bấm trực tiếp thanh tiến độ hoặc chọn câu bên phải để tua đúng đoạn video' : 'Vừa xem video vừa nghe chép & lưu từ/câu bên cạnh'}</small>` : ''}
          ${renderPartsSelectorHTML(L, siblings)}
        </div>`
      : '';

    const settingsHTML = DC.showSettings ? `<div class="dc-cfg-pop" role="dialog" aria-label="Cài đặt nghe chép">
      <div class="dc-cfg-grid">
        <label>Phím phát lại
          <select data-dc-cfg="replayKey">
            ${[['Control', 'Ctrl'], ['Alt', 'Alt'], ['Shift', 'Shift']].map(([v, t]) => `<option value="${v}" ${cfg.replayKey === v ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </label>
        <label>Tự phát lại
          <select data-dc-cfg="autoReplay">
            ${[0, 1, 2, 3, 5].map(n => `<option value="${n}" ${+cfg.autoReplay === n ? 'selected' : ''}>${n === 0 ? 'Không' : n + ' lần'}</option>`).join('')}
          </select>
        </label>
        <label>Nghỉ giữa lần phát
          <select data-dc-cfg="replayDelay">
            ${[0.5, 1, 1.2, 1.5, 2, 3].map(s => `<option value="${s}" ${+cfg.replayDelay === s ? 'selected' : ''}>${s}s</option>`).join('')}
          </select>
        </label>
        <label class="dc-cfg-chk"><input type="checkbox" data-dc-cfg="showTips" ${cfg.showTips ? 'checked' : ''}> Hiện gợi ý phím tắt</label>
      </div>
    </div>` : '';

    if (DC.finished) {
      const uniqMissed = [...new Set(DC.missedWords)].filter(Boolean);
      const hasQsDone = Array.isArray(L.qs) && L.qs.length > 0;
      const metricsHTML = window.HF_PROGRESS_METRICS
        ? window.HF_PROGRESS_METRICS.cardsHTML({ session: { firstTryOk: DC.firstTryOk, total } })
        : '';
      render(`<div class="dc-wrap">
        <div class="card dc-summary">
          <div class="dc-sum-ic" aria-hidden="true">🎉</div>
          <h1>Hoàn thành ${siblings.length > 1 ? `Phần ${curPartIdx + 1}/${siblings.length}` : 'chép bài nghe'}!</h1>
          <p class="muted">${esc(L.title)} · ${total} câu (${DC.firstTryOk} câu đúng lần đầu không gợi ý).</p>
          ${metricsHTML}
          ${hasQsDone ? `<div class="dc-postquiz-cta">
            <b>📝 Bước tiếp theo: Kiểm tra hiểu nội dung phần này (${L.qs.length} câu hỏi)</b>
            <p class="muted" style="font-size:.86rem;margin:4px 0 10px">Trả lời ${L.qs.length} câu hỏi trắc nghiệm tổng hợp nội dung đoạn video vừa xem &amp; đối chiếu trực tiếp mốc thời gian đáp án.</p>
            <button type="button" class="btn" data-dc="go-quiz">📝 Làm ${L.qs.length} câu hỏi sau phần →</button>
          </div>` : ''}
          ${nextPart ? `<div class="dc-postquiz-cta" style="margin-top:10px">
            <b>📺 Tiếp tục ngay trong Panel: ${esc(extractPartSubtitle(nextPart.title, curPartIdx + 1, siblings.length))}</b>
            <div class="mt"><button type="button" class="btn" data-dc="switch-part" data-id="${esc(nextPart.id)}">▶ Sang Phần ${curPartIdx + 2}/${siblings.length} →</button></div>
          </div>` : ''}
          ${uniqMissed.length ? `<div class="dc-missed-box">
            <h3>Từ bạn nghe chưa rõ trong bài (${uniqMissed.length} từ)</h3>
            <p class="muted" style="font-size:.84rem;margin:2px 0 10px">Chạm chữ để xem nghĩa &amp; bấm <b>📁 + Thư mục</b> để lưu vào Thư mục của bạn (trạng thái Chưa học, vào Ôn tập bấm Bắt đầu học).</p>
            <div class="dc-missed-chips">${uniqMissed.map(hz => {
              return `<span class="dc-word-pick"><button type="button" class="hf-dict-rel-btn" data-action="word" data-hz="${esc(hz)}"><b class="hz">${esc(hz)}</b></button><button type="button" class="dc-srs-mini" data-action="ms-save-folder" data-hz="${esc(hz)}">📁 + Thư mục</button></span>`;
            }).join('')}</div>
          </div>` : `<p class="dc-ans-py">Tuyệt vời — bạn đã nghe rõ toàn bộ từ vựng trong phần này!</p>`}
          <div class="row mt" style="justify-content:center;gap:10px;flex-wrap:wrap">
            <button type="button" class="btn ghost" data-dc="restart">↻ Nghe lại phần này</button>
            <a class="btn ghost" href="#/review">📁 Mở Kho Thư mục &amp; Ôn tập</a>
            <a class="btn ${hasQsDone || nextPart ? 'ghost' : ''}" href="#/practice">← Về danh sách Luyện nghe</a>
          </div>
        </div>
      </div>`);
      return;
    }

    let bodyHTML = '';
    if (DC.tab === 'dict') {
      const easy = !!cfg.easyMode;
      const clozeTarget = easy ? pickClozeTarget(line) : null;
      const clozePromptHTML = easy && clozeTarget && clozeTarget.hz
        ? `<div class="dc-cloze-box"><span class="dc-cloze-lbl">Nghe câu và điền từ khóa bị che:</span><div class="dc-cloze-zh hz">${line.zh.split(clozeTarget.hz).map(esc).join('<b class="sg-gap">＿＿</b>')}</div>${line.vi ? `<small class="muted">${esc(line.vi)}</small>` : ''}</div>`
        : '';
      const modeBar = typeof dictModeBarHTML === 'function' && !DC.done ? dictModeBarHTML('dcIn', DC.done) : '';
      const kbd = typeof pinyinKbdHTML === 'function' && !DC.done ? pinyinKbdHTML('dcIn', DC.done) : '';
      const ph = typeof dictModePlaceholder === 'function' ? dictModePlaceholder() : 'Nhập chữ Hán hoặc Pinyin…';
      const hintLine = cfg.showTips
        ? `<p class="dc-tip-line">Nhấn <kbd>${cfg.replayKey === 'Control' ? 'Ctrl' : cfg.replayKey}</kbd> phát lại · <kbd>Enter</kbd> kiểm tra / sang câu tiếp · Nhập tự do <b>Chữ Hán</b> hoặc <b>Pinyin</b></p>`
        : '';

      let feedbackHTML = '';
      if (DC.checked && !DC.done) {
        const res = DC.checked;
        const diagChips = res.diag.map(d => `<span class="dc-dchip ${d.st}" title="${d.st === 'tone' ? 'Đúng âm, kiểm tra lại thanh điệu' : ''}">${esc(d.ch)}</span>`).join('');
        feedbackHTML = `<div class="dc-fb bad">
          <div class="dc-fb-head">
            <b>⚠️ Chưa khớp hoàn toàn${res.toneWarn ? ` (${res.toneWarn} âm sai thanh điệu)` : ''}</b>
            <button type="button" class="btn small ghost" data-dc="skip">Bỏ qua (Xem đáp án)</button>
          </div>
          <div class="dc-diag">${diagChips}</div>
          ${cfg.showHintNow ? buildMaskedHintHTML(line, res, { showFull: cfg.showFull, pyFirst: cfg.hintPyFirst }) : ''}
          <div class="dc-fb-opts">
            <label><input type="checkbox" data-dc-cfg="showHintNow" ${cfg.showHintNow ? 'checked' : ''}> Hiện gợi ý ngay</label>
            <label><input type="checkbox" data-dc-cfg="hintPyFirst" ${cfg.hintPyFirst ? 'checked' : ''}> Hé Pinyin trước</label>
            <label><input type="checkbox" data-dc-cfg="showFull" ${cfg.showFull ? 'checked' : ''}> Hiện cả câu</label>
          </div>
        </div>`;
      } else if (DC.done) {
        const canRec = !!(navigator.mediaDevices && window.MediaRecorder);
        const hasPitch = !!(window.HF_PITCH && window.HF_PITCH.drawFreeContour);
        const srHTML = `<div class="dc-speak-wrap">
          <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
            ${canRec ? `<button type="button" class="sg-mic-pill ${DC.recActive ? 'on' : ''}" data-dc="rec-shadow">${DC.recActive ? '⏹ Dừng thu' : DC.recClip ? '🎙 Thu lại' : '🎙 Thu giọng bạn'}</button>` : ''}
            ${DC.recClip ? `<button type="button" class="btn small ghost" data-dc="play-clip">▶ Giọng bạn</button><button type="button" class="btn small" data-dc="cmp-clip">⇄ Mẫu → Giọng bạn</button>` : ''}
            ${DC_SR ? `<button type="button" class="btn small ghost" data-dc="shadow" title="Chỉ nhận diện mặt chữ qua trình duyệt, không đánh giá chuẩn thanh điệu 100%">${DC.srListening ? '⏹ Đang nhận diện…' : '🔤 So mặt chữ (SR)'}</button>` : ''}
            ${DC.sr ? `<span class="dc-sr-badge ${DC.sr.score >= 0.7 ? 'ok' : 'warn'}">Khớp chữ ${Math.round(DC.sr.score * 100)}% · <span class="hz">${esc(DC.sr.heard)}</span></span>` : ''}
          </div>
          ${DC.recClip && hasPitch ? `<div class="pv-inline-box"><div class="pv-inline-head"><small><b>📈 Đường cong F0 (giọng bạn)</b> · thang tương đối 1–5</small><a href="#/tools/pitch" class="hj-inline-link" style="font-size:.74rem">Soi 4 thanh chuẩn →</a></div><canvas id="dcPitchCv" width="340" height="74"></canvas></div>` : ''}
          <small class="dc-speak-note">Thu âm để tự đối chiếu <b>[Mẫu → Giọng bạn]</b> và xem đường cong cao độ F0.${DC_SR ? ' Nút <i>So mặt chữ (SR)</i> chỉ nhận diện chữ Hán — không tuyên bố chuẩn thanh điệu 100%.' : ''}</small>
        </div>`;
        feedbackHTML = `<div class="dc-fb ok">
          <div class="dc-fb-head">
            <b>${DC.skipped ? '📖 Đáp án câu này' : '✓ Chính xác!'}</b>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <button type="button" class="dc-save-sent-btn" data-action="ms-save-folder" data-hz="${esc(line.zh)}" data-py="${esc(line.py || '')}" data-vi="${esc(line.vi || '')}" data-kind="sent">📁 + Lưu cả câu</button>
              <button type="button" class="btn small ghost" data-dc="replay">🔊 Nghe lại</button>
              <button type="button" class="btn small" id="dcNextBtn" data-dc="next">${DC.i < total - 1 ? 'Câu tiếp →' : 'Hoàn thành phần ✓'}</button>
            </div>
          </div>
          <div class="dc-ans-zh hz">${clickableLineHTML(line)}</div>
          ${line.py ? `<div class="dc-ans-py">${esc(line.py)}</div>` : ''}
          ${line.vi ? `<div class="dc-ans-vi">${esc(line.vi)}</div>` : ''}
          <small class="muted" style="display:block;margin-top:4px">💡 Chạm vào từ bất kỳ để lưu Từ mới, hoặc bấm <b>📁 + Lưu cả câu</b> để đưa vào Thư mục (tab Ôn tập)</small>
          ${srHTML}
        </div>`;
      }

      const dictationPanel = `<div class="dc-panel">
        <div class="dc-lprog-slim" role="progressbar" aria-label="Tiến độ bài học" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lessonPct}"><i style="width:${lessonPct}%"></i></div>
        <div class="dc-nav-row">
          <div class="dc-step-nav">
            <button type="button" class="dc-ic-btn" data-dc="prev" ${DC.i === 0 ? 'disabled' : ''} aria-label="Câu trước">←</button>
            <span class="dc-counter"><b>${DC.i + 1}</b> / ${total}</span>
            <button type="button" class="dc-ic-btn" data-dc="next" ${DC.i >= total - 1 ? 'disabled' : ''} aria-label="Câu sau">→</button>
            ${line.spk ? `<span class="dc-spk-tag">${esc(line.spk)}</span>` : ''}
          </div>
          <div class="dc-tools-row">
            <div class="dc-diff-toggle" role="group" aria-label="Độ khó">
              <button type="button" class="hf-opt-pill ${!easy ? 'on' : ''}" data-dc="set-easy" data-v="0" title="Nghe và chép cả câu">Chép câu</button>
              <button type="button" class="hf-opt-pill ${easy ? 'on' : ''}" data-dc="set-easy" data-v="1" title="Hiện khung câu, chỉ điền từ khóa">Điền từ</button>
            </div>
            <select class="dc-speed" data-dc-cfg="rate" aria-label="Tốc độ phát">${speeds.map(s => `<option value="${s}" ${+cfg.rate === s ? 'selected' : ''}>${s}×</option>`).join('')}</select>
            <button type="button" class="dc-ic-btn ${DC.showSettings ? 'on' : ''}" data-dc="toggle-cfg" title="Cài đặt phím tắt & tự phát lại" aria-label="Cài đặt">⚙</button>
          </div>
        </div>
        ${settingsHTML}
        <div class="dc-audio-player">
          <button type="button" class="dc-play-circle" id="dcPlayToggle" data-dc="play-toggle" aria-label="Phát hoặc dừng">▶</button>
          <span class="dc-time" id="dcTime">0:00 / ${fmtSec(lineDur)}</span>
          <div class="dc-scrub" data-dc="scrub" title="Bấm vào thanh tiến độ để tua đúng đoạn YouTube/Audio"><i id="dcProgFill" style="width:0%"></i></div>
          <button type="button" class="dc-ic-btn" data-dc="slow" title="Nghe chậm (0.55×)" aria-label="Nghe chậm">🐢</button>
          ${!DC.done ? `<button type="button" class="btn small ghost" data-dc="skip">Bỏ qua</button>` : ''}
        </div>
        ${clozePromptHTML}
        ${modeBar}
        <form class="dc-form" data-dc-form="check">
          <div class="dc-input-row">
            <textarea id="dcIn" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(ph)}" aria-label="Nhập câu nghe được" ${DC.done ? 'disabled' : ''}>${esc(DC.typed)}</textarea>
            ${!DC.done && DC_SR ? `<button type="button" class="jp-mic-btn ${DC.srListening ? 'on' : ''}" data-dc="mic-in" title="Nói tiếng Trung để điền">${DC.srListening ? '⏹' : '🎤'}</button>` : ''}
          </div>
          ${!DC.done ? `<div class="dc-submit-row"><button type="submit" class="btn">Kiểm tra (Enter)</button></div>` : ''}
        </form>
        ${kbd}
        ${feedbackHTML}
        ${hintLine}
      </div>`;
      bodyHTML = dictationPanel;
    } else if (DC.tab === 'quiz' && Array.isArray(L.qs) && L.qs.length) {
      // TAB 3: CÂU HỎI HIỂU NỘI DUNG SAU VIDEO (5–10 câu trắc nghiệm + tua đúng mốc chứng cứ trên video!)
      const qs = L.qs, qTotal = qs.length;
      const answeredCnt = Object.keys(DC.quizPicks || {}).length;
      const qProgPct = Math.round(answeredCnt / Math.max(1, qTotal) * 100);
      const rightCnt = DC.quizSubmitted ? qs.filter((q, idx) => DC.quizPicks[idx] === q.ans).length : 0;
      const scorePct = DC.quizSubmitted ? Math.round(rightCnt / Math.max(1, qTotal) * 100) : 0;
      const pStart = (L.video && typeof L.video.partStart === 'number') ? L.video.partStart : (DC.lines[0] && DC.lines[0].start) || 0;
      const pEnd = (L.video && typeof L.video.partEnd === 'number') ? L.video.partEnd : (DC.lines[DC.lines.length - 1] && DC.lines[DC.lines.length - 1].end) || 600;
      const quizPanel = `<div class="dc-panel">
        <div class="dc-lprog-bar" role="progressbar" aria-label="Tiến độ trả lời câu hỏi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${qProgPct}">
          <div class="dc-lprog-head"><span>Câu hỏi hiểu bài sau video: <b>${answeredCnt}/${qTotal}</b> câu đã chọn</span><span>${qProgPct}%</span></div>
          <div class="dc-bar"><i style="width:${qProgPct}%"></i></div>
        </div>
        ${hasVideo ? `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--line)">
          <small class="muted">🎬 Đoạn video của phần này: <b>${fmtSec(pStart)} – ${fmtSec(pEnd)}</b></small>
          <button type="button" class="btn small ghost" data-dc="quiz-play-part" data-s="${pStart}" data-e="${pEnd}">▶ Phát đoạn video này</button>
        </div>` : ''}
        ${DC.quizSubmitted ? `<div class="dc-fb ${scorePct >= 60 ? 'ok' : 'bad'}" style="margin-bottom:14px">
          <div class="dc-fb-head">
            <b>${scorePct >= 80 ? '🎉 Xuất sắc!' : scorePct >= 60 ? '👍 Nắm bài rất tốt!' : '💪 Hãy xem lại các mốc đáp án nhé!'} Kết quả: ${rightCnt}/${qTotal} câu đúng (${scorePct}%)</b>
            <button type="button" class="btn small ghost" data-dc="quiz-retry">Làm lại</button>
          </div>
          <small class="muted">Bấm <b>▶ Xem đoạn đáp án</b> ở từng câu bên dưới để tua video tới đúng câu chứng cứ và chạm vào chữ Hán để tra từ.</small>
        </div>` : ''}
        <div class="vq-list">${qs.map((q, idx) => {
          const picked = DC.quizPicks[idx];
          const isOk = DC.quizSubmitted && picked === q.ans;
          return `<div class="vq-item ${DC.quizSubmitted ? (isOk ? 'ok' : 'bad') : ''}">
            <div class="vq-head">
              <span class="vq-num">Câu ${idx + 1} / ${qTotal}</span>
              ${DC.quizSubmitted && q.at ? `<button type="button" class="vq-seek-btn" data-dc="quiz-seek" data-s="${q.at[0]}" data-e="${q.at[1]}">▶ Xem đoạn đáp án (${fmtSec(q.at[0])}–${fmtSec(q.at[1])})</button>` : (q.at ? `<span class="muted" style="font-size:.75rem">Gợi ý mốc: ~${fmtSec(q.at[0])}</span>` : '')}
            </div>
            <div class="vq-q">${esc(q.q)}</div>
            <div class="vq-opts">${q.opts.map((opt, oi) => {
              const cls = DC.quizSubmitted
                ? (oi === q.ans ? 'ok' : picked === oi ? 'bad' : '')
                : (picked === oi ? 'sel' : '');
              return `<button type="button" class="vq-opt ${cls}" data-dc="quiz-pick" data-qi="${idx}" data-oi="${oi}" ${DC.quizSubmitted ? 'disabled' : ''}><b>${'ABCD'[oi]}</b><span>${esc(opt)}</span></button>`;
            }).join('')}</div>
            ${DC.quizSubmitted ? `<div class="vq-exp">
              ${q.quoteZh ? `<div class="hz">${clickableLineHTML({ zh: q.quoteZh })}</div>` : ''}
              ${q.quotePy ? `<small class="dc-ans-py">${esc(q.quotePy)}</small>` : ''}
              ${q.exp ? `<small class="muted" style="display:block;margin-top:3px">💡 ${esc(q.exp)}</small>` : ''}
            </div>` : ''}
          </div>`;
        }).join('')}</div>
        <div class="row mt" style="justify-content:space-between;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn ghost" data-dc="tab" data-t="dict">🎧 Quay lại Nghe chép</button>
          ${!DC.quizSubmitted
            ? `<button type="button" class="btn" data-dc="quiz-submit" ${answeredCnt < qTotal ? 'disabled' : ''}>Nộp bài & Xem giải thích (${answeredCnt}/${qTotal})</button>`
            : nextPart
            ? `<button type="button" class="btn" data-dc="switch-part" data-id="${esc(nextPart.id)}">▶ Sang Phần ${curPartIdx + 2}/${siblings.length} →</button>`
            : `<a class="btn" href="#/practice/topic/${esc(topicMeta.slug)}">Chọn video khác →</a>`}
        </div>
      </div>`;
      bodyHTML = quizPanel;
    } else {
      // TAB 2: FULL TRANSCRIPT NẰM TRONG CÙNG 1 PANEL BỰ (chạm từ hoặc bấm + Lưu câu vào Thư mục!)
      const tl = DC.trLayers;
      const hasQsFull = Array.isArray(L.qs) && L.qs.length > 0;
      const transcriptPanel = `<div class="dc-panel">
        <div class="dc-nav-row" style="margin-bottom:10px">
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <button type="button" class="btn small" data-dc="replay">🔊 Nghe câu #${DC.i + 1}</button>
            <button type="button" class="btn small ghost" data-dc="play-all">▶ Nghe liên tục</button>
            <button type="button" class="btn small ghost" data-dc="podcast" title="Phát chậm 0.78× → nghỉ 1.2s → tự nhiên 1.0×">🎧 Podcast</button>
            <label class="dc-chk-inline"><input type="checkbox" data-dc="toggle-loop" ${DC.trLoop ? 'checked' : ''}> Lặp câu</label>
          </div>
          <select class="dc-speed" data-dc-cfg="rate" aria-label="Tốc độ">${speeds.map(s => `<option value="${s}" ${+cfg.rate === s ? 'selected' : ''}>${s}×</option>`).join('')}</select>
        </div>
        <div class="dc-layer-bar" role="group" aria-label="Bật tắt lớp hiển thị" style="margin-bottom:10px">
          <span class="muted" style="font-size:.78rem;font-weight:800">Hiển thị:</span>
          <button type="button" class="hf-opt-pill ${tl.hz ? 'on' : ''}" data-dc="layer" data-l="hz">Chữ Hán</button>
          <button type="button" class="hf-opt-pill ${tl.py ? 'on' : ''}" data-dc="layer" data-l="py">Pinyin</button>
          <button type="button" class="hf-opt-pill ${tl.vi ? 'on' : ''}" data-dc="layer" data-l="vi">Dịch Việt</button>
          <small class="muted" style="margin-left:auto;font-size:.75rem">Chạm chữ để lưu Từ · Bấm 📁 lưu Câu</small>
        </div>
        <div class="dc-full-right" style="max-height:540px;overflow-y:auto;padding-right:3px">
          ${DC.lines.map((ln, idx) => `<div class="dc-tr-row ${idx === DC.i ? 'on' : ''}" data-dc-row="${idx}">
            <button type="button" class="dc-tr-play" data-dc="jump" data-i="${idx}" aria-label="Phát câu ${idx + 1}">▶</button>
            <div class="dc-tr-body">
              <div class="dc-tr-meta" style="justify-content:space-between;align-items:center">
                <span>#${idx + 1}${typeof ln.start === 'number' ? ` · ${fmtSec(ln.start)}` : ''}${ln.spk ? ` · <b>${esc(ln.spk)}</b>` : ''}</span>
                <button type="button" class="dc-save-sent-btn" data-action="ms-save-folder" data-hz="${esc(ln.zh)}" data-py="${esc(ln.py || '')}" data-vi="${esc(ln.vi || '')}" data-kind="sent" title="Lưu câu này vào Thư mục (trạng thái Chưa học)">📁 + Lưu câu</button>
              </div>
              ${tl.hz ? `<div class="dc-tr-zh hz">${clickableLineHTML(ln)}</div>` : '<div class="muted" style="font-size:.82rem">(Đang ẩn Chữ Hán)</div>'}
              ${tl.py && ln.py ? `<div class="dc-tr-py">${esc(ln.py)}</div>` : ''}
              ${tl.vi && ln.vi ? `<div class="dc-tr-vi">${esc(ln.vi)}</div>` : ''}
            </div>
          </div>`).join('')}
        </div>
        ${hasQsFull ? `<div class="row mt" style="justify-content:flex-end"><button type="button" class="btn small" data-dc="tab" data-t="quiz">📝 Làm ${L.qs.length} câu hỏi hiểu nội dung phần này →</button></div>` : ''}
      </div>`;
      bodyHTML = transcriptPanel;
    }

    const hasQsTab = Array.isArray(L.qs) && L.qs.length > 0;
    const isSplitTab = useBigSplit;
    // Giữ nguyên khung YouTube đã mount trên CẢ 3 TAB (Nghe chép · Lời thoại · Câu hỏi) & khi chuyển Phần 1..N!
    const existingPanel = isYT && isSplitTab && $('#dcPanelSlot') && $('#dcYtPlayer') && ytVideoId === L.video.id;
    if (existingPanel) {
      $('#dcPanelSlot').innerHTML = bodyHTML;
      const oldParts = $('#dcPartsBox');
      if (oldParts && siblings.length > 1) {
        oldParts.outerHTML = renderPartsSelectorHTML(L, siblings);
      }
      const topTitle = $('#dcTopLessonTitle');
      if (topTitle) {
        topTitle.textContent = L.title;
        topTitle.title = L.title;
      }
      document.querySelectorAll('.dc-view-tabs .dc-vtab').forEach(btn => {
        const on = btn.dataset.t === DC.tab;
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-selected', String(on));
        if (btn.dataset.t === 'dict') btn.textContent = `🎧 Nghe chép (${total})`;
        if (btn.dataset.t === 'quiz' && hasQsTab) btn.textContent = `📝 Câu hỏi (${L.qs.length})`;
      });
    } else {
      const wrappedBody = isSplitTab
        ? `<div class="dc-video-split">${embedHTML}<div id="dcPanelSlot">${bodyHTML}</div></div>`
        : bodyHTML;
      const initStart = typeof line.start === 'number' ? line.start : ((L.video && L.video.partStart) || 0);
      const backLabel = (MAIN_TABS.find(t => t.id === (topicMeta.tab || HUB_TAB)) || { label: 'Luyện nghe' }).label;
      render(`<div class="dc-wrap${useBigSplit ? ' wide' : ''}">
        <header class="dc-top dc-top-compact">
          <a class="btn small ghost" href="#/practice/topic/${esc(topicMeta.slug)}">← ${esc(backLabel)}</a>
          <div class="dc-top-meta">
            <span class="dc-badge">${esc(L.lv)}${siblings.length > 1 ? ` · Phần ${curPartIdx + 1}/${siblings.length}` : ''}</span>
            <b id="dcTopLessonTitle" title="${esc(L.title)}">${esc(L.title)}</b>
          </div>
          <div class="dc-view-tabs" role="tablist">
            <button type="button" role="tab" aria-selected="${DC.tab === 'dict'}" class="dc-vtab ${DC.tab === 'dict' ? 'on' : ''}" data-dc="tab" data-t="dict">🎧 Nghe chép (${total})</button>
            <button type="button" role="tab" aria-selected="${DC.tab === 'full'}" class="dc-vtab ${DC.tab === 'full' ? 'on' : ''}" data-dc="tab" data-t="full">📄 Lời thoại</button>
            ${hasQsTab ? `<button type="button" role="tab" aria-selected="${DC.tab === 'quiz'}" class="dc-vtab ${DC.tab === 'quiz' ? 'on' : ''}" data-dc="tab" data-t="quiz">📝 Câu hỏi (${L.qs.length})</button>` : ''}
          </div>
        </header>
        ${wrappedBody}
      </div>`);
      if (isYT) mountYTPlayer(L.video.id, initStart);
    }

    if (DC.tab === 'dict') {
      if (DC.done && DC.recClip && Array.isArray(DC.recF0) && window.HF_PITCH && window.HF_PITCH.drawFreeContour) {
        const cv = $('#dcPitchCv');
        if (cv) window.HF_PITCH.drawFreeContour(cv, DC.recF0);
      }
      const inp = $('#dcIn');
      if (inp && !DC.done) { inp.focus(); const len = inp.value.length; inp.setSelectionRange(len, len); }
      else if (DC.done) { const nb = $('#dcNextBtn'); nb && nb.focus(); }
      if (autoPlay && !DC.done) playWithAutoReplay(L, line);
    } else if (autoPlay) {
      playLineAudio(L, line);
    }
  }

  function saveLineDone() {
    if (!DC) return;
    const map = dcProgress();
    const cur = map[DC.lesson.id] || { done: 0, idx: 0 };
    cur.done = Math.max(cur.done || 0, DC.i + 1);
    cur.idx = Math.min(DC.lines.length - 1, DC.i + 1);
    map[DC.lesson.id] = cur;
    study(5);
    save();
  }

  function lineMetaOf(idx = DC.i) {
    if (!DC.lineMeta) DC.lineMeta = {};
    if (!DC.lineMeta[idx]) DC.lineMeta[idx] = { tried: false, hinted: false, scored: false, firstTryClean: false };
    return DC.lineMeta[idx];
  }

  function submitDictation() {
    if (!DC || DC.done) return;
    const inp = $('#dcIn');
    const val = inp ? inp.value : DC.typed;
    DC.typed = val;
    const line = DC.lines[DC.i];
    if (!val.trim()) { playLineAudio(DC.lesson, line); return; }
    const meta = lineMetaOf(DC.i);
    if (dcCfg().easyMode) meta.hinted = true;
    let res;
    if (dcCfg().easyMode) {
      const target = pickClozeTarget(line);
      const ok = typeof matchDictAnswer === 'function' ? matchDictAnswer(val, target) : gradeDictationLine(val, { zh: target.hz, py: target.py, segs: [target.hz] }).exact;
      res = ok
        ? { exact: true, diag: [{ ch: target.hz, st: 'ok' }], prefChars: hanCharsOf(target.hz).length }
        : gradeDictationLine(val, { zh: target.hz, py: target.py, segs: [target.hz] });
      if (!ok && target.hz) DC.missedWords.push(target.hz);
    } else {
      res = gradeDictationLine(val, line);
      if (!res.exact) {
        const kw = pickClozeTarget(line);
        if (kw && kw.hz) DC.missedWords.push(kw.hz);
      }
    }
    DC.checked = res;
    if (res.exact) {
      DC.done = true;
      DC.skipped = false;
      if (!meta.scored) {
        meta.scored = true;
        if (!meta.tried && !meta.hinted) {
          meta.firstTryClean = true;
          DC.firstTryOk = (DC.firstTryOk || 0) + 1;
        }
        DC.directOk++;
      }
      saveLineDone();
      playLineAudio(DC.lesson, line);
    } else {
      meta.tried = true;
      if (dcCfg().showHintNow) meta.hinted = true;
    }
    drawDictationPlay(false);
  }

  function moveSentence(delta) {
    if (!DC) return;
    stopPlayback(); stopDcSR(); stopDcRec(true);
    const next = DC.i + delta;
    if (next >= DC.lines.length) {
      destroyYTPlayer();
      if (!DC.logged) {
        DC.logged = true;
        const total = Math.max(1, DC.lines.length);
        const hintedCnt = Object.values(DC.lineMeta || {}).filter(x => x.hinted || x.tried).length;
        const pct = Math.round((DC.firstTryOk || 0) / total * 100);
        const map = dcProgress();
        const cur = map[DC.lesson.id] || { done: 0, idx: 0 };
        cur.done = total;
        cur.bestFirstPct = Math.max(cur.bestFirstPct || 0, pct);
        map[DC.lesson.id] = cur;
        if (window.HF_PROGRESS_METRICS) {
          window.HF_PROGRESS_METRICS.recordDictationLog({
            id: DC.lesson.id, lv: DC.lesson.lv, at: Date.now(),
            total, firstTryOk: DC.firstTryOk || 0, hinted: hintedCnt,
          });
        }
        if (window.HF_TRACK) window.HF_TRACK('dictation_complete', { id: DC.lesson.id, mode: 'dictation', pct });
        save();
      }
      DC.finished = true;
      drawDictationPlay(false);
      return;
    }
    if (next < 0) return;
    DC.i = next;
    DC.typed = '';
    DC.checked = null;
    DC.done = false;
    DC.skipped = false;
    DC.sr = null;
    DC.srListening = false;
    drawDictationPlay(true);
  }

  function startDcMic(mode) {
    if (!DC_SR) { toast('Trình duyệt chưa hỗ trợ nhận diện giọng nói'); return; }
    if (dcSR) { stopDcSR(); if (DC) { DC.srListening = false; drawDictationPlay(false); } return; }
    stopPlayback();
    const r = new DC_SR();
    r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 3;
    dcSR = r;
    DC.srListening = true;
    drawDictationPlay(false);
    r.onresult = e => {
      if (dcSR === r) dcSR = null;
      if (!DC) return;
      DC.srListening = false;
      const alts = [...e.results[0]].map(a => a.transcript);
      if (mode === 'in') {
        DC.typed = alts[0] || '';
        drawDictationPlay(false);
        return;
      }
      const t = hanCharsOf(DC.lines[DC.i].zh).join('');
      let best = alts[0] || '', sc = 0;
      if (typeof lcs === 'function' && t.length) {
        alts.forEach(a => { const s = lcs(t, hanCharsOf(a).join('')) / t.length; if (s > sc) { sc = s; best = a; } });
      }
      DC.sr = { heard: best, score: sc };
      if (sc >= 0.7) { study(3); save(); }
      drawDictationPlay(false);
    };
    r.onerror = () => {
      if (dcSR === r) dcSR = null;
      if (DC) { DC.srListening = false; drawDictationPlay(false); }
    };
    r.onend = () => {
      if (dcSR === r) dcSR = null;
      if (DC && DC.srListening) { DC.srListening = false; drawDictationPlay(false); }
    };
    try { r.start(); } catch (e) { dcSR = null; DC.srListening = false; drawDictationPlay(false); }
  }

  /* =========================================================
     2B. KIỂM TRA NGHE HIỂU VIDEO NÂNG CAO (#/practice/video-quiz/:id)
     ========================================================= */
  async function viewVideoQuiz(id) {
    stopPlayback(); stopDcSR(); destroyYTPlayer();
    DC = null; VIEW = 'video-quiz';
    const lesson = allExamLessons().find(x => x.id === id);
    if (!lesson) { toast('Không tìm thấy bài kiểm tra nghe hiểu này'); location.hash = '#/practice'; return; }
    if (window.HF_TRACK) window.HF_TRACK('video_open', { id: lesson.id, section: 'exam', lv: lesson.lv || '' });
    VQ = {
      lesson,
      picks: {},
      submitted: false,
      showSub: false,
    };
    drawVideoQuiz(true);
  }
  /* ---------- Phát Audio liền mạch cho Kiểm tra Nghe hiểu (đồng bộ thanh tiến độ & mốc đáp án) ---------- */
  function playVQFrom(startIdx = 0, singleOnly = false) {
    if (!VQ) return;
    stopPlayback();
    const runId = ++vqSeqRunId;
    const L = VQ.lesson, lines = L.lines || [];
    const totalDur = L.dur || (lines.length ? (lines[lines.length - 1].end || lines.length * 8) : 60);
    const rate = dcCfg().rate || 0.85;
    const step = idx => {
      if (runId !== vqSeqRunId || VIEW !== 'video-quiz' || !VQ || idx >= lines.length) {
        stopProgressRAF();
        updateAudioBarUI(totalDur, totalDur, false);
        const curLbl = $('#vqNowSpk');
        if (curLbl) curLbl.textContent = 'Đã phát xong đoạn nghe — bấm ▶ để nghe lại';
        return;
      }
      const ln = lines[idx];
      const s = typeof ln.start === 'number' ? ln.start : idx * 8;
      const e = typeof ln.end === 'number' ? ln.end : s + 8;
      const curLbl = $('#vqNowSpk');
      if (curLbl) curLbl.textContent = `🔊 Đang phát câu ${idx + 1}/${lines.length}${ln.spk ? ' · ' + ln.spk : ''}`;
      playState.playing = true;
      playState.dur = totalDur;
      updateAudioBarUI(s, totalDur, true);
      const voiceIdx = speakerIndexOf(L, ln);
      if (typeof speakThen === 'function') {
        speakThen(ln.zh, () => {
          if (runId !== vqSeqRunId) return;
          updateAudioBarUI(e, totalDur, !singleOnly && idx + 1 < lines.length);
          if (singleOnly) {
            stopProgressRAF();
            if (curLbl) curLbl.textContent = `Đã phát xong câu ${idx + 1}/${lines.length}`;
            return;
          }
          replayTimer = setTimeout(() => step(idx + 1), 450);
        }, rate, { voiceIdx });
      } else {
        if (typeof speak === 'function') speak(ln.zh, rate);
        replayTimer = setTimeout(() => {
          if (singleOnly) { stopProgressRAF(); updateAudioBarUI(e, totalDur, false); return; }
          step(idx + 1);
        }, Math.max(1500, (e - s) * 800));
      }
    };
    step(Math.max(0, Math.min(startIdx, lines.length - 1)));
  }

  function drawVideoQuiz(initial = false) {
    if (!VQ || VIEW !== 'video-quiz') return;
    const L = VQ.lesson, qs = L.qs || [], total = qs.length;
    const answeredCnt = Object.keys(VQ.picks).length;
    const progPct = Math.round(answeredCnt / Math.max(1, total) * 100);
    const hasYT = !!(L.video && L.video.kind === 'yt' && L.video.id);
    const dur = (L.video && L.video.dur) || L.dur || 60;
    const rightCnt = VQ.submitted ? qs.filter((q, idx) => VQ.picks[idx] === q.ans).length : 0;
    const scorePct = VQ.submitted ? Math.round(rightCnt / Math.max(1, total) * 100) : 0;

    const quizSlotHTML = `<div class="dc-panel">
      <div class="dc-lprog-bar" role="progressbar" aria-label="Tiến độ bài kiểm tra" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progPct}">
        <div class="dc-lprog-head"><span>Tiến độ bài kiểm tra: <b>${answeredCnt}/${total}</b> câu đã chọn</span><span>${progPct}%</span></div>
        <div class="dc-bar"><i style="width:${progPct}%"></i></div>
      </div>
      ${VQ.submitted ? `<div class="dc-fb ${scorePct >= 60 ? 'ok' : 'bad'}" style="margin-bottom:14px">
        <div class="dc-fb-head">
          <b>${scorePct >= 80 ? '🎉 Xuất sắc!' : scorePct >= 60 ? '👍 Đạt yêu cầu!' : '💪 Cần nghe kỹ thêm!'} Điểm: ${rightCnt}/${total} (${scorePct}%)</b>
          <button type="button" class="btn small ghost" data-vq="retry">Làm lại</button>
        </div>
        <small class="muted">Bấm nút <b>▶ Nghe đoạn đáp án</b> trên từng câu để đối chiếu trực tiếp.</small>
      </div>` : ''}
      <div class="vq-list">${qs.map((q, idx) => {
        const picked = VQ.picks[idx];
        const isOk = VQ.submitted && picked === q.ans;
        return `<div class="vq-item ${VQ.submitted ? (isOk ? 'ok' : 'bad') : ''}">
          <div class="vq-head">
            <span class="vq-num">Câu ${idx + 1}</span>
            ${VQ.submitted ? `<button type="button" class="vq-seek-btn" data-vq="seek" data-s="${q.at[0]}" data-e="${q.at[1]}" title="Nghe lại đoạn đáp án">▶ Nghe đoạn đáp án (${fmtSec(q.at[0])}–${fmtSec(q.at[1])})</button>` : '<span class="muted" style="font-size:.75rem">Nghe liền mạch cả đoạn để chọn</span>'}
          </div>
          <div class="vq-q">${esc(q.q)}</div>
          <div class="vq-opts">${q.opts.map((opt, oi) => {
            const cls = VQ.submitted
              ? (oi === q.ans ? 'ok' : picked === oi ? 'bad' : '')
              : (picked === oi ? 'sel' : '');
            return `<button type="button" class="vq-opt ${cls}" data-vq="pick" data-qi="${idx}" data-oi="${oi}" ${VQ.submitted ? 'disabled' : ''}><b>${'ABCD'[oi]}</b><span>${esc(opt)}</span></button>`;
          }).join('')}</div>
          ${VQ.submitted ? `<div class="vq-exp">
            <div class="hz">${clickableLineHTML({ zh: q.quoteZh })}</div>
            <small class="dc-ans-py">${esc(q.quotePy)}</small>
            <small class="muted" style="display:block;margin-top:2px">💡 ${esc(q.exp)}</small>
          </div>` : ''}
        </div>`;
      }).join('')}</div>
      <div class="row mt" style="justify-content:space-between;gap:10px;flex-wrap:wrap">
        <button type="button" class="btn ghost" data-vq="toggle-sub">${VQ.showSub ? 'Ẩn toàn bộ lời thoại' : '📄 Xem toàn bộ lời thoại'}</button>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          ${VQ.submitted ? `<a class="btn ghost" href="#/practice/listen/${esc(L.id)}">✍️ Nghe chép lại các câu này</a>` : ''}
          ${!VQ.submitted ? `<button type="button" class="btn" data-vq="submit" ${answeredCnt < total ? 'disabled' : ''}>Nộp bài & Chấm điểm (${answeredCnt}/${total})</button>` : `<a class="btn" href="#/practice/topic/video-quiz">Chọn đề khác →</a>`}
        </div>
      </div>
      ${VQ.showSub ? `<div class="vq-sub-list mt">${L.lines.map((ln, idx) => `<div class="dc-tr-row">
        <button type="button" class="dc-tr-play" data-vq="seek" data-s="${ln.start}" data-e="${ln.end}" title="Nghe câu ${idx + 1}">▶</button>
        <div class="dc-tr-body">
          <div class="dc-tr-meta"><span>${fmtSec(ln.start)}–${fmtSec(ln.end)}</span>${ln.spk ? `<b>${esc(ln.spk)}</b>` : ''}</div>
          <div class="dc-tr-zh hz">${clickableLineHTML(ln)}</div>
          <div class="dc-tr-py">${esc(ln.py)}</div>
          <div class="dc-tr-vi">${esc(ln.vi)}</div>
        </div>
      </div>`).join('')}</div>` : ''}
    </div>`;

    const markersHTML = VQ.submitted ? qs.map((q, idx) => {
      const leftPct = Math.min(96, Math.max(2, (q.at[0] / dur) * 100));
      return `<button type="button" class="vq-marker" style="left:${leftPct.toFixed(1)}%" data-vq="seek" data-s="${q.at[0]}" data-e="${q.at[1]}" title="Câu ${idx + 1} (${fmtSec(q.at[0])})">${idx + 1}</button>`;
    }).join('') : '';

    if (!initial && $('#dcQuizSlot')) {
      $('#dcQuizSlot').innerHTML = quizSlotHTML;
      const ms = $('#vqMarkersSlot');
      if (ms) ms.innerHTML = markersHTML;
      const tip = $('#vqScrubTip');
      if (tip) tip.innerHTML = VQ.submitted
        ? `🎯 Đã mở khóa mốc đáp án <b>1–${total}</b> trên thanh tiến độ — bấm vào từng số để nghe lại đúng câu chứng cứ.`
        : `🎧 <b>Chế độ kiểm tra thật:</b> Bấm ▶ để nghe liền mạch cả đoạn (${L.lines.length} câu). Nộp bài xong sẽ mở khóa mốc đáp án & lời thoại chi tiết.`;
      return;
    }

    const mediaBoxHTML = hasYT
      ? `<div class="dc-video-wrap"><div id="dcYtPlayer"></div></div>`
      : `<div style="padding:18px 14px;border-radius:14px;background:var(--bg);border:1px solid var(--line);text-align:center">
          <div style="font-size:2.2rem;line-height:1">🎧</div>
          <div class="hz" style="font-size:1.15rem;font-weight:700;margin-top:6px">${esc(L.zhTitle || L.title)}</div>
          <small id="vqNowSpk" class="muted" style="display:block;margin-top:4px">${L.lines.length} câu hội thoại · bấm ▶ bên dưới để bắt đầu nghe</small>
        </div>`;

    render(`<div class="dc-wrap wide">
      <header class="dc-top">
        <a class="btn small ghost" href="#/practice/topic/video-quiz">← Kiểm tra Nghe hiểu</a>
        <div class="dc-top-meta"><span class="dc-badge">${esc(L.lv)}</span><b>${esc(L.title)}</b></div>
      </header>
      <div class="dc-video-split">
        <div class="dc-video-box">
          ${mediaBoxHTML}
          <div class="dc-audio-player" style="margin:10px 0 0">
            <button type="button" class="dc-play-circle" id="dcPlayToggle" data-vq="play-toggle" aria-label="Phát hoặc dừng">▶</button>
            <span class="dc-time" id="dcTime">0:00 / ${fmtSec(dur)}</span>
            <div class="dc-scrub vq-scrub" data-vq="scrub" title="Bấm thanh tiến độ để tua tới đoạn tương ứng">
              <i id="dcProgFill" style="width:0%"></i>
              <span id="vqMarkersSlot">${markersHTML}</span>
            </div>
          </div>
          <small id="vqScrubTip" class="muted" style="display:block;margin-top:6px">🎧 <b>Chế độ kiểm tra thật:</b> Bấm ▶ để nghe liền mạch cả đoạn (${L.lines.length} câu). Nộp bài xong sẽ mở khóa mốc đáp án & lời thoại chi tiết.</small>
        </div>
        <div id="dcQuizSlot">${quizSlotHTML}</div>
      </div>
    </div>`);
    if (hasYT) mountYTPlayer(L.video.id);
  }

  /* =========================================================
     3. TRÌNH TỰ NHẬP BÀI NGHE (MP3+SRT · YouTube · Bilibili)
     ========================================================= */
  function viewDictationImport() {
    stopPlayback(); stopDcSR();
    DC = null; VIEW = 'dictation-import';
    const folders = dcFolders();
    const preSub = SUBTOPICS.some(x => x.id === IMP_PRE.sub && x.id !== 'all') ? IMP_PRE.sub : 'daily';
    render(`<div class="dc-wrap">
      <header class="dc-top">
        <a class="btn small ghost" href="#/practice">← Phòng Luyện Nghe</a>
        <div class="dc-top-meta"><b>＋ Tự nhập bài nghe / Video</b></div>
      </header>
      <div class="card dc-imp-card">
        <h2>Thêm bài nghe Audio (MP3/SRT) hoặc Video (Bilibili · Douyin · YouTube)</h2>
        <p class="muted">Mọi file MP3 tải lên được lưu bền trong <b>IndexedDB của trình duyệt</b> (không mất khi F5, hoàn toàn riêng tư).</p>
        <form id="dcImportForm" class="dc-imp-form">
          <label>Tên bài nghe
            <input class="tool-input" name="title" required placeholder="Vd: Vlog Bilibili / Clip Douyin — Một ngày ở Thượng Hải">
          </label>
          <div class="dc-imp-row">
            <label>Chủ đề (để lọc ở tab Audio / Video)
              <select class="tool-input" name="subtopic">
                <option value="daily" ${preSub === 'daily' ? 'selected' : ''}>💬 Hằng ngày</option>
                <option value="work" ${preSub === 'work' ? 'selected' : ''}>💼 Công sở</option>
                <option value="vlog" ${preSub === 'vlog' ? 'selected' : ''}>🎬 Vlog</option>
                <option value="gaming" ${preSub === 'gaming' ? 'selected' : ''}>🎮 Gaming</option>
              </select>
            </label>
            <label>Lưu vào thư mục của tôi
              <select class="tool-input" name="folderId">
                <option value="">Chưa phân loại</option>
                ${folders.map(f => `<option value="${esc(f.id)}" ${IMP_PRE.folderId === f.id ? 'selected' : ''}>📁 ${esc(f.name)}</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="dc-imp-row">
            <label>Cấp độ
              <select class="tool-input" name="lv">
                <option value="HSK 1">HSK 1</option>
                <option value="HSK 2" selected>HSK 2</option>
                <option value="HSK 3">HSK 3</option>
                <option value="HSK 4">HSK 4</option>
                <option value="HSK 5">HSK 5</option>
                <option value="HSK 6">HSK 6</option>
                <option value="HSK 7–9">HSK 7–9</option>
                <option value="Tự nhập">Khác</option>
              </select>
            </label>
            <label>Link video Bilibili / Douyin / YouTube / MP4 (tùy chọn — sẽ hiện ở tab ▶️ Video)
              <input class="tool-input" name="videoUrl" placeholder="https://www.bilibili.com/video/BV... · douyin.com/video/... · youtu.be/...">
            </label>
          </div>
          <div class="dc-imp-row">
            <label>File Audio từ máy (.mp3, .m4a, .wav — tùy chọn)
              <input type="file" accept="audio/*" id="dcAudioFile" class="tool-input">
            </label>
            <label>File Phụ đề (.srt, .vtt — tùy chọn)
              <input type="file" accept=".srt,.vtt,.txt" id="dcSubFile" class="tool-input">
            </label>
          </div>
          <label>Hoặc dán trực tiếp nội dung phụ đề (.srt) / các câu tiếng Trung (mỗi dòng 1 câu)
            <textarea class="tool-input" name="subText" id="dcSubText" rows="6" placeholder="1&#10;00:00:01,000 --> 00:00:03,500&#10;大家好，欢迎来到我的频道！&#10;&#10;Hoặc dán trực tiếp từng câu tiếng Trung mỗi dòng..."></textarea>
          </label>
          <div class="row" style="justify-content:flex-end;gap:10px">
            <a class="btn ghost" href="#/practice">Hủy</a>
            <button type="submit" class="btn">Tạo & Bắt đầu nghe chép →</button>
          </div>
        </form>
      </div>
    </div>`);
    const subFile = $('#dcSubFile');
    if (subFile) {
      subFile.addEventListener('change', () => {
        const f = subFile.files && subFile.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { const ta = $('#dcSubText'); if (ta) ta.value = String(rd.result || ''); };
        rd.readAsText(f, 'utf-8');
      });
    }
  }

  /* ---------- Sự kiện toàn cục cho Phòng Nghe Chép ---------- */
  const origRedraw = window.HF_PLAY_REDRAW;
  window.HF_PLAY_REDRAW = prevVal => {
    if (VIEW === 'dictation-play' && DC) {
      if (typeof prevVal === 'string') DC.typed = prevVal;
      drawDictationPlay(false);
      return;
    }
    if (typeof origRedraw === 'function') origRedraw(prevVal);
  };

  document.addEventListener('click', e => {
    // Xử lý sự kiện cho Kiểm tra Nghe hiểu Video (#/practice/video-quiz/:id)
    const vqEl = e.target.closest('[data-vq]');
    if (vqEl && VQ) {
      const a = vqEl.dataset.vq;
      if (a === 'pick' && !VQ.submitted) { VQ.picks[+vqEl.dataset.qi] = +vqEl.dataset.oi; drawVideoQuiz(false); return; }
      if (a === 'toggle-sub') { VQ.showSub = !VQ.showSub; drawVideoQuiz(false); return; }
      if (a === 'retry') { VQ.picks = {}; VQ.submitted = false; drawVideoQuiz(false); return; }
      if (a === 'submit') {
        VQ.submitted = true;
        const qs = VQ.lesson.qs || [];
        const right = qs.filter((q, idx) => VQ.picks[idx] === q.ans).length;
        const sc = Math.round(right / Math.max(1, qs.length) * 100);
        const map = dcProgress();
        const prev = map[VQ.lesson.id] || { done: 0, score: 0 };
        map[VQ.lesson.id] = { done: VQ.lesson.lines.length, score: Math.max(prev.score || 0, sc) };
        study(Math.max(5, right * 4));
        if (window.HF_TRACK) window.HF_TRACK('dictation_complete', { id: VQ.lesson.id, mode: 'exam_quiz', score: sc });
        save();
        drawVideoQuiz(false);
        return;
      }
      if (a === 'seek') {
        const s = +vqEl.dataset.s || 0, en = +vqEl.dataset.e || null;
        if (!ytSeekAndPlay(s, en, dcCfg().rate)) {
          const idx = Math.max(0, VQ.lesson.lines.findIndex(l => l.start === s || (l.start <= s && (l.end || s + 8) > s)));
          playVQFrom(idx, true);
        }
        return;
      }
      if (a === 'play-toggle') {
        if (playState.playing) stopPlayback();
        else if (VQ.lesson.video && VQ.lesson.video.kind === 'yt') {
          if (!ytSeekAndPlay(ytPlayer && ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : 0, null, dcCfg().rate)) {
            toast('Đang tải trình phát YouTube…');
          }
        } else {
          playVQFrom(0, false);
        }
        return;
      }
      if (a === 'scrub') {
        const rect = vqEl.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
        const dur = (ytPlayer && ytReady && ytPlayer.getDuration && ytPlayer.getDuration()) || (VQ.lesson.video && VQ.lesson.video.dur) || VQ.lesson.dur || 60;
        const sec = ratio * dur;
        updateAudioBarUI(sec, dur, true);
        if (VQ.lesson.video && VQ.lesson.video.kind === 'yt') {
          ytSeekAndPlay(sec, null, dcCfg().rate);
        } else {
          const idx = Math.max(0, VQ.lesson.lines.findIndex(l => sec >= (l.start || 0) && sec < (l.end || 9999)));
          playVQFrom(idx, false);
        }
        return;
      }
    }

    const tabEl = e.target.closest('[data-hub-tab]');
    if (tabEl) {
      HUB_TAB = tabEl.dataset.hubTab || 'exam';
      HUB_SUB = 'all';
      if (HUB_TAB === 'youtube') HUB_LV = 'all';
      viewDictationHub();
      return;
    }
    const lvEl = e.target.closest('[data-hub-lv]');
    if (lvEl) {
      HUB_LV = lvEl.dataset.hubLv || 'all';
      viewDictationHub();
      return;
    }
    const subEl = e.target.closest('[data-hub-sub]');
    if (subEl) {
      HUB_SUB = subEl.dataset.hubSub || 'all';
      viewDictationHub();
      return;
    }

    const el = e.target.closest('[data-dc]');
    if (!el) return;
    const act = el.dataset.dc;
    if (act === 'open-import') {
      IMP_PRE = {
        tab: el.dataset.impTab || 'custom',
        sub: el.dataset.impSub || 'daily',
        folderId: el.dataset.impFolder || '',
      };
      location.hash = '#/practice/import';
      return;
    }
    if (act === 'new-folder') {
      const name = prompt('Nhập tên thư mục mới (vd: Phim Cổ trang, Họp công ty, Stream Gaming):');
      if (!name || !name.trim()) return;
      const fid = 'f-' + Date.now().toString(36);
      S.dcFolders = [...dcFolders(), { id: fid, name: name.trim().slice(0, 32) }];
      HUB_TAB = 'custom';
      HUB_SUB = fid;
      save();
      toast(`Đã tạo thư mục "${name.trim()}"`);
      viewDictationHub();
      return;
    }
    if (act === 'del-folder') {
      const fid = el.dataset.fid;
      const f = dcFolders().find(x => x.id === fid);
      if (!f || !confirm(`Xóa thư mục "${f.name}"? Các bài bên trong vẫn được giữ lại ở mục Chưa phân loại.`)) return;
      S.dcFolders = dcFolders().filter(x => x.id !== fid);
      S.customDictations = customList().map(x => x.folderId === fid ? { ...x, folderId: '' } : x);
      if (HUB_SUB === fid) HUB_SUB = 'all';
      save();
      toast('Đã xóa thư mục');
      viewDictationHub();
      return;
    }
    if (act === 'del-custom') {
      const id = el.dataset.id;
      S.customDictations = customList().filter(x => x.id !== id);
      if (LOCAL_BLOBS[id]) { try { URL.revokeObjectURL(LOCAL_BLOBS[id]); } catch (e) {} delete LOCAL_BLOBS[id]; }
      idbDeleteAudio(id);
      save(); toast('Đã xóa bài tự nhập');
      if (VIEW === 'dictation-topic' && CUR_TOPIC) viewDictationTopic(CUR_TOPIC);
      else viewDictationHub();
      return;
    }
    if (!DC) return;
    if (act === 'switch-part') {
      switchPartInBigPanel(el.dataset.id);
      return;
    }
    if (act === 'tab') {
      stopPlayback(); stopDcRec(true);
      const nextTab = el.dataset.t;
      const hasVid = !!(DC.lesson && DC.lesson.video && (DC.lesson.video.embed || DC.lesson.video.url || (DC.lesson.video.kind === 'yt' && DC.lesson.video.id)));
      if (!hasVid) destroyYTPlayer();
      DC.tab = nextTab;
      drawDictationPlay(false);
      return;
    }
    if (act === 'go-quiz') {
      stopPlayback();
      DC.finished = false;
      DC.tab = 'quiz';
      drawDictationPlay(false);
      return;
    }
    if (act === 'quiz-pick' && !DC.quizSubmitted) {
      DC.quizPicks[+el.dataset.qi] = +el.dataset.oi;
      drawDictationPlay(false);
      return;
    }
    if (act === 'quiz-retry') {
      DC.quizPicks = {};
      DC.quizSubmitted = false;
      drawDictationPlay(false);
      return;
    }
    if (act === 'quiz-submit') {
      DC.quizSubmitted = true;
      const qs = DC.lesson.qs || [];
      const right = qs.filter((q, idx) => DC.quizPicks[idx] === q.ans).length;
      const sc = Math.round(right / Math.max(1, qs.length) * 100);
      const map = dcProgress();
      const prev = map[DC.lesson.id] || { done: 0, idx: 0 };
      prev.quizScore = Math.max(prev.quizScore || 0, sc);
      map[DC.lesson.id] = prev;
      study(Math.max(5, right * 4));
      if (window.HF_TRACK) window.HF_TRACK('dictation_complete', { id: DC.lesson.id, mode: 'post_quiz', score: sc });
      save();
      toast(`Kết quả câu hỏi hiểu bài: ${right}/${qs.length} (${sc}%)`);
      drawDictationPlay(false);
      return;
    }
    if (act === 'quiz-seek' || act === 'quiz-play-part') {
      const s = +el.dataset.s || 0, en = +el.dataset.e || null;
      if (DC.lesson.video && DC.lesson.video.kind === 'yt') {
        if (!ytSeekAndPlay(s, en, 1.0)) {
          pendingYTPlay = { start: s, end: en, rate: 1.0, onEnd: null };
          toast('Đang tua video tới đoạn đã chọn…');
        }
      } else {
        const idx = Math.max(0, DC.lines.findIndex(l => typeof l.start === 'number' && l.end > s));
        playLineAudio(DC.lesson, DC.lines[idx] || DC.lines[0], dcCfg().rate);
      }
      return;
    }
    if (act === 'prev') { moveSentence(-1); return; }
    if (act === 'next') { moveSentence(1); return; }
    if (act === 'jump') { stopDcRec(true); DC.i = +el.dataset.i; drawDictationPlay(true); return; }
    if (act === 'play-toggle') {
      if (playState.playing) stopPlayback();
      else playLineAudio(DC.lesson, DC.lines[DC.i], dcCfg().rate);
      return;
    }
    if (act === 'scrub') {
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      playLineAudio(DC.lesson, DC.lines[DC.i], dcCfg().rate, null, ratio);
      return;
    }
    if (act === 'replay') { playLineAudio(DC.lesson, DC.lines[DC.i], dcCfg().rate); return; }
    if (act === 'slow') { playLineAudio(DC.lesson, DC.lines[DC.i], 0.55); return; }
    if (act === 'toggle-cfg') { DC.showSettings = !DC.showSettings; drawDictationPlay(false); return; }
    if (act === 'set-easy') {
      dcCfg().easyMode = el.dataset.v === '1';
      DC.typed = ''; DC.checked = null;
      save(); drawDictationPlay(false); return;
    }
    if (act === 'restart') {
      stopDcRec(true);
      DC.i = 0; DC.finished = false; DC.done = false; DC.skipped = false; DC.typed = ''; DC.checked = null; DC.missedWords = []; DC.directOk = 0; DC.firstTryOk = 0; DC.lineMeta = {}; DC.savedWords = []; DC.logged = false;
      drawDictationPlay(true); return;
    }
    if (act === 'save-one-srs') {
      const hz = el.dataset.hz;
      if (!hz) return;
      if (typeof remember === 'function') remember(hz, 'again');
      if (window.JOURNEY_APP && JOURNEY_APP.learned) JOURNEY_APP.learned(hz);
      if (window.HF_PROGRESS_METRICS) window.HF_PROGRESS_METRICS.tagVideoWord(hz, DC.lesson.id);
      if (typeof ensureWord === 'function') ensureWord(hz);
      if (DC.savedWords && !DC.savedWords.includes(hz)) DC.savedWords.push(hz);
      if (typeof updateBadge === 'function') updateBadge();
      save();
      el.disabled = true;
      el.classList.add('saved');
      el.textContent = '✓';
      toast(`Đã lưu “${hz}” vào Kho Ôn tập SRS!`);
      return;
    }
    if (act === 'push-srs') {
      const list = [...new Set(DC.missedWords)].filter(Boolean);
      let added = 0;
      list.forEach(hz => {
        if (typeof remember === 'function') { remember(hz, 'again'); added++; }
        if (window.JOURNEY_APP && JOURNEY_APP.learned) JOURNEY_APP.learned(hz);
        if (window.HF_PROGRESS_METRICS) window.HF_PROGRESS_METRICS.tagVideoWord(hz, DC.lesson.id);
        if (typeof ensureWord === 'function') ensureWord(hz);
        if (DC.savedWords && !DC.savedWords.includes(hz)) DC.savedWords.push(hz);
      });
      if (typeof updateBadge === 'function') updateBadge();
      save();
      toast(`Đã đưa ${added} từ vào Kho Ôn tập SRS!`);
      el.disabled = true;
      el.textContent = `✓ Đã lưu ${added} từ vào Ôn tập SRS`;
      return;
    }
    if (act === 'skip') {
      const meta = lineMetaOf(DC.i);
      meta.hinted = true; meta.scored = true;
      DC.done = true; DC.skipped = true; DC.typed = DC.lines[DC.i].zh;
      const kw = pickClozeTarget(DC.lines[DC.i]);
      if (kw && kw.hz) DC.missedWords.push(kw.hz);
      playLineAudio(DC.lesson, DC.lines[DC.i], dcCfg().rate);
      drawDictationPlay(false); return;
    }
    if (act === 'rec-shadow') { startDcRec(); return; }
    if (act === 'play-clip') { stopPlayback(); playDcClip(); return; }
    if (act === 'cmp-clip') {
      stopPlayback();
      playLineAudio(DC.lesson, DC.lines[DC.i], dcCfg().rate, () => setTimeout(() => playDcClip(), 260));
      return;
    }
    if (act === 'mic-in') { startDcMic('in'); return; }
    if (act === 'shadow') { startDcMic('shadow'); return; }
    if (act === 'layer') { const l = el.dataset.l; DC.trLayers[l] = !DC.trLayers[l]; drawDictationPlay(false); return; }
    if (act === 'toggle-loop') { DC.trLoop = !!el.checked; return; }
    if (act === 'play-all') {
      const playSeq = idx => {
        if (!DC || VIEW !== 'dictation-play' || DC.tab !== 'full' || idx >= DC.lines.length) return;
        DC.i = idx;
        drawDictationPlay(false);
        playLineAudio(DC.lesson, DC.lines[idx], dcCfg().rate, () => {
          if (DC && DC.trLoop) playSeq(idx);
          else playSeq(idx + 1);
        });
      };
      playSeq(DC.i);
      return;
    }
    if (act === 'podcast') {
      toast('🎧 Chế độ Podcast: Chậm 0.78× → nghỉ 1.2s → Tự nhiên 1.0×');
      const runPod = idx => {
        if (!DC || VIEW !== 'dictation-play' || DC.tab !== 'full' || idx >= DC.lines.length) return;
        DC.i = idx;
        drawDictationPlay(false);
        const rowEl = document.querySelector(`[data-dc-row="${idx}"]`);
        if (rowEl) rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        playLineAudio(DC.lesson, DC.lines[idx], 0.78, () => {
          if (!DC || VIEW !== 'dictation-play' || DC.tab !== 'full') return;
          replayTimer = setTimeout(() => {
            if (!DC || VIEW !== 'dictation-play' || DC.tab !== 'full') return;
            playLineAudio(DC.lesson, DC.lines[idx], 1.0, () => {
              if (!DC || VIEW !== 'dictation-play' || DC.tab !== 'full') return;
              replayTimer = setTimeout(() => runPod(DC.trLoop ? idx : idx + 1), 900);
            });
          }, 1200);
        });
      };
      runPod(DC.i);
      return;
    }
  });

  document.addEventListener('change', e => {
    const mvEl = e.target.closest('[data-dc-move]');
    if (mvEl) {
      const id = mvEl.dataset.dcMove, fid = mvEl.value || '';
      S.customDictations = customList().map(x => x.id === id ? { ...x, folderId: fid } : x);
      save();
      toast('Đã chuyển thư mục');
      if (VIEW === 'dictation-hub') viewDictationHub();
      return;
    }
    const cfgEl = e.target.closest('[data-dc-cfg]');
    if (!cfgEl) return;
    const k = cfgEl.dataset.dcCfg;
    const cfg = dcCfg();
    cfg[k] = cfgEl.type === 'checkbox' ? cfgEl.checked : (isNaN(+cfgEl.value) ? cfgEl.value : +cfgEl.value);
    if (DC && (k === 'showFull' || k === 'hintPyFirst' || k === 'showHintNow') && cfg[k]) {
      lineMetaOf(DC.i).hinted = true;
    }
    save();
    if (DC) drawDictationPlay(false);
  });

  document.addEventListener('input', e => {
    if (e.target && e.target.id === 'dcIn' && DC) {
      DC.typed = e.target.value;
      if (DC.checked && !DC.done) { DC.checked = null; }
    }
  });

  document.addEventListener('submit', e => {
    if (e.target.matches('[data-dc-form="check"]')) {
      e.preventDefault();
      submitDictation();
      return;
    }
    if (e.target.id === 'dcImportForm') {
      e.preventDefault();
      const fd = new FormData(e.target);
      const title = String(fd.get('title') || '').trim();
      const lv = String(fd.get('lv') || 'Tự nhập');
      const subtopic = String(fd.get('subtopic') || 'daily');
      const folderId = String(fd.get('folderId') || '');
      const videoUrl = String(fd.get('videoUrl') || '').trim();
      const subText = String(fd.get('subText') || '').trim();
      const lines = parseSubtitleText(subText);
      if (!lines.length) { toast('Hãy dán phụ đề (.srt) hoặc ít nhất 1 câu tiếng Trung'); return; }
      const id = 'custom-' + Date.now().toString(36);
      const audioInput = $('#dcAudioFile');
      const audioFile = audioInput && audioInput.files && audioInput.files[0];
      const hasAudio = !!audioFile;
      if (hasAudio) {
        LOCAL_BLOBS[id] = URL.createObjectURL(audioFile);
        idbSaveAudio(id, audioFile);
      }
      const video = parseVideoEmbed(videoUrl);
      const item = {
        id, lv, cat: 'custom', subtopic, folderId, hasLocalAudio: hasAudio,
        src: hasAudio ? 'MP3 cục bộ (Đã lưu)' : video ? (video.kind === 'bili' ? 'Bilibili' : video.kind === 'douyin' ? 'Douyin' : video.kind === 'mp4' ? 'Video MP4' : video.kind === 'yt' ? 'YouTube' : 'Video') : 'Tự nhập',
        title, zhTitle: lines[0].zh.slice(0, 24),
        summary: `${lines.length} câu tự nhập${hasAudio ? ' · Audio thật (IndexedDB)' : video ? ' · Video nhúng' : ''}`,
        mins: Math.max(1, Math.ceil(lines.length / 4)),
        video, lines,
      };
      S.customDictations = [item, ...customList()].slice(0, 40);
      HUB_TAB = video ? 'youtube' : 'custom';
      HUB_SUB = video ? subtopic : (folderId || 'all');
      save();
      toast('Đã tạo bài nghe chép!');
      location.hash = `#/practice/listen/${id}`;
    }
  });

  document.addEventListener('keydown', e => {
    if (VIEW !== 'dictation-play' || !DC || ($('#modal') && !$('#modal').hidden)) return;
    const cfg = dcCfg();
    if (e.key === cfg.replayKey && !e.repeat) {
      playLineAudio(DC.lesson, DC.lines[DC.i], cfg.rate);
      return;
    }
    if (DC.tab === 'dict' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (DC.done) moveSentence(1);
      else submitDictation();
    }
  });

  window.addEventListener('hashchange', () => { stopPlayback(); stopDcSR(); stopDcRec(true); destroyYTPlayer(); });

  routes.unshift(
    [/^practice$/, viewDictationHub],
    [/^practice\/video(?:\/(hsk[1-5]|all))?$/, m => { HUB_TAB = 'youtube'; HUB_SUB = 'all'; HUB_LV = m[1] || 'all'; return viewDictationHub(); }],
    [/^practice\/topic\/([\w-]+)$/, m => viewDictationTopic(m[1])],
    [/^practice\/listen\/([\w-]+)$/, m => viewDictationPlay(m[1], 'dict')],
    [/^practice\/listen-quiz\/([\w-]+)$/, m => viewDictationPlay(m[1], 'quiz')],
    [/^practice\/video-quiz\/([\w-]+)$/, m => viewVideoQuiz(m[1])],
    [/^practice\/import$/, viewDictationImport],
  );
})();
