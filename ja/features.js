/* ===== NhậtFlash – học liệu & công cụ riêng cho tiếng Nhật ===== */

/* ---------- Chia động từ ---------- */
const I_ROW = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
const A_ROW = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' };
const E_ROW = { う: 'え', く: 'け', ぐ: 'げ', す: 'せ', つ: 'て', ぬ: 'ね', ぶ: 'べ', む: 'め', る: 'れ' };
const O_ROW = { う: 'お', く: 'こ', ぐ: 'ご', す: 'そ', つ: 'と', ぬ: 'の', ぶ: 'ぼ', む: 'も', る: 'ろ' };
const FORMS = [
  ['masu', 'Thể ます', 'lịch sự hiện tại'], ['masen', 'Thể ません', 'phủ định lịch sự'], ['mashita', 'Thể ました', 'quá khứ lịch sự'],
  ['te', 'Thể て', 'nối câu, nhờ vả'], ['ta', 'Thể た', 'quá khứ thường'], ['nai', 'Thể ない', 'phủ định thường'],
  ['pot', 'Thể khả năng', 'có thể làm'], ['vol', 'Thể ý chí', 'cùng làm nhé / định làm'],
];
function conj(dict, group) {
  if (group === 3) {
    if (dict.endsWith('する')) {
      const b = dict.slice(0, -2);
      return { masu: b + 'します', masen: b + 'しません', mashita: b + 'しました', te: b + 'して', ta: b + 'した', nai: b + 'しない', pot: b + 'できる', vol: b + 'しよう' };
    }
    const b = dict.slice(0, -2);
    if (dict.endsWith('来る')) return { masu: b + '来ます', masen: b + '来ません', mashita: b + '来ました', te: b + '来て', ta: b + '来た', nai: b + '来ない', pot: b + '来られる', vol: b + '来よう' };
    return { masu: b + 'きます', masen: b + 'きません', mashita: b + 'きました', te: b + 'きて', ta: b + 'きた', nai: b + 'こない', pot: b + 'こられる', vol: b + 'こよう' };
  }
  if (group === 2) {
    const b = dict.slice(0, -1);
    return { masu: b + 'ます', masen: b + 'ません', mashita: b + 'ました', te: b + 'て', ta: b + 'た', nai: b + 'ない', pot: b + 'られる', vol: b + 'よう' };
  }
  const last = dict.slice(-1), b = dict.slice(0, -1);
  const TT = { う: ['って', 'った'], つ: ['って', 'った'], る: ['って', 'った'], む: ['んで', 'んだ'], ぶ: ['んで', 'んだ'], ぬ: ['んで', 'んだ'], く: ['いて', 'いた'], ぐ: ['いで', 'いだ'], す: ['して', 'した'] };
  const [te, ta] = (dict.endsWith('行く') || dict === 'いく') ? ['って', 'った'] : TT[last];
  return { masu: b + I_ROW[last] + 'ます', masen: b + I_ROW[last] + 'ません', mashita: b + I_ROW[last] + 'ました', te: b + te, ta: b + ta, nai: b + A_ROW[last] + 'ない', pot: b + E_ROW[last] + 'る', vol: b + O_ROW[last] + 'う' };
}
const VERBS = [
  ['書く', 'かく', 1, 'viết'], ['行く', 'いく', 1, 'đi'], ['聞く', 'きく', 1, 'nghe'], ['泳ぐ', 'およぐ', 1, 'bơi'], ['話す', 'はなす', 1, 'nói chuyện'],
  ['待つ', 'まつ', 1, 'chờ'], ['死ぬ', 'しぬ', 1, 'chết'], ['遊ぶ', 'あそぶ', 1, 'chơi'], ['飲む', 'のむ', 1, 'uống'], ['読む', 'よむ', 1, 'đọc'],
  ['買う', 'かう', 1, 'mua'], ['会う', 'あう', 1, 'gặp'], ['作る', 'つくる', 1, 'làm, chế tạo'], ['帰る', 'かえる', 1, 'về (nhóm 1 dù tận cùng える)'], ['入る', 'はいる', 1, 'vào (nhóm 1 dù tận cùng いる)'],
  ['食べる', 'たべる', 2, 'ăn'], ['見る', 'みる', 2, 'xem'], ['起きる', 'おきる', 2, 'thức dậy'], ['寝る', 'ねる', 2, 'ngủ'], ['教える', 'おしえる', 2, 'dạy'], ['開ける', 'あける', 2, 'mở'],
  ['する', 'する', 3, 'làm'], ['来る', 'くる', 3, 'đến'], ['勉強する', 'べんきょうする', 3, 'học'],
];
const GROUP_NAME = { 1: 'Nhóm 1 (godan)', 2: 'Nhóm 2 (ichidan)', 3: 'Nhóm 3 (bất quy tắc)' };
function wrongForms(v, form) {
  const [d, , g] = v, out = new Set();
  if (g === 1 && d.endsWith('る')) out.add(conj(d, 2)[form]);
  if (g === 2) out.add(conj(d, 1)[form]);
  if (g === 1 && form === 'te') out.add(d.slice(0, -1) + I_ROW[d.slice(-1)] + 'て');
  if (g === 1 && form === 'ta') out.add(d.slice(0, -1) + I_ROW[d.slice(-1)] + 'た');
  const c = conj(d, g);
  FORMS.map(f => f[0]).filter(f => f !== form).forEach(f => out.add(c[f]));
  out.delete(c[form]);
  return [...out];
}

