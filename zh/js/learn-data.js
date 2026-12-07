/* =========================================================
   HánFlash – nội dung cho lộ trình mới (thực hành trước, lý thuyết sau)
   Pinyin → Nền tảng → HSK 1–3 → nhánh Công việc/BCT hoặc HSK 4–9
   ========================================================= */

/* ---------- Bảng chữ cái pinyin ---------- */
const PY_INITIALS = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's'];
const PY_FINAL_GROUPS = [
  ['Vận mẫu đơn', ['a', 'o', 'e', 'i', 'u', 'ü']],
  ['Vận mẫu kép', ['ai', 'ei', 'ao', 'ou', 'er']],
  ['Vận mẫu mũi', ['an', 'en', 'ang', 'eng', 'ong']],
  ['Bắt đầu bằng i', ['ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong']],
  ['Bắt đầu bằng u', ['ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng']],
  ['Bắt đầu bằng ü', ['üe', 'üan', 'ün']],
];
/* Cách đọc gần đúng cho người Việt */
const FINAL_TIPS = {
  a: 'như “a”', o: 'như “ô-ua” ngắn', e: 'như “ưa” (ơ hơi ngả ư)', i: 'như “i”; sau z c s zh ch sh r đọc như “ư”', u: 'như “u”', 'ü': 'tròn môi như “u” nhưng đọc “i” (uy)',
  ai: 'như “ai”', ei: 'như “ây”', ao: 'như “ao”', ou: 'như “âu”', er: 'như “ơ” rồi cong lưỡi',
  an: 'như “an”', en: 'như “ân”', ang: 'như “ang”', eng: 'như “âng”', ong: 'như “ung”',
  ia: 'như “ia” (gia)', ie: 'như “iê”', iao: 'như “eo” kéo dài (i-ao)', iu: 'như “iêu” (i-ou)', ian: 'như “iên”', in: 'như “in”', iang: 'như “i-ang”', ing: 'như “inh”', iong: 'như “i-ung”',
  ua: 'như “oa”', uo: 'như “uô”', uai: 'như “oai”', ui: 'như “uây”', uan: 'như “oan”', un: 'như “uân”', uang: 'như “oang”', ueng: 'như “uâng”',
  'üe': 'như “uê” tròn môi', 'üan': 'như “uy-en”', 'ün': 'như “uyn”',
};
const INITIAL_TIPS = {
  b: '“p” không bật hơi', p: '“p” bật hơi mạnh', m: '“m”', f: '“ph”', d: '“t” không bật hơi', t: '“th” bật hơi', n: '“n”', l: '“l”',
  g: '“c/k” không bật hơi', k: '“kh” bật hơi', h: 'giữa “h” và “kh”', j: '“ch” mặt lưỡi', q: '“ch” bật hơi', x: '“x” mặt lưỡi',
  zh: '“tr” uốn lưỡi', ch: '“tr” uốn lưỡi + bật hơi', sh: '“s” uốn lưỡi', r: '“r/gi” uốn lưỡi', z: '“ch” đầu lưỡi (dz)', c: '“ts” bật hơi', s: '“x” đầu lưỡi',
};
/* Ghép phụ âm + vận mẫu thành âm tiết viết đúng chính tả pinyin */
function pySpell(ini, fin) {
  if (!ini) {
    const zero = { i: 'yi', ia: 'ya', ie: 'ye', iao: 'yao', iu: 'you', ian: 'yan', in: 'yin', iang: 'yang', ing: 'ying', iong: 'yong',
      u: 'wu', ua: 'wa', uo: 'wo', uai: 'wai', ui: 'wei', uan: 'wan', un: 'wen', uang: 'wang', ueng: 'weng',
      'ü': 'yu', 'üe': 'yue', 'üan': 'yuan', 'ün': 'yun', ong: '' };
    return fin in zero ? zero[fin] : fin;
  }
  if (fin === 'ueng' || fin === 'er') return '';
  if (/^[jqx]$/.test(ini) && fin[0] === 'ü') return ini + fin.replace('ü', 'u');
  return ini + fin;
}

