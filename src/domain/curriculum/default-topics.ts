import type { SubjectCode } from "./subjects";

export type CurriculumPeriod = "GRADE_7" | "GRADE_8_LGS";

export interface SeedTopicEntry {
  period: CurriculumPeriod;
  subjectCode: SubjectCode;
  themeTitle: string;
  title: string;
  sortOrder: number;
}

function buildSubjectTopics(
  period: CurriculumPeriod,
  subjectCode: SubjectCode,
  themes: ReadonlyArray<{ theme: string; topics: readonly string[] }>,
): SeedTopicEntry[] {
  const entries: SeedTopicEntry[] = [];
  let order = 1;
  for (const group of themes) {
    for (const title of group.topics) {
      entries.push({
        period,
        subjectCode,
        themeTitle: group.theme,
        title,
        sortOrder: order++,
      });
    }
  }
  return entries;
}

/**
 * 7. Sınıf (Türkiye Yüzyılı Maarif Modeli) & 8. Sınıf LGS Varsayılan Konu Ağacı
 */
export const DEFAULT_CURRICULUM_TOPICS: readonly SeedTopicEntry[] = [
  // =========================================================
  // 7. SINIF — TÜRKİYE YÜZYILI MAARİF MODELİ
  // =========================================================
  ...buildSubjectTopics("GRADE_7", "MAT", [
    {
      theme: "Sayılar ve Nicelikler",
      topics: [
        "Tam Sayılarla Toplama ve Çıkarma İşlemleri",
        "Tam Sayılarla Çarpma, Bölme ve Tam Sayıların Kuvveti",
        "Tam Sayı Problemleri",
        "Rasyonel Sayılar ve Sayı Doğrusunda Gösterim",
        "Rasyonel Sayıların Ondalık Gösterimi ve Sıralama",
        "Rasyonel Sayılarla Dört İşlem ve Çok Adımlı İşlemler",
        "Rasyonel Sayı Problemleri",
      ],
    },
    {
      theme: "İşlemlerle Cebirsel Düşünme ve Değişimler",
      topics: [
        "Cebirsel İfadelerle Toplama-Çıkarma ve Çarpma",
        "Sayı Örüntüleri ve Genel Terim",
        "Eşitliğin Korunumu ve Birinci Dereceden Bir Bilinmeyenli Denklemler",
        "Denklem Kurma Problemleri",
        "Koordinat Sistemi ve Doğrusal İlişkiler",
        "Oran ve Orantı (Doğru ve Ters Orantı)",
        "Yüzdeler ve Yüzde Problemleri",
      ],
    },
    {
      theme: "Geometrik Nicelikler ve Şekiller",
      topics: [
        "Doğruda Açılar ve Açıortay",
        "Çokgenlerin Açı ve Köşegen Özellikleri",
        "Dörtgenler ve Alan İlişkileri (Eşkenar Dörtgen, Yamuk)",
        "Çemberde Merkez Açı ve Çemberin Uzunluğu",
        "Daire ve Daire Diliminin Alanı",
        "Cisimlerin Farklı Yönlerden Görünümleri",
      ],
    },
    {
      theme: "Dönüşüm",
      topics: ["Yansıma ve Öteleme Hareketleri"],
    },
    {
      theme: "İstatistiksel Araştırma Süreci ve Veriden Olasılığa",
      topics: [
        "Çizgi ve Daire Grafiği, Aritmetik Ortalama - Ortanca - Tepe Değer",
        "Olasılık Kavramı ve Basit Olayların Olasılığı",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_7", "FEN", [
    {
      theme: "Uzay ve Evren",
      topics: ["Uzay Araştırmaları, Gök Cisimleri ve Güneş Sistemi Ötesi"],
    },
    {
      theme: "Canlılar ve Yaşam",
      topics: [
        "Hücre ve Bölünmeler (Mitoz ve Mayoz)",
        "İnsanda Üreme, Büyüme ve Canlılarda Üreme",
      ],
    },
    {
      theme: "Fiziksel Olaylar",
      topics: [
        "Kuvvet, Kütle-Ağırlık İlişkisi, İş ve Enerji Dönüşümleri",
        "Işığın Soğurulması, Aynalar ve Işığın Kırılması",
        "Elektrik Devreleri (Seri ve Paralel Bağlama)",
      ],
    },
    {
      theme: "Madde ve Doğası",
      topics: [
        "Maddenin Tanecikli Yapısı, Atom, Saf Maddeler ve Karışımlar",
        "Evsel Atıklar ve Geri Dönüşüm",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_7", "TUR", [
    {
      theme: "Anlama ve Paragraf Muhakemesi",
      topics: [
        "Sözcükte ve Söz Öbeklerinde Anlam",
        "Cümlede Anlam (Neden-Sonuç, Amaç-Sonuç, Koşul, Örtülü Anlam)",
        "Paragrafta Ana Düşünce, Yardımcı Düşünce ve Yapı",
        "Sözel Mantık, Tablo ve Görsel Yorumlama",
      ],
    },
    {
      theme: "Dil Yapıları ve Yazım",
      topics: [
        "Fiillerde Kip ve Kişi, Anlam Kayması",
        "Ek Fiil ve Fiillerde Yapı (Basit, Türemiş, Birleşik)",
        "Zarflar (Belirteçler)",
        "Anlatım Bozuklukları",
        "Yazım Kuralları ve Noktalama İşaretleri",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_7", "SOS_INK", [
    {
      theme: "7. Sınıf Sosyal Bilgiler",
      topics: [
        "Birey ve Toplum (İletişim ve Medya Okuryazarlığı)",
        "Kültür ve Miras (Beylikten Cihana Osmanlı ve Avrupa'da Uyanış)",
        "İnsanlar, Yerler ve Çevreler (Nüfus ve Yerleşme)",
        "Bilim, Teknoloji ve Toplum",
        "Üretim, Dağıtım ve Tüketim",
        "Etkin Vatandaşlık ve Küresel Bağlantılar",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_7", "DIN", [
    {
      theme: "7. Sınıf Din Kültürü",
      topics: [
        "Melek ve Ahiret İnancı",
        "Hac ve Kurban İbadeti",
        "Ahlaki Davranışlar",
        "Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        "İslam Düşüncesinde Yorumlar",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_7", "ING", [
    {
      theme: "7. Sınıf İngilizce",
      topics: [
        "Appearance & Personality / Sports",
        "Biographies & Wild Animals",
        "Television & Celebrations",
        "Dreams, Public Buildings, Environment & Planets",
      ],
    },
  ]),

  // =========================================================
  // 8. SINIF — LGS MÜFREDATI
  // =========================================================
  ...buildSubjectTopics("GRADE_8_LGS", "MAT", [
    {
      theme: "Sayılar ve İşlemler",
      topics: [
        "Çarpanlar ve Katlar (EBOB - EKOK ve Aralarında Asallık)",
        "Üslü İfadeler ve Bilimsel Gösterim",
        "Kareköklü İfadeler (Tam Kare, Tahmin, Dört İşlem, Gerçek Sayılar)",
      ],
    },
    {
      theme: "Veri İşleme ve Olasılık",
      topics: [
        "Veri Analizi (Çizgi, Sütun ve Daire Grafiği Dönüşümleri)",
        "Basit Olayların Olma Olasılığı",
      ],
    },
    {
      theme: "Cebir",
      topics: [
        "Cebirsel İfadeler ve Özdeşlikler (Çarpanlara Ayırma)",
        "Doğrusal Denklemler, Koordinat Sistemi ve Eğim",
        "Birinci Dereceden Bir Bilinmeyenli Eşitsizlikler",
      ],
    },
    {
      theme: "Geometri ve Ölçme",
      topics: [
        "Üçgenler (Kenarortay, Açıortay, Yükseklik, Üçgen Eşitsizliği, Pisagor)",
        "Eşlik ve Benzerlik",
        "Dönüşüm Geometrisi (Öteleme ve Yansıma)",
        "Geometrik Cisimler (Dik Prizmalar, Silindir, Piramit ve Koni)",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_8_LGS", "FEN", [
    {
      theme: "Dünya, Canlılar ve Fiziksel Olaylar",
      topics: [
        "Mevsimler ve İklim",
        "DNA ve Genetik Kod (Kalıtım, Mutasyon, Adaptasyon, Biyoteknoloji)",
        "Basınç (Katı, Sıvı ve Gaz Basıncı)",
        "Madde ve Endüstri (Periyodik Sistem, Kimyasal Tepkimeler, Asit-Baz, Isı)",
        "Basit Makineler",
        "Enerji Dönüşümleri ve Çevre Bilimi",
        "Elektrik Yükleri ve Elektrik Enerjisi",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_8_LGS", "TUR", [
    {
      theme: "Anlama, Sözel Mantık ve Dil Bilgisi",
      topics: [
        "Sözcükte ve Cümlede Anlam",
        "Paragrafta Anlam ve Görsel/Grafik Muhakemesi",
        "Sözel Mantık ve Muhakeme",
        "Fiilimsiler (İsim-Fiil, Sıfat-Fiil, Zarf-Fiil)",
        "Cümlenin Ögeleri",
        "Fiilde Çatı ve Cümle Türleri",
        "Anlatım Bozuklukları, Yazım Kuralları ve Noktalama",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_8_LGS", "SOS_INK", [
    {
      theme: "T.C. İnkılap Tarihi ve Atatürkçülük",
      topics: [
        "Bir Kahraman Doğuyor",
        "Millî Uyanış: Bağımsızlık Yolunda Atılan Adımlar",
        "Millî Bir Destan: Ya İstiklal Ya Ölüm!",
        "Atatürkçülük ve Çağdaşlaşan Türkiye",
        "Demokratikleşme Çabaları",
        "Atatürk Dönemi Türk Dış Politikası ve Atatürk'ün Ölümü ve Sonrası",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_8_LGS", "DIN", [
    {
      theme: "8. Sınıf Din Kültürü",
      topics: [
        "Kader İnancı",
        "Zekât ve Sadaka",
        "Din ve Hayat",
        "Hz. Muhammed'in Örnekliği",
        "Kur'an-ı Kerim ve Özellikleri",
      ],
    },
  ]),

  ...buildSubjectTopics("GRADE_8_LGS", "ING", [
    {
      theme: "8. Sınıf İngilizce",
      topics: [
        "Friendship & Teen Life",
        "In The Kitchen & On The Phone",
        "The Internet & Adventures",
        "Tourism & Chores",
        "Science & Natural Forces",
      ],
    },
  ]),
];
