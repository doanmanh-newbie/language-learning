/* ===== HànFlash – dữ liệu & cấu hình tiếng Hàn ===== */

/* ---------- Hangul: tách / ghép khối chữ ---------- */
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const isSyl = c => { const k = c.charCodeAt(0); return k >= 0xAC00 && k <= 0xD7A3; };
const decompose = c => { const k = c.charCodeAt(0) - 0xAC00; return [Math.floor(k / 588), Math.floor((k % 588) / 28), k % 28]; };
const compose = (l, v, t = 0) => String.fromCharCode(0xAC00 + (l * 21 + v) * 28 + t);
const hasBatchim = w => { const c = [...w].reverse().find(isSyl); return !!c && decompose(c)[2] !== 0; };

/* Phiên âm La-tinh (Romaja quốc ngữ, có nối âm) */
const R_CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const R_JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const R_JONG = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
/* Khi âm sau bắt đầu bằng ㅇ câm, patchim chuyển sang làm âm đầu: [phần ở lại, phần chuyển sang] */
const LIAISON = { 1: ['', 'g'], 2: ['', 'kk'], 3: ['k', 's'], 4: ['', 'n'], 5: ['n', 'j'], 6: ['', 'n'], 7: ['', 'd'], 8: ['', 'r'], 9: ['l', 'g'], 10: ['l', 'm'], 11: ['l', 'b'], 12: ['l', 's'], 13: ['l', 't'], 14: ['l', 'p'], 15: ['', 'r'], 16: ['', 'm'], 17: ['', 'b'], 18: ['p', 's'], 19: ['', 's'], 20: ['', 'ss'], 22: ['', 'j'], 23: ['', 'ch'], 24: ['', 'k'], 25: ['', 't'], 26: ['', 'p'], 27: ['', ''] };
function romanize(text) {
  const chars = [...text];
  let out = '', carry = null;
  chars.forEach((c, i) => {
    if (!isSyl(c)) { out += c; carry = null; return; }
    const [l, v, t] = decompose(c);
    let init = R_CHO[l];
    if (carry !== null) { init = carry; carry = null; }
    else if (l === 5 && out.endsWith('l')) init = 'l';
    const nx = chars[i + 1];
    let fin = R_JONG[t];
    if (t && nx && isSyl(nx)) {
      const nl = decompose(nx)[0];
      if (nl === 11 && LIAISON[t]) { [fin, carry] = LIAISON[t]; }
      else if (nl === 2 && fin === 'l') { carry = 'l'; } /* ㄹ+ㄴ → ll: 설날 → seollal */
      else if (nl === 2 || nl === 6) { fin = { k: 'ng', t: 'n', p: 'm' }[fin] || fin; } /* mũi hóa: 합니다 → hamnida */
      else if (nl === 5 && fin === 'n') { fin = 'l'; carry = 'l'; } /* ㄴ+ㄹ → ll: 신라 → silla */
    }
    out += init + R_JUNG[v] + fin;
  });
  return out;
}

