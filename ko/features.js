/* ===== HànFlash – học liệu & công cụ riêng cho tiếng Hàn ===== */

/* ---------- Tiện ích jamo ---------- */
const lastOf = s => [...s].pop();
const setFinal = (s, t) => { const c = lastOf(s); const [l, v] = decompose(c); return s.slice(0, -1) + compose(l, v, t); };
const finalOf = s => decompose(lastOf(s))[2];
const vowelOf = c => decompose(c)[1];
const J = ch => JUNG.indexOf(ch), T = ch => JONG.indexOf(ch);
const bright = v => [J('ㅏ'), J('ㅗ'), J('ㅑ')].includes(v);

/* ---------- Chia đuôi câu ---------- */
const KVERBS = [
  ['가다', 'đi'], ['오다', 'đến'], ['보다', 'xem'], ['먹다', 'ăn'], ['마시다', 'uống'], ['읽다', 'đọc'], ['앉다', 'ngồi'],
  ['배우다', 'học'], ['만나다', 'gặp'], ['기다리다', 'chờ'], ['공부하다', 'học'], ['일하다', 'làm việc'], ['되다', 'trở thành'],
  ['쉬다', 'nghỉ'], ['보내다', 'gửi'], ['살다', 'sống', 'l'], ['만들다', 'làm, chế tạo', 'l'], ['듣다', 'nghe', 'd'], ['걷다', 'đi bộ', 'd'],
  ['돕다', 'giúp đỡ', 'b'], ['덥다', 'nóng', 'b'], ['춥다', 'lạnh', 'b'], ['어렵다', 'khó', 'b'], ['쓰다', 'viết; dùng', 'eu'],
  ['바쁘다', 'bận', 'eu'], ['아프다', 'đau', 'eu'], ['모르다', 'không biết', 'reu'], ['부르다', 'gọi; hát', 'reu'],
];
const IRR_NAME = { l: 'thân kết thúc ㄹ', d: 'bất quy tắc ㄷ', b: 'bất quy tắc ㅂ', eu: 'nguyên âm ㅡ', reu: 'bất quy tắc 르' };
const KFORMS = [
  ['pres', 'Hiện tại', '아요/어요'], ['past', 'Quá khứ', '았/었어요'], ['fut', 'Tương lai', '(으)ㄹ 거예요'],
  ['want', 'Muốn', '고 싶어요'], ['hon', 'Kính ngữ / mời', '(으)세요'], ['neg', 'Phủ định', '지 않아요'],
];
/* Thân dạng 아/어 (chưa có 요) */
function aeoBase(stem, irr) {
  if (stem.endsWith('하')) return stem.slice(0, -1) + '해';
  const c = lastOf(stem), [l, v, t] = decompose(c);
  if (irr === 'b') { const s = setFinal(stem, 0); return s + (['도', '고'].includes(lastOf(s)) ? '와' : '워'); }
  if (irr === 'd') { const s = setFinal(stem, T('ㄹ')); return s + (bright(v) ? '아' : '어'); }
  if (irr === 'reu') {
    const prev = stem.slice(0, -1), pv = vowelOf(lastOf(prev));
    return setFinal(prev, T('ㄹ')) + (bright(pv) ? '라' : '러');
  }
  if (irr === 'eu') {
    const prev = stem.slice(0, -1), nv = prev ? (bright(vowelOf(lastOf(prev))) ? J('ㅏ') : J('ㅓ')) : J('ㅓ');
    return prev + compose(l, nv, 0);
  }
  if (t) return stem + (bright(v) ? '아' : '어');
  const head = stem.slice(0, -1);
  const merge = { [J('ㅗ')]: J('ㅘ'), [J('ㅜ')]: J('ㅝ'), [J('ㅣ')]: J('ㅕ'), [J('ㅚ')]: J('ㅙ') };
  if ([J('ㅏ'), J('ㅓ'), J('ㅕ'), J('ㅐ'), J('ㅔ')].includes(v)) return stem;
  if (merge[v] !== undefined) return head + compose(l, merge[v], 0);
  return stem + '어';
}
function kconj(dict, irr) {
  const stem = dict.slice(0, -1), base = aeoBase(stem, irr), t = finalOf(stem);
  let fut, hon;
  if (irr === 'l') { fut = stem; hon = setFinal(stem, 0) + '세요'; }
  else if (irr === 'b') { fut = setFinal(stem, 0) + '울'; hon = setFinal(stem, 0) + '우세요'; }
  else if (irr === 'd') { fut = setFinal(stem, T('ㄹ')) + '을'; hon = setFinal(stem, T('ㄹ')) + '으세요'; }
  else if (t) { fut = stem + '을'; hon = stem + '으세요'; }
  else { fut = setFinal(stem, T('ㄹ')); hon = stem + '세요'; }
  if (dict === '먹다') hon = '드세요';
  return { pres: base + '요', past: setFinal(base, T('ㅆ')) + '어요', fut: fut + ' 거예요', want: stem + '고 싶어요', hon, neg: stem + '지 않아요' };
}
function kWrong(v, form) {
  const [d, , irr] = v, out = new Set(), stem = d.slice(0, -1), c = kconj(d, irr);
  if (irr) { const r = kconj(d, undefined); out.add(r[form]); }
  if (form === 'pres' || form === 'past') {
    const fin = finalOf(stem), [, vv] = decompose(lastOf(stem));
    if (fin && !irr && !stem.endsWith('하')) { const wrong = stem + (bright(vv) ? '어' : '아'); out.add(form === 'pres' ? wrong + '요' : setFinal(wrong, T('ㅆ')) + '어요'); }
    if (!fin && !irr) out.add(stem + (bright(vv) ? '어요' : '아요'));
  }
  KFORMS.map(f => f[0]).filter(f => f !== form).forEach(f => out.add(c[f]));
  out.delete(c[form]);
  return [...out];
}