/* ---------- Cặp âm dễ nhầm (luyện tai + thu âm) ---------- */
const MINIMAL_SETS = [
  { id: 'zh-z', name: 'zh / z', tip: 'zh uốn đầu lưỡi lên vòm (gần “tr”), z để lưỡi thẳng chạm răng (như “ch” nhẹ).',
    pairs: [['知', 'zhī', '资', 'zī'], ['主', 'zhǔ', '祖', 'zǔ'], ['张', 'zhāng', '脏', 'zāng'], ['照', 'zhào', '造', 'zào'], ['摘', 'zhāi', '栽', 'zāi'], ['周', 'zhōu', '邹', 'zōu']] },
  { id: 'ch-c', name: 'ch / c', tip: 'Cả hai đều bật hơi. ch uốn lưỡi, c lưỡi thẳng như “ts”.',
    pairs: [['出', 'chū', '粗', 'cū'], ['炒', 'chǎo', '草', 'cǎo'], ['虫', 'chóng', '从', 'cóng'], ['春', 'chūn', '村', 'cūn'], ['插', 'chā', '擦', 'cā'], ['成', 'chéng', '层', 'céng']] },
  { id: 'sh-s', name: 'sh / s', tip: 'sh uốn lưỡi, s lưỡi thẳng như “x”.',
    pairs: [['是', 'shì', '四', 'sì'], ['山', 'shān', '三', 'sān'], ['书', 'shū', '苏', 'sū'], ['少', 'shǎo', '扫', 'sǎo'], ['收', 'shōu', '搜', 'sōu'], ['上', 'shàng', '丧', 'sàng']] },
  { id: 'jqx-zhchsh', name: 'j q x / zh ch sh', tip: 'j q x dùng mặt lưỡi, môi dẹt, luôn đi với i/ü. zh ch sh uốn lưỡi.',
    pairs: [['鸡', 'jī', '知', 'zhī'], ['七', 'qī', '吃', 'chī'], ['西', 'xī', '诗', 'shī'], ['几', 'jǐ', '纸', 'zhǐ'], ['起', 'qǐ', '齿', 'chǐ'], ['洗', 'xǐ', '使', 'shǐ']] },
  { id: 'n-l', name: 'n / l', tip: 'Người miền Bắc hay lẫn n và l. n: hơi ra mũi; l: hơi ra hai bên lưỡi, bịt mũi vẫn đọc được.',
    pairs: [['南', 'nán', '蓝', 'lán'], ['你', 'nǐ', '里', 'lǐ'], ['女', 'nǚ', '旅', 'lǚ'], ['年', 'nián', '连', 'lián'], ['牛', 'niú', '流', 'liú'], ['闹', 'nào', '涝', 'lào']] },
  { id: 'r-l', name: 'r / l', tip: 'r uốn lưỡi, rung nhẹ (gần “r/gi”); l chạm đầu lưỡi sau răng.',
    pairs: [['热', 'rè', '乐', 'lè'], ['肉', 'ròu', '漏', 'lòu'], ['如', 'rú', '卢', 'lú'], ['让', 'ràng', '浪', 'làng']] },
  { id: 'n-ng', name: '-n / -ng', tip: '-n kết thúc ở đầu lưỡi (an), -ng ở cuống lưỡi (ang). eng đọc như “âng”, ing như “inh”.',
    pairs: [['山', 'shān', '伤', 'shāng'], ['班', 'bān', '帮', 'bāng'], ['根', 'gēn', '耕', 'gēng'], ['真', 'zhēn', '争', 'zhēng'], ['心', 'xīn', '星', 'xīng'], ['金', 'jīn', '京', 'jīng']] },
  { id: 'u-ü', name: 'u / ü', tip: 'ü: giữ môi tròn như “u” rồi đọc “i”. Sau j q x y, chữ u thực chất là ü.',
    pairs: [['努', 'nǔ', '女', 'nǚ'], ['路', 'lù', '绿', 'lǜ'], ['炉', 'lú', '驴', 'lǘ'], ['鲁', 'lǔ', '旅', 'lǚ']] },
];