/* ---------- Kanji: âm Hán Việt từng chữ (rút ra từ kho từ) ---------- */
const KANJI_HV = {};
JA_VOCAB.forEach(w => {
  const hv = (w.hv || '').split(' ').filter(Boolean), k = [...w.w].filter(c => /[㐀-鿿]/.test(c));
  if (k.length === hv.length) k.forEach((c, i) => { if (!KANJI_HV[c]) KANJI_HV[c] = hv[i]; });
});

/* ---------- Học liệu ---------- */
let kanaScript = 'hira';
const kanaCell = (c, r) => (c === '・' || !r) ? '<div class="kana-cell empty"></div>'
  : `<button class="kana-cell" data-speak="${c}"><span class="hz">${kanaScript === 'kata' ? toKata(c) : c}</span><small>${r}</small></button>`;
const PARTICLES = [
  ['は', 'wa', 'Chủ đề của câu', '私は学生です。', 'Tôi là học sinh.'],
  ['が', 'ga', 'Chủ ngữ, thông tin mới; đối tượng của 好き・わかる・ある', '猫が好きです。', 'Tôi thích mèo.'],
  ['を', 'o', 'Tân ngữ trực tiếp; nơi đi qua', 'パンを食べます。', 'Tôi ăn bánh mì.'],
  ['に', 'ni', 'Đích đến, thời điểm, nơi tồn tại, người nhận', '七時に起きます。', 'Tôi dậy lúc 7 giờ.'],
  ['で', 'de', 'Nơi diễn ra hành động; phương tiện', 'バスで行きます。', 'Tôi đi bằng xe buýt.'],
  ['へ', 'e', 'Hướng di chuyển', '日本へ行きます。', 'Tôi đi Nhật.'],
  ['と', 'to', 'Và (liệt kê đủ); cùng với', '友達と話します。', 'Tôi nói chuyện với bạn.'],
  ['も', 'mo', 'Cũng', '私も行きます。', 'Tôi cũng đi.'],
  ['の', 'no', 'Sở hữu, bổ nghĩa danh từ', '私の本です。', 'Sách của tôi.'],
  ['から', 'kara', 'Từ (điểm bắt đầu); vì', '九時から働きます。', 'Tôi làm việc từ 9 giờ.'],
  ['まで', 'made', 'Đến (điểm kết thúc)', '駅まで歩きます。', 'Tôi đi bộ đến ga.'],
  ['や', 'ya', 'Liệt kê không đầy đủ (… và …)', 'りんごやみかんを買います。', 'Tôi mua táo, quýt…'],
  ['か', 'ka', 'Câu hỏi; hoặc', '学生ですか。', 'Bạn là học sinh à?'],
  ['ね', 'ne', 'Tìm đồng tình (nhỉ)', 'いい天気ですね。', 'Trời đẹp nhỉ.'],
  ['よ', 'yo', 'Thông báo điều người nghe chưa biết (đấy)', 'おいしいですよ。', 'Ngon lắm đấy.'],
];
const KEIGO = [
  ['いる', 'いらっしゃる', 'おる', 'ở, có (người)'], ['行く・来る', 'いらっしゃる', '参る', 'đi, đến'], ['食べる・飲む', '召し上がる', 'いただく', 'ăn, uống'],
  ['言う', 'おっしゃる', '申す', 'nói'], ['見る', 'ご覧になる', '拝見する', 'xem'], ['する', 'なさる', 'いたす', 'làm'],
  ['知っている', 'ご存じだ', '存じている', 'biết'], ['聞く・訪ねる', 'お聞きになる', '伺う', 'hỏi, thăm'], ['あげる', '—', '差し上げる', 'tặng, cho'],
];
const COUNTERS = [
  ['つ', 'Đồ vật nói chung', ['ひとつ', 'ふたつ', 'みっつ']], ['人', 'Người', ['ひとり', 'ふたり', 'さんにん']],
  ['本', 'Vật dài: bút, chai, cây', ['いっぽん', 'にほん', 'さんぼん']], ['枚', 'Vật mỏng phẳng: giấy, áo, đĩa', ['いちまい', 'にまい', 'さんまい']],
  ['匹', 'Động vật nhỏ', ['いっぴき', 'にひき', 'さんびき']], ['台', 'Máy móc, xe cộ', ['いちだい', 'にだい', 'さんだい']],
  ['冊', 'Sách, vở', ['いっさつ', 'にさつ', 'さんさつ']], ['個', 'Vật nhỏ, tròn', ['いっこ', 'にこ', 'さんこ']],
  ['階', 'Tầng lầu', ['いっかい', 'にかい', 'さんがい']], ['杯', 'Cốc, bát', ['いっぱい', 'にはい', 'さんばい']],
];
LANG.library = {
  title: 'Thư phòng', lead: 'Tra cứu nhanh bảng chữ, trợ từ, kính ngữ và cách đếm – những thứ người học tiếng Nhật cần mở ra hằng ngày.',
  tabs: [['kana', 'Bảng Kana'], ['particles', 'Trợ từ'], ['keigo', 'Kính ngữ'], ['counters', 'Cách đếm']],
  render(tab) {
    if (tab === 'kana') {
      const grid = rows => rows.map(([, , chars, roms]) => `<div class="kana-row">${[...chars].map((c, i) => kanaCell(c, roms[i])).join('')}</div>`).join('');
      return `<div class="row" style="margin-bottom:16px"><div class="tabs"><button data-action="kana-script" data-s="hira" class="${kanaScript === 'hira' ? 'on' : ''}">Hiragana ひらがな</button><button data-action="kana-script" data-s="kata" class="${kanaScript === 'kata' ? 'on' : ''}">Katakana カタカナ</button></div><span class="spacer"></span><a class="btn small" href="#/tools/kana">Luyện đọc Kana →</a></div>
        <p class="muted">${kanaScript === 'hira' ? 'Hiragana dùng cho từ thuần Nhật, trợ từ và đuôi động từ.' : 'Katakana dùng cho từ vay mượn nước ngoài (コーヒー, テレビ), tên riêng và nhấn mạnh.'} Bấm vào chữ để nghe.</p>
        <div class="grid g2" style="align-items:start"><div class="card"><h3>Âm cơ bản (五十音)</h3><div class="kana-grid mt">${grid(KANA_ROWS)}</div></div>
        <div><div class="card"><h3>Âm đục & bán đục (濁音)</h3><p class="muted" style="font-size:.88rem">Thêm dấu ゛ để thành âm đục, dấu ゜ cho âm bán đục.</p><div class="kana-grid">${grid(DAKU_ROWS)}</div></div>
        <div class="card mt"><h3>Âm ghép (拗音)</h3><p class="muted" style="font-size:.88rem">Chữ hàng い + ゃ・ゅ・ょ viết nhỏ.</p><div class="kana-grid yoon">${YOON.map(([k, r]) => kanaCell(k, r)).join('')}</div></div>
        <div class="card mt"><h3>Lưu ý cho người Việt</h3><ul class="points mt"><li><span><b>っ</b> nhỏ: ngắt âm, gấp đôi phụ âm sau (きって kitte).</span></li><li><span><b>Trường âm</b>: おう / えい đọc kéo dài (がっこう gakkō). Sai trường âm là sai nghĩa.</span></li><li><span><b>ん</b> là một âm tiết riêng, giữ đủ nhịp.</span></li><li><span>Tiếng Nhật không có thanh điệu như tiếng Việt, mà có trọng âm cao thấp nhẹ. Đừng đọc lên giọng xuống giọng.</span></li></ul></div></div></div>`;
    }
    if (tab === 'particles') return `<div class="card"><table class="sandhi"><thead><tr><th>Trợ từ</th><th>Chức năng</th><th>Ví dụ</th></tr></thead><tbody>${PARTICLES.map(p => `<tr><td><span class="hz" style="font-size:1.6rem;color:var(--c1)">${p[0]}</span> <small class="muted">${p[1]}</small></td><td>${esc(p[2])}</td><td><span class="hz">${p[3]}</span> ${speakBtn(p[3])}<div class="muted" style="font-size:.85rem">${esc(p[4])}</div></td></tr>`).join('')}</tbody></table></div>
      <div class="row mt-lg"><a class="btn" href="#/tools/particle">Luyện trợ từ →</a></div>`;
    if (tab === 'keigo') return `<p class="muted">Kính ngữ (敬語) gồm ba tầng: <b>丁寧語</b> lịch sự (です・ます), <b>尊敬語</b> tôn kính, nâng người khác lên, và <b>謙譲語</b> khiêm nhường, hạ mình xuống. Rất quan trọng khi đi làm ở công ty Nhật.</p>
      <div class="card"><table class="sandhi"><thead><tr><th>Thường</th><th>Tôn kính 尊敬語</th><th>Khiêm nhường 謙譲語</th><th>Nghĩa</th></tr></thead><tbody>${KEIGO.map(k => `<tr><td class="hz">${k[0]}</td><td class="hz" style="color:var(--c1)">${k[1]}</td><td class="hz" style="color:var(--c2)">${k[2]}</td><td class="muted">${esc(k[3])}</td></tr>`).join('')}</tbody></table></div>
      <div class="card mt"><h3>Công thức chung</h3><ul class="points mt"><li><span>Tôn kính: <span class="hz">お + V(bỏ ます) + になる</span> · 待つ → お待ちになる.</span></li><li><span>Khiêm nhường: <span class="hz">お + V(bỏ ます) + する</span> · 持つ → お持ちする.</span></li><li><span>Bị động cũng dùng làm tôn kính: 書く → 書かれる.</span></li></ul></div>`;
    if (tab === 'counters') return `<p class="muted">Tiếng Nhật đếm bằng trợ số từ, giống lượng từ tiếng Việt (cái, con, quyển). Chú ý biến âm ở số 1, 3, 6, 8, 10: <span class="hz">いっぽん・さんぼん</span>.</p>
      <div class="grid g3 rot">${COUNTERS.map(c => `<div class="card mw-card"><span class="hz">${c[0]}</span><div><b>${esc(c[1])}</b><div style="margin-top:6px">${c[2].map((r, i) => `<div class="row" style="gap:8px"><span class="muted">${i + 1}</span><span class="hz">${r}</span><small class="muted">${romaji(r)}</small>${speakBtn(r)}</div>`).join('')}</div></div></div>`).join('')}</div>`;
    return '';
  },
};