/* ---------- Số đếm ---------- */
const SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
function sino(n) {
  if (n === 0) return '영';
  let out = '';
  const parts = [[10000, '만'], [1000, '천'], [100, '백'], [10, '십']];
  parts.forEach(([u, name]) => { const d = Math.floor(n / u); n %= u; if (d) out += (d === 1 ? '' : (u === 10000 ? sino(d) : SINO[d])) + name; });
  return out + SINO[n];
}
const NAT_ONES = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const NAT_TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
const NAT_ADJ = { 하나: '한', 둘: '두', 셋: '세', 넷: '네' };
function native(n, counter = true) {
  const t = Math.floor(n / 10), o = n % 10;
  if (counter && n === 20) return '스무';
  let ones = NAT_ONES[o];
  if (counter && NAT_ADJ[ones]) ones = NAT_ADJ[ones];
  return NAT_TENS[t] + ones;
}
const MONTHS = n => (n === 6 ? '유월' : n === 10 ? '시월' : sino(n) + '월');
const NUM_KINDS = [
  { name: 'giờ', sys: 'native', gen: () => 1 + Math.floor(Math.random() * 12), say: n => native(n) + ' 시', vi: n => `${n} giờ`, tip: 'Giờ dùng số thuần Hàn.' },
  { name: 'phút', sys: 'sino', gen: () => 5 * (1 + Math.floor(Math.random() * 11)), say: n => sino(n) + ' 분', vi: n => `${n} phút`, tip: 'Phút dùng số Hán Hàn.' },
  { name: 'tuổi', sys: 'native', gen: () => 15 + Math.floor(Math.random() * 30), say: n => native(n) + ' 살', vi: n => `${n} tuổi`, tip: 'Tuổi (살) dùng số thuần Hàn; 20 tuổi là 스무 살.' },
  { name: 'người', sys: 'native', gen: () => 1 + Math.floor(Math.random() * 9), say: n => native(n) + ' 명', vi: n => `${n} người`, tip: 'Đếm người (명) dùng số thuần Hàn: 한, 두, 세, 네…' },
  { name: 'tiền', sys: 'sino', gen: () => rand([500, 1000, 3500, 5000, 12000, 25000, 30000, 150000]), say: n => sino(n) + ' 원', vi: n => `${n.toLocaleString('vi-VN')} won`, tip: 'Tiền dùng số Hán Hàn; 10.000 là 만 (không nói 일만).' },
  { name: 'tháng', sys: 'sino', gen: () => 1 + Math.floor(Math.random() * 12), say: MONTHS, vi: n => `tháng ${n}`, tip: 'Tháng dùng số Hán Hàn; chú ý 유월 (tháng 6) và 시월 (tháng 10).' },
];
function numOther(kind, n) {
  const sfx = kind.say(n).split(' ')[1] || '';
  return (kind.sys === 'native' ? sino(n) : native(n)) + (sfx ? ' ' + sfx : '');
}

