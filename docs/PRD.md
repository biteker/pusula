# Pusula — Ürün Gereksinimleri Dokümanı (PRD)

**Sürüm:** v1.1 (MVP — Kapsam ve Risk Güncellemesi)  
**Tarih:** 2026-12-28  
**Durum:** Onaylandı / Uygulamaya Hazır

---

## 1. Ürün Özeti ve Problem Tanımı

### 1.1. Çözülen Problem
YKS ve LGS öğrencileriyle çalışan özel ders öğretmenleri ve eğitim koçları günlük operasyonlarını birbirinden kopuk araçlarla (WhatsApp sohbetleri, kağıt ajandalar, dağınık Excel dosyaları ve telefon notları) yürütmektedir. Bu dağınıklık üç temel soruna yol açar:
1. **Yüksek Veri Girişi Yorgunluğu:** Tekrarlayan derslerin, ödevlerin, çalışma programlarının ve deneme netlerinin her hafta yeniden elle derlenmesi.
2. **Görünmeyen Emek ve Veli Güvensizliği:** Veli düzenli, somut ve anlaşılır geri bildirim alamadığında öğretmenin/koçun emeği görünmez kalır; yoklama ve ödev takibinde anlaşmazlıklar yaşanır.
3. **Öğrenci Kopukluğu:** Öğrencinin haftalık görevlerini, soru hedeflerini ve net gelişimini tek bir mobil-uyumlu ekranda görememesi.

### 1.2. Ürün Tanımı
**Pusula**, YKS ve LGS alanında çalışan **özel ders öğretmenleri**, **eğitim koçları** ve **her iki rolü birlikte yürüten hibrit eğitmenlerin**; ders/koçluk takvimini, grup ve birebir yoklamayı, ders kayıtlarını, ödevleri, haftalık çalışma ve soru takibini, müfredat konu ilerlemesini, deneme netlerini ve haftalık veli bilgilendirmesini tek bir mobil-öncelikli web uygulamasında (PWA) yönetmesini sağlayan çok kiracılı (multi-tenant) platformdur.

### 1.3. Temel Değer Önerisi ve Konumlandırma
| Kullanıcı | Mevcut Alternatifler | Pusula'nın Farkı |
|---|---|---|
| **Eğitmen (Öğretmen & Koç)** | Excel + WhatsApp + Kağıt Ajanda | Tekrarlayan takvim ve toplu işlemlerle **günde <3 dakika veri girişi**; Pazar akşamı **toplu kuyrukla 10 dakikada tüm velilere WhatsApp özeti**. |
| **Öğrenci** | WhatsApp mesajları içinde kaybolan ödevler | Mobil ana ekrana eklenebilen (PWA) sade panelde haftalık görevler, günlük soru girişi, konu ilerlemesi, ödev teslimi ve net grafikleri + hatırlatma bildirimleri. |
| **Veli** | Düzensiz veya yalnızca sorun çıkınca gelen mesajlar | Haftalık standart WhatsApp özeti **ve** tek tıkla girilen veli panelinde WhatsApp metninde yer almayan **uzun vadeli net trendi, konu bitirme yüzdesi ve şeffaf yoklama geçmişi**. |

---

## 2. Hedef Kullanıcı Personaları ve Çalışma Modeli

### 2.1. Hedef Personalar
1. **Özel Ders Öğretmeni (Örn. Matematik / Fen Öğretmeni):** 10–35 öğrencisi vardır; birebir veya 2–4 kişilik küçük gruplarla haftalık sabit saatlerde ders yapar. Hızlı yoklama, işlenen konu takibi, ödev kontrolü ve veliye düzenli rapor ister.
2. **YKS / LGS Eğitim Koçu:** 15–40 öğrencisi vardır; haftalık koçluk görüşmesi yapar, öğrenciye haftalık çalışma/soru hedefi verir, çözülen soru sayılarını ve TYT/AYT/YDT/LGS deneme netlerini analiz eder.
3. **Hibrit Öğretmen + Koç:** Kendi branşında özel ders verirken aynı öğrencinin (veya ayrı öğrencilerin) tüm sınav koçluğunu da yürütür. Tek çalışma alanında her iki iş akışını ayrı hesap açmadan kullanmak ister.