/* ---------- Công cụ ---------- */
function viewKanaTool() {
  render(`${toolHead('Kana', 'Luyện đọc Kana', 'Chọn bảng chữ muốn luyện. Mỗi lượt 15 câu: nhìn kana chọn romaji, hoặc ngược lại.')}
    <div class="grid g3 rot">
      <button class="card feature" data-action="kana-start" data-set="hira" style="text-align:left"><span class="feature-ic">あ</span><h3>Hiragana</h3><p>71 chữ cơ bản và âm đục.</p><span class="go">Bắt đầu →</span></button>
      <button class="card feature" data-action="kana-start" data-set="kata" style="text-align:left"><span class="feature-ic">ア</span><h3>Katakana</h3><p>71 chữ, dùng cho từ ngoại lai.</p><span class="go">Bắt đầu →</span></button>
      <button class="card feature" data-action="kana-start" data-set="yoon" style="text-align:left"><span class="feature-ic">きゃ</span><h3>Âm ghép</h3><p>33 âm ghép きゃ・しゅ・ちょ…</p><span class="go">Bắt đầu →</span></button>
    </div>`);
}
function startKanaQuiz(set) {
  const base = Object.entries(KANA_MAP).filter(([k]) => k.length === 1 && /[ぁ-ゖ]/.test(k) && !'ぁぃぅぇぉゔを'.includes(k));
  const pool = set === 'yoon' ? YOON.map(([k, r]) => [k, r]) : base;
  const show = k => (set === 'kata' ? toKata(k) : k);
  const items = pick(pool, 15);
  const qs = items.map(([k, r]) => {
    const others = pick(pool.filter(x => x[1] !== r), 3);
    if (Math.random() < .55) return { kind: 'Kana → romaji', type: 'mcq', speak: k, html: `<div class="q-big">${show(k)}</div>`, options: shuffle([r, ...others.map(x => x[1])]), answer: r, explain: `<span class="hz">${show(k)}</span> = ${r}` };
    return { kind: 'Romaji → kana', type: 'mcq', hzOpts: true, speak: k, html: `<div class="q-big" style="font-family:var(--font-display)">${r}</div>`, options: shuffle([show(k), ...others.map(x => show(x[0]))]), answer: show(k), explain: `${r} = <span class="hz">${show(k)}</span>` };
  });
  runQuiz({ title: 'Luyện đọc Kana', qs, back: '#/tools/kana', retry: '#/tools/kana', onFinish: s => ({ stars: s === 1 ? 3 : s >= .8 ? 2 : s >= .6 ? 1 : 0, total: 3, msg: s >= .8 ? 'Mắt bạn đã quen mặt chữ rồi!' : 'Mở Bảng Kana xem lại các chữ còn nhầm nhé.' }) });
}