/* ---------- Học liệu ---------- */
const CONS = [
  ['ㄱ', 'g/k', '가', 'Giữa “g” và “c”'], ['ㄴ', 'n', '나', 'Như “n”'], ['ㄷ', 'd/t', '다', 'Giữa “đ” và “t”'], ['ㄹ', 'r/l', '라', '“r” nhẹ đầu âm, “l” cuối âm'],
  ['ㅁ', 'm', '마', 'Như “m”'], ['ㅂ', 'b/p', '바', 'Giữa “b” và “p”'], ['ㅅ', 's', '사', 'Như “x”; trước ㅣ gần “s”'], ['ㅇ', '–/ng', '아', 'Câm ở đầu, “ng” ở cuối'],
  ['ㅈ', 'j', '자', '“ch” nhẹ, không bật hơi'], ['ㅊ', 'ch', '차', '“ch” bật hơi'], ['ㅋ', 'k', '카', '“kh” bật hơi'], ['ㅌ', 't', '타', '“th” bật hơi'],
  ['ㅍ', 'p', '파', '“p” bật hơi mạnh'], ['ㅎ', 'h', '하', 'Như “h”'],
];
const DOUBLE = [['ㄲ', 'kk', '까'], ['ㄸ', 'tt', '따'], ['ㅃ', 'pp', '빠'], ['ㅆ', 'ss', '싸'], ['ㅉ', 'jj', '짜']];
const VOWELS = [['ㅏ', 'a', '아', 'a'], ['ㅑ', 'ya', '야', 'ya'], ['ㅓ', 'eo', '어', 'ơ'], ['ㅕ', 'yeo', '여', 'yơ'], ['ㅗ', 'o', '오', 'ô'], ['ㅛ', 'yo', '요', 'yô'], ['ㅜ', 'u', '우', 'u'], ['ㅠ', 'yu', '유', 'yu'], ['ㅡ', 'eu', '으', 'ư'], ['ㅣ', 'i', '이', 'i']];
const VOWELS2 = [['ㅐ', 'ae', '애', 'e'], ['ㅒ', 'yae', '얘', 'ye'], ['ㅔ', 'e', '에', 'ê'], ['ㅖ', 'ye', '예', 'yê'], ['ㅘ', 'wa', '와', 'oa'], ['ㅙ', 'wae', '왜', 'oe'], ['ㅚ', 'oe', '외', 'uê'], ['ㅝ', 'wo', '워', 'uơ'], ['ㅞ', 'we', '웨', 'uê'], ['ㅟ', 'wi', '위', 'uy'], ['ㅢ', 'ui', '의', 'ưi']];
const BATCHIM7 = [['ㄱ', 'k', 'ㄱ ㅋ ㄲ', '국, 부엌, 밖'], ['ㄴ', 'n', 'ㄴ', '산'], ['ㄷ', 't', 'ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ', '맛, 낮, 꽃, 밭'], ['ㄹ', 'l', 'ㄹ', '물'], ['ㅁ', 'm', 'ㅁ', '밤'], ['ㅂ', 'p', 'ㅂ ㅍ', '밥, 앞'], ['ㅇ', 'ng', 'ㅇ', '방']];
const SOUND_RULES = [
  ['Nối âm 연음', 'Patchim chuyển sang âm tiết sau nếu âm sau bắt đầu bằng ㅇ.', '음악 → [으막] · 한국어 → [한구거]'],
  ['Mũi hóa 비음화', 'ㄱ, ㄷ, ㅂ đứng trước ㄴ, ㅁ đọc thành ㅇ, ㄴ, ㅁ.', '합니다 → [함니다] · 국물 → [궁물]'],
  ['Biến âm ㄹ 유음화', 'ㄴ gặp ㄹ (trước hoặc sau) đọc thành ㄹ.', '신라 → [실라] · 연락 → [열락]'],
  ['Bật hơi hóa 격음화', 'ㄱ, ㄷ, ㅂ, ㅈ gặp ㅎ thành ㅋ, ㅌ, ㅍ, ㅊ.', '축하 → [추카] · 좋다 → [조타]'],
  ['Căng hóa 경음화', 'Sau patchim ㄱ, ㄷ, ㅂ, phụ âm ㄱ ㄷ ㅂ ㅅ ㅈ đọc căng.', '학교 → [학꾜] · 식당 → [식땅]'],
  ['ㅎ câm', 'Patchim ㅎ trước nguyên âm thường không đọc.', '좋아요 → [조아요] · 많이 → [마니]'],
];
const KPARTICLES = [
  ['은/는', 'Chủ đề, đối chiếu', '저는 학생이에요.', 'Tôi là học sinh.'], ['이/가', 'Chủ ngữ, thông tin mới', '비가 와요.', 'Trời mưa.'],
  ['을/를', 'Tân ngữ', '밥을 먹어요.', 'Tôi ăn cơm.'], ['에', 'Đích đến, thời gian, nơi tồn tại', '학교에 가요.', 'Tôi đi đến trường.'],
  ['에서', 'Nơi hành động; từ (xuất phát)', '도서관에서 공부해요.', 'Tôi học ở thư viện.'], ['에게/한테', 'Cho, với (người nhận)', '친구에게 선물을 줘요.', 'Tôi tặng quà cho bạn.'],
  ['와/과 · 하고 · (이)랑', 'Và, cùng với', '친구하고 영화를 봐요.', 'Tôi xem phim với bạn.'], ['도', 'Cũng', '저도 가요.', 'Tôi cũng đi.'],
  ['의', 'Của (sở hữu)', '친구의 책', 'Sách của bạn.'], ['(으)로', 'Bằng (phương tiện), hướng về', '버스로 가요.', 'Tôi đi bằng xe buýt.'],
  ['부터/까지', 'Từ… đến… (thời gian)', '아홉 시부터 다섯 시까지', 'Từ 9 giờ đến 5 giờ.'], ['만', 'Chỉ', '물만 마셔요.', 'Tôi chỉ uống nước.'],
];
const HONOR = [
  ['먹다 / 마시다', '드시다', 'ăn / uống'], ['자다', '주무시다', 'ngủ'], ['있다', '계시다', 'ở, có mặt'], ['말하다', '말씀하시다', 'nói'],
  ['주다', '드리다 (khiêm nhường)', 'cho, biếu'], ['집', '댁', 'nhà'], ['이름', '성함', 'tên'], ['나이', '연세', 'tuổi'], ['밥', '진지', 'bữa cơm'], ['사람', '분', 'người'],
];
const cell = (j, r, ex, tip) => `<button class="kana-cell" data-speak="${ex}" title="${esc(tip || '')}"><span class="hz">${j}</span><small>${r}${tip ? ` · ${esc(tip)}` : ''}</small></button>`;
LANG.library = {
  title: 'Thư phòng', lead: 'Bảng chữ Hangul, quy tắc phát âm, trợ từ và kính ngữ – những thứ người học tiếng Hàn cần mở ra hằng ngày.',
  tabs: [['hangul', 'Bảng chữ Hangul'], ['sound', 'Quy tắc phát âm'], ['particles', 'Trợ từ'], ['honor', 'Kính ngữ']],
  render(tab) {
    if (tab === 'hangul') return `<p class="muted">Hangul do vua Sejong tạo ra năm 1443: chữ cái ghép thành khối vuông, mỗi khối là một âm tiết (phụ âm đầu + nguyên âm + patchim). Bấm vào chữ để nghe âm ví dụ.</p>
      <div class="grid g2" style="align-items:start">
        <div><div class="card"><h3>14 phụ âm cơ bản</h3><div class="jamo-grid mt">${CONS.map(c => cell(c[0], c[1], c[2], c[3])).join('')}</div></div>
          <div class="card mt"><h3>5 phụ âm căng</h3><p class="muted" style="font-size:.88rem">Đọc căng, mạnh, không bật hơi – như “c” trong “ca” nói thật gắt.</p><div class="jamo-grid">${DOUBLE.map(c => cell(c[0], c[1], c[2])).join('')}</div></div></div>
        <div><div class="card"><h3>10 nguyên âm cơ bản</h3><div class="jamo-grid mt">${VOWELS.map(v => cell(v[0], v[1], v[2], v[3])).join('')}</div></div>
          <div class="card mt"><h3>11 nguyên âm ghép</h3><div class="jamo-grid">${VOWELS2.map(v => cell(v[0], v[1], v[2], v[3])).join('')}</div></div></div>
      </div>
      <div class="card section"><h3>7 âm patchim (phụ âm cuối)</h3><p class="muted">Có hơn 20 patchim nhưng chỉ đọc thành 7 âm. Patchim cũng quyết định trợ từ đi sau (은/는, 이/가…).</p>
        <table class="sandhi"><thead><tr><th>Âm đọc</th><th>Các patchim</th><th>Ví dụ</th></tr></thead><tbody>${BATCHIM7.map(b => `<tr><td><span class="hz" style="font-size:1.4rem;color:var(--c1)">${b[0]}</span> [${b[1]}]</td><td class="hz">${b[2]}</td><td class="hz">${b[3]} ${speakBtn(b[3].split(',')[0])}</td></tr>`).join('')}</tbody></table></div>
      <div class="row mt-lg"><a class="btn" href="#/tools/build">Tập ghép khối chữ →</a></div>`;
    if (tab === 'sound') return `<p class="muted">Tiếng Hàn viết một đằng, đọc có lúc khác đằng. Sáu quy tắc dưới đây giải thích phần lớn trường hợp.</p>
      <div class="grid g2 rot">${SOUND_RULES.map(r => `<div class="card"><h3>${esc(r[0])}</h3><p class="muted">${esc(r[1])}</p><div class="hz" style="font-size:1.2rem">${esc(r[2])}</div><div class="mt">${speakBtn(r[2].split(' → ')[0])}</div></div>`).join('')}</div>`;
    if (tab === 'particles') return `<p class="muted">Nhiều trợ từ có hai dạng tùy danh từ có patchim hay không: <b>có patchim</b> dùng dạng đầu (은, 이, 을, 과), <b>không patchim</b> dùng dạng sau (는, 가, 를, 와).</p>
      <div class="card"><table class="sandhi"><thead><tr><th>Trợ từ</th><th>Chức năng</th><th>Ví dụ</th></tr></thead><tbody>${KPARTICLES.map(p => `<tr><td class="hz" style="font-size:1.25rem;color:var(--c1)">${p[0]}</td><td>${esc(p[1])}</td><td><span class="hz">${p[2]}</span> ${speakBtn(p[2])}<div class="muted" style="font-size:.85rem">${esc(p[3])}</div></td></tr>`).join('')}</tbody></table></div>
      <div class="row mt-lg"><a class="btn" href="#/tools/particle">Luyện chọn trợ từ →</a></div>`;
    if (tab === 'honor') return `<p class="muted">Tiếng Hàn phân tầng lịch sự rõ rệt: <b>합니다체</b> (trang trọng, tin tức, công việc), <b>해요체</b> (lịch sự thân thiện, dùng nhiều nhất) và <b>반말</b> (thân mật, với bạn bè, người nhỏ tuổi). Kính ngữ thêm 시 vào động từ và dùng từ riêng.</p>
      <div class="card"><table class="sandhi"><thead><tr><th>Thường</th><th>Kính ngữ</th><th>Nghĩa</th></tr></thead><tbody>${HONOR.map(h => `<tr><td class="hz">${h[0]}</td><td class="hz" style="color:var(--c1)">${h[1]}</td><td class="muted">${esc(h[2])}</td></tr>`).join('')}</tbody></table></div>
      <div class="card mt"><h3>Ba tầng lịch sự của 가다</h3><table class="sandhi mt"><tbody><tr><td>합니다체</td><td class="hz">갑니다</td><td>${speakBtn('갑니다')}</td></tr><tr><td>해요체</td><td class="hz">가요</td><td>${speakBtn('가요')}</td></tr><tr><td>반말</td><td class="hz">가</td><td>${speakBtn('가')}</td></tr><tr><td>Kính ngữ</td><td class="hz">가세요 / 가십니다</td><td>${speakBtn('가세요')}</td></tr></tbody></table></div>`;
    return '';
  },
};

