/* ===== NhậtFlash – dữ liệu & cấu hình tiếng Nhật ===== */

/* ---------- Kana & romaji (Hepburn) ---------- */
const KANA_ROWS = [
  ['あ', 'a', 'あいうえお', ['a', 'i', 'u', 'e', 'o']],
  ['か', 'k', 'かきくけこ', ['ka', 'ki', 'ku', 'ke', 'ko']],
  ['さ', 's', 'さしすせそ', ['sa', 'shi', 'su', 'se', 'so']],
  ['た', 't', 'たちつてと', ['ta', 'chi', 'tsu', 'te', 'to']],
  ['な', 'n', 'なにぬねの', ['na', 'ni', 'nu', 'ne', 'no']],
  ['は', 'h', 'はひふへほ', ['ha', 'hi', 'fu', 'he', 'ho']],
  ['ま', 'm', 'まみむめも', ['ma', 'mi', 'mu', 'me', 'mo']],
  ['や', 'y', 'や・ゆ・よ', ['ya', '', 'yu', '', 'yo']],
  ['ら', 'r', 'らりるれろ', ['ra', 'ri', 'ru', 're', 'ro']],
  ['わ', 'w', 'わ・・・を', ['wa', '', '', '', 'wo']],
  ['ん', 'n', 'ん・・・・', ['n', '', '', '', '']],
];
const DAKU_ROWS = [
  ['が', 'g', 'がぎぐげご', ['ga', 'gi', 'gu', 'ge', 'go']],
  ['ざ', 'z', 'ざじずぜぞ', ['za', 'ji', 'zu', 'ze', 'zo']],
  ['だ', 'd', 'だぢづでど', ['da', 'ji', 'zu', 'de', 'do']],
  ['ば', 'b', 'ばびぶべぼ', ['ba', 'bi', 'bu', 'be', 'bo']],
  ['ぱ', 'p', 'ぱぴぷぺぽ', ['pa', 'pi', 'pu', 'pe', 'po']],
];
const YOON = [
  ['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo'], ['しゃ', 'sha'], ['しゅ', 'shu'], ['しょ', 'sho'],
  ['ちゃ', 'cha'], ['ちゅ', 'chu'], ['ちょ', 'cho'], ['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo'],
  ['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo'], ['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo'],
  ['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo'], ['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo'],
  ['じゃ', 'ja'], ['じゅ', 'ju'], ['じょ', 'jo'], ['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo'],
  ['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo'],
];
const KANA_MAP = {};
[...KANA_ROWS, ...DAKU_ROWS].forEach(([, , chars, roms]) => [...chars].forEach((c, i) => { if (c !== '・' && roms[i]) KANA_MAP[c] = roms[i]; }));
YOON.forEach(([k, r]) => { KANA_MAP[k] = r; });
Object.assign(KANA_MAP, { 'を': 'o', 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o', 'ゔ': 'vu' });
const toHira = s => String(s).replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const toKata = s => String(s).replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
function romaji(text) {
  const s = toHira(text);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2), c = s[i];
    if (c === 'っ') {
      const nx = KANA_MAP[s.slice(i + 1, i + 3)] || KANA_MAP[s[i + 1]] || '';
      out += nx.startsWith('ch') ? 't' : (nx[0] || '');
      continue;
    }
    if (c === 'ー') { const v = out.match(/[aeiou](?=[^aeiou]*$)/); out += v ? v[0] : ''; continue; }
    if (c === 'ん') { const nx = KANA_MAP[s[i + 1]] || ''; out += /^[aeiouy]/.test(nx) ? "n'" : 'n'; continue; }
    if (KANA_MAP[two] && /[ゃゅょ]/.test(two[1] || '')) { out += KANA_MAP[two]; i++; continue; }
    out += KANA_MAP[c] !== undefined ? KANA_MAP[c] : c;
  }
  /* は trong lời chào cố định đọc là “wa” */
  return out.replace(/^(konnichi|konban)ha$/, '$1wa');
}

