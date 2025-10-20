export default async ({ strapi }) => {
  console.log("🚀 Backend başlatıldı - Interval aktif");
  
  // 30 saniye sonra başlasın, sonra her 5 dakikada bir
  setTimeout(() => {
    console.log("⏰ İlk mail kontrolü başlıyor...");
    fetchEmails();
    
    // Her 5 dakikada bir çalışsın
    setInterval(fetchEmails, 5 * 60 * 1000); // 5 dakika
  }, 30000); // 30 saniye
  
  async function fetchEmails() {
    try {
      console.log("🔄 INTERVAL: Mail çekiliyor...", new Date().toLocaleTimeString());
      
      const response = await fetch('http://localhost:1337/api/gmail-setting/fetch-mails');
      const data: any = await response.json();
      
      if (data && data.success) {
        const ticketCount = data.tickets ? data.tickets.length : 0;
        console.log(`✅ INTERVAL: ${ticketCount} yeni ticket`);
      } else {
        const errorMsg = data && data.error ? data.error : 'Bilinmeyen hata';
        console.log(`❌ INTERVAL: ${errorMsg}`);
      }
    } catch (error: any) {
      console.error("❌ INTERVAL HATASI:", error.message);
    }
  }
};