/* ---------- Công cụ ---------- */
let BLD = { l: 0, v: 0, t: 0 };
function viewBuild() {
  const syl = compose(BLD.l, BLD.v, BLD.t);
  render(`${toolHead('Hangul', 'Ghép khối chữ', 'Chọn phụ âm đầu, nguyên âm và patchim (nếu có) để ghép thành một âm tiết. Bấm khối chữ để nghe.')}
    <div class="grid g2" style="align-items:start">
      <div class="card" style="text-align:center"><button class="syllable-out" data-speak="${syl}" style="background:none;border:0;cursor:pointer;width:100%">${syl}</button>
        <div class="pinyin" style="font-size:1.4rem">${romanize(syl)}</div>
        <div class="muted mt">${CHO[BLD.l]} + ${JUNG[BLD.v]}${BLD.t ? ' + ' + JONG[BLD.t] : ''}</div>
        <div class="row mt" style="justify-content:center"><button class="btn small ghost" data-action="bld-rand">Ngẫu nhiên</button><button class="btn small" data-action="bld-quiz">Luyện đọc khối chữ →</button></div></div>
      <div class="card"><h3>1. Phụ âm đầu</h3><div class="jamo-pick mt">${CHO.map((c, i) => `<button class="${i === BLD.l ? 'on' : ''}" data-action="bld" data-k="l" data-i="${i}">${c}</button>`).join('')}</div>
        <h3 class="mt">2. Nguyên âm</h3><div class="jamo-pick mt">${JUNG.map((c, i) => `<button class="${i === BLD.v ? 'on' : ''}" data-action="bld" data-k="v" data-i="${i}">${c}</button>`).join('')}</div>
        <h3 class="mt">3. Patchim</h3><div class="jamo-pick mt">${JONG.map((c, i) => `<button class="${i === BLD.t ? 'on' : ''}" data-action="bld" data-k="t" data-i="${i}">${c || '∅'}</button>`).join('')}</div></div>
    </div>`);
}
function startReadQuiz() {
  const common = [...new Set(VOCAB.flatMap(w => [...w.w]).filter(isSyl))];
  const qs = pick(common, 12).map(s => {
    const r = romanize(s), others = uniq(pick(common.filter(x => x !== s), 8).map(romanize)).filter(x => x !== r).slice(0, 3);
    return { kind: 'Đọc khối chữ', type: 'mcq', speak: s, html: `<div class="q-big">${s}</div>`, options: shuffle([r, ...others]), answer: r, explain: `<span class="hz">${s}</span> = ${r}` };
  });
  runQuiz({ title: 'Luyện đọc khối chữ', qs, back: '#/tools/build', retry: '#/tools/build', onFinish: s => ({ stars: s === 1 ? 3 : s >= .8 ? 2 : s >= .6 ? 1 : 0, total: 3, msg: s >= .8 ? 'Bạn đã đọc Hangul khá trôi chảy!' : 'Mở Bảng chữ Hangul ôn lại nguyên âm ㅓ/ㅗ, ㅡ/ㅜ nhé.' }) });
}