/* ---------- Từ vựng: chữ viết | cách đọc kana | âm Hán Việt (theo từng Kanji) | nghĩa | cấp (1=N5…5=N1) | chủ đề ---------- */
const JA_VOCAB_RAW = `
こんにちは|こんにちは||xin chào|1|chao
ありがとう|ありがとう||cảm ơn|1|chao
すみません|すみません||xin lỗi; xin phép|1|chao
さようなら|さようなら||tạm biệt|1|chao
名前|なまえ|danh tiền|tên|1|chao
友達|ともだち|hữu đạt|bạn bè|1|chao
先生|せんせい|tiên sinh|giáo viên, thầy cô|1|hoc
学生|がくせい|học sinh|học sinh, sinh viên|1|hoc
学校|がっこう|học hiệu|trường học|1|hoc
大学|だいがく|đại học|đại học|1|hoc
本|ほん|bản|sách|1|hoc
日本語|にほんご|nhật bản ngữ|tiếng Nhật|1|hoc
勉強|べんきょう|miễn cường|học tập|1|hoc
読む|よむ|độc|đọc|1|hoc
書く|かく|thư|viết|1|hoc
父|ちち|phụ|bố (của mình)|1|giadinh
母|はは|mẫu|mẹ (của mình)|1|giadinh
兄|あに|huynh|anh trai (của mình)|1|giadinh
姉|あね|tỉ|chị gái (của mình)|1|giadinh
弟|おとうと|đệ|em trai|1|giadinh
妹|いもうと|muội|em gái|1|giadinh
家族|かぞく|gia tộc|gia đình|1|giadinh
子供|こども|tử cung|trẻ con|1|giadinh
一|いち|nhất|một|1|so
二|に|nhị|hai|1|so
三|さん|tam|ba|1|so
十|じゅう|thập|mười|1|so
百|ひゃく|bách|trăm|1|so
今日|きょう|kim nhật|hôm nay|1|so
明日|あした|minh nhật|ngày mai|1|so
昨日|きのう|tạc nhật|hôm qua|1|so
今|いま|kim|bây giờ|1|so
時間|じかん|thời gian|thời gian|1|so
毎日|まいにち|mỗi nhật|mỗi ngày|1|so
週末|しゅうまつ|chu mạt|cuối tuần|1|so
食べる|たべる|thực|ăn|1|an
飲む|のむ|ẩm|uống|1|an
水|みず|thủy|nước|1|an
ご飯|ごはん|phạn|cơm; bữa ăn|1|an
お茶|おちゃ|trà|trà|1|an
魚|さかな|ngư|cá|1|an
肉|にく|nhục|thịt|1|an
野菜|やさい|dã thái|rau|1|an
美味しい|おいしい|mỹ vị|ngon|1|an
レストラン|レストラン||nhà hàng|1|an
買う|かう|mãi|mua|1|mua
お金|おかね|kim|tiền|1|mua
高い|たかい|cao|đắt; cao|1|mua
安い|やすい|an|rẻ|1|mua
店|みせ|điếm|cửa hàng|1|mua
服|ふく|phục|quần áo|1|mua
円|えん|viên|yên (tiền Nhật)|1|mua
行く|いく|hành|đi|1|di
来る|くる|lai|đến|1|di
帰る|かえる|quy|về|1|di
駅|えき|dịch|nhà ga|1|di
電車|でんしゃ|điện xa|tàu điện|1|di
車|くるま|xa|xe hơi|1|di
道|みち|đạo|con đường|1|di
日本|にほん|nhật bản|Nhật Bản|1|di
病院|びょういん|bệnh viện|bệnh viện|1|suckhoe
目|め|mục|mắt|1|suckhoe
手|て|thủ|tay|1|suckhoe
元気|げんき|nguyên khí|khỏe mạnh|1|suckhoe
天気|てんき|thiên khí|thời tiết|1|troi
雨|あめ|vũ|mưa|1|troi
暑い|あつい|thử|nóng (thời tiết)|1|troi
寒い|さむい|hàn|lạnh (thời tiết)|1|troi
山|やま|sơn|núi|1|troi
映画|えいが|ánh họa|phim|1|sothich
音楽|おんがく|âm nhạc|âm nhạc|1|sothich
好き|すき|hảo|thích|1|sothich
見る|みる|kiến|xem, nhìn|1|sothich
写真|しゃしん|tả chân|ảnh|1|sothich
部屋|へや|bộ ốc|căn phòng|1|nha
家|いえ|gia|nhà|1|nha
机|つくえ|cơ|cái bàn|1|nha
電話|でんわ|điện thoại|điện thoại|1|nha
仕事|しごと|sĩ sự|công việc|1|viec
会社|かいしゃ|hội xã|công ty|1|viec
医者|いしゃ|y giả|bác sĩ|1|viec
嬉しい|うれしい|hi|vui|1|camxuc
楽しい|たのしい|lạc|vui, thú vị|1|camxuc
意見|いけん|ý kiến|ý kiến|2|chao
紹介|しょうかい|thiệu giới|giới thiệu|2|chao
挨拶|あいさつ|ai tạt|chào hỏi|2|chao
両親|りょうしん|lưỡng thân|bố mẹ|2|giadinh
祖父|そふ|tổ phụ|ông|2|giadinh
結婚|けっこん|kết hôn|kết hôn|2|giadinh
試験|しけん|thí nghiệm|kỳ thi|2|hoc
宿題|しゅくだい|túc đề|bài tập về nhà|2|hoc
説明|せつめい|thuyết minh|giải thích|2|hoc
文化|ぶんか|văn hóa|văn hóa|2|hoc
歴史|れきし|lịch sử|lịch sử|2|hoc
経済|けいざい|kinh tế|kinh tế|2|viec
会議|かいぎ|hội nghị|cuộc họp|2|viec
社長|しゃちょう|xã trưởng|giám đốc|2|viec
給料|きゅうりょう|cấp liệu|tiền lương|2|viec
準備|じゅんび|chuẩn bị|chuẩn bị|2|viec
空港|くうこう|không cảng|sân bay|2|di
地図|ちず|địa đồ|bản đồ|2|di
旅行|りょこう|lữ hành|du lịch|2|di
交通|こうつう|giao thông|giao thông|2|di
運転|うんてん|vận chuyển|lái xe|2|di
料理|りょうり|liệu lý|món ăn; nấu ăn|2|an
味|あじ|vị|vị|2|an
果物|くだもの|quả vật|hoa quả|2|an
値段|ねだん|trị đoạn|giá cả|2|mua
品物|しなもの|phẩm vật|hàng hóa|2|mua
安全|あんぜん|an toàn|an toàn|2|suckhoe
熱|ねつ|nhiệt|sốt; nhiệt|2|suckhoe
薬|くすり|dược|thuốc|2|suckhoe
風邪|かぜ|phong tà|cảm cúm|2|suckhoe
季節|きせつ|quý tiết|mùa|2|troi
台風|たいふう|đài phong|bão|2|troi
景色|けしき|cảnh sắc|phong cảnh|2|troi
趣味|しゅみ|thú vị|sở thích|2|sothich
興味|きょうみ|hứng vị|hứng thú|2|sothich
引っ越し|ひっこし|dẫn việt|chuyển nhà|2|nha
台所|だいどころ|đài sở|nhà bếp|2|nha
心配|しんぱい|tâm phối|lo lắng|2|camxuc
残念|ざんねん|tàn niệm|đáng tiếc|2|camxuc
親切|しんせつ|thân thiết|tốt bụng|2|camxuc
経験|けいけん|kinh nghiệm|kinh nghiệm|3|viec
努力|どりょく|nỗ lực|nỗ lực|3|viec
責任|せきにん|trách nhiệm|trách nhiệm|3|viec
環境|かんきょう|hoàn cảnh|môi trường|3|troi
自然|しぜん|tự nhiên|thiên nhiên|3|troi
地震|じしん|địa chấn|động đất|3|troi
関係|かんけい|quan hệ|quan hệ|3|chao
約束|やくそく|ước thúc|lời hứa, cuộc hẹn|3|chao
相談|そうだん|tương đàm|bàn bạc, xin lời khuyên|3|chao
将来|しょうらい|tương lai|tương lai|3|so
最近|さいきん|tối cận|gần đây|3|so
健康|けんこう|kiện khang|sức khỏe|3|suckhoe
怪我|けが|quái ngã|vết thương|3|suckhoe
世界|せかい|thế giới|thế giới|3|di
国際|こくさい|quốc tế|quốc tế|3|di
留学|りゅうがく|lưu học|du học|3|hoc
成績|せいせき|thành tích|kết quả học tập|3|hoc
専門|せんもん|chuyên môn|chuyên ngành|3|hoc
家賃|やちん|gia nhẫm|tiền thuê nhà|3|nha
近所|きんじょ|cận sở|hàng xóm, quanh nhà|3|nha
割引|わりびき|cát dẫn|giảm giá|3|mua
貯金|ちょきん|trữ kim|tiền tiết kiệm|3|mua
材料|ざいりょう|tài liệu|nguyên liệu|3|an
栄養|えいよう|vinh dưỡng|dinh dưỡng|3|an
感動|かんどう|cảm động|cảm động|3|camxuc
緊張|きんちょう|khẩn trương|căng thẳng, hồi hộp|3|camxuc
自信|じしん|tự tín|tự tin|3|camxuc
試合|しあい|thí hợp|trận đấu|3|sothich
政治|せいじ|chính trị|chính trị|4|viec
競争|きょうそう|cạnh tranh|cạnh tranh|4|viec
契約|けいやく|khế ước|hợp đồng|4|viec
資源|しげん|tư nguyên|tài nguyên|4|troi
汚染|おせん|ô nhiễm|ô nhiễm|4|troi
気候|きこう|khí hậu|khí hậu|4|troi
伝統|でんとう|truyền thống|truyền thống|4|hoc
哲学|てつがく|triết học|triết học|4|hoc
概念|がいねん|khái niệm|khái niệm|4|hoc
消費|しょうひ|tiêu phí|tiêu dùng|4|mua
請求|せいきゅう|thỉnh cầu|yêu cầu thanh toán|4|mua
症状|しょうじょう|chứng trạng|triệu chứng|4|suckhoe
治療|ちりょう|trị liệu|điều trị|4|suckhoe
交渉|こうしょう|giao thiệp|đàm phán|4|chao
遠慮|えんりょ|viễn lự|ngại, khách sáo|4|chao
観光|かんこう|quan quang|tham quan du lịch|4|di
郊外|こうがい|giao ngoại|ngoại ô|4|di
世代|せだい|thế đại|thế hệ|4|giadinh
親戚|しんせき|thân thích|họ hàng|4|giadinh
満足|まんぞく|mãn túc|hài lòng|4|camxuc
謙虚|けんきょ|khiêm hư|khiêm tốn|4|camxuc
鑑賞|かんしょう|giám thưởng|thưởng thức (nghệ thuật)|4|sothich
設備|せつび|thiết bị|thiết bị|4|nha
矛盾|むじゅん|mâu thuẫn|mâu thuẫn|5|camxuc
覚悟|かくご|giác ngộ|sự sẵn sàng, quyết tâm|5|camxuc
曖昧|あいまい|ái muội|mơ hồ|5|camxuc
慎重|しんちょう|thận trọng|thận trọng|5|camxuc
繁栄|はんえい|phồn vinh|phồn vinh|5|viec
貢献|こうけん|cống hiến|cống hiến|5|viec
妥協|だきょう|thỏa hiệp|thỏa hiệp|5|viec
措置|そち|thố trí|biện pháp|5|viec
把握|はあく|bả ác|nắm bắt|5|hoc
啓発|けいはつ|khải phát|nâng cao nhận thức|5|hoc
推移|すいい|suy di|sự biến chuyển|5|so
刹那|せつな|sát na|khoảnh khắc|5|so
免疫|めんえき|miễn dịch|miễn dịch|5|suckhoe
生態系|せいたいけい|sinh thái hệ|hệ sinh thái|5|troi
贅沢|ぜいたく|chuế trạch|xa xỉ|5|mua
風情|ふぜい|phong tình|nét phong vị|5|sothich
親孝行|おやこうこう|thân hiếu hành|hiếu thảo|5|giadinh
赴任|ふにん|phó nhiệm|nhận nhiệm sở mới|5|di
住居|じゅうきょ|trú cư|nơi ở|5|nha
意識|いしき|ý thức|ý thức|3|hoc
記憶|きおく|ký ức|trí nhớ|3|hoc
印象|いんしょう|ấn tượng|ấn tượng|3|camxuc
我慢|がまん|ngã mạn|chịu đựng, nhẫn nhịn|3|camxuc
迷惑|めいわく|mê hoặc|phiền phức, làm phiền|3|chao
予約|よやく|dự ước|đặt trước|3|di
訪問|ほうもん|phỏng vấn|thăm viếng|3|chao
輸入|ゆにゅう|thâu nhập|nhập khẩu|3|viec
景気|けいき|cảnh khí|tình hình kinh tế|3|viec
天井|てんじょう|thiên tỉnh|trần nhà|3|nha
主張|しゅちょう|chủ trương|khẳng định, chủ trương|4|viec
分析|ぶんせき|phân tích|phân tích|4|hoc
仮説|かせつ|giả thuyết|giả thuyết|4|hoc
貿易|ぼうえき|mậu dịch|thương mại|4|viec
緊急|きんきゅう|khẩn cấp|khẩn cấp|4|suckhoe
介護|かいご|giới hộ|chăm sóc, điều dưỡng|4|giadinh
節約|せつやく|tiết ước|tiết kiệm|4|mua
収穫|しゅうかく|thu hoạch|thu hoạch|4|troi
娯楽|ごらく|ngu lạc|giải trí|4|sothich
避難|ひなん|tị nạn|sơ tán, lánh nạn|4|troi
勤勉|きんべん|cần miễn|cần cù|4|camxuc
景観|けいかん|cảnh quan|cảnh quan|4|troi
誠実|せいじつ|thành thực|chân thành|5|camxuc
寛容|かんよう|khoan dung|khoan dung|5|camxuc
憂鬱|ゆううつ|ưu uất|u sầu|5|camxuc
真摯|しんし|chân chí|nghiêm túc, chân thành|5|camxuc
示唆|しさ|thị toa|gợi ý, ám chỉ|5|hoc
概要|がいよう|khái yếu|tóm tắt|5|hoc
淘汰|とうた|đào thải|đào thải|5|viec
撤回|てっかい|triệt hồi|rút lại|5|viec
斡旋|あっせん|oát toàn|môi giới, giới thiệu việc|5|viec
循環|じゅんかん|tuần hoàn|tuần hoàn|5|troi
枯渇|こかつ|khô khát|cạn kiệt|5|troi
閑静|かんせい|nhàn tĩnh|yên tĩnh (khu phố)|5|nha
嗜好|しこう|thị hiếu|sở thích, khẩu vị|5|an
献立|こんだて|hiến lập|thực đơn|5|an
相続|そうぞく|tương tục|thừa kế|5|giadinh
迂回|うかい|vu hồi|đi đường vòng|5|di
`;
const JA_VOCAB = JA_VOCAB_RAW.trim().split('\n').map(l => {
  const [w, rd, hv, vi, lvl, topic] = l.split('|');
  return { w, rd, hv, vi, lvl: +lvl, topic };
});