/* ---------- Từ vựng: Hangul | Hán tự (từ Hán Hàn) | âm Hán Việt | nghĩa | cấp TOPIK | chủ đề ---------- */
const KO_VOCAB_RAW = `
안녕하세요|||xin chào|1|chao
감사합니다|||cảm ơn|1|chao
죄송합니다|||xin lỗi (trang trọng)|1|chao
네|||vâng|1|chao
아니요|||không|1|chao
이름|||tên|1|chao
친구|親舊|thân cựu|bạn bè|1|chao
선생님|||thầy cô giáo|1|hoc
학생|學生|học sinh|học sinh|1|hoc
학교|學校|học hiệu|trường học|1|hoc
대학교|大學校|đại học hiệu|trường đại học|1|hoc
책|冊|sách|sách|1|hoc
한국어|韓國語|hàn quốc ngữ|tiếng Hàn|1|hoc
공부|工夫|công phu|việc học|1|hoc
가족|家族|gia tộc|gia đình|1|giadinh
아버지|||bố|1|giadinh
어머니|||mẹ|1|giadinh
형|兄|huynh|anh trai (em trai gọi)|1|giadinh
누나|||chị gái (em trai gọi)|1|giadinh
동생|同生|đồng sinh|em|1|giadinh
아이|||đứa trẻ|1|giadinh
하나|||một (số thuần Hàn)|1|so
둘|||hai (số thuần Hàn)|1|so
일|一|nhất|một (số Hán Hàn)|1|so
이|二|nhị|hai (số Hán Hàn)|1|so
오늘|||hôm nay|1|so
내일|來日|lai nhật|ngày mai|1|so
어제|||hôm qua|1|so
시간|時間|thời gian|thời gian; tiếng đồng hồ|1|so
주말|週末|chu mạt|cuối tuần|1|so
매일|每日|mỗi nhật|mỗi ngày|1|so
밥|||cơm|1|an
물|||nước|1|an
먹다|||ăn|1|an
마시다|||uống|1|an
고기|||thịt|1|an
과일|||hoa quả|1|an
커피|||cà phê|1|an
식당|食堂|thực đường|quán ăn|1|an
맛있다|||ngon|1|an
사다|||mua|1|mua
돈|||tiền|1|mua
비싸다|||đắt|1|mua
싸다|||rẻ|1|mua
가게|||cửa hàng|1|mua
옷|||quần áo|1|mua
시장|市場|thị trường|chợ|1|mua
가다|||đi|1|di
오다|||đến|1|di
역|驛|dịch|ga tàu|1|di
버스|||xe buýt|1|di
지하철|地下鐵|địa hạ thiết|tàu điện ngầm|1|di
한국|韓國|hàn quốc|Hàn Quốc|1|di
병원|病院|bệnh viện|bệnh viện|1|suckhoe
눈|||mắt; tuyết|1|suckhoe
손|||tay|1|suckhoe
아프다|||đau, ốm|1|suckhoe
날씨|||thời tiết|1|troi
비|||mưa|1|troi
덥다|||nóng|1|troi
춥다|||lạnh|1|troi
산|山|sơn|núi|1|troi
영화|映畫|ánh họa|phim|1|sothich
음악|音樂|âm nhạc|âm nhạc|1|sothich
좋아하다|||thích|1|sothich
보다|||xem, nhìn|1|sothich
사진|寫眞|tả chân|ảnh|1|sothich
집|||nhà|1|nha
방|房|phòng|căn phòng|1|nha
책상|冊床|sách sàng|bàn học|1|nha
전화|電話|điện thoại|điện thoại|1|nha
회사|會社|hội xã|công ty|1|viec
회사원|會社員|hội xã viên|nhân viên công ty|1|viec
의사|醫師|y sư|bác sĩ|1|viec
기쁘다|||vui|1|camxuc
행복|幸福|hạnh phúc|hạnh phúc|1|camxuc
소개|紹介|thiệu giới|giới thiệu|2|chao
약속|約束|ước thúc|lời hẹn, cuộc hẹn|2|chao
인사|人事|nhân sự|lời chào hỏi|2|chao
부모|父母|phụ mẫu|bố mẹ|2|giadinh
결혼|結婚|kết hôn|kết hôn|2|giadinh
할머니|||bà|2|giadinh
시험|試驗|thí nghiệm|kỳ thi|2|hoc
숙제|宿題|túc đề|bài tập về nhà|2|hoc
문화|文化|văn hóa|văn hóa|2|hoc
역사|歷史|lịch sử|lịch sử|2|hoc
도서관|圖書館|đồ thư quán|thư viện|2|hoc
직업|職業|chức nghiệp|nghề nghiệp|2|viec
회의|會議|hội nghị|cuộc họp|2|viec
월급|月給|nguyệt cấp|lương tháng|2|viec
준비|準備|chuẩn bị|chuẩn bị|2|viec
공항|空港|không cảng|sân bay|2|di
여행|旅行|lữ hành|du lịch|2|di
지도|地圖|địa đồ|bản đồ|2|di
교통|交通|giao thông|giao thông|2|di
운전|運轉|vận chuyển|lái xe|2|di
음식|飮食|ẩm thực|đồ ăn|2|an
과자|菓子|quả tử|bánh kẹo|2|an
가격|價格|giá cách|giá cả|2|mua
선물|膳物|thiện vật|quà tặng|2|mua
약|藥|dược|thuốc|2|suckhoe
감기|感氣|cảm khí|cảm cúm|2|suckhoe
건강|健康|kiện khang|sức khỏe|2|suckhoe
계절|季節|quý tiết|mùa|2|troi
바다|||biển|2|troi
취미|趣味|thú vị|sở thích|2|sothich
운동|運動|vận động|thể thao, tập thể dục|2|sothich
부엌|||nhà bếp|2|nha
냉장고|冷藏庫|lãnh tàng khố|tủ lạnh|2|nha
걱정|||lo lắng|2|camxuc
친절|親切|thân thiết|tử tế, thân thiện|2|camxuc
경험|經驗|kinh nghiệm|kinh nghiệm|3|viec
노력|努力|nỗ lực|nỗ lực|3|viec
책임|責任|trách nhiệm|trách nhiệm|3|viec
환경|環境|hoàn cảnh|môi trường|3|troi
자연|自然|tự nhiên|thiên nhiên|3|troi
관계|關係|quan hệ|quan hệ|3|chao
상담|相談|tương đàm|tư vấn|3|chao
미래|未來|vị lai|tương lai|3|so
최근|最近|tối cận|gần đây|3|so
유학|留學|lưu học|du học|3|hoc
전공|專攻|chuyên công|chuyên ngành|3|hoc
성적|成績|thành tích|thành tích học tập|3|hoc
세계|世界|thế giới|thế giới|3|di
국제|國際|quốc tế|quốc tế|3|di
할인|割引|cát dẫn|giảm giá|3|mua
저축|貯蓄|trữ súc|tiết kiệm|3|mua
재료|材料|tài liệu|nguyên liệu|3|an
영양|營養|dinh dưỡng|dinh dưỡng|3|an
감동|感動|cảm động|cảm động|3|camxuc
긴장|緊張|khẩn trương|căng thẳng, hồi hộp|3|camxuc
자신감|自信感|tự tín cảm|sự tự tin|3|camxuc
경기|競技|cạnh kỹ|trận đấu|3|sothich
이웃|||hàng xóm|3|nha
월세|月貰|nguyệt thế|tiền thuê nhà theo tháng|3|nha
정치|政治|chính trị|chính trị|4|viec
경쟁|競爭|cạnh tranh|cạnh tranh|4|viec
계약|契約|khế ước|hợp đồng|4|viec
자원|資源|tư nguyên|tài nguyên|4|troi
오염|汚染|ô nhiễm|ô nhiễm|4|troi
기후|氣候|khí hậu|khí hậu|4|troi
전통|傳統|truyền thống|truyền thống|4|hoc
철학|哲學|triết học|triết học|4|hoc
개념|槪念|khái niệm|khái niệm|4|hoc
소비|消費|tiêu phí|tiêu dùng|4|mua
증상|症狀|chứng trạng|triệu chứng|4|suckhoe
치료|治療|trị liệu|điều trị|4|suckhoe
관광|觀光|quan quang|du lịch tham quan|4|di
교외|郊外|giao ngoại|ngoại ô|4|di
세대|世代|thế đại|thế hệ|4|giadinh
친척|親戚|thân thích|họ hàng|4|giadinh
만족|滿足|mãn túc|hài lòng|4|camxuc
겸손|謙遜|khiêm tốn|khiêm tốn|4|camxuc
감상|鑑賞|giám thưởng|thưởng thức|4|sothich
시설|施設|thi thiết|cơ sở vật chất|4|nha
협상|協商|hiệp thương|đàm phán|4|chao
모순|矛盾|mâu thuẫn|mâu thuẫn|5|camxuc
신중|愼重|thận trọng|thận trọng|5|camxuc
애매|曖昧|ái muội|mơ hồ|5|camxuc
번영|繁榮|phồn vinh|phồn vinh|5|viec
공헌|貢獻|cống hiến|cống hiến|5|viec
타협|妥協|thỏa hiệp|thỏa hiệp|5|viec
투자|投資|đầu tư|đầu tư|5|viec
파악|把握|bả ác|nắm bắt|5|hoc
논리|論理|luận lý|logic|5|hoc
면역|免疫|miễn dịch|miễn dịch|5|suckhoe
생태계|生態系|sinh thái hệ|hệ sinh thái|5|troi
사치|奢侈|xa xỉ|xa xỉ|5|mua
풍습|風習|phong tập|phong tục|5|sothich
효도|孝道|hiếu đạo|lòng hiếu thảo|5|giadinh
주거|住居|trú cư|nhà ở, cư trú|5|nha
찰나|刹那|sát na|khoảnh khắc|6|so
추이|推移|suy di|xu hướng biến đổi|6|so
계몽|啓蒙|khải mông|khai sáng|6|hoc
고사성어|故事成語|cố sự thành ngữ|thành ngữ điển tích|6|hoc
부패|腐敗|hủ bại|tham nhũng; thối rữa|6|viec
독점|獨占|độc chiếm|độc quyền|6|viec
조치|措置|thố trí|biện pháp|6|viec
각오|覺悟|giác ngộ|quyết tâm, sẵn sàng|6|camxuc
허탈|虛脫|hư thoát|trống rỗng, hụt hẫng|6|camxuc
가뭄|||hạn hán|6|troi
부임|赴任|phó nhiệm|nhận nhiệm sở|6|di
풍류|風流|phong lưu|thú phong lưu tao nhã|6|sothich
식견|識見|thức kiến|hiểu biết sâu rộng|6|hoc
분석|分析|phân tích|phân tích|4|hoc
가설|假說|giả thuyết|giả thuyết|4|hoc
무역|貿易|mậu dịch|thương mại|4|viec
긴급|緊急|khẩn cấp|khẩn cấp|4|suckhoe
절약|節約|tiết ước|tiết kiệm|4|mua
성실|誠實|thành thực|chân thành, chăm chỉ|5|camxuc
관용|寬容|khoan dung|khoan dung|5|camxuc
우울|憂鬱|ưu uất|u sầu|5|camxuc
개요|槪要|khái yếu|tóm tắt|5|hoc
도태|淘汰|đào thải|đào thải|5|viec
철회|撤回|triệt hồi|rút lại|5|viec
순환|循環|tuần hoàn|tuần hoàn|5|troi
고갈|枯渴|khô khát|cạn kiệt|5|troi
상속|相續|tương tục|thừa kế|5|giadinh
우회|迂廻|vu hồi|đi đường vòng|5|di
시사|示唆|thị toa|gợi ý, ám chỉ|6|hoc
간과|看過|khán quá|bỏ qua, xem nhẹ|6|hoc
천명|闡明|xiển minh|tuyên bố rõ ràng|6|viec
반추|反芻|phản sô|nghiền ngẫm|6|hoc
처세|處世|xử thế|cách đối nhân xử thế|6|chao
기우|杞憂|kỷ ưu|lo hão|6|camxuc
담백|淡白|đạm bạch|thanh đạm|6|an
한적|閑寂|nhàn tịch|yên tĩnh, vắng vẻ|6|nha
진수성찬|珍羞盛饌|trân tu thịnh soạn|mâm cao cỗ đầy|6|an
안목|眼目|nhãn mục|con mắt thẩm định|6|sothich
`;
const KO_VOCAB = KO_VOCAB_RAW.trim().split('\n').map(l => {
  const [w, hanja, hv, vi, lvl, topic] = l.split('|');
  return { w, hanja, hv, vi, lvl: +lvl, topic };
});