const PAIRS = [
  ['은', '는', 'chủ đề'], ['이', '가', 'chủ ngữ'], ['을', '를', 'tân ngữ'], ['과', '와', '“và”'], ['이에요', '예요', '“là”'],
];
function startParticleQuiz() {
  const nouns = VOCAB.filter(w => !/다$/.test(w.w) && [...w.w].length <= 4 && !['네', '아니요', '안녕하세요', '감사합니다', '죄송합니다'].includes(w.w));
  const qs = pick(nouns, 12).map(w => {
    const [withB, noB, role] = rand(PAIRS);
    const b = hasBatchim(w.w), fin = b ? JONG[finalOf(w.w)] : '';
    const ans = w.w + (b ? withB : noB);
    return { kind: `Trợ từ ${role}`, type: 'mcq', hzOpts: true, speak: ans, word: w.w,
      html: `<div class="q-big">${esc(w.w)} + <span style="color:var(--c1)">${withB}/${noB}</span></div><div class="q-sub" style="text-align:center">${esc(w.vi)} · trợ từ ${role}</div>`,
      options: shuffle([w.w + withB, w.w + noB]), answer: ans,
      explain: `<span class="hz">${esc(ans)}</span><div class="muted">${b ? `“${esc(w.w)}” có patchim ${fin} → dùng ${withB}` : `“${esc(w.w)}” kết thúc bằng nguyên âm → dùng ${noB}`}</div>` };
  });
  runQuiz({ title: 'Trợ từ theo patchim', qs, back: '#/tools', retry: '#/tools/particle', onFinish: s => ({ stars: s === 1 ? 3 : s >= .8 ? 2 : s >= .6 ? 1 : 0, total: 3, msg: 'Quy tắc vàng: có patchim → 은, 이, 을, 과, 이에요; không patchim → 는, 가, 를, 와, 예요.' }) });
}

