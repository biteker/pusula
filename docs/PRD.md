# Pusula — Ürün Gereksinimleri Dokümanı (PRD)

**Sürüm:** v1.0 (MVP)  
**Tarih:** 2026-12-24  
**Durum:** Onay Bekliyor

---

## 1. Ürün Özeti
**Pusula**, YKS ve LGS öğrencilerine özel ders veren öğretmenler ile eğitim koçlarının; öğrenci takibini, takvim/yoklamayı, ders kayıtlarını, ödevleri, deneme netlerini ve haftalık veli bilgilendirmesini tek bir sade panelde yürütmesini sağlayan çok kiracılı (multi-tenant) web uygulamasıdır.

**Temel Değer Önerisi:**
- Öğretmen/koç için: Dağınık not, Excel ve mesaj karmaşası yerine tek ekranda öğrenci takibi ve **tek tıkla haftalık WhatsApp veli özeti**.
- Öğrenci için: Ders programını, ödevlerini ve deneme net gelişimini sade bir arayüzde takip.
- Veli için: Şifre/kayıt karmaşası olmadan tek kullanımlık davetle kolay katılım ve düzenli haftalık şeffaf özet.

---

## 2. Kullanıcı Rolleri ve Çalışma Modeli
Her öğretmen/koç kendi izole çalışma alanına (`tenantId`) sahiptir (**Tekil Çalışma Modeli — 1A**): bir kişi kendi tenant'ında `coach`, `tutor` veya her iki işlevi birlikte yürütebilir.

| Rol | Giriş Yöntemi | Temel Sorumluluk / Görünüm |
|---|---|---|
| **`coach`** (Eğitim Koçu) | E-posta + Şifre | Kendi tenant'ındaki öğrencileri, veli davetlerini, koçluk/ders takvimini, ödevleri, deneme netlerini ve haftalık veli özetlerini yönetir. |
| **`tutor`** (Özel Ders Öğretmeni) | E-posta + Şifre | Kendi tenant'ındaki özel ders öğrencilerini, ders takvimini, yoklamayı, işlenen ders kayıtlarını, ödevleri, deneme netlerini ve haftalık veli özetlerini yönetir. |
| **`student`** (Öğrenci) | Tek kullanımlık davet linki/kodu → ilk girişte şifre belirleme | Yalnızca kendi ders takvimini, görünür ders notlarını, ödevlerini ve deneme netlerini görür; ödev teslim durumunu işaretleyebilir. |
| **`parent`** (Veli) | Tek kullanımlık davet linki/kodu → ilk girişte şifre belirleme | Yalnızca kendisine bağlı öğrencinin/öğrencilerin yoklama, ders kaydı özeti, ödev durumu, deneme netleri ve haftalık özetini salt okunur görüntüler. |

> **Not:** `coach` ve `tutor` rolleri RBAC seviyesinde ayrı tanımlanır; v1'de tenant sahibi kendi profilinde koçluk ve/veya özel ders yetkinliğini kullanabilir. İleride aynı tenant'a ek öğretmen/koç ekleme ihtiyacı doğarsa veri modeli buna engel olmayacak şekilde `tenantId` tabanlı tasarlanır.

---

## 3. MVP (v1) Fonksiyonel Kapsam