/* ---------- Ngữ pháp JLPT ---------- */
const JA_GRAMMAR = [
  // N5
  { id: 'ja-wa', level: 1, cat: 'Câu cơ bản', title: 'AはBです – câu giới thiệu', pattern: 'A は B です',
    points: ['は đọc là “wa”, đánh dấu chủ đề của câu.', 'です là đuôi lịch sự, tương đương “là”.', 'Phủ định: B じゃありません / ではありません.'],
    examples: [
      ['私 [は] 学生 です 。', 'わたしは がくせいです。', 'Tôi là học sinh.'],
      ['田中さん [は] 先生 です 。', 'たなかさんは せんせいです。', 'Anh Tanaka là giáo viên.'],
      ['これ [は] 本 です 。', 'これは ほんです。', 'Đây là quyển sách.'],
      ['私 [は] ベトナム人 です 。', 'わたしは べとなむじんです。', 'Tôi là người Việt Nam.'],
      ['山田さん [は] 医者 じゃありません 。', 'やまださんは いしゃじゃありません。', 'Anh Yamada không phải bác sĩ.'],
    ], distractors: ['を', 'に', 'で', 'へ'] },
  { id: 'ja-ka', level: 1, cat: 'Câu hỏi', title: 'か – câu hỏi', pattern: 'Câu + か',
    points: ['Thêm か vào cuối câu để thành câu hỏi, trật tự từ giữ nguyên.', 'Câu hỏi có từ để hỏi: 何 (gì), どこ (đâu), 誰 (ai) đặt đúng chỗ thông tin cần hỏi.', 'Trả lời: はい (vâng) / いいえ (không).'],
    examples: [
      ['これ は 本 です [か] ？', 'これは ほんですか。', 'Đây có phải là sách không?'],
      ['田中さん は 先生 です [か] ？', 'たなかさんは せんせいですか。', 'Anh Tanaka là giáo viên phải không?'],
      ['お名前 は 何 です [か] ？', 'おなまえは なんですか。', 'Tên bạn là gì?'],
      ['駅 は どこ です [か] ？', 'えきは どこですか。', 'Nhà ga ở đâu?'],
      ['コーヒー を 飲みます [か] ？', 'こーひーを のみますか。', 'Bạn có uống cà phê không?'],
    ], distractors: ['よ', 'を', 'に', 'が'] },
  { id: 'ja-no', level: 1, cat: 'Trợ từ', title: 'の – sở hữu, bổ nghĩa', pattern: 'A の B',
    points: ['A の B = B của A; A bổ nghĩa cho B.', 'Trật tự ngược tiếng Việt: 私の本 = sách của tôi.', 'Có thể nối nhiều の: 日本語の先生の本.'],
    examples: [
      ['私 [の] 本 です 。', 'わたしの ほんです。', 'Sách của tôi.'],
      ['これ は 先生 [の] 傘 です 。', 'これは せんせいの かさです。', 'Đây là cái ô của thầy giáo.'],
      ['山田さん は 日本語 [の] 先生 です 。', 'やまださんは にほんごの せんせいです。', 'Anh Yamada là giáo viên tiếng Nhật.'],
      ['あれ は 誰 [の] 車 です か 。', 'あれは だれの くるまですか。', 'Kia là xe của ai?'],
    ], distractors: ['は', 'が', 'を', 'に'] },
  { id: 'ja-wo', level: 1, cat: 'Trợ từ', title: 'を – tân ngữ & động từ ます', pattern: 'Tân ngữ を V-ます',
    points: ['を đọc là “o”, đánh dấu tân ngữ trực tiếp.', 'Động từ luôn đứng cuối câu: Chủ ngữ – Tân ngữ – Động từ.', 'V-ます là thể lịch sự hiện tại / tương lai.'],
    examples: [
      ['毎朝 パン [を] 食べます 。', 'まいあさ ぱんを たべます。', 'Mỗi sáng tôi ăn bánh mì.'],
      ['水 [を] 飲みます 。', 'みずを のみます。', 'Tôi uống nước.'],
      ['日本語 [を] 勉強します 。', 'にほんごを べんきょうします。', 'Tôi học tiếng Nhật.'],
      ['映画 [を] 見ます 。', 'えいがを みます。', 'Tôi xem phim.'],
      ['手紙 [を] 書きます 。', 'てがみを かきます。', 'Tôi viết thư.'],
    ], distractors: ['は', 'に', 'で', 'へ'] },
  { id: 'ja-nide', level: 1, cat: 'Trợ từ', title: 'に・で – nơi chốn và thời điểm', pattern: 'Nơi で V · Đích/giờ に V',
    points: ['で: nơi diễn ra hành động (ăn ở nhà hàng, học ở thư viện).', 'に: điểm đến, thời điểm cụ thể (7 giờ), nơi tồn tại.', 'へ (đọc “e”): hướng đi, dùng thay に với động từ di chuyển.'],
    examples: [
      ['図書館 [で] 本 を 読みます 。', 'としょかんで ほんを よみます。', 'Tôi đọc sách ở thư viện.'],
      ['日本 [に] 行きます 。', 'にほんに いきます。', 'Tôi đi Nhật.'],
      ['レストラン [で] 晩ご飯 を 食べます 。', 'れすとらんで ばんごはんを たべます。', 'Tôi ăn tối ở nhà hàng.'],
      ['七時 [に] 起きます 。', 'しちじに おきます。', 'Tôi dậy lúc 7 giờ.'],
      ['駅 [で] 友達 に 会います 。', 'えきで ともだちに あいます。', 'Tôi gặp bạn ở nhà ga.'],
    ], distractors: ['に', 'で', 'を', 'が'] },
  { id: 'ja-aru', level: 1, cat: 'Tồn tại', title: 'あります・います – có, ở', pattern: 'Nơi に Vật が あります / Người・Vật nuôi が います',
    points: ['あります: đồ vật, cây cối (không tự chuyển động).', 'います: người, động vật.', 'Cấu trúc: Nơi chốn に + Chủ thể が + あります/います.'],
    examples: [
      ['机 の 上 に 本 が [あります] 。', 'つくえの うえに ほんが あります。', 'Trên bàn có quyển sách.'],
      ['公園 に 子供 が [います] 。', 'こうえんに こどもが います。', 'Ở công viên có trẻ con.'],
      ['部屋 に 猫 が [います] 。', 'へやに ねこが います。', 'Trong phòng có con mèo.'],
      ['駅 の 近く に 銀行 が [あります] 。', 'えきの ちかくに ぎんこうが あります。', 'Gần nhà ga có ngân hàng.'],
    ], distractors: ['あります', 'います', 'です', 'します'] },
  { id: 'ja-masu', level: 1, cat: 'Động từ', title: 'ます・ません・ました – thời của động từ', pattern: 'V-ます / V-ません / V-ました / V-ませんでした',
    points: ['ます: hiện tại, tương lai, thói quen.', 'ません: phủ định; ました: quá khứ.', 'ませんでした: phủ định quá khứ (đã không…).'],
    examples: [
      ['昨日 映画 を [見ました] 。', 'きのう えいがを みました。', 'Hôm qua tôi đã xem phim.'],
      ['私 は お酒 を [飲みません] 。', 'わたしは おさけを のみません。', 'Tôi không uống rượu.'],
      ['明日 東京 へ [行きます] 。', 'あした とうきょうへ いきます。', 'Ngày mai tôi đi Tokyo.'],
      ['昨日 は 勉強 [しませんでした] 。', 'きのうは べんきょう しませんでした。', 'Hôm qua tôi đã không học.'],
      ['毎日 コーヒー を [飲みます] 。', 'まいにち こーひーを のみます。', 'Ngày nào tôi cũng uống cà phê.'],
    ], distractors: ['見ました', '飲みません', '行きます', 'しませんでした', '飲みます', '見ません'] },
  { id: 'ja-tai', level: 1, cat: 'Mong muốn', title: 'たい – muốn làm', pattern: 'V(bỏ ます) + たいです',
    points: ['Bỏ ます rồi thêm たい: 行きます → 行きたい.', 'Phủ định: たくない; quá khứ: たかった.', 'Chỉ dùng cho mong muốn của chính mình (hoặc hỏi người nghe).'],
    examples: [
      ['日本 へ [行きたい] です 。', 'にほんへ いきたいです。', 'Tôi muốn đi Nhật.'],
      ['水 が [飲みたい] です 。', 'みずが のみたいです。', 'Tôi muốn uống nước.'],
      ['新しい 車 を [買いたい] です 。', 'あたらしい くるまを かいたいです。', 'Tôi muốn mua xe mới.'],
      ['今日 は 何 も [したくない] です 。', 'きょうは なにも したくないです。', 'Hôm nay tôi không muốn làm gì cả.'],
    ], distractors: ['行きます', '飲みました', '買いません', '行きたい', '飲みたい', '買いたい', 'したくない'] },
  { id: 'ja-tekudasai', level: 1, cat: 'Thể て', title: 'てください – hãy làm', pattern: 'V-て + ください',
    points: ['Lời nhờ vả, yêu cầu lịch sự.', 'Thể て nhóm 1: く→いて, ぐ→いで, う・つ・る→って, む・ぶ・ぬ→んで, す→して; ngoại lệ 行く→行って.', 'Nhóm 2: bỏ る + て (食べて); する→して, 来る→来て.'],
    examples: [
      ['ここ に 名前 を [書いて] ください 。', 'ここに なまえを かいて ください。', 'Hãy viết tên vào đây.'],
      ['ちょっと [待って] ください 。', 'ちょっと まって ください。', 'Xin chờ một chút.'],
      ['もう 一度 [言って] ください 。', 'もういちど いって ください。', 'Xin nói lại một lần nữa.'],
      ['窓 を [開けて] ください 。', 'まどを あけて ください。', 'Hãy mở cửa sổ.'],
      ['ゆっくり [話して] ください 。', 'ゆっくり はなして ください。', 'Xin nói chậm thôi.'],
    ], distractors: ['書いて', '待って', '言って', '開けて', '話して', '書きて', '待ちて', '話いて'] },
  { id: 'ja-mo', level: 1, cat: 'Trợ từ', title: 'も – cũng', pattern: 'A も …',
    points: ['も thay thế は / が / を để nói “cũng”.', 'Với trợ từ khác giữ lại: 日本にも (ở Nhật cũng…).', 'Phủ định toàn bộ: 何も…ません (không… gì cả).'],
    examples: [
      ['私 [も] 学生 です 。', 'わたしも がくせいです。', 'Tôi cũng là học sinh.'],
      ['田中さん [も] 来ます 。', 'たなかさんも きます。', 'Anh Tanaka cũng đến.'],
      ['これ [も] 美味しい です 。', 'これも おいしいです。', 'Cái này cũng ngon.'],
      ['昨日 [も] 雨 でした 。', 'きのうも あめでした。', 'Hôm qua cũng mưa.'],
    ], distractors: ['は', 'が', 'を', 'の'] },
  // N4
  { id: 'ja-teiru', level: 2, cat: 'Thể て', title: 'ている – đang, trạng thái', pattern: 'V-て + いる',
    points: ['Hành động đang diễn ra: 雨が降っている.', 'Trạng thái kết quả kéo dài: 結婚している (đã kết hôn), 住んでいる (đang sống).', 'Thói quen, nghề nghiệp: 銀行で働いている.'],
    examples: [
      ['今 雨 が [降っています] 。', 'いま あめが ふっています。', 'Bây giờ trời đang mưa.'],
      ['弟 は テレビ を [見ています] 。', 'おとうとは てれびを みています。', 'Em trai đang xem ti vi.'],
      ['姉 は 銀行 で [働いています] 。', 'あねは ぎんこうで はたらいています。', 'Chị tôi đang làm việc ở ngân hàng.'],
      ['彼 は 結婚 [しています] 。', 'かれは けっこん しています。', 'Anh ấy đã kết hôn.'],
    ], distractors: ['降ります', '見ました', '働きました', 'しました', '降っています', '見ています'] },
  { id: 'ja-temoii', level: 2, cat: 'Cho phép', title: 'てもいい – được phép', pattern: 'V-て + も いいです(か)',
    points: ['Xin phép: Vてもいいですか (tôi… có được không?).', 'Cho phép: Vてもいいです (… cũng được).', 'Lịch sự hơn: Vてもよろしいですか.'],
    examples: [
      ['ここ で 写真 を [撮っても] いい です か 。', 'ここで しゃしんを とっても いいですか。', 'Tôi chụp ảnh ở đây có được không?'],
      ['窓 を [開けても] いい です か 。', 'まどを あけても いいですか。', 'Tôi mở cửa sổ được không?'],
      ['もう [帰っても] いい です よ 。', 'もう かえっても いいですよ。', 'Bạn về được rồi đấy.'],
      ['この ペン を [使っても] いい です 。', 'この ぺんを つかっても いいです。', 'Bạn dùng cái bút này cũng được.'],
    ], distractors: ['撮っては', '開けては', '帰っては', '使います', '撮りても'] },
  { id: 'ja-tewa', level: 2, cat: 'Cấm đoán', title: 'てはいけません – không được', pattern: 'V-て + は いけません',
    points: ['Cấm đoán dựa trên quy định, đạo đức.', 'Khẩu ngữ: ちゃだめ (〜てはだめ).', 'Đối lập với てもいい.'],
    examples: [
      ['ここ で タバコ を [吸っては] いけません 。', 'ここで たばこを すっては いけません。', 'Không được hút thuốc ở đây.'],
      ['授業中 に [寝ては] いけません 。', 'じゅぎょうちゅうに ねては いけません。', 'Không được ngủ trong giờ học.'],
      ['この 水 を [飲んでは] いけません 。', 'この みずを のんでは いけません。', 'Không được uống nước này.'],
      ['美術館 で 写真 を [撮っては] いけません 。', 'びじゅつかんで しゃしんを とっては いけません。', 'Không được chụp ảnh trong bảo tàng mỹ thuật.'],
    ], distractors: ['吸っても', '寝ても', '飲んでも', '撮っても', '吸いては'] },
  { id: 'ja-tara', level: 2, cat: 'Điều kiện', title: 'たら – nếu, khi', pattern: 'V-た + ら、…',
    points: ['Điều kiện giả định hoặc trình tự: khi A xong thì B.', 'Thêm ら vào thể た: 降った → 降ったら.', 'Vế sau có thể là ý chí, đề nghị, mệnh lệnh.'],
    examples: [
      ['雨 が [降ったら] 、 行きません 。', 'あめが ふったら、いきません。', 'Nếu trời mưa thì tôi không đi.'],
      ['駅 に [着いたら] 、 電話 して ください 。', 'えきに ついたら、でんわして ください。', 'Khi đến ga thì hãy gọi điện nhé.'],
      ['お金 が [あったら] 、 旅行 したい です 。', 'おかねが あったら、りょこう したいです。', 'Nếu có tiền tôi muốn đi du lịch.'],
      ['宿題 が [終わったら] 、 遊び ましょう 。', 'しゅくだいが おわったら、あそびましょう。', 'Làm xong bài tập rồi thì chơi nhé.'],
    ], distractors: ['降って', '着きます', 'あります', '終わって', '降ります'] },
  { id: 'ja-node', level: 2, cat: 'Lý do', title: 'ので – vì', pattern: 'Lý do + ので、kết quả',
    points: ['Nêu lý do khách quan, lịch sự và mềm hơn から.', 'Danh từ / tính từ な: 〜なので (雨なので).', 'Hay dùng khi xin phép, giải thích.'],
    examples: [
      ['頭 が 痛い [ので] 、 早く 帰ります 。', 'あたまが いたいので、はやく かえります。', 'Vì đau đầu nên tôi về sớm.'],
      ['明日 は 試験 な [ので] 、 今夜 は 勉強 します 。', 'あしたは しけんなので、こんやは べんきょうします。', 'Vì mai thi nên tối nay tôi học bài.'],
      ['時間 が ない [ので] 、 急いで ください 。', 'じかんが ないので、いそいで ください。', 'Vì không có thời gian nên hãy nhanh lên.'],
      ['道 が 混んでいた [ので] 、 遅れました 。', 'みちが こんでいたので、おくれました。', 'Vì đường đông nên tôi đến muộn.'],
    ], distractors: ['けど', 'のに', 'でも', 'まで'] },
  { id: 'ja-tsumori', level: 2, cat: 'Dự định', title: 'つもり – định làm', pattern: 'V(từ điển / ない) + つもりです',
    points: ['Diễn tả dự định đã suy nghĩ từ trước.', 'Phủ định: Vないつもり (định không…).', 'Không dùng để hỏi người trên một cách thẳng thắn.'],
    examples: [
      ['来年 日本 へ 行く [つもり] です 。', 'らいねん にほんへ いく つもりです。', 'Năm sau tôi định đi Nhật.'],
      ['今日 は 早く 寝る [つもり] です 。', 'きょうは はやく ねる つもりです。', 'Hôm nay tôi định đi ngủ sớm.'],
      ['夏休み に 運転 を 習う [つもり] です 。', 'なつやすみに うんてんを ならう つもりです。', 'Kỳ nghỉ hè tôi định học lái xe.'],
      ['もう タバコ は 吸わない [つもり] です 。', 'もう たばこは すわない つもりです。', 'Tôi định không hút thuốc nữa.'],
    ], distractors: ['ため', 'はず', 'そう', 'よう'] },
  { id: 'ja-sou', level: 2, cat: 'Phỏng đoán', title: 'そうです – trông có vẻ', pattern: 'V(bỏ ます) / Tính từ(bỏ い・な) + そうです',
    points: ['Phỏng đoán dựa trên những gì nhìn thấy.', 'Tính từ い bỏ い: 美味しい → 美味しそう; tính từ な bỏ な: 元気そう.', 'Ngoại lệ: いい → よさそう.'],
    examples: [
      ['この ケーキ は 美味し [そう] です 。', 'この けーきは おいしそうです。', 'Cái bánh này trông ngon quá.'],
      ['雨 が 降り [そう] です 。', 'あめが ふりそうです。', 'Trông như sắp mưa.'],
      ['彼 は 元気 [そう] です ね 。', 'かれは げんきそうですね。', 'Anh ấy trông khỏe nhỉ.'],
      ['この 問題 は 難し [そう] です 。', 'この もんだいは むずかしそうです。', 'Bài này trông có vẻ khó.'],
    ], distractors: ['よう', 'らしい', 'みたい', 'ため'] },
  { id: 'ja-tari', level: 2, cat: 'Liệt kê', title: 'たり…たり – lúc thì… lúc thì', pattern: 'V1-たり、V2-たり します',
    points: ['Liệt kê vài hành động tiêu biểu, không theo thứ tự.', 'Tạo bằng thể た + り: 読んだ → 読んだり.', 'Kết thúc bằng する ở thì phù hợp.'],
    examples: [
      ['週末 は 本 を [読んだり] 、 映画 を 見たり します 。', 'しゅうまつは ほんを よんだり、えいがを みたり します。', 'Cuối tuần tôi đọc sách, xem phim…'],
      ['休み の 日 は 掃除 したり 、 料理 を [作ったり] します 。', 'やすみのひは そうじしたり、りょうりを つくったり します。', 'Ngày nghỉ tôi dọn dẹp, nấu ăn…'],
      ['海 で 泳いだり 、 [遊んだり] しました 。', 'うみで およいだり、あそんだり しました。', 'Tôi đã bơi lội, vui chơi ở biển…'],
      ['京都 で お寺 を [見たり] 、 写真 を 撮ったり しました 。', 'きょうとで おてらを みたり、しゃしんを とったり しました。', 'Ở Kyoto tôi đã ngắm chùa, chụp ảnh…'],
    ], distractors: ['読んで', '作って', '遊んで', '見て', '読みたり'] },
  // N3
  { id: 'ja-youni', level: 3, cat: 'Mục đích', title: 'ように – để, cố gắng', pattern: 'V(từ điển / ない / khả năng) + ように',
    points: ['ように する: cố gắng tạo thói quen.', 'ように + V: để (không) xảy ra điều gì, thường với động từ không ý chí, thể khả năng, thể phủ định.', 'ように なる: trở nên có thể.'],
    examples: [
      ['毎日 野菜 を 食べる [ように] して います 。', 'まいにち やさいを たべる ように しています。', 'Tôi cố gắng ăn rau mỗi ngày.'],
      ['遅れない [ように] 早く 出ました 。', 'おくれない ように はやく でました。', 'Tôi ra khỏi nhà sớm để không bị muộn.'],
      ['忘れない [ように] メモ します 。', 'わすれない ように めもします。', 'Tôi ghi chú để không quên.'],
      ['日本語 が 話せる [ように] なりました 。', 'にほんごが はなせる ように なりました。', 'Tôi đã nói được tiếng Nhật.'],
    ], distractors: ['ので', 'のに', 'ばかり', 'だけ'] },
  { id: 'ja-tameni', level: 3, cat: 'Mục đích', title: 'ために – để, vì', pattern: 'V(từ điển) / N の + ために',
    points: ['Mục đích với động từ có ý chí: 働くために.', 'Vì lợi ích của ai/cái gì: 家族のために.', 'Chủ ngữ hai vế thường giống nhau.'],
    examples: [
      ['日本 で 働く [ために] 、 日本語 を 勉強 して います 。', 'にほんで はたらく ために、にほんごを べんきょうしています。', 'Tôi học tiếng Nhật để làm việc ở Nhật.'],
      ['健康 の [ために] 、 毎朝 走ります 。', 'けんこうの ために、まいあさ はしります。', 'Tôi chạy bộ mỗi sáng vì sức khỏe.'],
      ['家 を 買う [ために] 、 貯金 して います 。', 'いえを かう ために、ちょきんしています。', 'Tôi đang tiết kiệm để mua nhà.'],
      ['家族 の [ために] 頑張ります 。', 'かぞくの ために がんばります。', 'Tôi cố gắng vì gia đình.'],
    ], distractors: ['ので', 'ばかり', 'のに', 'まで'] },
  { id: 'ja-bakari', level: 3, cat: 'Thời điểm', title: 'たばかり – vừa mới', pattern: 'V-た + ばかりです',
    points: ['Hành động vừa xảy ra, theo cảm nhận của người nói (có thể đã vài tháng).', 'Hay đi với 〜ばかりで、まだ… (mới… nên vẫn chưa…).'],
    examples: [
      ['日本 に 来た [ばかり] です 。', 'にほんに きた ばかりです。', 'Tôi vừa mới đến Nhật.'],
      ['さっき 食べた [ばかり] です 。', 'さっき たべた ばかりです。', 'Tôi vừa mới ăn xong.'],
      ['この 靴 は 買った [ばかり] です 。', 'この くつは かった ばかりです。', 'Đôi giày này tôi mới mua.'],
      ['会社 に 入った [ばかり] で 、 まだ 慣れません 。', 'かいしゃに はいった ばかりで、まだ なれません。', 'Mới vào công ty nên tôi chưa quen.'],
    ], distractors: ['はず', 'つもり', 'ため', 'よう'] },
  { id: 'ja-hazu', level: 3, cat: 'Phán đoán', title: 'はずだ – chắc chắn là', pattern: 'Thể thường + はずです',
    points: ['Phán đoán có căn cứ, người nói tin chắc.', 'はずでした: đáng lẽ ra (nhưng thực tế khác).', 'はずがない: không thể nào.'],
    examples: [
      ['彼 は もう 着いた [はず] です 。', 'かれは もう ついた はずです。', 'Chắc chắn anh ấy đã đến nơi rồi.'],
      ['今日 は 休み の [はず] です 。', 'きょうは やすみの はずです。', 'Hôm nay chắc chắn là ngày nghỉ.'],
      ['この 時間 なら 店 は 開いている [はず] です 。', 'このじかんなら みせは あいている はずです。', 'Giờ này thì chắc chắn cửa hàng đang mở.'],
      ['彼女 は 来る [はず] でした が 、 来ません でした 。', 'かのじょは くる はずでしたが、きませんでした。', 'Đáng lẽ cô ấy đến, nhưng đã không đến.'],
    ], distractors: ['つもり', 'ばかり', 'ため', 'そう'] },
  { id: 'ja-rashii', level: 3, cat: 'Truyền đạt', title: 'らしい – nghe nói, hình như; đúng chất', pattern: 'Thể thường + らしい · N + らしい N',
    points: ['Thông tin nghe được hoặc suy đoán từ dấu hiệu.', 'N らしい: đúng chất, mang dáng dấp của N (春らしい天気).'],
    examples: [
      ['明日 は 雨 [らしい] です 。', 'あしたは あめ らしいです。', 'Nghe nói mai trời mưa.'],
      ['あの 店 は 美味しい [らしい] です よ 。', 'あの みせは おいしい らしいですよ。', 'Nghe nói quán đó ngon lắm.'],
      ['田中さん は 会社 を 辞めた [らしい] 。', 'たなかさんは かいしゃを やめた らしい。', 'Hình như anh Tanaka đã nghỉ việc.'],
      ['今日 は 本当 に 春 [らしい] 天気 です ね 。', 'きょうは ほんとうに はる らしい てんきですね。', 'Hôm nay đúng là thời tiết mùa xuân nhỉ.'],
    ], distractors: ['はず', 'ばかり', 'つもり', 'ため'] },
  // N2
  { id: 'ja-wakedewanai', level: 4, cat: 'Phủ định một phần', title: 'わけではない – không hẳn là', pattern: 'Thể thường + わけではない',
    points: ['Phủ định một phần hoặc phủ định suy luận đương nhiên.', 'Hay đi với 全部, みんな, いつも, 必ずしも.'],
    examples: [
      ['嫌い な [わけではない] が 、 あまり 食べません 。', 'きらいな わけではないが、あまり たべません。', 'Không phải là tôi ghét, nhưng tôi không ăn mấy.'],
      ['お金 が ある [わけではない] 。', 'おかねが ある わけではない。', 'Không phải là tôi có tiền.'],
      ['日本人 が みんな 寿司 が 好き な [わけではない] 。', 'にほんじんが みんな すしが すきな わけではない。', 'Không phải người Nhật nào cũng thích sushi.'],
      ['反対 して いる [わけではない] です 。', 'はんたいしている わけではないです。', 'Không phải là tôi phản đối.'],
    ], distractors: ['はずがない', 'ことはない', 'ばかりだ', 'ものだ'] },
  { id: 'ja-nimokakawarazu', level: 4, cat: 'Nhượng bộ', title: 'にもかかわらず – mặc dù', pattern: 'N / Thể thường + にもかかわらず',
    points: ['Văn viết, trang trọng: kết quả trái với dự đoán.', 'Vế sau là sự thật, không dùng ý chí hay mệnh lệnh.'],
    examples: [
      ['雨 [にもかかわらず] 、 試合 は 行われた 。', 'あめにもかかわらず、しあいは おこなわれた。', 'Mặc dù trời mưa, trận đấu vẫn được tổ chức.'],
      ['努力 した [にもかかわらず] 、 失敗 した 。', 'どりょくした にもかかわらず、しっぱいした。', 'Mặc dù đã nỗ lực nhưng vẫn thất bại.'],
      ['休日 [にもかかわらず] 、 会社 に 行った 。', 'きゅうじつにもかかわらず、かいしゃに いった。', 'Dù là ngày nghỉ, tôi vẫn đến công ty.'],
      ['注意 した [にもかかわらず] 、 彼 は また 遅刻 した 。', 'ちゅういした にもかかわらず、かれは また ちこくした。', 'Dù đã nhắc nhở, anh ta lại đi muộn.'],
    ], distractors: ['によって', 'に対して', 'について', 'として'] },
  { id: 'ja-nitaishite', level: 4, cat: 'Đối tượng', title: 'に対して – đối với; ngược lại', pattern: 'N + に対して',
    points: ['Đối tượng mà hành động, thái độ hướng tới.', 'それに対して: đối lập hai sự việc (ngược lại).'],
    examples: [
      ['先生 [に対して] 失礼 な こと を 言っては いけない 。', 'せんせいに たいして しつれいなことを いっては いけない。', 'Không được nói điều thất lễ với thầy cô.'],
      ['質問 [に対して] 、 丁寧 に 答えた 。', 'しつもんに たいして、ていねいに こたえた。', 'Đã trả lời cẩn thận câu hỏi được đặt ra.'],
      ['兄 は 背 が 高い 。 それ [に対して] 弟 は 低い 。', 'あには せが たかい。それに たいして おとうとは ひくい。', 'Anh trai cao. Ngược lại, em trai thấp.'],
      ['子供 [に対して] 厳しすぎる 。', 'こどもに たいして きびしすぎる。', 'Quá nghiêm khắc với trẻ con.'],
    ], distractors: ['について', 'によって', 'にとって', 'として'] },
  { id: 'ja-bakarika', level: 4, cat: 'Tăng tiến', title: 'ばかりか – không những… mà còn', pattern: 'N / Thể thường + ばかりか、… も',
    points: ['Thêm thông tin ở mức độ cao hơn, vế sau hay có も, まで, さえ.', 'Mang sắc thái ngạc nhiên; không dùng cho mệnh lệnh.'],
    examples: [
      ['彼 は 英語 [ばかりか] 中国語 も 話せる 。', 'かれは えいご ばかりか ちゅうごくごも はなせる。', 'Anh ấy không chỉ tiếng Anh mà còn nói được cả tiếng Trung.'],
      ['この 店 は 安い [ばかりか] 、 味 も いい 。', 'この みせは やすい ばかりか、あじも いい。', 'Quán này không những rẻ mà vị cũng ngon.'],
      ['謝らない [ばかりか] 、 怒り出した 。', 'あやまらない ばかりか、おこりだした。', 'Không những không xin lỗi mà còn nổi giận.'],
      ['財布 [ばかりか] パスポート も なくした 。', 'さいふ ばかりか ぱすぽーとも なくした。', 'Không chỉ ví mà cả hộ chiếu cũng bị mất.'],
    ], distractors: ['だけ', 'ばかり', 'しか', 'さえ'] },
  { id: 'ja-okage', level: 4, cat: 'Nguyên nhân', title: 'おかげで – nhờ có', pattern: 'N の / Thể thường + おかげで',
    points: ['Nguyên nhân dẫn đến kết quả tốt, kèm lòng biết ơn.', 'Ngược nghĩa với せいで (tại, do – kết quả xấu).', 'Dùng mỉa mai: あなたのおかげで大変だった (nhờ anh mà khổ).'],
    examples: [
      ['先生 の [おかげで] 合格 できました 。', 'せんせいの おかげで ごうかく できました。', 'Nhờ thầy mà tôi đã thi đỗ.'],
      ['薬 を 飲んだ [おかげで] 、 熱 が 下がった 。', 'くすりを のんだ おかげで、ねつが さがった。', 'Nhờ uống thuốc mà đã hạ sốt.'],
      ['友達 が 手伝って くれた [おかげで] 、 早く 終わった 。', 'ともだちが てつだって くれた おかげで、はやく おわった。', 'Nhờ bạn giúp mà xong sớm.'],
      ['天気 が よかった [おかげで] 、 楽しい 旅行 に なった 。', 'てんきが よかった おかげで、たのしい りょこうに なった。', 'Nhờ trời đẹp mà chuyến đi thật vui.'],
    ], distractors: ['せいで', 'くせに', 'わりに', 'うえに'] },
  { id: 'ja-sei', level: 4, cat: 'Nguyên nhân', title: 'せいで – tại, do (kết quả xấu)', pattern: 'N の / Thể thường + せいで',
    points: ['Nguyên nhân dẫn đến kết quả xấu, mang ý đổ lỗi.', 'せいか: có lẽ tại (không chắc chắn).', 'Đối lập với おかげで.'],
    examples: [
      ['雨 の [せいで] 、 試合 が 中止 に なった 。', 'あめの せいで、しあいが ちゅうしに なった。', 'Tại mưa mà trận đấu bị hủy.'],
      ['寝坊 した [せいで] 、 遅刻 した 。', 'ねぼうした せいで、ちこくした。', 'Tại ngủ dậy muộn mà tôi bị trễ.'],
      ['彼 の [せいで] 、 計画 が 失敗 した 。', 'かれの せいで、けいかくが しっぱいした。', 'Tại anh ta mà kế hoạch thất bại.'],
      ['食べ過ぎた [せいで] 、 お腹 が 痛い 。', 'たべすぎた せいで、おなかが いたい。', 'Tại ăn quá nhiều nên đau bụng.'],
    ], distractors: ['おかげで', 'くせに', 'わりに', 'うえに'] },
  // N1
  { id: 'ja-monono', level: 5, cat: 'Nhượng bộ', title: 'ものの – tuy… nhưng', pattern: 'Thể thường + ものの',
    points: ['Thừa nhận vế trước nhưng kết quả không như mong đợi.', 'Văn viết; vế sau thường mang sắc thái tiêu cực.'],
    examples: [
      ['大学 を 卒業 した [ものの] 、 仕事 が 見つからない 。', 'だいがくを そつぎょうした ものの、しごとが みつからない。', 'Tuy đã tốt nghiệp đại học nhưng không tìm được việc.'],
      ['買った [ものの] 、 一度 も 使って いない 。', 'かった ものの、いちども つかっていない。', 'Tuy đã mua nhưng chưa dùng lần nào.'],
      ['頭 で は わかって いる [ものの] 、 実行 できない 。', 'あたまでは わかっている ものの、じっこうできない。', 'Tuy hiểu trong đầu nhưng không làm được.'],
      ['引き受けた [ものの] 、 自信 が ない 。', 'ひきうけた ものの、じしんが ない。', 'Tuy đã nhận lời nhưng không tự tin.'],
    ], distractors: ['ものだ', 'もので', 'ものなら', 'わけで'] },
  { id: 'ja-womotte', level: 5, cat: 'Trang trọng', title: 'をもって – bằng; kể từ, đến hết', pattern: 'N + をもって',
    points: ['Mốc kết thúc trang trọng: 本日をもって (hết hôm nay).', 'Phương tiện, thái độ: 書面をもって (bằng văn bản), 誠意をもって.'],
    examples: [
      ['本日 [をもって] 営業 を 終了 いたします 。', 'ほんじつを もって えいぎょうを しゅうりょう いたします。', 'Chúng tôi xin kết thúc kinh doanh vào hôm nay.'],
      ['これ [をもって] 会議 を 終わります 。', 'これを もって かいぎを おわります。', 'Đến đây xin kết thúc cuộc họp.'],
      ['書面 [をもって] お知らせ します 。', 'しょめんを もって おしらせします。', 'Chúng tôi xin thông báo bằng văn bản.'],
      ['誠意 [をもって] 対応 いたします 。', 'せいいを もって たいおう いたします。', 'Chúng tôi xin xử lý bằng tất cả thành ý.'],
    ], distractors: ['をめぐって', 'にわたって', 'に際して', 'に先立って'] },
  { id: 'ja-zuniwa', level: 5, cat: 'Cảm xúc', title: 'ずにはいられない – không thể không', pattern: 'V(ない bỏ ない) + ずにはいられない',
    points: ['Cảm xúc hoặc hành động tự phát, không kìm nén được.', 'する → せずにはいられない.', 'Văn viết; khẩu ngữ: 〜ないではいられない.'],
    examples: [
      ['その 話 を 聞いて 、 泣か [ずにはいられなかった] 。', 'そのはなしを きいて、なかずには いられなかった。', 'Nghe câu chuyện ấy, tôi không thể không khóc.'],
      ['面白くて 、 笑わ [ずにはいられない] 。', 'おもしろくて、わらわずには いられない。', 'Buồn cười quá, không thể nhịn cười.'],
      ['彼 の 努力 に は 感心 せ [ずにはいられない] 。', 'かれの どりょくには かんしんせずには いられない。', 'Không thể không khâm phục nỗ lực của anh ấy.'],
      ['心配 で 、 電話 せ [ずにはいられなかった] 。', 'しんぱいで、でんわせずには いられなかった。', 'Lo quá nên tôi không thể không gọi điện.'],
    ], distractors: ['ずにすんだ', 'ずじまいだった', 'ざるを得なかった'] },
  { id: 'ja-nihoka', level: 5, cat: 'Khẳng định', title: 'にほかならない – chính là', pattern: 'N + にほかならない',
    points: ['Khẳng định mạnh: không gì khác ngoài…', 'Hay dùng để nêu nguyên nhân: 〜のは、〜からにほかならない.'],
    examples: [
      ['成功 は 努力 の 結果 [にほかならない] 。', 'せいこうは どりょくの けっか にほかならない。', 'Thành công không gì khác chính là kết quả của nỗ lực.'],
      ['これ は 愛情 の 表れ [にほかならない] 。', 'これは あいじょうの あらわれ にほかならない。', 'Đây chính là biểu hiện của tình yêu thương.'],
      ['彼 が 厳しい の は 、 君 の ため [にほかならない] 。', 'かれが きびしいのは、きみの ため にほかならない。', 'Anh ấy nghiêm khắc chính là vì cậu.'],
    ], distractors: ['にすぎない', 'に限らない', 'にかかわらない'] },
  { id: 'ja-tatokorode', level: 5, cat: 'Nhượng bộ', title: 'たところで – dù có… cũng vô ích', pattern: 'V-た + ところで、(kết quả phủ định)',
    points: ['Dù làm điều gì thì cũng không đạt kết quả mong muốn.', 'Hay đi với いくら, どんなに, 今さら; vế sau mang ý phủ định hoặc vô ích.'],
    examples: [
      ['今 から 急いだ [ところで] 、 間に合わない 。', 'いまから いそいだ ところで、まにあわない。', 'Bây giờ có vội thì cũng không kịp.'],
      ['謝った [ところで] 、 許して もらえない だろう 。', 'あやまった ところで、ゆるして もらえないだろう。', 'Có xin lỗi thì chắc cũng không được tha thứ.'],
      ['いくら 説明 した [ところで] 、 彼 は 理解 しない 。', 'いくら せつめいした ところで、かれは りかいしない。', 'Giải thích bao nhiêu thì anh ta cũng không hiểu.'],
      ['今さら 後悔 した [ところで] 、 どう にも ならない 。', 'いまさら こうかいした ところで、どうにも ならない。', 'Đến giờ có hối hận cũng chẳng làm được gì.'],
    ], distractors: ['ばかりに', 'からには', 'うえで', 'あげく'] },
  { id: 'ja-kiwamarinai', level: 5, cat: 'Đánh giá', title: '極まりない – vô cùng, hết mức', pattern: 'Tính từ な (bỏ な) + 極まりない',
    points: ['Nhấn mạnh mức độ cực điểm, thường cho đánh giá tiêu cực.', 'Văn viết, trang trọng: 失礼極まりない, 危険極まりない.'],
    examples: [
      ['彼 の 態度 は 失礼 [極まりない] 。', 'かれの たいどは しつれい きわまりない。', 'Thái độ của anh ta vô lễ hết chỗ nói.'],
      ['この 道 は 危険 [極まりない] 。', 'この みちは きけん きわまりない。', 'Con đường này nguy hiểm vô cùng.'],
      ['その 発言 は 不愉快 [極まりない] 。', 'その はつげんは ふゆかい きわまりない。', 'Phát ngôn đó khó chịu tột độ.'],
    ], distractors: ['にすぎない', 'に限る', 'に足りない'] },
];