let KC = 0;
function viewConj(arg) {
  const idx = KVERBS.findIndex(v => v[0] === arg);
  if (idx >= 0) KC = idx;
  const v = KVERBS[KC], c = kconj(v[0], v[2]);
  render(`${toolHead('Đuôi câu', 'Chia đuôi câu', 'Chọn động từ / tính từ để xem 6 dạng thông dụng, hoặc luyện chia ngẫu nhiên. Có đủ các loại bất quy tắc ㅂ, ㄷ, 르, ㅡ, ㄹ.')}
    <div class="grid g2" style="align-items:start">
      <div class="card">
        <div class="row"><span class="hz" style="font-size:2.8rem;color:var(--c1);line-height:1">${v[0]}</span><div><div class="pinyin">${romanize(v[0])}</div><div class="muted">${esc(v[1])}</div></div><span class="spacer"></span><span class="chip">${v[2] ? IRR_NAME[v[2]] : v[0].endsWith('하다') ? 'động từ 하다' : 'có quy tắc'}</span></div>
        <table class="sandhi mt"><tbody>${KFORMS.map(([k, n, d]) => `<tr><td><b>${n}</b><div class="muted hz" style="font-size:.8rem">${d}</div></td><td><span class="hz" style="font-size:1.25rem">${c[k]}</span><div class="muted" style="font-size:.82rem">${romanize(c[k])}</div></td><td>${speakBtn(c[k])}</td></tr>`).join('')}</tbody></table>
        <button class="btn mt" data-action="kconj-quiz">Luyện chia ngẫu nhiên (10 câu) →</button>
      </div>
      <div>
        <div class="card"><h3>Quy tắc 아요 / 어요</h3><ul class="points mt">
          <li><span>Nguyên âm cuối của thân là <b>ㅏ, ㅗ</b> → <b>아요</b> (앉아요); còn lại → <b>어요</b> (먹어요); <b>하다 → 해요</b>.</span></li>
          <li><span>Rút gọn: 가+아 → 가 · 오+아 → 와 · 마시+어 → 마셔 · 배우+어 → 배워 · 되+어 → 돼.</span></li>
          <li><span><b>ㅂ</b>: 덥다 → 더워요 · <b>ㄷ</b>: 듣다 → 들어요 · <b>르</b>: 모르다 → 몰라요 · <b>ㅡ</b>: 바쁘다 → 바빠요 · <b>ㄹ</b>: 살다 → 사세요.</span></li></ul></div>
        <div class="card mt"><h3>Chọn từ</h3><div class="row mt" style="gap:6px">${KVERBS.map((x, i) => `<button class="btn small ${i === KC ? '' : 'ghost'}" data-action="kconj-pick" data-i="${i}"><span class="hz">${x[0]}</span></button>`).join('')}</div></div>
      </div>
    </div>`);
}
function startKConjQuiz() {
  const qs = Array.from({ length: 10 }, () => {
    const v = rand(KVERBS), f = rand(KFORMS), c = kconj(v[0], v[2]);
    const opts = uniq([c[f[0]], ...shuffle(kWrong(v, f[0]))]).slice(0, 4);
    return { kind: `Chia sang ${f[1].toLowerCase()}`, type: 'mcq', hzOpts: true, speak: c[f[0]],
      html: `<div class="q-big">${v[0]}</div><div class="q-sub" style="text-align:center">${esc(v[1])}${v[2] ? ' · ' + IRR_NAME[v[2]] : ''}</div><div class="q-prompt" style="text-align:center">→ <b>${f[1]}</b> <span class="hz">(${f[2]})</span></div>`,
      options: shuffle(opts), answer: c[f[0]], explain: `<span class="hz">${c[f[0]]}</span> <span class="muted">${romanize(c[f[0]])}</span>` };
  });
  runQuiz({ title: 'Luyện chia đuôi câu', qs, back: '#/tools/conj', retry: '#/tools/conj', onFinish: s => ({ stars: s === 1 ? 3 : s >= .8 ? 2 : s >= .6 ? 1 : 0, total: 3, msg: s >= .8 ? 'Bạn chia đuôi câu rất chắc!' : 'Xem lại quy tắc 아/어 và các loại bất quy tắc nhé.' }) });
}