let CJ = 0;
function viewConj(arg) {
  const vi = Math.max(0, VERBS.findIndex(v => v[0] === arg));
  CJ = arg ? vi : CJ;
  const v = VERBS[CJ], c = conj(v[0], v[2]), r = conj(v[1], v[2]);
  render(`${toolHead('Động từ', 'Chia động từ', 'Chọn một động từ để xem 8 thể quan trọng nhất, hoặc làm bài luyện chia ngẫu nhiên.')}
    <div class="grid g2" style="align-items:start">
      <div class="card">
        <div class="row"><span class="hz" style="font-size:3rem;color:var(--c1);line-height:1">${v[0]}</span><div><div class="pinyin">${v[1]} <small class="muted">${romaji(v[1])}</small></div><div class="muted">${esc(v[3])}</div></div><span class="spacer"></span><span class="chip">${GROUP_NAME[v[2]]}</span></div>
        <table class="sandhi mt"><tbody>${FORMS.map(([k, n, d]) => `<tr><td><b>${n}</b><div class="muted" style="font-size:.8rem">${d}</div></td><td><span class="hz" style="font-size:1.25rem">${c[k]}</span><div class="muted" style="font-size:.82rem">${r[k]} · ${romaji(r[k])}</div></td><td>${speakBtn(r[k])}</td></tr>`).join('')}</tbody></table>
        <button class="btn mt" data-action="conj-quiz">Luyện chia ngẫu nhiên (10 câu) →</button>
      </div>
      <div>
        <div class="card"><h3>Cách nhận biết nhóm</h3><ul class="points mt">
          <li><span><b>Nhóm 3</b>: chỉ có する (và N+する) và 来る.</span></li>
          <li><span><b>Nhóm 2</b>: tận cùng <b>-iru / -eru</b> (食べる, 見る) – nhưng có ngoại lệ!</span></li>
          <li><span><b>Nhóm 1</b>: còn lại. Ngoại lệ hay gặp trông giống nhóm 2: 帰る, 入る, 走る, 知る, 切る.</span></li>
          <li><span>Thể て nhóm 1: く→いて · ぐ→いで · う・つ・る→って · む・ぶ・ぬ→んで · す→して · 行く→行って.</span></li></ul></div>
        <div class="card mt"><h3>Chọn động từ</h3><div class="row mt" style="gap:6px">${VERBS.map((x, i) => `<button class="btn small ${i === CJ ? '' : 'ghost'}" data-action="conj-pick" data-i="${i}"><span class="hz">${x[0]}</span></button>`).join('')}</div></div>
      </div>
    </div>`);
}
function startConjQuiz() {
  const qs = Array.from({ length: 10 }, () => {
    const v = rand(VERBS), f = rand(FORMS), c = conj(v[0], v[2]), rd = conj(v[1], v[2]);
    const opts = uniq([c[f[0]], ...shuffle(wrongForms(v, f[0]))]).slice(0, 4);
    return { kind: `Chia sang ${f[1]}`, type: 'mcq', hzOpts: true, speak: rd[f[0]],
      html: `<div class="q-big">${v[0]}</div><div class="q-sub" style="text-align:center">${v[1]} · ${esc(v[3])} · ${GROUP_NAME[v[2]]}</div><div class="q-prompt" style="text-align:center">→ <b>${f[1]}</b> (${f[2]})</div>`,
      options: shuffle(opts), answer: c[f[0]], explain: `<span class="hz">${c[f[0]]}</span> <span class="muted">${rd[f[0]]} · ${romaji(rd[f[0]])}</span>` };
  });
  runQuiz({ title: 'Luyện chia động từ', qs, back: '#/tools/conj', retry: '#/tools/conj', onFinish: s => ({ stars: s === 1 ? 3 : s >= .8 ? 2 : s >= .6 ? 1 : 0, total: 3, msg: s >= .8 ? 'Bạn chia động từ rất chắc tay!' : 'Xem lại bảng quy tắc thể て và cách nhận biết nhóm nhé.' }) });
}

