/* Cấu hình public phía trình duyệt cho HánFlash:
   - Đồng bộ tiến độ kép (Firebase Firestore + Supabase Postgres với RLS).
   - Gia sư AI (qua Firebase Cloud Functions; giữ bí mật API key trong Cloud Functions Secrets). */
window.HF_AI_CONFIG = window.HF_AI_CONFIG || {
  syncMode: 'dual', // 'dual' (đồng bộ song song cả Firebase & Supabase) | 'firebase' | 'supabase'
  firebase: {
    apiKey: 'AIzaSyBeKTBgx9GLUNqzTDhlM8Tw3-xTlkLg4ho',
    authDomain: 'language-learning-53688.firebaseapp.com',
    projectId: 'language-learning-53688',
    appId: '1:403533331783:web:05f7c8195816e4fcd26062',
    messagingSenderId: '403533331783',
    storageBucket: 'language-learning-53688.firebasestorage.app',
    appCheckSiteKey: '',
  },
  supabase: {
    url: '',      // Ví dụ: 'https://<project-ref>.supabase.co' (hoặc nhập trong Cài đặt trên web)
    anonKey: '',  // Supabase anon / publishable key (an toàn phía client nhờ RLS trong supabase/schema.sql)
  },
};