/* ---------- Chữ dễ nhầm ---------- */
const CONFUSABLES = [
  { chars: ['日', '目'], note: '日 (nhật, mặt trời) bẹt, 1 nét ngang giữa. 目 (mục, mắt) cao, 2 nét ngang giữa.' },
  { chars: ['土', '士'], note: '土 (thổ, đất): nét ngang DƯỚI dài hơn. 士 (sĩ): nét ngang TRÊN dài hơn.' },
  { chars: ['己', '已'], note: '己 (kỷ, bản thân): nét cuối hở hẳn. 已 (dĩ, đã): nét cuối khép một nửa.' },
  { chars: ['未', '末'], note: '未 (vị, chưa): ngang trên NGẮN. 末 (mạt, cuối): ngang trên DÀI.' },
  { chars: ['人', '入', '八'], note: '人 (nhân): nét trái cao hơn. 入 (nhập, vào): nét phải cao hơn. 八 (bát, tám): hai nét tách rời.' },
  { chars: ['大', '太', '犬'], note: '太 (thái, quá) có chấm ở DƯỚI. 犬 (khuyển, chó) có chấm ở TRÊN bên phải.' },
  { chars: ['王', '玉', '主'], note: '玉 (ngọc) có chấm bên phải dưới. 主 (chủ) có chấm trên đầu.' },
  { chars: ['天', '夫'], note: '天 (thiên): nét phẩy không nhô lên. 夫 (phu): nét phẩy xuyên lên khỏi ngang trên.' },
  { chars: ['午', '牛'], note: '午 (ngọ, trưa): nét sổ không nhô lên. 牛 (ngưu, trâu): nét sổ nhô lên như sừng trâu.' },
  { chars: ['贝', '见'], note: '贝 (bối) kết thúc bằng chấm. 见 (kiến, thấy) kết thúc bằng nét cong móc.' },
  { chars: ['买', '卖'], note: '买 mǎi (mua). 卖 mài (bán) có thêm 十 trên đầu — bán thì “thêm” tiền vào túi.' },
  { chars: ['问', '间', '闻'], note: 'Đều có bộ 门 (cửa). 问 (hỏi) có 口 miệng; 间 (gian, giữa) có 日; 闻 (văn, nghe) có 耳 tai.' },
  { chars: ['休', '体'], note: '休 (hưu, nghỉ) = người 亻 dựa cây 木. 体 (thể, cơ thể) = 亻 + 本 (thêm nét ngang dưới).' },
  { chars: ['很', '狠'], note: '很 (rất) bộ 彳 bước chân. 狠 (độc ác) bộ 犭 thú.' },
  { chars: ['千', '干', '于'], note: '千 (nghìn) nét đầu là phẩy. 干 (làm) hai ngang + sổ thẳng. 于 (ở) nét sổ có móc.' },
  { chars: ['免', '兔'], note: '兔 (thỏ) có thêm một chấm — cái đuôi thỏ.' },
  { chars: ['鸟', '乌'], note: '鸟 (điểu, chim) có chấm là con mắt. 乌 (ô, quạ đen) mất chấm — quạ đen quá không thấy mắt.' },
  { chars: ['今', '令'], note: '今 (kim, nay) dưới là nét gập. 令 (lệnh) dưới là bộ 卩.' },
  { chars: ['往', '住'], note: '往 (vãng, đi tới) bộ 彳 bước chân. 住 (trú, ở) bộ 亻 người.' },
  { chars: ['候', '侯'], note: '候 (hậu, chờ) có nét sổ nhỏ ở giữa. 侯 (hầu) không có.' },
  { chars: ['刀', '力'], note: '力 (lực) nét phẩy xuyên qua nét gập. 刀 (đao) thì không.' },
  { chars: ['折', '拆'], note: '拆 chāi (tháo dỡ) có thêm chấm. 折 zhé (gập, giảm giá: 打折).' },
  { chars: ['请', '清', '晴', '睛', '情'], note: 'Cùng phần gợi âm 青 (qīng): 讠 lời nói → 请 mời; 氵 nước → 清 trong; 日 → 晴 trời nắng; 目 → 睛 tròng mắt; 忄 tim → 情 tình cảm.' },
  { chars: ['在', '再'], note: '在 zài (ở, đang). 再 zài (lại, nữa) — cùng âm, khác nghĩa.' },
  { chars: ['做', '作'], note: '做 zuò: làm việc cụ thể (做饭, 做作业). 作 zuò: trừu tượng, văn viết (工作, 作家).' },
  { chars: ['的', '得', '地'], note: 'Cùng đọc de: 的 trước danh từ (我的书), 地 trước động từ (慢慢地走), 得 sau động từ chỉ mức độ (说得好).' },
];