### 2.2. Çok Kiracılı Kimlik ve Rol Modeli
- Her eğitmen kendi izole çalışma alanına (`tenantId`) sahiptir.
- **Birleştirilmiş Eğitmen Rolü (`educator`) + Mod Yetkinlikleri:** Eğitmen çalışma alanında **`isTutor` (Özel Ders)** ve **`isCoach` (Eğitim Koçu)** modlarından birini veya **her ikisini birden** aktif edebilir (kayıtta seçilir, ayarlarda istenildiği zaman değiştirilebilir).
- **Küresel Kullanıcı Kimliği + Çoklu Çalışma Alanı Üyeliği:**
  - Bir **öğrenci** aynı anda birden fazla eğitmenin çalışma alanına üye olabilir (örn. hem Matematik öğretmeninin hem YKS koçunun öğrencisi) ve tek hesapla üst menüden çalışma alanı değiştirebilir.
  - Bir **veli** aynı çalışma alanında birden fazla çocuğuna (kardeşler) veya farklı eğitmenlerdeki çocuklarına tek hesapla bağlanabilir.
  - Bir **eğitmen**, başka bir eğitmenin çalışma alanında `parent` (veli) olarak da yer alabilir.

| Rol | Giriş Yöntemi | Temel Sorumluluk ve Görünüm |
|---|---|---|
| **`educator`** (`isTutor` ve/veya `isCoach`) | E-posta + Şifre | Kendi tenant'ındaki öğrencileri, veli/öğrenci davetlerini, tekrarlayan takvim ve grup/birebir yoklamayı, ders kayıtlarını, ödevleri, haftalık çalışma/soru planını, konu ilerlemesini, deneme netlerini ve haftalık veli özetlerini yönetir. |
| **`student`** (Öğrenci) | Davet linki/kodu → Yeni hesap (e-posta veya kullanıcı adı + şifre) **veya** mevcut hesapla kabul | Aktif seçili tenant'ta kendi ders takvimini, görünür ders notlarını, haftalık çalışma planını, ödevlerini, konu ilerlemesini ve deneme netlerini görür; ödev tamamlama, günlük soru çözümü ve kendi deneme netini girebilir. |
| **`parent`** (Veli) | Davet linki/kodu → Yeni hesap (e-posta veya kullanıcı adı + şifre) **veya** mevcut hesapla kabul | Kendisine bağlı öğrencilerin yoklama geçmişini, görünür ders özetlerini, ödev/çalışma planı uyumunu, konu bitirme oranını, deneme net grafiklerini ve yayınlanmış haftalık özetlerini salt okunur görüntüler; KVKK veli onayını yönetir. |

---

## 3. İş Modeli Hipotezi ve Sezonluk Strateji

> **Not:** v1'de çevrimiçi kredi kartı tahsilatı ve fatura kesimi kodlanmayacaktır (bkz. Bölüm 5); ancak ürün iş modeli boşlukta kalmaması için plan limitleri veri modelinde (`plan_code`, `max_active_students`) ilk günden hazır tutulur.

- **Paket Kurgusu (Freemium → Abonelik Hipotezi):**
  - **Başlangıç (Ücretsiz):** En fazla **3 aktif öğrenci** — ürünü gerçek öğrencilerle süre sınırı olmadan deneme ve ağızdan ağıza büyüme kanalı.
  - **Pro Eğitmen (Ücretli Plan Hipotezi):** **40 aktif öğrenciye kadar** tüm özel ders + koçluk modülleri, sınırsız haftalık özet ve bildirimler (erken erişim döneminde manuel aktivasyon).