const PARTICLE_EXTRA = [
  ['友達 [と] 映画 を 見ます 。', 'ともだちと えいがを みます。', 'Tôi xem phim với bạn.'],
  ['バス [で] 学校 へ 行きます 。', 'ばすで がっこうへ いきます。', 'Tôi đến trường bằng xe buýt.'],
  ['私 は 猫 [が] 好き です 。', 'わたしは ねこが すきです。', 'Tôi thích mèo.'],
  ['九時 [から] 五時 まで 働きます 。', 'くじから ごじまで はたらきます。', 'Tôi làm việc từ 9 giờ đến 5 giờ.'],
  ['駅 [まで] 歩きます 。', 'えきまで あるきます。', 'Tôi đi bộ đến ga.'],
  ['箸 [で] ご飯 を 食べます 。', 'はしで ごはんを たべます。', 'Tôi ăn cơm bằng đũa.'],
  ['母 [に] 花 を あげます 。', 'ははに はなを あげます。', 'Tôi tặng hoa cho mẹ.'],
  ['誰 [が] 来ました か 。', 'だれが きましたか。', 'Ai đã đến vậy?'],
];
const P_SET = ['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の', 'から', 'まで'];
function startParticleQuiz() {
  const fromLessons = GRAMMAR.flatMap(g => g.examples).map(parseEx).filter(p => P_SET.includes(p.key));
  const pool = [...fromLessons, ...PARTICLE_EXTRA.map(parseEx)];
  const qs = pick(pool, 12).map(p => {
    const avoid = new Set([p.key]);
    if (p.key === 'に') avoid.add('へ'); if (p.key === 'へ') avoid.add('に');
    if (p.key === 'は') avoid.add('が'); if (p.key === 'が') avoid.add('は');
    return { kind: 'Điền trợ từ', type: 'mcq', hzOpts: true, speak: p.text,
      html: `<div class="q-sentence">${joinToks(p, p.toks.map((t, i) => (i === p.ki ? '<span class="blank">？</span>' : esc(t))))}</div><div class="q-sub">“${esc(p.vi)}”</div>`,
      options: shuffle([p.key, ...pick(P_SET.filter(x => !avoid.has(x)), 3)]), answer: p.key,
      explain: `<span class="hz">${esc(p.text)}</span><div class="muted">${esc(p.rd)}</div>` };
  });
  runQuiz({ title: 'Luyện trợ từ', qs, back: '#/tools', retry: '#/tools/particle', onFinish: s => ({ stars: s === 1 ? 3 : s >= .8 ? 2 : s >= .6 ? 1 : 0, total: 3, msg: 'Trợ từ quyết định vai trò của từ trong câu. Mở bảng Trợ từ trong Thư phòng để ôn lại.' }) });
}