/* ---------- Ngữ pháp TOPIK ----------
   "+" trước token = viết liền với từ trước (trợ từ, đuôi câu). Phiên âm được tạo tự động. */
const KO_GRAMMAR = [
  // TOPIK 1
  { id: 'ko-ieyo', level: 1, cat: 'Câu cơ bản', title: '이에요/예요 – là', pattern: 'N + 이에요 (có patchim) / 예요 (không patchim)',
    points: ['Danh từ kết thúc bằng phụ âm (có patchim) + 이에요: 학생이에요.', 'Danh từ kết thúc bằng nguyên âm + 예요: 의사예요.', 'Dạng trang trọng: 입니다; phủ định: 이/가 아니에요.'],
    examples: [
      ['저 +는 학생 +[이에요] .', '', 'Tôi là học sinh.'],
      ['이것 +은 책 +[이에요] .', '', 'Đây là quyển sách.'],
      ['제 이름 +은 민수 +[예요] .', '', 'Tên tôi là Minsu.'],
      ['저 +는 베트남 사람 +[이에요] .', '', 'Tôi là người Việt Nam.'],
      ['여기 +는 학교 +[예요] .', '', 'Đây là trường học.'],
    ], distractors: ['이에요', '예요', '이다', '에요'] },
  { id: 'ko-eunneun', level: 1, cat: 'Trợ từ', title: '은/는 – trợ từ chủ đề', pattern: 'N + 은 (có patchim) / 는 (không patchim)',
    points: ['Đánh dấu chủ đề câu chuyện, hay dùng khi giới thiệu, so sánh, đối chiếu.', 'Có patchim → 은 (선생님은); không patchim → 는 (저는).', 'Tương tự は trong tiếng Nhật.'],
    examples: [
      ['저 +[는] 학생 +이에요 .', '', 'Tôi là học sinh.'],
      ['선생님 +[은] 한국 사람 +이에요 .', '', 'Thầy giáo là người Hàn Quốc.'],
      ['오늘 +[은] 날씨 +가 좋아요 .', '', 'Hôm nay thời tiết đẹp.'],
      ['제 친구 +[는] 의사 +예요 .', '', 'Bạn tôi là bác sĩ.'],
    ], distractors: ['은', '는', '을', '를', '에'] },
  { id: 'ko-iga', level: 1, cat: 'Trợ từ', title: '이/가 – trợ từ chủ ngữ', pattern: 'N + 이 (có patchim) / 가 (không patchim)',
    points: ['Đánh dấu chủ ngữ, thông tin mới, hay đi với 있다/없다, 좋다, 아프다.', 'Có patchim → 이; không patchim → 가.', 'Đặc biệt: 저 + 가 → 제가, 나 + 가 → 내가, 누구 + 가 → 누가.'],
    examples: [
      ['고양이 +[가] 있어요 .', '', 'Có con mèo.'],
      ['동생 +[이] 아파요 .', '', 'Em tôi bị ốm.'],
      ['비 +[가] 와요 .', '', 'Trời mưa.'],
      ['날씨 +[가] 좋아요 .', '', 'Thời tiết đẹp.'],
      ['책상 위 +에 책 +[이] 있어요 .', '', 'Trên bàn có quyển sách.'],
    ], distractors: ['이', '가', '을', '를', '에서'] },
  { id: 'ko-eulreul', level: 1, cat: 'Trợ từ', title: '을/를 – trợ từ tân ngữ', pattern: 'N + 을 (có patchim) / 를 (không patchim) + V',
    points: ['Đánh dấu tân ngữ trực tiếp của động từ.', 'Trật tự câu: Chủ ngữ – Tân ngữ – Động từ (động từ cuối câu).', 'Khẩu ngữ hay lược bỏ trợ từ này.'],
    examples: [
      ['저 +는 밥 +[을] 먹어요 .', '', 'Tôi ăn cơm.'],
      ['커피 +[를] 마셔요 .', '', 'Tôi uống cà phê.'],
      ['한국어 +[를] 공부해요 .', '', 'Tôi học tiếng Hàn.'],
      ['영화 +[를] 봐요 .', '', 'Tôi xem phim.'],
      ['책 +[을] 읽어요 .', '', 'Tôi đọc sách.'],
    ], distractors: ['을', '를', '이', '가', '에'] },
  { id: 'ko-e', level: 1, cat: 'Trợ từ', title: '에 – nơi đến, thời gian, nơi tồn tại', pattern: 'Nơi/giờ + 에 + 가다・오다・있다…',
    points: ['Điểm đến với 가다, 오다: 학교에 가요.', 'Thời điểm: 일곱 시에, 주말에.', 'Nơi tồn tại với 있다/없다: 집에 있어요.'],
    examples: [
      ['학교 +[에] 가요 .', '', 'Tôi đi đến trường.'],
      ['일곱 시 +[에] 일어나요 .', '', 'Tôi dậy lúc 7 giờ.'],
      ['집 +[에] 있어요 .', '', 'Tôi ở nhà.'],
      ['주말 +[에] 친구 +를 만나요 .', '', 'Cuối tuần tôi gặp bạn.'],
    ], distractors: ['에서', '을', '는', '도'] },
  { id: 'ko-eseo', level: 1, cat: 'Trợ từ', title: '에서 – nơi diễn ra hành động', pattern: 'Nơi + 에서 + V (hành động)',
    points: ['Nơi xảy ra hành động: 도서관에서 공부해요.', 'Phân biệt: 에 cho đích đến / tồn tại, 에서 cho hành động.', '에서 còn nghĩa “từ” (điểm xuất phát): 베트남에서 왔어요.'],
    examples: [
      ['도서관 +[에서] 공부해요 .', '', 'Tôi học ở thư viện.'],
      ['식당 +[에서] 밥 +을 먹어요 .', '', 'Tôi ăn cơm ở quán.'],
      ['회사 +[에서] 일해요 .', '', 'Tôi làm việc ở công ty.'],
      ['공원 +[에서] 운동해요 .', '', 'Tôi tập thể dục ở công viên.'],
    ], distractors: ['에', '을', '는', '도'] },
  { id: 'ko-ayo', level: 1, cat: 'Đuôi câu', title: '아요/어요/해요 – thì hiện tại lịch sự', pattern: 'Thân + 아요 (ㅏ,ㅗ) / 어요 (nguyên âm khác) / 하다 → 해요',
    points: ['Nguyên âm cuối của thân là ㅏ, ㅗ → 아요; còn lại → 어요; 하다 → 해요.', 'Rút gọn: 가+아요 → 가요, 보+아요 → 봐요, 마시+어요 → 마셔요, 배우+어요 → 배워요.', 'Đây là đuôi lịch sự thông dụng nhất trong giao tiếp.'],
    examples: [
      ['저 +는 학교 +에 [가요] .', '', 'Tôi đi học.'],
      ['물 +을 [마셔요] .', '', 'Tôi uống nước.'],
      ['밥 +을 [먹어요] .', '', 'Tôi ăn cơm.'],
      ['한국어 +를 [공부해요] .', '', 'Tôi học tiếng Hàn.'],
      ['친구 +를 [만나요] .', '', 'Tôi gặp bạn.'],
    ], distractors: ['가요', '마셔요', '먹어요', '공부해요', '만나요', '먹아요', '마시아요', '가어요'] },
  { id: 'ko-an', level: 1, cat: 'Phủ định', title: '안 – không', pattern: '안 + V/A · N 안 하다',
    points: ['Đặt 안 trước động từ/tính từ: 안 마셔요.', 'Động từ dạng N하다: N + 안 + 해요 (공부 안 해요).', 'Dạng dài, trang trọng hơn: V/A + 지 않아요. 못 = không thể.'],
    examples: [
      ['저 +는 커피 +를 [안] 마셔요 .', '', 'Tôi không uống cà phê.'],
      ['오늘 +은 [안] 바빠요 .', '', 'Hôm nay tôi không bận.'],
      ['동생 +은 고기 +를 [안] 먹어요 .', '', 'Em tôi không ăn thịt.'],
      ['내일 +은 학교 +에 [안] 가요 .', '', 'Ngày mai tôi không đi học.'],
    ], distractors: ['잘', '더', '다', '또'] },
  { id: 'ko-past', level: 1, cat: 'Đuôi câu', title: '았/었어요 – thì quá khứ', pattern: 'Thân + 았어요 / 었어요 · 하다 → 했어요',
    points: ['Quy tắc giống 아요/어요: ㅏ,ㅗ → 았어요; còn lại → 었어요.', 'Rút gọn: 가 → 갔어요, 보 → 봤어요, 마시 → 마셨어요.', '하다 → 했어요.'],
    examples: [
      ['어제 영화 +를 [봤어요] .', '', 'Hôm qua tôi đã xem phim.'],
      ['아침 +에 빵 +을 [먹었어요] .', '', 'Buổi sáng tôi đã ăn bánh mì.'],
      ['작년 +에 한국 +에 [갔어요] .', '', 'Năm ngoái tôi đã đi Hàn Quốc.'],
      ['주말 +에 청소 +를 [했어요] .', '', 'Cuối tuần tôi đã dọn dẹp.'],
    ], distractors: ['봐요', '먹어요', '가요', '해요', '봤어요', '먹었어요', '갔어요', '했어요'] },
  // TOPIK 2
  { id: 'ko-goshipda', level: 2, cat: 'Mong muốn', title: '고 싶다 – muốn', pattern: 'V + 고 싶어요',
    points: ['Diễn tả mong muốn của người nói (hoặc hỏi người nghe).', 'Ngôi thứ ba dùng 고 싶어하다: 동생이 가고 싶어해요.', 'Phủ định: 고 싶지 않아요.'],
    examples: [
      ['한국 +에 [가고] 싶어요 .', '', 'Tôi muốn đi Hàn Quốc.'],
      ['비빔밥 +을 [먹고] 싶어요 .', '', 'Tôi muốn ăn bibimbap.'],
      ['새 옷 +을 [사고] 싶어요 .', '', 'Tôi muốn mua quần áo mới.'],
      ['주말 +에 [쉬고] 싶어요 .', '', 'Cuối tuần tôi muốn nghỉ ngơi.'],
    ], distractors: ['가서', '먹어서', '사서', '쉬어서', '가면', '먹으면'] },
  { id: 'ko-future', level: 2, cat: 'Đuôi câu', title: '(으)ㄹ 거예요 – sẽ', pattern: 'Thân không patchim + ㄹ 거예요 / có patchim + 을 거예요',
    points: ['Dự định hoặc phỏng đoán về tương lai.', '가다 → 갈 거예요; 먹다 → 먹을 거예요.', 'Thân kết thúc bằng ㄹ giữ nguyên: 살다 → 살 거예요.'],
    examples: [
      ['내일 친구 +를 [만날] 거예요 .', '', 'Ngày mai tôi sẽ gặp bạn.'],
      ['주말 +에 영화 +를 [볼] 거예요 .', '', 'Cuối tuần tôi sẽ xem phim.'],
      ['저녁 +에 비빔밥 +을 [먹을] 거예요 .', '', 'Buổi tối tôi sẽ ăn bibimbap.'],
      ['내년 +에 한국 +에 [갈] 거예요 .', '', 'Năm sau tôi sẽ đi Hàn Quốc.'],
    ], distractors: ['만난', '본', '먹은', '간', '만나는', '보는'] },
  { id: 'ko-go', level: 2, cat: 'Liên kết', title: '고 – và, rồi', pattern: 'V/A + 고 + V/A',
    points: ['Nối hai hành động/tính chất ngang hàng: và.', 'Nối hai hành động theo thứ tự: … rồi …', 'Danh từ: N(이)고.'],
    examples: [
      ['밥 +을 [먹고] 커피 +를 마셔요 .', '', 'Tôi ăn cơm rồi uống cà phê.'],
      ['저 +는 학생 +[이고] 동생 +은 회사원 +이에요 .', '', 'Tôi là học sinh, còn em tôi là nhân viên công ty.'],
      ['숙제 +를 [하고] 잤어요 .', '', 'Tôi làm bài tập rồi đi ngủ.'],
      ['날씨 +가 [춥고] 바람 +이 불어요 .', '', 'Trời lạnh và có gió.'],
    ], distractors: ['먹지만', '이지만', '하지만', '춥지만', '먹어서'] },
  { id: 'ko-jiman', level: 2, cat: 'Liên kết', title: '지만 – nhưng', pattern: 'V/A + 지만',
    points: ['Nối hai vế đối lập: … nhưng …', 'Dùng được với quá khứ: 먹었지만.', 'Tương đương 그렇지만 khi đứng đầu câu.'],
    examples: [
      ['한국어 +는 [어렵지만] 재미있어요 .', '', 'Tiếng Hàn khó nhưng thú vị.'],
      ['비 +가 [오지만] 학교 +에 가요 .', '', 'Trời mưa nhưng tôi vẫn đi học.'],
      ['이 옷 +은 [예쁘지만] 비싸요 .', '', 'Cái áo này đẹp nhưng đắt.'],
      ['많이 [먹었지만] 배 +가 고파요 .', '', 'Đã ăn nhiều rồi nhưng vẫn đói.'],
    ], distractors: ['어렵고', '오고', '예쁘고', '먹었고', '어려워서'] },
  { id: 'ko-aseo', level: 2, cat: 'Liên kết', title: '아서/어서 – vì; rồi (trình tự)', pattern: 'V/A + 아서 / 어서',
    points: ['Nguyên nhân – kết quả: 아파서 못 가요.', 'Trình tự gắn liền: 친구를 만나서 (gặp bạn rồi cùng…).', 'Không dùng quá khứ trước 아서/어서, không dùng mệnh lệnh/rủ rê ở vế sau.'],
    examples: [
      ['배 +가 [아파서] 병원 +에 갔어요 .', '', 'Vì đau bụng nên tôi đã đi bệnh viện.'],
      ['시간 +이 [없어서] 못 가요 .', '', 'Vì không có thời gian nên tôi không đi được.'],
      ['친구 +를 [만나서] 영화 +를 봤어요 .', '', 'Tôi gặp bạn rồi cùng xem phim.'],
      ['날씨 +가 [더워서] 에어컨 +을 켰어요 .', '', 'Vì trời nóng nên tôi bật điều hòa.'],
    ], distractors: ['아프고', '없고', '만나고', '덥고', '아프지만'] },
  { id: 'ko-seyo', level: 2, cat: 'Kính ngữ', title: '(으)세요 – mời, hãy (lịch sự)', pattern: 'Thân không patchim + 세요 / có patchim + 으세요',
    points: ['Yêu cầu, mời lịch sự hoặc kính ngữ hiện tại.', '가다 → 가세요; 읽다 → 읽으세요.', 'Đặc biệt: 먹다 → 드세요, 자다 → 주무세요, 있다 → 계세요.'],
    examples: [
      ['여기 +에 [앉으세요] .', '', 'Mời ngồi đây.'],
      ['천천히 [말씀하세요] .', '', 'Xin hãy nói từ từ.'],
      ['안녕히 [가세요] .', '', 'Chào bạn (nói với người ra về).'],
      ['이 책 +을 [읽으세요] .', '', 'Hãy đọc quyển sách này.'],
    ], distractors: ['앉아요', '말해요', '가요', '읽어요', '앉세요', '읽세요'] },
  { id: 'ko-goitda', level: 2, cat: 'Thì', title: '고 있다 – đang', pattern: 'V + 고 있어요',
    points: ['Hành động đang diễn ra.', 'Quá khứ tiếp diễn: 고 있었어요.', 'Kính ngữ: 고 계세요.'],
    examples: [
      ['지금 비 +가 [오고] 있어요 .', '', 'Bây giờ trời đang mưa.'],
      ['동생 +은 텔레비전 +을 [보고] 있어요 .', '', 'Em tôi đang xem ti vi.'],
      ['저 +는 한국어 +를 [배우고] 있어요 .', '', 'Tôi đang học tiếng Hàn.'],
      ['엄마 +는 요리 +를 [하고] 있어요 .', '', 'Mẹ đang nấu ăn.'],
    ], distractors: ['와서', '봐서', '배워서', '해서', '오면'] },
  // TOPIK 3
  { id: 'ko-myeon', level: 3, cat: 'Điều kiện', title: '(으)면 – nếu', pattern: 'Thân không patchim/ㄹ + 면 / có patchim + 으면',
    points: ['Điều kiện, giả định: nếu… thì…', '가다 → 가면; 있다 → 있으면; 살다 → 살면.', 'Vế sau có thể là mong muốn, dự định, mệnh lệnh.'],
    examples: [
      ['비 +가 [오면] 집 +에 있을 거예요 .', '', 'Nếu trời mưa tôi sẽ ở nhà.'],
      ['시간 +이 [있으면] 같이 가요 .', '', 'Nếu có thời gian thì đi cùng nhé.'],
      ['한국 +에 [가면] 김치 +를 먹고 싶어요 .', '', 'Nếu đi Hàn Quốc tôi muốn ăn kimchi.'],
      ['열심히 [공부하면] 합격할 거예요 .', '', 'Nếu học chăm chỉ bạn sẽ đỗ.'],
    ], distractors: ['와서', '있어서', '가서', '공부해서', '오지만'] },
  { id: 'ko-sueitda', level: 3, cat: 'Khả năng', title: '(으)ㄹ 수 있다/없다 – có thể / không thể', pattern: 'V + (으)ㄹ 수 있어요 / 없어요',
    points: ['Năng lực hoặc khả năng xảy ra.', '하다 → 할 수 있어요; 먹다 → 먹을 수 있어요.', 'Phủ định: (으)ㄹ 수 없어요 = 못 + V.'],
    examples: [
      ['저 +는 한국어 +를 [할] 수 있어요 .', '', 'Tôi có thể nói tiếng Hàn.'],
      ['수영 +을 [할] 수 없어요 .', '', 'Tôi không biết bơi.'],
      ['내일 [올] 수 있어요 ?', '', 'Mai bạn đến được không?'],
      ['이 음식 +은 [먹을] 수 있어요 .', '', 'Món này tôi ăn được.'],
    ], distractors: ['한', '하는', '온', '오는', '먹은', '먹는'] },
  { id: 'ko-aya', level: 3, cat: 'Nghĩa vụ', title: '아야/어야 하다 – phải', pattern: 'V/A + 아야/어야 해요',
    points: ['Nghĩa vụ, sự cần thiết.', 'Quy tắc 아/어 giống 아요/어요: 일어나야, 먹어야, 해야.', 'Có thể thay 하다 bằng 되다: 가야 돼요.'],
    examples: [
      ['내일 일찍 [일어나야] 해요 .', '', 'Mai tôi phải dậy sớm.'],
      ['숙제 +를 [해야] 해요 .', '', 'Tôi phải làm bài tập.'],
      ['약 +을 [먹어야] 해요 .', '', 'Bạn phải uống thuốc.'],
      ['여권 +을 [가져가야] 해요 .', '', 'Phải mang theo hộ chiếu.'],
    ], distractors: ['일어나서', '해서', '먹어서', '가져가서', '일어나고'] },
  { id: 'ko-ttaemune', level: 3, cat: 'Lý do', title: '기 때문에 – bởi vì', pattern: 'V/A + 기 때문에 · N + 때문에',
    points: ['Nêu lý do rõ ràng, nhấn mạnh hơn 아서/어서.', 'Dùng được với quá khứ: 먹었기 때문에.', 'Không dùng với mệnh lệnh, rủ rê ở vế sau.'],
    examples: [
      ['비 +가 [오기] 때문에 못 가요 .', '', 'Vì trời mưa nên tôi không đi được.'],
      ['시험 +이 [있기] 때문에 공부해요 .', '', 'Vì có bài thi nên tôi học.'],
      ['너무 [피곤하기] 때문에 일찍 잤어요 .', '', 'Vì quá mệt nên tôi đã ngủ sớm.'],
      ['길 +이 [막히기] 때문에 늦었어요 .', '', 'Vì tắc đường nên tôi đến muộn.'],
    ], distractors: ['오고', '있고', '피곤하고', '막히고', '오면'] },
  { id: 'ko-neunde', level: 3, cat: 'Liên kết', title: '는데/(으)ㄴ데 – bối cảnh, nhưng', pattern: 'V + 는데 · A + (으)ㄴ데',
    points: ['Nêu bối cảnh trước khi đề nghị, hỏi: 비가 오는데 우산 있어요?', 'Đối lập nhẹ: 예쁜데 비싸요 (đẹp nhưng đắt).', 'Động từ dùng 는데, tính từ dùng (으)ㄴ데.'],
    examples: [
      ['지금 비 +가 [오는데] 우산 +이 있어요 ?', '', 'Bây giờ trời đang mưa, bạn có ô không?'],
      ['이 옷 +은 [예쁜데] 너무 비싸요 .', '', 'Cái áo này đẹp nhưng đắt quá.'],
      ['배 +가 [고픈데] 밥 +을 먹으러 갈까요 ?', '', 'Đói bụng rồi, mình đi ăn cơm nhé?'],
      ['한국어 +를 [공부하는데] 아주 재미있어요 .', '', 'Tôi đang học tiếng Hàn, rất thú vị.'],
    ], distractors: ['오고', '예쁘고', '고프고', '공부하고', '오면'] },
  // TOPIK 4
  { id: 'ko-ado', level: 4, cat: 'Nhượng bộ', title: '아도/어도 – dù', pattern: 'V/A + 아도/어도',
    points: ['Giả định nhượng bộ: dù… vẫn…', 'Hay đi với 아무리: 아무리 먹어도 (dù ăn bao nhiêu).', '하다 → 해도.'],
    examples: [
      ['비 +가 [와도] 갈 거예요 .', '', 'Dù trời mưa tôi vẫn sẽ đi.'],
      ['아무리 [먹어도] 배 +가 고파요 .', '', 'Dù ăn bao nhiêu vẫn đói.'],
      ['[바빠도] 꼭 연락하세요 .', '', 'Dù bận cũng nhất định liên lạc nhé.'],
      ['[비싸도] 사고 싶어요 .', '', 'Dù đắt tôi vẫn muốn mua.'],
    ], distractors: ['와서', '먹어서', '바빠서', '비싸서', '오면'] },
  { id: 'ko-jeogi', level: 4, cat: 'Kinh nghiệm', title: '(으)ㄴ 적이 있다 – đã từng', pattern: 'V + (으)ㄴ 적이 있어요 / 없어요',
    points: ['Kinh nghiệm trong quá khứ.', 'Hay đi với 아/어 보다: 가 본 적이 있어요.', 'Phủ định: (으)ㄴ 적이 없어요 = chưa từng.'],
    examples: [
      ['한국 +에 [간] 적 +이 있어요 .', '', 'Tôi đã từng đi Hàn Quốc.'],
      ['김치 +를 [먹은] 적 +이 있어요 ?', '', 'Bạn đã từng ăn kimchi chưa?'],
      ['그 영화 +를 [본] 적 +이 없어요 .', '', 'Tôi chưa từng xem bộ phim đó.'],
      ['비행기 +를 [탄] 적 +이 있어요 .', '', 'Tôi đã từng đi máy bay.'],
    ], distractors: ['가는', '먹는', '보는', '타는', '갈', '먹을'] },
  { id: 'ko-gedoeda', level: 4, cat: 'Biến đổi', title: '게 되다 – trở nên, được', pattern: 'V/A + 게 되다',
    points: ['Sự thay đổi do hoàn cảnh, không phải ý chí của chủ thể.', 'Hay dùng ở quá khứ: 게 됐어요.'],
    examples: [
      ['한국 회사 +에서 [일하게] 됐어요 .', '', 'Tôi đã được làm việc ở công ty Hàn Quốc.'],
      ['김치 +를 [좋아하게] 됐어요 .', '', 'Tôi đã dần thích kimchi.'],
      ['다음 달 +에 서울 +로 [이사하게] 됐어요 .', '', 'Tháng sau tôi sẽ phải chuyển đến Seoul.'],
      ['한국어 +를 [잘하게] 됐어요 .', '', 'Tôi đã trở nên giỏi tiếng Hàn.'],
    ], distractors: ['일해서', '좋아해서', '이사해서', '잘해서', '일하고'] },
  { id: 'ko-dorok', level: 4, cat: 'Mục đích', title: '도록 – để, sao cho', pattern: 'V + 도록',
    points: ['Mục đích hoặc mức độ: để cho, sao cho.', 'Hay dùng với phủ định: 지 않도록 (để không…).'],
    examples: [
      ['감기 +에 걸리지 [않도록] 조심하세요 .', '', 'Hãy cẩn thận để không bị cảm.'],
      ['잊지 [않도록] 메모하세요 .', '', 'Hãy ghi chú để không quên.'],
      ['뒤 +에서도 잘 [들리도록] 크게 말해 주세요 .', '', 'Hãy nói to để phía sau cũng nghe rõ.'],
      ['늦지 [않도록] 일찍 출발했어요 .', '', 'Tôi xuất phát sớm để không bị muộn.'],
    ], distractors: ['않아서', '않지만', '않고', '않으면'] },
  // TOPIK 5
  { id: 'ko-deorado', level: 5, cat: 'Nhượng bộ', title: '더라도 – dù có… đi nữa', pattern: 'V/A + 더라도',
    points: ['Giả định mạnh hơn 아도/어도: dù điều đó có xảy ra.', 'Vế sau thường là lời khuyên, ý chí.'],
    examples: [
      ['[힘들더라도] 포기하지 마세요 .', '', 'Dù có vất vả cũng đừng bỏ cuộc.'],
      ['비 +가 [오더라도] 행사 +는 진행됩니다 .', '', 'Dù trời mưa, sự kiện vẫn được tiến hành.'],
      ['[실패하더라도] 다시 도전할 거예요 .', '', 'Dù thất bại tôi vẫn sẽ thử lại.'],
      ['시간 +이 [없더라도] 아침 +은 꼭 드세요 .', '', 'Dù không có thời gian cũng nhất định ăn sáng nhé.'],
    ], distractors: ['힘들어서', '오니까', '실패해서', '없어서', '힘들면'] },
  { id: 'ko-ppunmanaanira', level: 5, cat: 'Tăng tiến', title: '(으)ㄹ 뿐만 아니라 – không những… mà còn', pattern: 'V/A + (으)ㄹ 뿐만 아니라',
    points: ['Thêm một thông tin cùng chiều, thường đi với 도 ở vế sau.', 'Danh từ: N뿐만 아니라.'],
    examples: [
      ['그 식당 +은 음식 +이 [맛있을] 뿐만 아니라 값 +도 싸요 .', '', 'Quán đó không những đồ ăn ngon mà giá còn rẻ.'],
      ['그 사람 +은 [똑똑할] 뿐만 아니라 친절해요 .', '', 'Người đó không những thông minh mà còn tử tế.'],
      ['운동 +은 몸 +에 [좋을] 뿐만 아니라 스트레스 +도 줄여 줘요 .', '', 'Thể thao không những tốt cho cơ thể mà còn giảm căng thẳng.'],
    ], distractors: ['맛있는', '똑똑한', '좋은', '맛있어서'] },
  { id: 'ko-barame', level: 5, cat: 'Nguyên nhân', title: '는 바람에 – vì (kết quả xấu)', pattern: 'V + 는 바람에',
    points: ['Nguyên nhân bất ngờ dẫn đến kết quả không mong muốn.', 'Vế sau luôn ở quá khứ; không dùng với tính từ.'],
    examples: [
      ['늦잠 +을 [자는] 바람에 지각했어요 .', '', 'Vì ngủ quên nên tôi đã đi muộn.'],
      ['갑자기 비 +가 [오는] 바람에 옷 +이 다 젖었어요 .', '', 'Vì trời bỗng đổ mưa nên quần áo ướt hết.'],
      ['길 +이 [막히는] 바람에 비행기 +를 놓쳤어요 .', '', 'Vì tắc đường nên tôi bị lỡ máy bay.'],
    ], distractors: ['잔', '온', '막힌', '잘', '올'] },
  { id: 'ko-keonyeong', level: 5, cat: 'Nhấn mạnh', title: '은커녕/기는커녕 – đừng nói đến', pattern: 'N + 은/는커녕 · V + 기는커녕',
    points: ['Phủ định cả điều cơ bản lẫn điều mong đợi: đừng nói…, ngay cả… cũng không.', 'Vế sau hay có 도, 조차, 만.'],
    examples: [
      ['칭찬 +[은커녕] 꾸중 +만 들었어요 .', '', 'Đừng nói được khen, tôi chỉ toàn bị mắng.'],
      ['돈 +을 [모으기는커녕] 빚 +만 늘었어요 .', '', 'Chẳng những không để dành được tiền mà nợ còn tăng.'],
      ['주말 +에 [쉬기는커녕] 더 바빴어요 .', '', 'Cuối tuần chẳng những không được nghỉ mà còn bận hơn.'],
      ['밥 +[은커녕] 물 +도 못 마셨어요 .', '', 'Đừng nói cơm, đến nước tôi cũng chưa uống được.'],
    ], distractors: ['조차', '마저', '만큼', '처럼'] },
  { id: 'ko-dabomyeon', level: 5, cat: 'Điều kiện', title: '다 보면 – cứ… thì sẽ', pattern: 'V + 다 보면 / 다 보니(까)',
    points: ['Lặp lại hoặc kéo dài một hành động thì sẽ dẫn tới kết quả.', '다 보니(까): kết quả đã nhận ra sau khi làm (quá khứ).'],
    examples: [
      ['계속 [연습하다] 보면 잘하게 될 거예요 .', '', 'Cứ luyện tập liên tục thì sẽ giỏi lên.'],
      ['한국 +에 [살다] 보면 한국어 +가 늘어요 .', '', 'Cứ sống ở Hàn thì tiếng Hàn sẽ tiến bộ.'],
      ['이야기 +를 [하다] 보니 시간 +이 늦었어요 .', '', 'Cứ nói chuyện mãi, hóa ra đã muộn rồi.'],
      ['자주 [만나다] 보면 친해질 거예요 .', '', 'Cứ gặp nhau thường xuyên thì sẽ thân.'],
    ], distractors: ['연습해서', '살아서', '해서', '만나서', '연습하면'] },
  // TOPIK 6
  { id: 'ko-jieonjeong', level: 6, cat: 'Lựa chọn', title: '(으)ㄹ지언정 – thà… chứ không', pattern: 'V + (으)ㄹ지언정',
    points: ['Chấp nhận điều xấu ở vế trước, kiên quyết không làm điều ở vế sau.', 'Văn viết, sắc thái mạnh; hay đi với 차라리.'],
    examples: [
      ['[굶을지언정] 남 +의 것 +은 훔치지 않겠다 .', '', 'Thà nhịn đói chứ không lấy trộm của người khác.'],
      ['차라리 [죽을지언정] 비굴하게 살지 않겠다 .', '', 'Thà chết chứ không sống hèn hạ.'],
      ['[실패할지언정] 포기하지는 않겠다 .', '', 'Có thể thất bại chứ nhất định không bỏ cuộc.'],
    ], distractors: ['굶어서', '죽어서', '실패해서', '굶으면'] },
  { id: 'ko-neunhan', level: 6, cat: 'Điều kiện', title: '는 한 – chừng nào còn', pattern: 'V + 는 한',
    points: ['Điều kiện duy trì: chừng nào điều đó còn đúng thì…', 'Hay dùng trong văn viết, lời hứa, quy định.'],
    examples: [
      ['내 +가 [있는] 한 걱정하지 마 .', '', 'Chừng nào còn có tôi thì đừng lo.'],
      ['특별한 일 +이 [없는] 한 참석하겠습니다 .', '', 'Chừng nào không có việc gì đặc biệt, tôi sẽ tham dự.'],
      ['[노력하는] 한 기회 +는 있다 .', '', 'Chừng nào còn nỗ lực thì vẫn còn cơ hội.'],
    ], distractors: ['있던', '없던', '노력한', '있을', '없을'] },
  { id: 'ko-bulguhago', level: 6, cat: 'Nhượng bộ', title: '(으)ㅁ에도 불구하고 – mặc dù', pattern: 'V/A + (으)ㅁ에도 불구하고 · N + 에도 불구하고',
    points: ['Văn viết trang trọng: kết quả trái với dự đoán.', 'Danh hóa bằng (으)ㅁ rồi thêm 에도 불구하고.'],
    examples: [
      ['비 +가 [옴에도] 불구하고 경기 +는 계속되었다 .', '', 'Mặc dù trời mưa, trận đấu vẫn tiếp tục.'],
      ['열심히 [노력했음에도] 불구하고 실패했다 .', '', 'Mặc dù đã nỗ lực hết mình nhưng vẫn thất bại.'],
      ['나이 +가 [많음에도] 불구하고 그 +는 늘 공부한다 .', '', 'Dù tuổi đã cao, ông ấy vẫn luôn học tập.'],
    ], distractors: ['오기', '노력해서', '많아서', '와서'] },
  { id: 'ko-ttareum', level: 6, cat: 'Khiêm tốn', title: '(으)ㄹ 따름이다 – chỉ… mà thôi', pattern: 'V + (으)ㄹ 따름이다',
    points: ['Nhấn mạnh “chỉ có thế, không gì hơn”, sắc thái khiêm tốn, trang trọng.', 'Hay gặp: 감사할 따름입니다 (chỉ biết cảm ơn).'],
    examples: [
      ['저 +는 최선 +을 다했을 [따름] +입니다 .', '', 'Tôi chỉ đã cố gắng hết sức mà thôi.'],
      ['도와주셔서 감사할 [따름] +입니다 .', '', 'Tôi chỉ biết cảm ơn vì đã giúp đỡ.'],
      ['제 의견 +을 말했을 [따름] +입니다 .', '', 'Tôi chỉ nói ý kiến của mình mà thôi.'],
      ['규칙 +대로 했을 [따름] +이다 .', '', 'Chỉ làm theo quy định mà thôi.'],
    ], distractors: ['만큼', '바람', '대로', '정도'] },
  { id: 'ko-maryeon', level: 6, cat: 'Lẽ thường', title: '기 마련이다 – lẽ thường là, ắt sẽ', pattern: 'V/A + 기 마련이다',
    points: ['Diễn tả quy luật tự nhiên, điều đương nhiên sẽ xảy ra.', 'Hay dùng để an ủi, khuyên nhủ: 처음에는 힘들기 마련이에요.'],
    examples: [
      ['사람 +은 누구나 실수하기 [마련] +이다 .', '', 'Con người ai cũng có lúc mắc lỗi là lẽ thường.'],
      ['열심히 하면 좋은 결과 +가 있기 [마련] +이에요 .', '', 'Chăm chỉ thì ắt sẽ có kết quả tốt.'],
      ['시간 +이 지나면 잊혀지기 [마련] +이다 .', '', 'Thời gian trôi qua thì ắt sẽ quên.'],
      ['처음 +에는 누구나 힘들기 [마련] +이에요 .', '', 'Lúc đầu ai cũng thấy khó khăn là lẽ thường.'],
    ], distractors: ['나름', '덕분', '탓', '정도'] },
];