### 3.1. Hesap, Tenant ve Davet Yönetimi
- Öğretmen/koç e-posta + şifre ile kayıt olur (otomatik kendi `tenantId`'si oluşur) ve giriş yapar.
- Öğretmen/koç yeni öğrenci kartı oluşturur (ad soyad, hedef sınav: `YKS` / `LGS`, sınıf/alan bilgisi, veli adı ve veli telefon numarası).
- Öğretmen/koç ilgili öğrenci veya veli için **tek kullanımlık davet linki ve kısa davet kodu** üretir.
- Davet linki/kodu yalnızca **1 kez** kullanılabilir ve sürelidir (varsayılan 72 saat). Kullanılmadan önce öğretmen tarafından iptal edilebilir veya yenisi üretilebilir.
- Öğrenci/veli davet linki veya kodu ile açılan ekranda giriş bilgisini (e-posta veya kullanıcı adı/telefon) ve kendi şifresini belirleyerek hesabını aktifleştirir; sonraki girişlerini bu bilgilerle yapar.

### 3.2. Takvim ve Yoklama
- Öğretmen/koç, öğrenci için tekil ders/koçluk seansı planlar (tarih, başlangıç/bitiş saati, başlık/branş, tür: `lesson` veya `coaching`).
- Haftalık ve günlük takvim listesi üzerinden yaklaşan ve geçmiş seanslar görüntülenir.
- Her seans için yoklama durumu işaretlenir:
  - `planned` (Planlandı)
  - `attended` (Katıldı)
  - `absent` (Katılmadı)
  - `rescheduled` (Ertelendi)
  - `cancelled` (İptal)

### 3.3. Ders Kaydı
- Gerçekleşen her ders/koçluk seansı için ders kaydı tutulur:
  - İşlenen konu / başlık
  - Veli/öğrenciye görünür özet not
  - **Özel öğretmen notu** (yalnızca öğretmen/koç görür; öğrenci ve veliye asla gösterilmez)
- Öğrenci profilinde tüm ders geçmişi kronolojik listelenir.

### 3.4. Ödev Takibi
- Öğretmen/koç öğrenciye ödev atar (başlık, açıklama/kaynak bilgisi, ders/branş, son teslim tarihi, isteğe bağlı bağlı ders kaydı).
- Ödev durumları:
  - `assigned` (Atandı)
  - `submitted` (Öğrenci Tamamladı — öğretmen kontrolü bekliyor)
  - `completed` (Tamamlandı / Onaylandı)
  - `incomplete` (Eksik)
  - `missed` (Yapılmadı)
- Öğrenci kendi ödevlerini görür ve tamamladığını (`submitted`) işaretleyebilir; nihai değerlendirmeyi (`completed` / `incomplete` / `missed`) öğretmen/koç yapar.

### 3.5. YKS / LGS Deneme Netleri
- Öğretmen/koç (ve isteğe bağlı olarak öğrenci kendi denemesini) sınav türü seçerek deneme kaydı girer:
  - Sınav türleri: **LGS**, **TYT**, **AYT**
  - Deneme adı / yayın, tarih, ders bazlı **Doğru / Yanlış / Boş** sayıları
- Sistem netleri resmi kurallara göre otomatik hesaplar:
  - **LGS:** `Net = Doğru - (Yanlış / 3)`
  - **TYT / AYT:** `Net = Doğru - (Yanlış / 4)`
- Öğrenci profilinde son denemeler tablo ve zaman içi toplam/ders net trendi olarak gösterilir.

### 3.6. Haftalık Veli Özeti + Tek Tıkla WhatsApp Metni
- Öğretmen/koç, herhangi bir öğrenci ve hafta aralığı (varsayılan: içinde bulunulan hafta) için **Haftalık Veli Özeti** oluşturur.
- Sistem o haftanın verilerini otomatik derler:
  1. Yapılan ders sayısı ve yoklama özeti
  2. İşlenen konular (yalnızca görünür özetler)
  3. Ödev durumu (tamamlanan / eksik / yapılmayan / bekleyen)
  4. O hafta girilen YKS/LGS deneme netleri (varsa)
  5. Öğretmen/koçun ekleyeceği kısa haftalık değerlendirme notu
- Özet kaydedilir ve veli panelinde de görünür hale gelir.
- **Tek Tıkla WhatsApp:**
  - **"Metni Kopyala"** butonu ile biçimlendirilmiş Türkçe WhatsApp mesajı panoya kopyalanır.
  - **"WhatsApp'ta Aç"** butonu, velinin kayıtlı telefonu varsa `https://wa.me/<telefon>?text=<metin>` linkiyle (telefon yoksa metin hazır olarak `https://wa.me/?text=<metin>`) WhatsApp uygulamasını/web'i mesaj dolu şekilde açar.

---

## 4. Kapsam Dışı (v1 Non-Goals)
Aşağıdaki özellikler **v1'de kesinlikle geliştirilmeyecektir**:
- Ödeme, faturalandırma, ders ücreti / muhasebe takibi
- Resmi WhatsApp Business API entegrasyonu veya otomatik zamanlanmış WhatsApp/SMS gönderimi
- Konu/kazanım bazlı deneme yanlış analizi (v1 yalnızca ders bazlı D/Y/B + net içerir)
- Uygulama içi canlı sohbet / mesajlaşma veya video ders (Zoom/Meet) entegrasyonu
- Aynı tenant içinde çoklu öğretmen/koç ekip yönetimi ve şube yönetimi (altyapı `tenantId` ile uyumlu kurulur ancak ekip davet ekranı v1'de yok)
- Expo / React Native mobil uygulama geliştirimi (v1 web MVP'dir; iş mantığı ileride Expo'ya taşınabilecek şekilde izole edilir)
- Dosya/PDF/fotoğraf yükleme (ödev veya deneme görseli ekleme)

---

## 5. Başarı ve Kabul Kriterleri (v1)
1. **İzolasyon:** Bir tenant'taki öğretmen/koç, öğrenci veya veli başka bir tenant'ın hiçbir verisini (URL tahmini veya API isteği ile dahi) görüntüleyemez/değiştiremez.
2. **Gizlilik:** Öğrenci ve veli, özel öğretmen notlarını (`privateNote`) ne arayüzde ne API yanıtlarında görebilir.
3. **Hız:** Bir öğretmen/koç 2 dakika içinde öğrenci oluşturup veli için tek kullanımlık davet linki üretebilir.
4. **Tek Kullanımlık Davet:** Kullanılmış, iptal edilmiş veya süresi dolmuş davet linki/kodu ikinci kez kullanılamaz.
5. **Doğru Net Hesabı:** LGS (`D - Y/3`) ve TYT/AYT (`D - Y/4`) netleri soru sınırlarını aşmadan hatasız hesaplanır.
6. **Haftalık Veli Özeti:** Seçilen hafta verilerinden tek tıkla okunaklı WhatsApp metni üretilir, kopyalanır ve `wa.me` ile açılır.