/* ---------- Nét cơ bản ---------- */
const BASIC_STROKES = [
  ['一', 'Ngang (横)', 'trái → phải'], ['丨', 'Sổ (竖)', 'trên → dưới'], ['丿', 'Phẩy (撇)', 'trên phải → dưới trái'],
  ['丶', 'Chấm (点)', 'nhấn xuống'], ['㇏', 'Mác (捺)', 'trên trái → dưới phải'], ['㇀', 'Hất (提)', 'dưới trái → trên phải'],
  ['𠃍', 'Ngang gập (横折)', 'ngang rồi gập xuống'], ['亅', 'Sổ móc (竖钩)', 'sổ rồi móc lên trái'],
];
const STROKE_RULES = [
  ['Ngang trước, sổ sau', '十'], ['Phẩy trước, mác sau', '人'], ['Trên trước, dưới sau', '三'], ['Trái trước, phải sau', '你'],
  ['Ngoài trước, trong sau', '月'], ['Vào nhà rồi đóng cửa', '回'], ['Giữa trước, hai bên sau', '小'],
];
const FIRST_CHARS = '一二三十人口大小中上下日月水火山木手心女子王目耳土田力'.split('');

/* ---------- Tình huống giao tiếp công việc ---------- */
const WORK_SCENES = [
  { id: 'gioithieu', icon: '我', title: 'Tự giới thiệu ở công ty', lines: [
    ['大家好，我叫阿明，是新来的员工。', 'Dàjiā hǎo, wǒ jiào Ā Míng, shì xīn lái de yuángōng.', 'Chào mọi người, tôi là Minh, nhân viên mới.'],
    ['我是越南人，在销售部工作。', 'Wǒ shì Yuènán rén, zài xiāoshòubù gōngzuò.', 'Tôi là người Việt Nam, làm ở phòng kinh doanh.'],
    ['我的中文还不太好，请多多指教。', 'Wǒ de Zhōngwén hái bú tài hǎo, qǐng duōduō zhǐjiào.', 'Tiếng Trung của tôi chưa tốt lắm, mong mọi người chỉ bảo.'],
    ['很高兴和大家一起工作。', 'Hěn gāoxìng hé dàjiā yìqǐ gōngzuò.', 'Rất vui được làm việc cùng mọi người.'],
    ['这是我的名片。', 'Zhè shì wǒ de míngpiàn.', 'Đây là danh thiếp của tôi.'],
    ['以后请多关照。', 'Yǐhòu qǐng duō guānzhào.', 'Sau này mong mọi người giúp đỡ.'],
  ] },
  { id: 'baocao', icon: '报', title: 'Nhận việc & báo cáo', lines: [
    ['王经理，您找我有什么事？', 'Wáng jīnglǐ, nín zhǎo wǒ yǒu shénme shì?', 'Giám đốc Vương, anh tìm tôi có việc gì ạ?'],
    ['好的，我马上去办。', 'Hǎo de, wǒ mǎshàng qù bàn.', 'Vâng, tôi đi làm ngay.'],
    ['这个任务什么时候要完成？', 'Zhège rènwu shénme shíhou yào wánchéng?', 'Nhiệm vụ này khi nào phải xong?'],
    ['不好意思，我没听懂，您能再说一遍吗？', 'Bù hǎoyìsi, wǒ méi tīngdǒng, nín néng zài shuō yí biàn ma?', 'Xin lỗi, tôi chưa nghe hiểu, anh nói lại một lần được không?'],
    ['报告已经做好了，我发到您的邮箱了。', 'Bàogào yǐjīng zuò hǎo le, wǒ fā dào nín de yóuxiāng le.', 'Báo cáo làm xong rồi, tôi đã gửi vào email của anh.'],
    ['这件事我需要跟主管确认一下。', 'Zhè jiàn shì wǒ xūyào gēn zhǔguǎn quèrèn yíxià.', 'Việc này tôi cần xác nhận lại với quản lý.'],
  ] },
  { id: 'hop', icon: '会', title: 'Họp', lines: [
    ['会议几点开始？', 'Huìyì jǐ diǎn kāishǐ?', 'Cuộc họp mấy giờ bắt đầu?'],
    ['我们开始开会吧。', 'Wǒmen kāishǐ kāihuì ba.', 'Chúng ta bắt đầu họp nhé.'],
    ['我来汇报一下这个月的进度。', 'Wǒ lái huìbào yíxià zhège yuè de jìndù.', 'Tôi xin báo cáo tiến độ tháng này.'],
    ['我同意您的意见。', 'Wǒ tóngyì nín de yìjiàn.', 'Tôi đồng ý với ý kiến của anh.'],
    ['关于这个问题，我有一个建议。', 'Guānyú zhège wèntí, wǒ yǒu yí ge jiànyì.', 'Về vấn đề này, tôi có một đề xuất.'],
    ['今天的会就开到这儿。', 'Jīntiān de huì jiù kāi dào zhèr.', 'Cuộc họp hôm nay đến đây thôi.'],
  ] },
  { id: 'dienthoai', icon: '话', title: 'Gọi điện & WeChat', lines: [
    ['喂，您好，请问是李先生吗？', 'Wéi, nín hǎo, qǐngwèn shì Lǐ xiānsheng ma?', 'A lô, xin chào, cho hỏi có phải anh Lý không ạ?'],
    ['我是越南公司的阿明。', 'Wǒ shì Yuènán gōngsī de Ā Míng.', 'Tôi là Minh ở công ty Việt Nam.'],
    ['他现在不在，您要留言吗？', 'Tā xiànzài bú zài, nín yào liúyán ma?', 'Anh ấy hiện không có ở đây, anh có muốn để lại lời nhắn không?'],
    ['我们加个微信吧。', 'Wǒmen jiā ge Wēixìn ba.', 'Mình kết bạn WeChat nhé.'],
    ['收到，我稍后回复您。', 'Shōudào, wǒ shāohòu huífù nín.', 'Đã nhận, lát nữa tôi trả lời anh.'],
    ['信号不好，我等一下打给您。', 'Xìnhào bù hǎo, wǒ děng yíxià dǎ gěi nín.', 'Sóng yếu quá, lát nữa tôi gọi lại cho anh.'],
  ] },
  { id: 'baogia', icon: '价', title: 'Báo giá & đàm phán', lines: [
    ['请问这款产品的价格是多少？', 'Qǐngwèn zhè kuǎn chǎnpǐn de jiàgé shì duōshao?', 'Cho hỏi giá sản phẩm này là bao nhiêu?'],
    ['能给我们发一份报价单吗？', 'Néng gěi wǒmen fā yí fèn bàojiàdān ma?', 'Có thể gửi chúng tôi một bảng báo giá không?'],
    ['价格有点儿高，能不能便宜一点儿？', 'Jiàgé yǒudiǎnr gāo, néng bu néng piányi yìdiǎnr?', 'Giá hơi cao, có thể rẻ hơn một chút không?'],
    ['如果订单量大，可以打几折？', 'Rúguǒ dìngdān liàng dà, kěyǐ dǎ jǐ zhé?', 'Nếu đặt số lượng lớn thì được giảm bao nhiêu?'],
    ['这是我们最低的价格了。', 'Zhè shì wǒmen zuì dī de jiàgé le.', 'Đây là giá thấp nhất của chúng tôi rồi.'],
    ['我们考虑一下，明天给您答复。', 'Wǒmen kǎolǜ yíxià, míngtiān gěi nín dáfù.', 'Chúng tôi cân nhắc thêm, mai sẽ trả lời anh.'],
  ] },
  { id: 'donhang', icon: '货', title: 'Đơn hàng, giao hàng, thanh toán', lines: [
    ['我们想下一个订单。', 'Wǒmen xiǎng xià yí ge dìngdān.', 'Chúng tôi muốn đặt một đơn hàng.'],
    ['什么时候能交货？', 'Shénme shíhou néng jiāohuò?', 'Khi nào có thể giao hàng?'],
    ['请先付百分之三十的定金。', 'Qǐng xiān fù bǎi fēn zhī sānshí de dìngjīn.', 'Vui lòng đặt cọc trước 30%.'],
    ['货已经发出了，这是物流单号。', 'Huò yǐjīng fāchū le, zhè shì wùliú dānhào.', 'Hàng đã gửi đi, đây là mã vận đơn.'],
    ['请开一张发票给我们。', 'Qǐng kāi yì zhāng fāpiào gěi wǒmen.', 'Vui lòng xuất cho chúng tôi một hóa đơn.'],
    ['这批货有质量问题，我们要退货。', 'Zhè pī huò yǒu zhìliàng wèntí, wǒmen yào tuìhuò.', 'Lô hàng này có vấn đề chất lượng, chúng tôi muốn trả hàng.'],
  ] },
  { id: 'nhamay', icon: '厂', title: 'Nhà máy & sản xuất', lines: [
    ['这台机器坏了，需要维修。', 'Zhè tái jīqì huài le, xūyào wéixiū.', 'Cái máy này hỏng rồi, cần sửa.'],
    ['今天的产量是多少？', 'Jīntiān de chǎnliàng shì duōshao?', 'Sản lượng hôm nay là bao nhiêu?'],
    ['请按照标准流程操作。', 'Qǐng ànzhào biāozhǔn liúchéng cāozuò.', 'Hãy thao tác theo quy trình chuẩn.'],
    ['这批产品检查过了，都合格。', 'Zhè pī chǎnpǐn jiǎnchá guo le, dōu hégé.', 'Lô sản phẩm này đã kiểm tra, đều đạt.'],
    ['注意安全，要戴好手套。', 'Zhùyì ānquán, yào dài hǎo shǒutào.', 'Chú ý an toàn, phải đeo găng tay.'],
    ['材料不够了，要马上补货。', 'Cáiliào bú gòu le, yào mǎshàng bǔhuò.', 'Nguyên liệu không đủ, phải bổ sung ngay.'],
  ] },
  { id: 'nghiphep', icon: '假', title: 'Nghỉ phép, tăng ca, lương', lines: [
    ['经理，我明天想请一天假。', 'Jīnglǐ, wǒ míngtiān xiǎng qǐng yì tiān jià.', 'Sếp ơi, mai tôi muốn xin nghỉ một ngày.'],
    ['我身体不舒服，想请病假。', 'Wǒ shēntǐ bù shūfu, xiǎng qǐng bìngjià.', 'Tôi không khỏe, muốn xin nghỉ ốm.'],
    ['今天晚上要加班吗？', 'Jīntiān wǎnshang yào jiābān ma?', 'Tối nay có phải tăng ca không?'],
    ['加班费怎么算？', 'Jiābānfèi zěnme suàn?', 'Tiền tăng ca tính thế nào?'],
    ['工资每个月几号发？', 'Gōngzī měi ge yuè jǐ hào fā?', 'Lương phát vào ngày mấy hằng tháng?'],
    ['试用期是多长时间？', 'Shìyòngqī shì duō cháng shíjiān?', 'Thời gian thử việc là bao lâu?'],
  ] },
  { id: 'tiepkhach', icon: '宴', title: 'Tiếp khách & ăn uống', lines: [
    ['欢迎来我们公司参观。', 'Huānyíng lái wǒmen gōngsī cānguān.', 'Chào mừng đến tham quan công ty chúng tôi.'],
    ['一路辛苦了！', 'Yílù xīnkǔ le!', 'Anh đi đường vất vả rồi!'],
    ['今天我请客，大家别客气。', 'Jīntiān wǒ qǐngkè, dàjiā bié kèqi.', 'Hôm nay tôi mời, mọi người đừng khách sáo.'],
    ['我敬您一杯，祝我们合作愉快！', 'Wǒ jìng nín yì bēi, zhù wǒmen hézuò yúkuài!', 'Tôi kính anh một ly, chúc chúng ta hợp tác vui vẻ!'],
    ['干杯！', 'Gānbēi!', 'Cạn ly!'],
    ['我不太会喝酒，以茶代酒。', 'Wǒ bú tài huì hē jiǔ, yǐ chá dài jiǔ.', 'Tôi không biết uống rượu lắm, xin lấy trà thay rượu.'],
  ] },
  { id: 'phongvan', icon: '聘', title: 'Phỏng vấn xin việc', lines: [
    ['请简单介绍一下你自己。', 'Qǐng jiǎndān jièshào yíxià nǐ zìjǐ.', 'Hãy giới thiệu ngắn gọn về bản thân.'],
    ['我有三年的工作经验。', 'Wǒ yǒu sān nián de gōngzuò jīngyàn.', 'Tôi có ba năm kinh nghiệm làm việc.'],
    ['你为什么想来我们公司？', 'Nǐ wèishénme xiǎng lái wǒmen gōngsī?', 'Vì sao bạn muốn đến công ty chúng tôi?'],
    ['我会说越南语、中文和一点儿英语。', 'Wǒ huì shuō Yuènányǔ, Zhōngwén hé yìdiǎnr Yīngyǔ.', 'Tôi nói được tiếng Việt, tiếng Trung và một chút tiếng Anh.'],
    ['你期望的工资是多少？', 'Nǐ qīwàng de gōngzī shì duōshao?', 'Mức lương mong muốn của bạn là bao nhiêu?'],
    ['我什么时候可以开始上班？', 'Wǒ shénme shíhou kěyǐ kāishǐ shàngbān?', 'Khi nào tôi có thể bắt đầu đi làm?'],
  ] },
];