/* ---------- Cấu hình ngôn ngữ ---------- */
window.LANG = {
  id: 'ko', key: 'hanquocflash_progress_v1', brand: 'HànFlash', seal: '한', langName: 'tiếng Hàn',
  tagline: 'Học theo từng khối chữ', speech: 'ko-KR', voiceRe: /^ko/i,
  palette: { muc: 'Chàm đêm', son: 'Mẫu đơn', kim: 'Ngọc bích' },
  hero: {
    eyebrow: '한국어 · Lộ trình TOPIK 1 – 6',
    title: 'Ghép từng <em>khối chữ</em>, nói tròn từng <em>câu</em>.',
    text: 'Học Hangul trong vài ngày, ghép chữ như xếp hình, chọn trợ từ theo patchim, chia đuôi câu tự động và học từ Hán Hàn qua âm Hán Việt. Tiến độ lưu ngay trên máy của bạn.',
    stat: ['40', 'chữ cái Hangul'], glyph: '한',
  },
  tree: { name: 'Cây hoa mộc lan', icon: '꽃', bloom: '#E9C9D9', desc: 'Mỗi câu trả lời đúng là một giọt nước. Cây vươn cành và nở hoa theo tổng XP của bạn.', stages: ['Hạt giống', 'Nảy mầm', 'Vươn cành', 'Đâm nụ', 'Nở hoa', 'Rợp bóng'] },
  levels: [
    { id: 1, name: 'TOPIK 1', short: 'T1', label: 'Sơ cấp 1', desc: 'Trợ từ cơ bản, đuôi câu 아요/어요, phủ định và thì quá khứ.' },
    { id: 2, name: 'TOPIK 2', short: 'T2', label: 'Sơ cấp 2', desc: 'Mong muốn, tương lai, liên kết câu và kính ngữ cơ bản.' },
    { id: 3, name: 'TOPIK 3', short: 'T3', label: 'Trung cấp 1', desc: 'Điều kiện, khả năng, nghĩa vụ và lý do.' },
    { id: 4, name: 'TOPIK 4', short: 'T4', label: 'Trung cấp 2', desc: 'Nhượng bộ, kinh nghiệm, biến đổi và mục đích.' },
    { id: 5, name: 'TOPIK 5', short: 'T5', label: 'Cao cấp 1', desc: 'Cấu trúc nhấn mạnh, nguyên nhân bất ngờ, tăng tiến.' },
    { id: 6, name: 'TOPIK 6', short: 'T6', label: 'Cao cấp 2', desc: 'Văn viết trang trọng, lập luận và lựa chọn dứt khoát.' },
  ],
  levelWord: 'TOPIK',
  icons: { topic: '말', level: '급' },
  topics: {
    chao: { name: 'Chào hỏi & giao tiếp', icon: '인' }, giadinh: { name: 'Gia đình', icon: '가' }, so: { name: 'Số & thời gian', icon: '시' },
    an: { name: 'Ăn uống', icon: '밥' }, mua: { name: 'Mua sắm', icon: '돈' }, hoc: { name: 'Trường học & tri thức', icon: '학' },
    viec: { name: 'Công việc & xã hội', icon: '일' }, di: { name: 'Đi lại & địa điểm', icon: '길' }, suckhoe: { name: 'Cơ thể & sức khỏe', icon: '몸' },
    troi: { name: 'Thời tiết & thiên nhiên', icon: '산' }, sothich: { name: 'Sở thích & giải trí', icon: '놀' }, nha: { name: 'Nhà cửa & đồ vật', icon: '집' },
    camxuc: { name: 'Cảm xúc & tính cách', icon: '맘' },
  },
  vocab: KO_VOCAB, grammar: KO_GRAMMAR, joiner: ' ', hasHanViet: true, readingName: 'phiên âm',
  autoReading: t => romanize(t),
  reading: w => `<span class="pinyin">${romanize(w.w)}</span>${w.hanja ? ` <small class="muted hz">${w.hanja}</small>` : ''}`,
  readingOf: w => romanize(w.w),
  readingQuiz: () => true,
  romanOf: w => romanize(w.w),
  fakeReadings: w => {
    const r = romanize(w.w), out = new Set();
    [[/eo/, 'o'], [/o(?!e)/, 'eo'], [/eu/, 'u'], [/u/, 'eu'], [/ae/, 'e'], [/k/, 'kk'], [/g/, 'k'], [/b/, 'p'], [/d/, 't'], [/j/, 'ch']].forEach(([re, s]) => { if (re.test(r)) out.add(r.replace(re, s)); });
    out.delete(r);
    return [...out].slice(0, 3);
  },
  splitChars: w => {
    if (!w.hanja) return [];
    const hv = w.hv.split(' '), hj = [...w.hanja], sy = [...w.w];
    if (hj.length !== sy.length || hj.length < 2) return [];
    return sy.map((c, i) => ({ c: `${c} ${hj[i]}`, hv: hv[i] }));
  },
  related: w => (w.hanja ? KO_VOCAB.filter(x => x.w !== w.w && x.hanja && [...w.hanja].some(c => x.hanja.includes(c))) : []),
  dictHint: 'Gõ Hangul (학생), phiên âm (haksaeng), Hán tự (學生), nghĩa tiếng Việt hoặc âm Hán Việt (học sinh).',
  hanVietNote: 'Khoảng 60% từ vựng tiếng Hàn là từ Hán Hàn (한자어). Âm Hán Việt giúp người Việt đoán nghĩa các từ này nhanh hơn rất nhiều.',
  aboutLead: 'Ứng dụng học tiếng Hàn miễn phí cho người Việt: lộ trình TOPIK 1–6, nắm Hangul trong vài ngày, chọn trợ từ theo patchim, chia đuôi câu tự động và tận dụng âm Hán Việt cho từ Hán Hàn.',
  method: [
    '<b>Ba ngày đầu: thuộc Hangul.</b> 14 phụ âm, 10 nguyên âm cơ bản, rồi tập ghép khối chữ.',
    '<b>Nắm quy tắc patchim:</b> phụ âm cuối quyết định trợ từ (은/는, 이/가…) và cách phát âm nối.',
    '<b>Mỗi ngày một bài ngữ pháp</b> và luyện chia đuôi câu 아요/어요 cho thật nhuần nhuyễn.',
    '<b>Học từ Hán Hàn qua âm Hán Việt:</b> 학생 = học sinh, 도서관 = đồ thư quán.',
    '<b>Phân biệt hai hệ số:</b> thuần Hàn cho giờ, tuổi, đếm cái; Hán Hàn cho phút, tiền, ngày tháng.',
  ],
  credits: ['Phiên âm theo hệ Romaja quốc ngữ (2000), tự động tạo, có xử lý nối âm cơ bản.', 'Phông chữ: Be Vietnam Pro, Cormorant Garamond, Noto Serif KR (SIL Open Font License).'],
  welcome: [
    { glyph: 'ㄱ', title: 'Chưa biết chữ nào', desc: 'Bắt đầu với bảng chữ Hangul rồi tập ghép chữ.', go: '#/library/hangul' },
    { glyph: '가', title: 'Đã đọc được Hangul', desc: 'Vào bài ngữ pháp đầu tiên của TOPIK 1.', go: '#/lesson/ko-ieyo' },
    { glyph: '二', title: 'Đã học xong TOPIK 1', desc: 'Làm bài vượt cấp TOPIK 1 (12 câu). Đạt 80% sẽ mở TOPIK 2.', go: '#/quiz/placement/1' },
  ],
};
