# Pusula — Ürün Gereksinimleri Dokümanı (PRD)

**Sürüm:** v2.0 (Kişisel Aile Sürümü — 7. Sınıftan LGS'ye)  
**Tarih:** 2026-12-29  
**Durum:** Uygulandı (v2.0)

---

## 1. Ürün Özeti ve Vizyon
**Pusula**, şu an **7. sınıfta** okuyan kızına özellikle **Matematik** dersleri anlatan ve onu adım adım **8. sınıf LGS'ye** hazırlayan bir babanın (öğretmen & koç), kızının (öğrenci) ve süreci takip eden annesinin (izleyici) birlikte kullanacağı **özel, tek ailelik, mobil/tablet öncelikli (PWA)** çalışma ve koçluk uygulamasıdır.

Çok kiracılı (multi-tenant) ticari yazılımlardaki kayıt, davet kodu, resmi yoklama ve kurumsal raporlama yüklerinden tamamen arındırılmıştır. Bunun yerine **baba–kız ilişkisini yormayan, yargılamayan ve doğrudan öğrenme kalitesine odaklanan** bir yol arkadaşı olarak tasarlanmıştır.

**Temel Değer Önerisi:**
- **Baba (Matematik Öğretmeni & LGS Koçu) için:** 7. sınıf temelinden 8. sınıf LGS maratonuna kadar konu ustalığını (özellikle Matematikte *Konu → Klasik Soru → Yeni Nesil Muhakeme* geçişini), haftalık çalışma planını, kızının takıldığı soruları ve denemelerdeki hata nedenlerini tek ekranda görmek.
- **Kızım (Öğrenci) için:** Kırmızı/suçlayıcı uyarılar olmadan bugünkü planını görmek, bitirdiği görevlere tik atıp çözdüğü soru sayısını kaydetmek, takıldığı sorunun telefon/tabletten fotoğrafını çekip **"Babama Soracağım"** kutusuna atmak ve **Yanlış Defteri** ile eski zor soruları kendi başına fethetmek.
- **Anne (İzleyici) için:** Hiçbir ayarı yanlışlıkla bozma endişesi olmadan, sade ve huzurlu bir salt-okunur ekranda haftalık çalışma temposunu, çözülen soru hacmini, konu ilerlemesini ve deneme net gelişimini izlemek.

### 1.2. Ürün Tanımı
**Pusula**, YKS ve LGS alanında çalışan **özel ders öğretmenleri**, **eğitim koçları** ve **her iki rolü birlikte yürüten hibrit eğitmenlerin**; ders/koçluk takvimini, grup ve birebir yoklamayı, ders kayıtlarını, ödevleri, haftalık çalışma ve soru takibini, müfredat konu ilerlemesini, deneme netlerini ve haftalık veli bilgilendirmesini tek bir mobil-öncelikli web uygulamasında (PWA) yönetmesini sağlayan çok kiracılı (multi-tenant) platformdur.

## 2. Üç Dönemli Yolculuk Kurgusu (7. Sınıf → LGS)
Öğrenci şu anda **7. sınıfta** (Türkiye Yüzyılı Maarif Modeli müfredatı) olduğu için Pusula tek bir seneye sıkışmaz; kesintisiz **3 dönem (kademe)** üzerinden çalışır:

1. **`GRADE_7` — 7. Sınıf (Temel Atma & Alışkanlık Kazanma — Başlangıç Dönemi):**
   - Odak: LGS Matematiğinin omurgasını oluşturan 7. sınıf konularını (Tam Sayılar, Rasyonel Sayılar, Cebirsel Düşünme & Denklemler, Oran-Orantı & Yüzdeler, Geometri, İstatistik & Olasılık) sağlam oturtmak; çocuğu erkenden tüketmeden düzenli soru çözme ve paragraf/okuma alışkanlığı kazandırmak.
2. **`SUMMER_7_TO_8` — 7 → 8 Yaz Kampı:**
   - Odak: 7. sınıf tekrarları ile eksik kapatma ve 8. sınıf LGS konularına (Çarpanlar ve Katlar, Üslü İfadeler, Kareköklü İfadeler) yumuşak giriş.
3. **`GRADE_8_LGS` — 8. Sınıf (LGS Maratonu):**
   - Odak: Tam 8. sınıf LGS müfredatı, beceri temelli/yeni nesil muhakeme soruları, düzenli Genel LGS + Matematik Branş denemeleri ve yoğun Yanlış Defteri döngüsü.

> Dönem geçişlerinde geçmiş hiçbir çalışma kaydı, soru fotoğrafı veya deneme verisi silinmez; gelişim çizgisi 7. sınıftan LGS gününe kadar kesintisiz korunur.

---

## 3. Kullanıcı Rolleri (Sabit 3 Aile Hesabı)
Uygulamada dışarıya açık kayıt (`/register`) veya davet sistemi yoktur. Kurulumda yalnızca **3 sabit aile hesabı** tanımlanır ve telefon/tablette uzun süreli oturumla açık kalır:

| Rol | Kullanıcı | Temel Sorumluluk ve Görünüm |
|---|---|---|
| **`coach`** | **Baba** (Matematik Öğretmeni & Koç) | Müfredat ve 3 aşamalı Matematik ustalığını günceller; haftalık görev ve kaynak kitapları planlar; "Babama Soracağım" kutusundaki soruları çözer ve Yanlış Defteri tekrar tarihi atar; birlikte çalışma notlarını (ve yalnızca kendine görünür pedagojik notları) tutar; deneme ve hata analizini yönetir. |
| **`student`** | **Kızım** (Öğrenci) | Günlük/haftalık çalışma planını görür, tamamladığı görevlere tik atıp soru sayısını girer; çözemediği sorunun fotoğrafını çekip "Babama Soracağım" kutusuna gönderir; vakti gelen Yanlış Defteri sorularını tekrar dener; konu ilerlemesini izler ve kendi çözdüğü denemeyi ekleyebilir. |
| **`viewer`** | **Anne** (İzleyici) | **Tamamen salt-okunur (read-only)** özet ekranı. Haftalık plan ve soru hedefi gerçekleşmesini, birlikte yapılan derslerin aile özetini, ders/konu tamamlanma oranlarını ve deneme net grafiklerini görüntüler. |

---

## 4. Fonksiyonel Kapsam (v2.0 MVP)

### 4.1. LGS & 7. Sınıf Müfredat Haritası ve 3 Aşamalı Matematik Ustalığı
- **6 Branş Yapısı:**
  1. **Matematik (`MAT`)** *(Birincil odak)*
  2. **Fen Bilimleri (`FEN`)**
  3. **Türkçe (`TUR`)**
  4. **Sosyal Bilgiler / T.C. İnkılap Tarihi (`SOS_INK`)** *(7. sınıfta Sosyal Bilgiler, 8. sınıfta T.C. İnkılap Tarihi ve Atatürkçülük olarak etiketlenir)*
  5. **Din Kültürü ve Ahlak Bilgisi (`DIN`)**
  6. **İngilizce (`ING`)**
- Sistem **7. Sınıf (Türkiye Yüzyılı Maarif Modeli temaları)** ve **8. Sınıf LGS** konu başlıkları hazır yüklenmiş olarak gelir; Baba istediği zaman yeni konu ekleyebilir, başlıkları veya sıralamayı düzenleyebilir.
- **Matematik İçin 3 Aşamalı Ustalık Takibi:**
  LGS Matematikte konuyu bilmek ile yeni nesil soruyu çözebilmek arasındaki farkı net görmek için her Matematik konusunda 3 ayrı basamak işaretlenir:
  1. **Konuyu Kavradı:** Baba ile konu anlatımı ve temel mantık tamamlandı.
  2. **Klasik / Kazanım Sorusu Çözebiliyor:** İşlem ve doğrudan uygulama sorularını yapabiliyor.
  3. **Yeni Nesil / Beceri Temelli Çözebiliyor:** Uzun metinli, tablo/grafik/görsel yorumlu muhakeme sorularını çözebiliyor.
- **Diğer Branşlar İçin Sade İlerleme:** `Başlanmadı` → `Çalışılıyor` → `Tamamlandı`.
- Herhangi bir konu için **"Tekrar Gerekli"** bayrağı açılabilir; bu konular Baba ekranında öncelikli vurgulanır.

### 4.2. Fotoğraflı Soru Kutusu ("Babama Soracağım") & Yanlış Defteri
- **Hızlı Mobil Fotoğraf Ekleme:**
  - Kızım (veya Baba) telefon/tabletten **"Soru Ekle"** butonuna dokunarak doğrudan kamerayla çözemediği sorunun fotoğrafını çeker (veya galeriden seçer).
  - Ders (varsayılan: *Matematik*), opsiyonel konu, kaynak adı ve kısa not (*"Denklemi kuramadım"*) ekleyip tek dokunuşla kaydeder.
- **Soru Yaşam Döngüsü:**
  1. **`ask_dad` (Babama Soracağım):** Baba–kız ders masasına oturduklarında birlikte bakılacak sorular listesi.
  2. **`solved` (Birlikte Çözdük):** Soru birlikte çözüldüğünde işaretlenir. Baba isterse sorunun altına **Çözüm İpucu / Püf Noktası** metni ve kağıt üzerindeki çözümün **çözüm fotoğrafını** ekleyebilir.
  3. **`retry_scheduled` (Yanlış Defteri — Tekrar Çözülecek):** Öğretici veya tuzaklı sorular için Baba *"7 gün / 14 gün / 30 gün sonra tekrar dene"* seçer.
     - Tekrar günü geldiğinde soru Kızımın ana ekranında **"Bugün Tekrar Deneyeceğin Sorular"** alanında çıkar. Çözüm notu ve çözüm fotoğrafı ilk başta **gizlidir** (*"İpucunu / Çözümü Göster"* butonuyla açılır).
  4. **`mastered` (Tek Başına Çözdü / Pekişti):** Kızım tekrar denemesinde soruyu kendi başına çözdüğünde işaretlenir (tekrar takılırsa yeniden *Babama Soracağım* kuyruğuna alınabilir).

### 4.3. Haftalık Çalışma Planı, Kaynak Kitap Rafı ve Soru Sayacı
- **Kaynak Kitap Rafı:** Evde kullanılan soru bankaları, fasiküller ve MEB kaynakları ders/kademe bazlı tanımlanır (örn. *7. Sınıf Fenomen Matematik*, *Paragraf Soru Bankası*).
- **Pozitif Görev Takibi (Suçlayıcı Dil Yok):**
  - Baba günlere görev planlar (Konu Çalışması, Soru Çözümü, Paragraf/Okuma, Yanlış Tekrarı) ve opsiyonel **Hedef Soru Sayısı** belirler.
  - Görev durumları yalnızca: **`pending` (Planlandı)**, **`done` (Tamamlandı)** ve **`moved` (Başka Güne Kaydırıldı)** şeklindedir. Okul yazılısı veya yoğunluk nedeniyle yapılamayan görevler kırmızı *"Yapılmadı / Eksik"* etiketi almak yerine başka bir güne kaydırılır.
  - Kızım görevi tamamlarken **çözdüğü soru sayısını** (ve isterse doğru/yanlış sayısını) girer; haftalık toplam soru sayacı ve ders dağılımı otomatik güncellenir.

### 4.4. Birlikte Çalışma Masası (Baba–Kız Ders & Koçluk Notları)
- Baba ile yapılan Matematik dersleri veya haftalık koçluk sohbetleri kısaca kaydedilir:
  - Tarih, süre, çalışılan konu ve birlikte çözülen soru sayısı.
  - **Paylaşılan Özet & Sonraki Adım (`sharedSummary`):** Kızım ve Annenin de görebildiği motive edici ders özeti (*"Bugün rasyonel sayılarda çok adımlı işlemleri bitirdik, bir sonraki ders oran-orantıya geçiyoruz"*).
  - **Özel Koç Gözlem Notu (`coachPrivateNote`):** Yalnızca Babanın görebildiği pedagojik hatırlatma (*"Negatif parantez dağıtırken işaret hatası yapıyor, haftaya 3 soruyla kontrol et"*). Kızım ve İzleyici (Anne) panellerinde gösterilmez.

### 4.5. 7. Sınıf & LGS Esnek Deneme Takibi + "Neden Kaçtı?" Hata Radarı
- **3 Deneme Formatı:**
  1. **Standart LGS Genel Denemesi (90 Soru):** Türkçe (20), Sosyal/İnkılap (10), Din (10), İngilizce (10), Matematik (20), Fen (20).
  2. **7. Sınıf Esnek Kurumsal Deneme:** Yayınevlerinin 75 soruluk (örn. 15'er soru) veya farklı soru sayılı 7. sınıf denemeleri için ders soru sayıları ayarlanabilir.
  3. **Branş Denemesi:** Tek bir dersten (özellikle **15 veya 20 soruluk Matematik Branş Denemesi**) hızlı kayıt.
- Tüm formatlarda resmi ortaokul kuralı uygulanır: **`Net = Doğru - (Yanlış / 3)`**.
- **"Neden Kaçtı?" Hata Etiketleme:**
  - Denemedeki yanlışlar (özellikle Matematikte) konu ve hata nedeniyle etiketlenebilir:
    - `Konu / Bilgi Eksiği`
    - `Yeni Nesil / Muhakeme Yorumu`
    - `İşlem / Dikkat Hatası`
    - `Soru Kökünü Yanlış Okuma`
    - `Süre Yetmedi`
  - İstenirse yanlış yapılan deneme sorusu tek adımda fotoğraflanarak **Yanlış Defteri**'ne bağlanır.
  - Baba ekranında **"Matematik Hata Radarı"** son denemelerde en çok net kaybettiren konuları ve hata tiplerini özetler.

### 4.6. Rol Bazlı Ana Ekranlar (Mobile-First PWA)
- **Baba (Koç) Ana Ekranı:** *"Babama Soracağım"* kutusunda bekleyen soru sayısı ve hızlı açılış, bu haftaki çalışma planı & soru hacmi, bir sonraki Matematik dersinde işlenecek/tekrar edilecek konular ve Matematik Hata Radarı özeti.
- **Kızım (Öğrenci) Ana Ekranı:** *"Bugünkü Planım"* (hızlı tik + soru sayısı), kamerayla **"Soru Sor"** butonu, bugün tekrar denenecek **Yanlış Defteri** soruları, haftalık soru hedefi halkası ve konu ilerleme çubuğu.
- **Anne (İzleyici) Ana Ekranı:** Haftalık görev ve soru özeti, son Baba–Kız çalışma notları (`sharedSummary`), branş bazlı müfredat tamamlanma yüzdeleri ve deneme net gelişim grafiği.

---

## 5. Kapsam Dışı (Non-Goals)
Aşağıdaki özellikler **kesinlikle geliştirilmeyecektir**:
- Çok kiracılı (multi-tenant) yapı, açık kullanıcı kaydı, davet kodları veya çoklu öğrenci yönetimi
- YKS (TYT / AYT) sınav şablonları ve lise alan hesaplamaları
- Resmi yoklama (`Katılmadı / İptal`) takibi, ücret/muhasebe veya WhatsApp veli raporu şablonları
- Harici SMS, e-posta (SMTP) veya bulut S3 depolama bağımlılıkları
- Uygulama içi canlı sohbet veya video konferans

---

## 6. Başarı ve Kabul Kriterleri
1. **Sürtünmesiz Mobil Kullanım (PWA):** Telefon veya tabletten ana ekrana uygulama olarak eklenebilir; Kızım çözemediği bir Matematik sorusunun fotoğrafını çekip **15 saniye içinde** *"Babama Soracağım"* kutusuna gönderebilir.
2. **Disk Dostu Görsel İşleme:** Kamera fotoğrafları yüklenmeden önce tarayıcıda otomatik küçültülüp sıkıştırılır (~200–400 KB) ve yalnızca oturum açmış aile üyelerine sunulur.
3. **Rol ve Gizlilik Sınırları:** `viewer` (Anne) hiçbir veriyi değiştiremez; `coachPrivateNote` alanları ne `student` ne `viewer` arayüz/API yanıtlarında yer alır.
4. **7. Sınıftan 8. Sınıfa Kesintisiz Geçiş:** Hem 7. sınıf (75/90 soru kurumsal + branş) hem 8. sınıf LGS (90 soru + branş) denemeleri `D - Y/3` formülüyle hatasız hesaplanır; dönem değiştiğinde tüm geçmiş korunur.
5. **Kolay Kurulum ve Yedekleme:** Yerel bilgisayarda veya kişisel sunucuda (Hetzner Docker) tek komutla ayağa kalkar; veritabanı ve soru fotoğrafları tekil kalıcı klasörlerden kolayca yedeklenir.