/* ---------- Lộ trình ----------
   Mỗi chặng gồm các bài; mỗi bài trỏ tới một bài thực hành. Bài được đánh dấu xong khi làm đạt. */
const STAGES_PATH = [
  { id: 'pinyin', icon: '拼', name: 'Chặng 1 · Pinyin & thanh điệu', time: '1–2 tuần',
    goal: 'Nghe ra 4 thanh, đọc đúng mọi âm tiết trên bảng chữ cái, phân biệt zh/ch/sh.',
    units: [
      { id: 'py-chart', title: 'Bảng chữ cái pinyin', kind: 'Xem & nghe', href: '#/alphabet' },
      { id: 'py-tone1', title: 'Nghe 4 thanh trên một âm tiết', kind: 'Bài tập', href: '#/practice/tone1' },
      { id: 'py-pairs', title: '20 cặp thanh điệu', kind: 'Bài tập', href: '#/practice/tonepair' },
      { id: 'py-zh', title: 'Phân biệt zh ch sh · z c s · j q x', kind: 'Bài tập', href: '#/practice/minimal/zh-z' },
      { id: 'py-nl', title: 'Người Việt hay nhầm: n/l, -n/-ng, u/ü', kind: 'Bài tập', href: '#/practice/minimal/n-l' },
      { id: 'py-shadow', title: 'Nghe – nhại – thu âm giọng mình', kind: 'Nói', href: '#/practice/shadow' },
      { id: 'py-dict', title: 'Nghe chép pinyin', kind: 'Kiểm tra', href: '#/practice/dictation' },
    ] },
  { id: 'base', icon: '基', name: 'Chặng 2 · Tiếng Trung nền tảng', time: '2–3 tuần',
    goal: 'Viết đúng nét, nhận ra bộ thủ, đọc được 100 chữ thường dùng nhất và nói câu đơn.',
    units: [
      { id: 'b-strokes', title: 'Nét cơ bản & quy tắc viết', kind: 'Vẽ nét', href: '#/practice/strokes' },
      { id: 'b-radicals', title: 'Bộ thủ: mảnh ghép nghĩa', kind: 'Bài tập', href: '#/practice/radical' },
      { id: 'b-chars1', title: '100 chữ nền tảng (bộ 1–5)', kind: 'Thẻ chữ', href: '#/chars' },
      { id: 'b-chars2', title: '100 chữ nền tảng (bộ 6–10)', kind: 'Thẻ chữ', href: '#/chars' },
      { id: 'b-confuse', title: 'Chữ dễ nhầm', kind: 'Bài tập', href: '#/practice/confuse' },
      { id: 'b-grammar', title: 'Câu cơ bản (ngữ pháp HSK 1)', kind: 'Ngữ pháp', href: '#/roadmap/grammar/1' },
    ] },
  { id: 'hsk13', icon: '级', name: 'Chặng 3 · HSK 1–3', time: '4–6 tháng',
    goal: '≈2.200 từ HSK 3.0 cấp 1–3, đủ giao tiếp đời sống và đọc tin nhắn ngắn.',
    units: [
      { id: 'h-1', title: 'Từ vựng HSK 1 (≈500 từ)', kind: 'Thẻ từ', href: '#/roadmap/hsk/1' },
      { id: 'h-g1', title: 'Ngữ pháp HSK 1', kind: 'Ngữ pháp', href: '#/roadmap/grammar/1' },
      { id: 'h-2', title: 'Từ vựng HSK 2 (≈750 từ)', kind: 'Thẻ từ', href: '#/roadmap/hsk/2' },
      { id: 'h-g2', title: 'Ngữ pháp HSK 2', kind: 'Ngữ pháp', href: '#/roadmap/grammar/2' },
      { id: 'h-3', title: 'Từ vựng HSK 3 (≈950 từ)', kind: 'Thẻ từ', href: '#/roadmap/hsk/3' },
      { id: 'h-g3', title: 'Ngữ pháp HSK 3', kind: 'Ngữ pháp', href: '#/roadmap/grammar/3' },
      { id: 'h-talk', title: 'Giao tiếp: nói theo câu mẫu', kind: 'Nói', href: '#/practice/speak' },
    ] },
  { id: 'work', icon: '工', name: 'Nhánh A · Tiếng Trung công việc → BCT', time: '3–6 tháng', branch: true,
    goal: 'Làm việc được với người Trung: giới thiệu, báo cáo, họp, báo giá, đơn hàng, nhà máy, tiếp khách. Sau đó luyện đề BCT.',
    units: [
      { id: 'w-vocab', title: 'Từ vựng công sở (6 nhóm)', kind: 'Thẻ từ', href: '#/work' },
      { id: 'w-scenes', title: '10 tình huống hội thoại', kind: 'Nói', href: '#/work/scenes' },
      { id: 'w-speak', title: 'Luyện nói câu công việc', kind: 'Nói', href: '#/practice/speak/work' },
      { id: 'w-bct', title: 'Luyện kiểu đề BCT (từ vựng & câu thương mại)', kind: 'Kiểm tra', href: '#/practice/bct' },
    ] },
  { id: 'hsk49', icon: '高', name: 'Nhánh B · HSK 4–9', time: '1–3 năm', branch: true,
    goal: 'Đọc báo, viết email, làm việc chuyên sâu. HSK 3.0 cấp 4–6 rồi 7–9.',
    units: [
      { id: 'h-4', title: 'Từ vựng HSK 4', kind: 'Thẻ từ', href: '#/roadmap/hsk/4' },
      { id: 'h-g4', title: 'Ngữ pháp HSK 4', kind: 'Ngữ pháp', href: '#/roadmap/grammar/4' },
      { id: 'h-5', title: 'Từ vựng HSK 5', kind: 'Thẻ từ', href: '#/roadmap/hsk/5' },
      { id: 'h-g5', title: 'Ngữ pháp HSK 5–6', kind: 'Ngữ pháp', href: '#/roadmap/grammar/5' },
      { id: 'h-6', title: 'Từ vựng HSK 6', kind: 'Thẻ từ', href: '#/roadmap/hsk/6' },
      { id: 'h-7', title: 'Từ vựng HSK 7–9', kind: 'Thẻ từ', href: '#/roadmap/hsk/7' },
    ] },
];

