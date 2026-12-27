/* =========================================================
   HánFlash — Biểu đồ Đường cong Thanh điệu (Pitch Contour Visualizer)
   Phân tích tần số cơ bản F0 bằng Web Audio API (Autocorrelation) và vẽ
   đường cao độ giọng người học đè lên đường chuẩn 4 thanh điệu (Chao 1–5).
   Route: #/tools/pitch  |  Widget nhúng: window.HF_PITCH.widgetHTML(tone, hz, py)
   ========================================================= */
(function () {
  const TONE_INFO = {
    1: { name: 'Thanh 1 (55 · Cao ngang)', color: '#c0392b', sample: '妈', py: 'mā', pts: [[0, 4.6], [0.5, 4.6], [1, 4.6]], tip: 'Giữ giọng cao và phẳng đều từ đầu đến cuối, không để tụt hơi.' },
    2: { name: 'Thanh 2 (35 · Đi lên)', color: '#d35400', sample: '麻', py: 'má', pts: [[0, 2.7], [0.45, 3.3], [1, 4.7]], tip: 'Đi lên dứt khoát từ mức vừa lên cao (gần dấu sắc hỏi “má?”).' },
    3: { name: 'Thanh 3 (214 · Trầm thấp)', color: '#1e8449', sample: '马', py: 'mǎ', pts: [[0, 2.2], [0.48, 1.1], [1, 3.2]], tip: 'Hạ giọng xuống thật thấp ở đáy cổ rồi mới hơi nhấc nhẹ.' },
    4: { name: 'Thanh 4 (51 · Rơi mạnh)', color: '#2471a3', sample: '骂', py: 'mà', pts: [[0, 4.8], [0.5, 3.0], [1, 1.1]], tip: 'Rơi nhanh và dứt khoát từ cao xuống thấp.' },
  };

  let activeTone = 1;
  let recording = false;
  let activeStream = null;
  let activeCtx = null;
  let stopTimer = null;
  let rafId = null;

  function autoCorrelate(buf, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.015) return -1;

    const minLag = Math.floor(sampleRate / 460);
    const maxLag = Math.floor(sampleRate / 75);
    let bestLag = -1, bestCorr = 0;
    for (let lag = minLag; lag <= maxLag && lag < buf.length - 1; lag++) {
      let corr = 0, norm1 = 0, norm2 = 0;
      for (let i = 0; i < buf.length - lag; i++) {
        corr += buf[i] * buf[i + lag];
        norm1 += buf[i] * buf[i];
        norm2 += buf[i + lag] * buf[i + lag];
      }
      const denom = Math.sqrt(norm1 * norm2);
      if (denom > 0) {
        const val = corr / denom;
        if (val > bestCorr) { bestCorr = val; bestLag = lag; }
      }
    }
    return bestCorr > 0.72 && bestLag > 0 ? sampleRate / bestLag : -1;
  }

  function drawCanvas(canvas, tone, userNorm = []) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const padX = 28, padY = 18, plotW = W - padX * 2, plotH = H - padY * 2;
    const yOf = lv => padY + plotH * (1 - (lv - 1) / 4);
    const info = TONE_INFO[tone] || TONE_INFO[1];

    ctx.clearRect(0, 0, W, H);
    // Nền lưới 5 mức Chao (1..5)
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.font = '700 11px Nunito, system-ui, sans-serif';
    ctx.lineWidth = 1;
    for (let lv = 1; lv <= 5; lv++) {
      const y = yOf(lv);
      ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(W - padX, y); ctx.stroke();
      ctx.fillText(String(lv), 10, y + 4);
    }

    // Đường chuẩn thanh điệu (nét đứt dày)
    ctx.save();
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 6]);
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    info.pts.forEach(([tx, lv], i) => {
      const x = padX + tx * plotW, y = yOf(lv);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Đường cao độ giọng người học
    if (userNorm.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      userNorm.forEach((lv, i) => {
        const x = padX + (i / (userNorm.length - 1)) * plotW;
        const y = yOf(Math.max(1, Math.min(5, lv)));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }
  }

  function evaluateContour(tone, hzList) {
    if (hzList.length < 5) return { ok: false, norm: [], msg: 'Chưa thu đủ âm — hãy đọc to và kéo dài âm tiết khoảng 1 giây nhé.' };
    // Chuyển Hz sang bán cung (semitone) để chuẩn hóa cho cả giọng nam & nữ
    const semis = hzList.map(f => 12 * Math.log2(f / 100));
    const minS = Math.min(...semis), maxS = Math.max(...semis);
    const span = maxS - minS;
    const meanS = semis.reduce((a, b) => a + b, 0) / semis.length;

    let norm;
    if (span < 1.8) {
      // Giọng phẳng (Thanh 1)
      norm = semis.map(s => 4.3 + (s - meanS) * 0.4);
    } else {
      norm = semis.map(s => 1.2 + ((s - minS) / Math.max(2.5, span)) * 3.5);
    }

    const n = norm.length;
    const head = norm.slice(0, Math.max(1, Math.floor(n * 0.3))).reduce((a, b) => a + b, 0) / Math.max(1, Math.floor(n * 0.3));
    const mid = norm.slice(Math.floor(n * 0.35), Math.max(Math.floor(n * 0.35) + 1, Math.floor(n * 0.7))).reduce((a, b) => a + b, 0) / Math.max(1, Math.floor(n * 0.7) - Math.floor(n * 0.35));
    const tail = norm.slice(Math.floor(n * 0.7)).reduce((a, b) => a + b, 0) / Math.max(1, n - Math.floor(n * 0.7));
    const diff = tail - head;

    if (tone === 1) {
      const ok = span < 2.6;
      return { ok, norm, msg: ok ? '✓ Rất chuẩn! Cao độ giữ phẳng đều (Thanh 1).' : '△ Giọng hơi lên/xuống — thử giữ hơi phẳng ngang như một nốt nhạc.' };
    }
    if (tone === 2) {
      const ok = diff > 0.7;
      return { ok, norm, msg: ok ? '✓ Chuẩn Thanh 2! Đường giọng đi lên rõ rệt.' : '△ Chưa lên cao đủ — thử đẩy giọng đi lên dứt khoát ở cuối âm.' };
    }
    if (tone === 3) {
      const ok = mid < head - 0.35 && mid < tail + 0.1;
      return { ok, norm, msg: ok ? '✓ Chuẩn Thanh 3! Giọng hạ trầm rõ ở giữa.' : '△ Chưa đủ trầm — hạ giọng xuống thật thấp trước khi hơi nhấc nhẹ.' };
    }
    const ok = diff < -0.7;
    return { ok, norm, msg: ok ? '✓ Chuẩn Thanh 4! Giọng rơi mạnh và dứt khoát.' : '△ Chưa rơi đủ dứt khoát — bắt đầu cao rồi thả nhanh xuống thấp.' };
  }

  function stopRec() {
    recording = false;
    if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (activeStream) { activeStream.getTracks().forEach(t => t.stop()); activeStream = null; }
    if (activeCtx) { try { activeCtx.close(); } catch (e) {} activeCtx = null; }
  }

  function startRec(tone, canvasId, statId, btnEl) {
    if (recording) { stopRec(); if (btnEl) btnEl.textContent = '🎤 Thu & soi cao độ'; return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('Trình duyệt không hỗ trợ thu âm micro');
      return;
    }
    if (typeof stopAudio === 'function') stopAudio();
    const stat = document.getElementById(statId);
    const canvas = document.getElementById(canvasId);
    if (stat) stat.textContent = '🎙 Đang thu (1.6 giây)… hãy đọc to âm tiết mẫu!';
    if (btnEl) btnEl.textContent = '⏹ Đang nghe…';

    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      recording = true;
      activeStream = stream;
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      activeCtx = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      const freqs = [];

      const loop = () => {
        if (!recording) return;
        analyser.getFloatTimeDomainData(buf);
        const f0 = autoCorrelate(buf, ctx.sampleRate);
        if (f0 > 75 && f0 < 460) freqs.push(f0);
        rafId = requestAnimationFrame(loop);
      };
      loop();

      stopTimer = setTimeout(() => {
        stopRec();
        if (btnEl) btnEl.textContent = '🎤 Thu lại';
        const res = evaluateContour(tone, freqs);
        drawCanvas(canvas, tone, res.norm);
        if (stat) {
          stat.textContent = res.msg;
          stat.style.color = res.ok ? 'var(--ok, #1e8449)' : 'var(--bad, #c0392b)';
        }
      }, 1600);
    }).catch(() => {
      stopRec();
      if (btnEl) btnEl.textContent = '🎤 Thu & soi cao độ';
      if (stat) stat.textContent = 'Chưa được cấp quyền micro — hãy cho phép trình duyệt dùng micro.';
    });
  }

  function widgetHTML(tone, hz, py) {
    const t = TONE_INFO[tone] ? tone : 1;
    const info = TONE_INFO[t];
    return `<div class="pv-box" style="margin-top:12px;padding:12px;border-radius:16px;background:var(--bg,var(--ui-bg));border:1.5px dashed var(--line,var(--chip));text-align:center">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <span style="font-size:.8rem;font-weight:800">📈 Soi đường cong ${esc(info.name)}</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn small ghost" data-speak="${esc(hz || info.sample)}">🔊 Mẫu</button>
          <button type="button" class="btn small" data-pv-rec="${t}" data-pv-cv="pvCanvas" data-pv-st="pvStat">🎤 Thu & soi cao độ</button>
        </div>
      </div>
      <canvas id="pvCanvas" width="380" height="120" style="width:100%;max-width:380px;height:auto;border-radius:10px;background:var(--card,var(--ui-card));display:block;margin:0 auto"></canvas>
      <small id="pvStat" class="muted" style="display:block;margin-top:6px;font-weight:700">${esc(info.tip)}</small>
    </div>`;
  }

  function viewPitchLab() {
    stopRec();
    const info = TONE_INFO[activeTone];
    render(`<div class="page-head"><div><a class="back" href="#/tools">← Phòng luyện kỹ năng</a>
      <span class="eyebrow" style="margin-top:10px;display:block">Phân tích cao độ giọng nói · Web Audio API</span>
      <h1>Biểu đồ Đường cong Thanh điệu</h1>
      <p class="lead">Đọc to âm tiết vào micro — hệ thống vẽ đường cao độ giọng thật (vàng) đè lên đường chuẩn (nét đứt) giúp bạn nhìn thấy ngay lỗi thanh điệu.</p></div></div>
      <div class="card" style="max-width:620px;margin:0 auto;padding:20px">
        <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:14px">
          ${[1, 2, 3, 4].map(t => `<button type="button" class="btn small ${t === activeTone ? '' : 'ghost'}" data-pv-tone="${t}">${TONE_INFO[t].py} · Thanh ${t}</button>`).join('')}
        </div>
        <div style="text-align:center;margin-bottom:10px">
          <span class="hz" style="font-size:3rem;font-weight:700">${info.sample}</span>
          <div style="font-size:1.3rem;font-weight:800;color:${info.color}">${info.py} · ${info.name}</div>
        </div>
        ${widgetHTML(activeTone, info.sample, info.py)}
        <div class="muted" style="font-size:.8rem;margin-top:12px;text-align:center">Đường nét đứt = chuẩn bản xứ (thang Chao 1–5) · Đường liền màu vàng = giọng của bạn</div>
      </div>`);
    const cv = document.getElementById('pvCanvas');
    if (cv) drawCanvas(cv, activeTone, []);
  }

  document.addEventListener('click', e => {
    const tBtn = e.target.closest('[data-pv-tone]');
    if (tBtn) { activeTone = +tBtn.dataset.pvTone || 1; viewPitchLab(); return; }
    const rBtn = e.target.closest('[data-pv-rec]');
    if (rBtn) { startRec(+rBtn.dataset.pvRec || 1, rBtn.dataset.pvCv, rBtn.dataset.pvSt, rBtn); return; }
  });
  window.addEventListener('hashchange', stopRec);

  function drawFreeContour(canvas, hzList) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const padX = 24, padY = 12, plotW = W - padX * 2, plotH = H - padY * 2;
    const yOf = lv => padY + plotH * (1 - (lv - 1) / 4);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.font = '700 10px Nunito, system-ui, sans-serif';
    ctx.lineWidth = 1;
    for (let lv = 1; lv <= 5; lv++) {
      const y = yOf(lv);
      ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(W - padX, y); ctx.stroke();
      ctx.fillText(String(lv), 7, y + 3);
    }
    const valid = (hzList || []).filter(f => f > 70 && f < 480);
    if (valid.length < 3) {
      ctx.fillStyle = 'rgba(148,163,184,0.85)';
      ctx.font = '700 11px Nunito, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chưa đủ tín hiệu cao độ — thử đọc to gần micro hơn', W / 2, H / 2 + 4);
      ctx.textAlign = 'start';
      return;
    }
    const semis = valid.map(f => 12 * Math.log2(f / 100));
    const sorted = semis.slice().sort((a, b) => a - b);
    const minS = sorted[Math.floor(sorted.length * 0.05)];
    const maxS = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    const span = Math.max(3, maxS - minS);
    const norm = semis.map(s => Math.max(1.1, Math.min(4.9, 1.2 + ((s - minS) / span) * 3.5)));
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    norm.forEach((lv, i) => {
      const x = padX + (i / Math.max(1, norm.length - 1)) * plotW;
      const y = yOf(lv);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  async function extractF0FromBlob(blob) {
    if (!blob) return [];
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return [];
    const ctx = new AC();
    try {
      const arr = await blob.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arr);
      const data = audioBuf.getChannelData(0);
      const sr = audioBuf.sampleRate;
      const win = Math.min(2048, data.length);
      const hop = Math.max(256, Math.floor(sr * 0.035));
      const freqs = [];
      for (let i = 0; i + win <= data.length && freqs.length < 180; i += hop) {
        const f0 = autoCorrelate(data.subarray(i, i + win), sr);
        if (f0 > 70 && f0 < 480) freqs.push(f0);
      }
      // Lọc nhiễu trung vị 3 điểm
      if (freqs.length >= 3) {
        return freqs.map((v, i) => {
          if (i === 0 || i === freqs.length - 1) return v;
          const tri = [freqs[i - 1], v, freqs[i + 1]].sort((a, b) => a - b);
          return tri[1];
        });
      }
      return freqs;
    } catch (e) {
      return [];
    } finally {
      try { ctx.close(); } catch (e) {}
    }
  }

  window.HF_PITCH = { widgetHTML, drawCanvas, drawFreeContour, extractF0FromBlob, stopRec };
  if (typeof routes !== 'undefined') routes.unshift([/^tools\/pitch$/, viewPitchLab]);
})();