- **Sezon Döngüsü (Eylül – Haziran):**
  - Sınav dönemi sonunda (Haziran/Temmuz) mezun olan öğrencileri tek tıkla **"Sezon Sonu Toplu Arşivle"** özelliği bulunur; arşivlenen öğrenciler aktif öğrenci kotasını doldurmaz ancak geçmiş verileri korunur.
  - Sezon ortasında katılan eğitmenlerin mevcut düzenini bozmadan 5 dakikada geçiş yapabilmesi için **CSV/Tablo Yapıştır ile Toplu Öğrenci Aktarımı** desteklenir.

---

## 4. MVP (v1) Fonksiyonel Kapsam

### 4.1. Hesap, Onboarding, Çalışma Alanı ve Davet Yönetimi
- **Eğitmen Kaydı ve İlk 5 Dakika Onboarding:**
  - Eğitmen ad soyad, çalışma alanı adı, çalışma modu (`Özel Ders`, `Eğitim Koçluğu` veya `Her İkisi`), e-posta ve şifre ile kayıt olur.
  - İlk girişte boş ekran yerine **3 adımlı hızlı kurulum** (1. İlk öğrenciyi ekle veya CSV'den yapıştır, 2. İlk haftalık dersi/görüşmeyi kur, 3. Örnek veli özetini önizle) ve istenirse tek tıkla silinebilen **"Örnek Öğrenci (Demo)"** sunulur.
- **Öğrenci Kartı ve Toplu Ekleme:**
  - Tekil öğrenci oluşturma veya CSV/Excel satırı yapıştırarak toplu öğrenci ekleme (ad soyad, hedef alan: `LGS`, `YKS_SAY`, `YKS_EA`, `YKS_SOZ`, `YKS_DIL`, sınıf düzeyi, öğrenci yaş grubu/reşitlik durumu, veli adı, veli telefonu).
- **Güvenli Tek Kullanımlık Davet Sistemi:**
  - Eğitmen öğrenci veya veli için **tek kullanımlık davet linki** ve yüksek entropili **kısa davet kodu** (`PSL-XXXX-XXXX`) üretir (varsayılan geçerlilik: 72 saat; kullanılmadan iptal edilebilir/yenilenebilir).
  - Daveti açan kişi **yeni hesap oluşturabilir** (e-posta veya kullanıcı adı + şifre) ya da zaten Pusula hesabı varsa **"Mevcut Hesabımla Giriş Yap ve Kabul Et"** akışıyla ikinci öğretmenine veya ikinci çocuğuna bağlanabilir.
  - 18 yaş altı öğrenciler için KVKK veli onay/bilgilendirme kaydı davet akışına entegredir (bkz. Bölüm 6).
- **Şifre Sıfırlama:**
  - E-postası kayıtlı kullanıcılar e-posta sıfırlama bağlantısı ile şifresini yeniler.
  - E-postası olmayan (`username` ile giren) öğrenci veya veliler için eğitmen, öğrenci kartından **tek kullanımlık şifre sıfırlama kodu** üretebilir.

### 4.2. Takvim, Tekrarlayan Seanslar, Grup Dersi ve Hızlı Yoklama
- **Tekil ve Haftalık Tekrarlayan Seanslar:**
  - Eğitmen `lesson` (Özel Ders) veya `coaching` (Koçluk Görüşmesi) türünde tekil seans veya **haftalık tekrarlayan seri** (örn. "Her Salı 17:00–18:00, 16 hafta boyunca") oluşturabilir.
  - Tekrarlayan seride tek bir seansı veya "bu ve sonraki planlı seansları" saat/gün olarak güncelleyebilir ya da iptal edebilir.
- **Birebir ve Küçük Grup Dersi (1–6 Öğrenci):**
  - Bir seansa tek öğrenci (birebir) veya birden fazla öğrenci (küçük grup dersi) eklenebilir; yoklama her öğrenci için ayrı tutulur.
- **Çakışma Uyarısı ve Erteleme İzlenebilirliği:**
  - Aynı saatte başka seans varsa sistem eğitmeni uyarır.
  - `rescheduled` (Ertelendi) seçildiğinde yeni tarih/saat girilerek yeni seans otomatik oluşturulur ve eski seansa bağlanır.
- **Toplu Yoklama:**
  - "Bugünkü Seanslar" ekranında geçmiş/bitmiş dersler için tek tıkla **"Katıldı İşaretle + Ders Notu Gir"** hızlı aksiyonu bulunur.
  - Yoklama durumları: `planned`, `attended`, `absent`, `rescheduled`, `cancelled`.

### 4.3. Ders Kaydı ve Müfredat Konu İlerlemesi
- Her seans için:
  - İşlenen konu başlığı (serbest metin **veya** müfredat konu ağacından seçim)
  - Veli ve öğrenciye görünür özet not (`publicNote`)
  - **Şifreli özel eğitmen notu (`privateNote`)**: Yalnızca eğitmen görür; öğrenci ve veliye hiçbir ekranda veya API yanıtında gösterilmez. Seans grup dersiyse öğrenci bazlı özel not da düşülebilir.
- **Müfredat Konu Takibi (Öğretmen & Koç Ortak):**
  - Öğrencinin hedef sınavına (`LGS` / `YKS`) uygun ders-konu listesinde her konunun durumu (`not_started`, `in_progress`, `completed`, `needs_review`) takip edilir; veli ve öğrenci panelinde ders bazlı **konu bitirme yüzdesi** görünür.

### 4.4. Ödev Takibi ve Toplu Ödev Atama
- Eğitmen tek öğrenciye veya seçili birden fazla öğrenciye/gruba aynı anda **toplu ödev** atayabilir (ders, başlık, kaynak/açıklama, son teslim tarihi, opsiyonel ders seansı bağlantısı).
- Ödev durumları: `assigned`, `submitted` (öğrenci tamamladı), `completed` (eğitmen onayladı), `incomplete` (eksik), `missed` (yapılmadı).
- Son teslim tarihi geçen ve hala `assigned` kalan ödevler listede otomatik **`Gecikti`** uyarısıyla öne çıkar; eğitmen tek tıkla değerlendirir.

### 4.5. Koçluk Modülü: Haftalık Çalışma Planı ve Günlük Soru Takibi
- **Haftalık Çalışma Görevleri:** Eğitmen öğrenci için hafta/gün bazlı çalışma görevleri ve ders bazlı haftalık soru çözme hedefleri tanımlayabilir (hızlı şablon kopyalama: "Geçen haftanın planını bu haftaya kopyala").
- **Günlük Soru Çözüm Kaydı:** Öğrenci (veya eğitmen) gün içinde çözdüğü soru sayısını ders bazında (toplam soru ve opsiyonel doğru/yanlış) mobil ekrandan 10 saniyede girer.
- Öğrenci, veli ve eğitmen haftalık **hedef soru vs. çözülen soru** tamamlanma oranını görür ve bu veri haftalık veli özetine otomatik yansır.

### 4.6. YKS (TYT / AYT / YDT) ve LGS Deneme Netleri
- Eğitmen veya öğrenci sınav türü seçerek deneme sonucu girer:
  - Sınav türleri: **LGS**, **TYT**, **AYT**, **YDT (Yabancı Dil Testi — 80 soru)**.
  - Öğrencinin `exam_track` alanına göre AYT/YDT dersleri otomatik filtrelenir (örn. `YKS_SAY` için Matematik + Fen; `YKS_EA` için Matematik + Edebiyat-Sosyal-1; `YKS_SOZ` için Edebiyat-Sosyal-1 + Sosyal-2; `YKS_DIL` için YDT; istenirse ek ders açılabilir).
  - TYT girişinde **Hızlı Mod (4 ana test)** veya **Detaylı Branş Modu (Fizik/Kimya/Biyoloji ve Tarih/Coğrafya/Felsefe/Din kırılımlı)** seçilebilir.
- Resmi net formülleri:
  - **LGS:** `Net = Doğru - (Yanlış / 3)`
  - **TYT / AYT / YDT:** `Net = Doğru - (Yanlış / 4)`
- Öğrencinin girdiği denemeler "Öğrenci Girdi" etiketiyle işaretlenir; eğitmen düzenleyebilir veya onaylayabilir.
- Öğrenci ve veli panelinde toplam net ve ders bazlı gelişim grafiği gösterilir.

### 4.7. Haftalık Veli Özeti, Toplu Gönderim Kuyruğu ve Bildirimler
- **Otomatik Haftalık Derleme (`Europe/Istanbul` Pazartesi 00:00 – Pazar 23:59):**
  1. Yapılan/katılınmayan ders ve koçluk seansları + işlenen konular (yalnızca görünür alanlar)
  2. Ödev özeti (tamamlanan, eksik, yapılmayan, devam eden)
  3. Haftalık çözülen toplam soru sayısı ve çalışma planı uyum oranı (koçluk verisi girilmişse)
  4. O hafta girilen LGS/TYT/AYT/YDT deneme netleri (varsa)
  5. Eğitmenin ekleyeceği/düzenleyeceği haftalık değerlendirme notu
- **Taslak ve Yayınlama + Toplu Kuyruk ("Pazar Akşamı Modu"):**
  - Özet önce `draft` (taslak) olarak düzenlenebilir; eğitmen onayladığında `published` olur ve veli panelinde görünür.
  - **"Toplu Özet Kuyruğu"** ekranında eğitmen tüm aktif öğrencilerini tek listede sırayla onaylar, **"Metni Kopyala"** veya **"WhatsApp'ta Aç (`wa.me`) → Sonraki Öğrenci"** akışıyla tüm velilere dakikalar içinde gönderim yapar.
- **Bildirimler (PWA Web Push + E-posta):**
  - Öğrenciye: Yeni ödev/çalışma planı eklendiğinde ve son teslim günü yaklaşan ödevler için Web Push (ve e-postası varsa e-posta) bildirimi.
  - Veliye: Yeni haftalık özet yayınlandığında veya öğrenci derse katılmadığında (`absent`) bildirim → veliyi paneldeki grafik ve detaylara yönlendirir.

---

## 5. Kapsam Dışı (v1 Non-Goals)
Aşağıdaki özellikler **v1'de geliştirilmeyecektir**:
- Çevrimiçi ödeme alma (iyzico/Stripe), otomatik abonelik tahsilatı, ders ücreti/muhasebe defteri ve e-fatura
- Resmi WhatsApp Business Cloud API üzerinden arka planda otomatik mesaj gönderimi (v1'de eğitmenin kendi WhatsApp'ından tek tıkla `wa.me` / pano paylaşımı kullanılır)
- Soru/alt-kazanım bazlı optik form okuma veya fotoğraf/PDF ödev dosyası yükleme
- Uygulama içi anlık sohbet (chat) ve görüntülü görüşme (Zoom/Meet entegrasyonu)
- Aynı tenant içinde çoklu öğretmen/alt-koç çalıştıran kurum/şube yönetimi (v1 bireysel eğitmen odaklıdır; şema `tenantId` uyumludur)
- Native App Store / Google Play (Expo) uygulaması (v1 mobil-öncelikli PWA'dır; ancak `src/domain/` ve `/api/v1/` katmanı ileride Expo istemcisine hazır kurulur)

---

## 6. KVKK, Çocuk Verisi Gizliliği ve Hukuki Gereksinimler
1. **Rol Tanımı:** Eğitmen kendi öğrencilerinin verisi bakımından **Veri Sorumlusu**, Pusula ise altyapıyı sağlayan **Veri İşleyen** konumundadır. Kayıt sırasında eğitmen Aydınlatma Metni, Kullanım Koşulları ve Veri İşleme Sözleşmesi'ni onaylar.
2. **18 Yaş Altı Öğrenciler ve Veli Onayı:**
   - LGS ve 18 yaş altı YKS öğrencileri için eğitmen öğrenci kartını açarken veli bilgilendirme beyanını işaretler; veli davet linkini kabul ederken dijital **Açık Rıza ve Veli Onay Metni** zaman damgasıyla (`consent_logs`) kayıt altına alınır.
3. **Özel Nitelikli Kişisel Veri Koruması:**
   - `privateNote` alanında sağlık/tıbbi tanı/ilaç bilgisi girilmemesi konusunda arayüz uyarısı gösterilir ve bu sütun veritabanında **uygulama katmanı şifrelemesi (AES-256-GCM)** ile saklanır.
4. **Veri Yerleşimi ve Yurt Dışı Aktarım:**
   - KVKK md. 9 uyumu için üretim veritabanının öncelikle Türkiye içi sunucuda barındırılması veya AB (örn. Hetzner Almanya) tercih edilirse Standart Sözleşme + KVK Kurulu bildirim prosedürünün tamamlanması yayın öncesi zorunlu kapıdır.
5. **Veri Taşınabilirliği ve Silme Hakkı:**
   - Eğitmen veya veli talebiyle bir öğrencinin tüm kayıtları JSON/CSV olarak dışa aktarılabilir ve kalıcı olarak silinebilir (hard-delete + denetim kaydı).

---

## 7. Başarı Metrikleri ve Teknik Kabul Kriterleri

### 7.1. Ürün Başarı Metrikleri (İlk 8 Hafta Pilot Hedefleri)
- **Kuzey Yıldızı Metriği (North Star):** Aktif eğitmen başına haftalık yayınlanan/paylaşılan veli özeti oranı (**Hedef: aktif öğrencilerin ≥ %70'i için haftalık özet üretilmesi**).
- **Aktivasyon Oranı:** Kayıt olan eğitmenin ilk 24 saatte en az 1 gerçek öğrenci + 1 ders/çalışma planı ekleme oranı (**Hedef: ≥ %60**).
- **Eğitmen Veri Girişi Süresi:** 20 öğrencili bir eğitmenin günlük yoklama + not girişi ortanca süresi (**Hedef: < 3 dakika/gün**).
- **4. Hafta Eğitmen Tutunması (W4 Retention):** Kayıt olduktan 4 hafta sonra hala haftalık veri giren eğitmen oranı (**Hedef: ≥ %50**).
- **Öğrenci/Veli Katılımı:** Gönderilen davetlerin 7 gün içinde kabul edilme oranı (**Hedef: ≥ %55**).

### 7.2. Teknik Kabul Kriterleri (v1 Yayına Çıkış Kapısı)
1. **Tam Kiracı İzolasyonu:** Hiçbir kullanıcı başka bir `tenantId`'ye ait veriyi URL, Server Action veya `/api/v1` isteğiyle okuyamaz/değiştiremez (hem uygulama guard'ı hem PostgreSQL bileşik FK + RLS ile doğrulanmış).
2. **Özel Not Gizliliği:** `privateNote` veritabanında şifreli durur; `student` ve `parent` rollerine dönen hiçbir SQL sorgusunda, HTML çıktısında veya JSON yanıtında yer almaz.
3. **Çoklu Üyelik Desteği:** Aynı öğrenci 2 farklı eğitmenin davetini, aynı veli 2 farklı öğrencinin davetini tek hesapla hatasız kabul edip çalışma alanı/öğrenci geçişi yapabilir.
4. **Davet Güvenliği:** Kullanılmış, iptal edilmiş veya süresi dolmuş davet ikinci kez kullanılamaz; WhatsApp önizleme botları (`GET`) daveti tüketmez; hız sınırlama (rate limit) brute-force denemelerini engeller.
5. **Doğru Sınav Hesabı:** LGS (`D - Y/3`) ve TYT/AYT/YDT (`D - Y/4`) net hesapları tüm sınır değer testlerinden %100 geçer.
6. **Mobil Kullanılabilirlik (PWA):** Tüm temel akışlar (yoklama, soru girişi, deneme girişi, WhatsApp özeti) 360px–430px mobil ekran genişliğinde yatay kaydırma veya taşma olmadan çalışır.