/* ---------- Danh mục bài tập mẫu ---------- */
const PRACTICES = [
  ['Phát âm', [
    ['tone1', '声', 'Nghe chọn thanh', 'Máy đọc 1 âm tiết, bạn chọn thanh 1–4.'],
    ['tonepair', '调', 'Cặp thanh điệu', '20 tổ hợp thanh trên từ 2 âm tiết thật.'],
    ['minimal/zh-z', '舌', 'Cặp âm dễ nhầm', 'zh/z, ch/c, sh/s, j/q/x, n/l, -n/-ng, u/ü.'],
    ['shadow', '录', 'Nghe – nhại – thu âm', 'Thu giọng mình, nghe lại so với giọng mẫu, máy chấm nếu hỗ trợ.'],
    ['dictation', '听', 'Nghe chép pinyin', 'Nghe từ, gõ pinyin kèm số thanh (ni3hao3).'],
  ]],
  ['Chữ Hán', [
    ['strokes', '笔', 'Vẽ nét chữ', 'Nét cơ bản, quy tắc viết, tô theo mẫu rồi tự viết.'],
    ['recall', '忆', 'Viết từ trí nhớ', 'Nhìn pinyin + nghĩa, tự viết chữ không có mẫu.'],
    ['radical', '部', 'Cấu tạo & bộ thủ', 'Chọn bộ nghĩa, phần gợi âm của chữ.'],
    ['confuse', '辨', 'Chữ dễ nhầm', '日/目, 土/士, 己/已… chọn đúng chữ.'],
  ]],
  ['Từ & câu', [
    ['vocab', '词', 'Trắc nghiệm từ vựng', 'Nghĩa, pinyin, Hán Việt, nghe chọn chữ.'],
    ['cloze', '填', 'Điền từ vào câu', 'Câu thật từ Tatoeba, chọn từ còn thiếu.'],
    ['order', '序', 'Sắp xếp câu', 'Xếp các từ thành câu đúng trật tự.'],
    ['make', '造', 'Đặt câu với từ mới', 'Tự viết câu, nghe máy đọc, so với câu mẫu.'],
    ['speak', '说', 'Nói theo câu mẫu', 'Đọc to câu, máy nghe và chấm (Chrome/Edge).'],
  ]],
  ['Công việc', [
    ['speak/work', '商', 'Hội thoại công việc', '60 câu công sở: nghe, nhại, dịch.'],
    ['bct', '贸', 'Kiểu đề BCT', 'Trắc nghiệm từ vựng và câu thương mại.'],
  ]],
];