function startNumberQuiz() {
  const qs = Array.from({ length: 10 }, () => {
    const k = rand(NUM_KINDS); let n = k.gen();
    const ans = k.say(n), other = numOther(k, n);
    const near = [k.say(n === 1 ? 2 : n - 1), k.say(n + 1)];
    if (k.name === 'tháng' && [6, 10].includes(n)) near.push(sino(n) + '월');
    return { kind: `Đọc số · ${k.name}`, type: 'mcq', hzOpts: true, speak: ans,
      html: `<div class="q-prompt">Nói thế nào bằng tiếng Hàn?</div><div class="q-big" style="font-family:var(--font-display)">${esc(k.vi(n))}</div>`,
      options: shuffle(uniq([ans, other, ...near]).slice(0, 4)), answer: ans,
      explain: `<span class="hz">${ans}</span> <span class="muted">${romanize(ans)}</span><div class="muted">${esc(k.tip)}</div>` };
  });
  runQuiz({ title: 'Hai hệ số đếm', qs, back: '#/tools', retry: '#/tools/number', onFinish: s => ({ stars: s === 1 ? 3 : s >= .8 ? 2 : s >= .6 ? 1 : 0, total: 3, msg: 'Mẹo: giờ, tuổi, đếm người/cái → thuần Hàn; phút, tiền, ngày tháng, số điện thoại → Hán Hàn.' }) });
}
function viewNumber() {
  const rows = [1, 2, 3, 4, 5, 10, 20, 30, 100];
  render(`${toolHead('Số đếm', 'Hai hệ số đếm', 'Tiếng Hàn có hai hệ số: thuần Hàn (하나, 둘…) và Hán Hàn (일, 이…). Dùng sai hệ là lỗi rất dễ nhận ra.')}
    <div class="grid g2" style="align-items:start">
      <div class="card"><table class="sandhi"><thead><tr><th>Số</th><th>Hán Hàn</th><th>Thuần Hàn</th></tr></thead><tbody>${rows.map(n => `<tr><td><b>${n}</b></td><td class="hz">${sino(n)} ${speakBtn(sino(n))}</td><td class="hz">${n <= 99 ? native(n, false) + ' ' + speakBtn(native(n, false)) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <div><div class="card"><h3>Khi nào dùng hệ nào?</h3><ul class="points mt">
        <li><span><b>Thuần Hàn</b>: giờ (세 시), tuổi (스무 살), đếm người (두 명), đếm cái (한 개), số lần.</span></li>
        <li><span><b>Hán Hàn</b>: phút (십 분), tiền (오천 원), ngày tháng năm, số điện thoại, số tầng.</span></li>
        <li><span>Trước lượng từ: 하나 → <b>한</b>, 둘 → <b>두</b>, 셋 → <b>세</b>, 넷 → <b>네</b>, 스물 → <b>스무</b>.</span></li>
        <li><span>Ngoại lệ tháng: <b>유월</b> (tháng 6), <b>시월</b> (tháng 10).</span></li></ul>
        <button class="btn mt" data-action="num-quiz">Luyện 10 câu →</button></div></div>
    </div>`);
}

LANG.tools = [
  { id: 'build', ic: '가', name: 'Ghép khối chữ', desc: 'Ghép phụ âm + nguyên âm + patchim thành âm tiết, nghe và luyện đọc.', view: viewBuild },
  { id: 'particle', ic: '은', name: 'Trợ từ theo patchim', desc: '은 hay 는? 이 hay 가? Chọn đúng dạng trợ từ theo phụ âm cuối.', view: startParticleQuiz },
  { id: 'conj', ic: '요', name: 'Chia đuôi câu', desc: '6 dạng thông dụng của 28 động từ/tính từ, đủ các loại bất quy tắc.', view: viewConj },
  { id: 'number', ic: '셋', name: 'Hai hệ số đếm', desc: 'Thuần Hàn hay Hán Hàn? Luyện giờ, phút, tuổi, tiền, tháng.', view: viewNumber },
  { id: 'hanviet', ic: '漢', name: 'Cầu nối Hán Việt', desc: 'Từ âm Hán Việt tìm từ Hán Hàn, kèm cảnh báo “bẫy nghĩa” như 공부 (công phu = học).', view: startHanVietBridge },
  { id: 'dict', ic: '典', name: 'Tra cứu từ', desc: 'Tìm theo Hangul, phiên âm, Hán tự, nghĩa Việt hoặc âm Hán Việt.', view: viewDict },
];
LANG.homeSections = () => `
  <section class="section">
    <div class="section-head"><div><span class="num">02</span><h2>Nền móng chữ Hangul</h2></div><p class="muted" style="margin:0">Đọc được tiếng Hàn chỉ sau vài ngày.</p></div>
    <div class="grid g4 rot">
      ${feature('#/library/hangul', 'ㄱ', 'Bảng chữ Hangul', '14 phụ âm, 10 nguyên âm, phụ âm căng, nguyên âm ghép, 7 âm patchim.', 'Mở bảng', 'NỀN TẢNG')}
      ${feature('#/tools/build', '가', 'Ghép khối chữ', 'Xếp phụ âm, nguyên âm, patchim thành âm tiết như chơi xếp hình.', 'Ghép thử', 'ĐẶC TRƯNG')}
      ${feature('#/library/sound', '음', 'Quy tắc phát âm', 'Nối âm, mũi hóa, căng hóa… vì sao 합니다 đọc là [함니다].', 'Xem quy tắc')}
      ${feature('#/tools/particle', '은', 'Trợ từ theo patchim', 'Chọn đúng 은/는, 이/가, 을/를 theo phụ âm cuối.', 'Luyện ngay', 'ĐẶC TRƯNG')}
    </div>
  </section>
  <section class="section">
    <div class="section-head"><div><span class="num">03</span><h2>Đặc trưng tiếng Hàn</h2></div></div>
    <div class="grid g4 rot">
      ${feature('#/tools/conj', '요', 'Chia đuôi câu', 'Tự động chia 아요/어요, quá khứ, tương lai, kính ngữ, kể cả bất quy tắc.', 'Chia thử', 'ĐẶC TRƯNG')}
      ${feature('#/tools/number', '셋', 'Hai hệ số đếm', 'Thuần Hàn cho giờ, tuổi; Hán Hàn cho phút, tiền.', 'Luyện số')}
      ${feature('#/tools/hanviet', '漢', 'Cầu nối Hán Việt', 'Đoán từ Hán Hàn qua âm Hán Việt, tránh “bẫy nghĩa”.', 'Chơi thử', 'ĐẶC TRƯNG')}
      ${feature('#/library/honor', '존', 'Kính ngữ', 'Ba tầng lịch sự và các từ kính ngữ thường gặp.', 'Xem bảng')}
    </div>
  </section>`;

Object.assign(ACTIONS, {
  bld: el => { BLD[el.dataset.k] = +el.dataset.i; viewBuild(); speak(compose(BLD.l, BLD.v, BLD.t)); },
  'bld-rand': () => { BLD = { l: Math.floor(Math.random() * 19), v: Math.floor(Math.random() * 21), t: rand([0, 0, 0, 4, 8, 16, 17, 21, 1]) }; viewBuild(); speak(compose(BLD.l, BLD.v, BLD.t)); },
  'bld-quiz': startReadQuiz,
  'kconj-pick': el => { KC = +el.dataset.i; viewConj(); },
  'kconj-quiz': startKConjQuiz,
  'num-quiz': startNumberQuiz,
});

boot();