/* ---------- Cấu hình ngôn ngữ ---------- */
window.LANG = {
  id: 'ja', key: 'nhatflash_progress_v1', brand: 'NhậtFlash', seal: '日', langName: 'tiếng Nhật',
  tagline: 'Học theo từng âm, nhớ theo từng chữ', speech: 'ja-JP', voiceRe: /^ja/i,
  palette: { muc: 'Chàm', son: 'Anh đào', kim: 'Trà xanh' },
  hero: {
    eyebrow: '日本語 · Lộ trình JLPT N5 – N1',
    title: 'Học theo từng <em>âm</em>, nhớ theo từng <em>chữ</em>.',
    text: 'Bắt đầu từ bảng Kana, luyện chia động từ tự động, nắm trợ từ và học Kanji qua âm Hán Việt quen thuộc. Tiến độ lưu ngay trên máy của bạn.',
    stat: ['142', 'chữ Kana'], glyph: 'あ',
  },
  tree: { name: 'Cây anh đào', icon: '桜', bloom: '#E8A0B4', desc: 'Mỗi câu trả lời đúng là một giọt nước. Cây vươn cành và nở hoa theo tổng XP của bạn.', stages: ['Hạt giống', 'Nảy chồi', 'Vươn cành', 'Đâm nụ', 'Nở hoa', 'Mãn khai'] },
  levels: [
    { id: 1, name: 'N5', short: 'N5', label: 'Sơ cấp 1', desc: 'Câu giới thiệu, trợ từ cơ bản, động từ thể ます và nhu cầu sinh hoạt.' },
    { id: 2, name: 'N4', short: 'N4', label: 'Sơ cấp 2', desc: 'Thể て, thể た, cho phép, cấm đoán, điều kiện và lý do.' },
    { id: 3, name: 'N3', short: 'N3', label: 'Trung cấp', desc: 'Mục đích, phán đoán, truyền đạt thông tin, cầu nối lên trung cao cấp.' },
    { id: 4, name: 'N2', short: 'N2', label: 'Trung cao cấp', desc: 'Cấu trúc văn viết dùng trong công việc, báo chí.' },
    { id: 5, name: 'N1', short: 'N1', label: 'Cao cấp', desc: 'Diễn đạt trang trọng, sắc thái tinh tế của tiếng Nhật học thuật.' },
  ],
  levelWord: 'JLPT',
  icons: { topic: '語', level: '級' },
  topics: {
    chao: { name: 'Chào hỏi & giao tiếp', icon: '挨' }, giadinh: { name: 'Gia đình', icon: '家' }, so: { name: 'Số & thời gian', icon: '時' },
    an: { name: 'Ăn uống', icon: '食' }, mua: { name: 'Mua sắm', icon: '買' }, hoc: { name: 'Trường học & tri thức', icon: '学' },
    viec: { name: 'Công việc & xã hội', icon: '仕' }, di: { name: 'Đi lại & địa điểm', icon: '駅' }, suckhoe: { name: 'Cơ thể & sức khỏe', icon: '体' },
    troi: { name: 'Thời tiết & thiên nhiên', icon: '天' }, sothich: { name: 'Sở thích & giải trí', icon: '楽' }, nha: { name: 'Nhà cửa & đồ vật', icon: '部' },
    camxuc: { name: 'Cảm xúc & tính cách', icon: '心' },
  },
  vocab: JA_VOCAB, grammar: JA_GRAMMAR, joiner: '', hasHanViet: true, readingName: 'cách đọc',
  reading: w => `<span class="pinyin">${w.rd !== w.w ? `${w.rd} ` : ''}</span><small class="muted">${romaji(w.rd)}</small>`,
  readingOf: w => w.rd,
  readingQuiz: w => w.rd !== w.w,
  romanOf: w => romaji(w.rd),
  fakeReadings: w => {
    const r = w.rd, out = new Set();
    if (/[おこそとのほもよろごぞどぼぽょ]う/.test(r)) out.add(r.replace(/([おこそとのほもよろごぞどぼぽょ])う/, '$1'));
    else out.add(r.replace(/([おこそとのほもよろごぞどぼぽょ])(?!う)/, '$1う'));
    if (r.includes('っ')) out.add(r.replace('っ', '')); else if (r.length > 2) out.add(r.slice(0, 1) + 'っ' + r.slice(1));
    const D = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
    const R = Object.fromEntries(Object.entries(D).map(([a, b]) => [b, a]));
    const c = r[0];
    if (D[c]) out.add(D[c] + r.slice(1)); else if (R[c]) out.add(R[c] + r.slice(1));
    out.delete(r);
    return [...out];
  },
  splitChars: w => {
    const hv = (w.hv || '').split(' ').filter(Boolean);
    const kanji = [...w.w].filter(c => /[㐀-鿿]/.test(c));
    if (kanji.length < 2 || kanji.length !== hv.length) return [];
    return kanji.map((c, i) => ({ c, hv: hv[i] }));
  },
  related: w => JA_VOCAB.filter(x => x.w !== w.w && [...w.w].some(c => /[㐀-鿿]/.test(c) && x.w.includes(c))),
  dictHint: 'Gõ Kanji (学), kana (がくせい), romaji (gakusei), nghĩa tiếng Việt hoặc âm Hán Việt (học sinh).',
  hanVietNote: 'Khoảng 60% từ vựng tiếng Nhật là từ gốc Hán (漢語). Âm Hán Việt giúp bạn đoán nghĩa và nhớ Kanji nhanh hơn hẳn người học phương Tây.',
  aboutLead: 'Ứng dụng học tiếng Nhật miễn phí cho người Việt: lộ trình JLPT N5–N1, bắt đầu vững từ Kana, tận dụng âm Hán Việt để học Kanji và luyện chia động từ tự động.',
  method: [
    '<b>Tuần đầu: thuộc Kana.</b> Mỗi ngày một hàng hiragana, luyện đọc 5 phút; sau đó đến katakana.',
    '<b>Mỗi ngày một bài ngữ pháp:</b> đọc điểm cần nhớ, nghe ví dụ, làm mức Dễ rồi nâng dần.',
    '<b>Học Kanji qua âm Hán Việt:</b> 学 = học, 生 = sinh → 学生 = học sinh. Nhớ cả cách đọc kana.',
    '<b>Chia động từ hằng ngày:</b> phân biệt nhóm 1, 2, 3 là chìa khóa của tiếng Nhật sơ cấp.',
    '<b>Ôn thẻ đến hạn trước tiên</b> để từ vựng không trôi đi.',
  ],
  credits: ['Phiên âm romaji theo hệ Hepburn, tự động tạo từ kana.', 'Phông chữ: Be Vietnam Pro, Cormorant Garamond, Noto Serif JP (SIL Open Font License).'],
  welcome: [
    { glyph: 'あ', title: 'Chưa biết chữ nào', desc: 'Bắt đầu với bảng Hiragana rồi luyện đọc Kana.', go: '#/library/kana' },
    { glyph: '一', title: 'Đã thuộc Kana', desc: 'Vào bài ngữ pháp đầu tiên của N5.', go: '#/lesson/ja-wa' },
    { glyph: '二', title: 'Đã học xong N5', desc: 'Làm bài vượt cấp N5 (12 câu). Đạt 80% sẽ mở N4.', go: '#/quiz/placement/1' },
  ],
};
