const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { defineSecret } = require('firebase-functions/params');
const { HttpsError, onCall } = require('firebase-functions/v2/https');

initializeApp();
const db = getFirestore();
const openAiKey = defineSecret('OPENAI_API_KEY');
const SCENES = {
  daily: 'gặp gỡ và làm quen hằng ngày',
  work: 'giao tiếp cơ bản tại nơi làm việc',
  shopping: 'mua đồ và hỏi giá',
  travel: 'đi lại và hỏi đường',
};
const DAILY_LIMIT = 100;

function clipped(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
function normalizeReply(text) {
  const parsed = JSON.parse(text);
  const reply = {
    zh: clipped(parsed.zh, 220),
    py: clipped(parsed.py, 260),
    vi: clipped(parsed.vi, 700),
    note: clipped(parsed.note, 400),
  };
  if (!reply.zh || !reply.vi) throw new Error('Invalid tutor response');
  return reply;
}
async function consumeDailyQuota() {
  const day = new Date().toISOString().slice(0, 10);
  const ref = db.collection('aiTutorUsage').doc(day);
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const count = snapshot.exists ? Number(snapshot.get('requests') || 0) : 0;
    if (count >= DAILY_LIMIT) throw new HttpsError('resource-exhausted', 'Gia sư đã hết lượt dùng thử hôm nay. Hãy quay lại ngày mai nhé.');
    transaction.set(ref, {
      requests: count + 1,
      day,
    });
  });
}

exports.aiTutor = onCall({
  region: 'asia-southeast1',
  enforceAppCheck: true,
  maxInstances: 2,
  timeoutSeconds: 35,
  memory: '256MiB',
  secrets: [openAiKey],
}, async (request) => {
  const data = request.data || {};
  const level = Number(data.level);
  const scene = clipped(data.scene, 24);
  const turns = Array.isArray(data.messages) ? data.messages.slice(-13) : [];
  if (![1, 2, 3].includes(level) || !SCENES[scene]) {
    throw new HttpsError('invalid-argument', 'Thiết lập trình độ hoặc tình huống chưa hợp lệ.');
  }
  const messages = turns.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const role = item.role === 'assistant' ? 'assistant' : item.role === 'user' ? 'user' : '';
    const content = clipped(item.content, 500);
    return role && content ? [{ role, content }] : [];
  });
  if (!messages.length || messages.at(-1)?.role !== 'user') {
    throw new HttpsError('invalid-argument', 'Hãy gửi một câu trước nhé.');
  }

  await consumeDailyQuota();
  const system = `Bạn là gia sư giao tiếp tiếng Trung phổ thông cho người Việt mới học. Trình độ mục tiêu HSK ${level}. Tình huống: ${SCENES[scene]}. Hãy trò chuyện tự nhiên nhưng chỉ dùng từ và cấu trúc phù hợp trình độ. Khi người học viết tiếng Trung: phản hồi bằng một câu tiếng Trung ngắn để tiếp tục hội thoại; thêm pinyin có dấu; giải thích bằng tiếng Việt; nếu có lỗi từ vựng/ngữ pháp thì sửa nhẹ nhàng trong phần note. Khi người học hỏi bằng tiếng Việt: hiểu ý, gợi ý cách nói tiếng Trung tự nhiên, thêm pinyin và giải thích ngắn; tiếp tục bằng một câu hỏi tiếng Trung phù hợp bối cảnh. Không bịa rằng bạn đã nghe/chấm thanh điệu, giọng nói hay âm thanh; hiện bạn chỉ thấy văn bản. Không khẳng định ngữ pháp không chắc chắn. Trả về JSON hợp lệ với đúng bốn khóa chuỗi: zh, py, vi, note. zh là câu tiếng Trung ngắn; py là pinyin có dấu tương ứng; vi là lời giải thích tiếng Việt; note là góp ý lỗi nếu có, nếu không thì lời nhắc luyện tập ngắn.`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openAiKey.value()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{ role: 'system', content: system }, ...messages],
        response_format: { type: 'json_object' },
        max_completion_tokens: 320,
        temperature: 0.55,
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) {
      console.error('OpenAI tutor status:', response.status);
      throw new HttpsError('unavailable', response.status === 429 ? 'Gia sư đang bận. Hãy thử lại sau ít phút.' : 'Gia sư tạm thời chưa trả lời được.');
    }
    const result = await response.json();
    const reply = normalizeReply(result.choices?.[0]?.message?.content || '');
    return { reply };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    console.error('Tutor call failed:', error instanceof Error ? error.message : 'unknown error');
    throw new HttpsError('unavailable', 'Kết nối gia sư bị gián đoạn. Câu bạn vừa gửi vẫn ở trên thiết bị.');
  }
});
