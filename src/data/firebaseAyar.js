// Firebase web yapılandırması ve kullanıcılar. Bunlar gizli bilgi değildir:
// veriyi koruyan, Firebase konsolundaki güvenlik kurallarıdır (firestore.rules).
// Boş bırakılırsa uygulama yerel depolamayla çalışır (geliştirme).

/** Firebase konsolu → Proje ayarları → Web uygulaması → firebaseConfig */
export const firebaseConfig = {
  apiKey: 'AIzaSyDvl1APUBqUStsE4ZLf2XLh-yYC1eYS7Fg',
  authDomain: 'evfire-ca51a.firebaseapp.com',
  projectId: 'evfire-ca51a',
  storageBucket: 'evfire-ca51a.firebasestorage.app',
  messagingSenderId: '870543121719',
  appId: '1:870543121719:web:728aab9e5d5764b8e08eb2',
};

/** Authentication → Users listesindeki User UID → görünen ad */
export const kullanicilar = {};