/* Tập viết Kanji (Hanzi Writer, dữ liệu nét dùng chung với chữ Hán) */
let HW = null, hwOutline = true;
function loadHanziWriter() {
  if (window.HanziWriter) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.2/dist/hanzi-writer.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
function viewWrite(ch) {
  const chars = uniq(VOCAB.filter(w => w.lvl <= 2).flatMap(w => [...w.w].filter(c => /[㐀-鿿]/.test(c))));
  const c = [...(ch || '')].find(x => /[㐀-鿿]/.test(x)) || chars[dayIndex() % chars.length];
  const words = VOCAB.filter(w => w.w.includes(c)).slice(0, 6);
  render(`${toolHead('Kanji', 'Tập viết Kanji', 'Xem thứ tự nét rồi tự viết. Một số chữ riêng của Nhật (như 気, 駅) có thể chưa có dữ liệu nét.')}
    <div class="grid g2" style="align-items:start">
      <div class="card" style="text-align:center"><div class="writer-box" id="writer"><span class="muted">Đang tải dữ liệu nét chữ…</span></div>
        <div class="row" style="justify-content:center;margin-top:18px"><button class="btn ghost small" data-action="hw" data-a="animate">▶ Xem nét</button><button class="btn small" data-action="hw" data-a="quiz">✍ Tự viết</button><button class="btn ghost small" data-action="hw" data-a="outline">Ẩn/hiện mẫu</button></div>
        <p class="muted" id="hwStatus" style="font-size:.88rem;margin-bottom:0"></p></div>
      <div class="card"><div class="row"><span class="hz" style="font-size:3.4rem;line-height:1;color:var(--c1)">${c}</span><div>${KANJI_HV[c] ? `<div class="hv-label">Âm Hán Việt</div><div class="hv">${esc(KANJI_HV[c])}</div>` : ''}</div></div>
        ${words.length ? `<h3 class="mt">Từ chứa chữ <span class="hz">${c}</span></h3>${words.map(w => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="hz" style="font-size:1.25rem">${esc(w.w)}</span><span class="pinyin">${esc(w.rd)}</span><span class="muted">${esc(w.vi)}</span></div>`).join('')}` : ''}
        <h3 class="mt">Chọn nhanh (N5–N4)</h3><div class="pick-row mt">${chars.slice(0, 60).map(x => `<button class="${x === c ? 'on' : ''}" data-action="hw-pick" data-c="${x}">${x}</button>`).join('')}</div></div>
    </div>`);
  const css = getComputedStyle(document.documentElement);
  loadHanziWriter().then(() => {
    if (!$('#writer')) return;
    $('#writer').innerHTML = '';
    HW = HanziWriter.create('writer', c, {
      width: 260, height: 260, padding: 14, strokeColor: css.getPropertyValue('--text').trim(), radicalColor: css.getPropertyValue('--son').trim(),
      outlineColor: css.getPropertyValue('--line-2').trim(), drawingColor: css.getPropertyValue('--c1').trim(), strokeAnimationSpeed: 1.1, delayBetweenStrokes: 220,
      onLoadCharDataError: () => { $('#writer').innerHTML = '<span class="muted" style="padding:20px">Chưa có dữ liệu nét cho chữ này.</span>'; HW = null; },
    });
  }).catch(() => { if ($('#writer')) $('#writer').innerHTML = '<span class="muted" style="padding:20px">Cần kết nối mạng để tải dữ liệu nét chữ.</span>'; });
}

LANG.tools = [
  { id: 'kana', ic: 'あ', name: 'Luyện đọc Kana', desc: 'Hiragana, Katakana và âm ghép: nhìn chữ chọn âm hoặc ngược lại.', view: viewKanaTool },
  { id: 'conj', ic: '活', name: 'Chia động từ', desc: 'Bảng 8 thể của 24 động từ tiêu biểu, phân biệt nhóm 1, 2, 3 và luyện chia ngẫu nhiên.', view: viewConj },
  { id: 'particle', ic: 'は', name: 'Luyện trợ từ', desc: 'Điền は, が, を, に, で… vào câu thật – điểm khó nhất với người Việt.', view: startParticleQuiz },
  { id: 'hanviet', ic: '橋', name: 'Cầu nối Hán Việt', desc: 'Từ âm Hán Việt tìm từ tiếng Nhật, kèm cảnh báo “bẫy nghĩa” như 勉強 (miễn cường = học).', view: startHanVietBridge },
  { id: 'write', ic: '筆', name: 'Tập viết Kanji', desc: 'Xem thứ tự nét và tự viết, có chấm từng nét.', view: viewWrite },
  { id: 'dict', ic: '典', name: 'Tra cứu từ', desc: 'Tìm theo Kanji, kana, romaji, nghĩa Việt hoặc âm Hán Việt.', view: viewDict },
];
LANG.homeSections = () => `
  <section class="section">
    <div class="section-head"><div><span class="num">02</span><h2>Nền móng chữ viết & ngữ pháp</h2></div><p class="muted" style="margin:0">Những thứ chỉ tiếng Nhật mới có.</p></div>
    <div class="grid g4 rot">
      ${feature('#/library/kana', 'あ', 'Bảng Kana', 'Hiragana, Katakana, âm đục và âm ghép, bấm để nghe.', 'Mở bảng', 'NỀN TẢNG')}
      ${feature('#/tools/kana', 'ア', 'Luyện đọc Kana', 'Nhìn chữ chọn âm, 15 câu mỗi lượt.', 'Luyện ngay')}
      ${feature('#/tools/conj', '活', 'Chia động từ', 'Tự động chia 8 thể, luyện phân biệt nhóm 1, 2, 3.', 'Chia thử', 'ĐẶC TRƯNG')}
      ${feature('#/tools/particle', 'は', 'Luyện trợ từ', 'は hay が? に hay で? Luyện trên câu thật.', 'Luyện ngay', 'ĐẶC TRƯNG')}
    </div>
  </section>
  <section class="section">
    <div class="section-head"><div><span class="num">03</span><h2>Lợi thế của người Việt</h2></div></div>
    <div class="grid g4 rot">
      ${feature('#/tools/hanviet', '橋', 'Cầu nối Hán Việt', 'Đoán từ tiếng Nhật qua âm Hán Việt, nhận diện từ “bẫy nghĩa”.', 'Chơi thử', 'ĐẶC TRƯNG')}
      ${feature('#/tools/write', '筆', 'Tập viết Kanji', 'Thứ tự nét và chấm từng nét.', 'Cầm bút')}
      ${feature('#/library/keigo', '敬', 'Kính ngữ', 'Tôn kính, khiêm nhường – chìa khóa khi đi làm ở Nhật.', 'Xem bảng')}
      ${feature('#/tools/dict', '典', 'Tra cứu từ', 'Tìm bằng Kanji, kana, romaji hoặc tiếng Việt.', 'Tra từ')}
    </div>
  </section>`;

Object.assign(ACTIONS, {
  'kana-script': el => { kanaScript = el.dataset.s; viewLibrary('kana'); },
  'kana-start': el => startKanaQuiz(el.dataset.set),
  'conj-pick': el => { CJ = +el.dataset.i; viewConj(); },
  'conj-quiz': startConjQuiz,
  'hw-pick': el => { location.hash = `#/tools/write/${encodeURIComponent(el.dataset.c)}`; },
  hw: el => {
    if (!HW) return toast('Dữ liệu nét chữ chưa sẵn sàng');
    const a = el.dataset.a, st = $('#hwStatus');
    if (a === 'animate') { HW.showCharacter(); HW.animateCharacter(); st.textContent = 'Quan sát thứ tự nét…'; }
    if (a === 'outline') { hwOutline = !hwOutline; hwOutline ? HW.showOutline() : HW.hideOutline(); }
    if (a === 'quiz') {
      st.textContent = 'Viết lần lượt từng nét vào ô.';
      HW.quiz({ showHintAfterMisses: 2, onMistake: d => { st.textContent = `Nét ${d.strokeNum + 1} chưa đúng — thử lại.`; }, onCorrectStroke: d => { st.textContent = `Đúng nét ${d.strokeNum + 1}/${d.strokeNum + 1 + d.strokesRemaining}`; },
        onComplete: d => { const ok = d.totalMistakes <= 2; st.textContent = ok ? `Hoàn thành! Chỉ ${d.totalMistakes} lỗi.` : `Hoàn thành với ${d.totalMistakes} lỗi — viết lại để thuần tay hơn.`; study(ok ? 8 : 4); toast(`+${ok ? 8 : 4} XP luyện viết`); } });
    }
  },
});

boot();
