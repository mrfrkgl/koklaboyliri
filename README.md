# KÖKLAB - Uygur Evi Mimari Tasarım Oyunu 🏛️

**KÖKLAB**, kullanıcıların geleneksel Uygur mimari öğeleriyle kendi evlerini tasarlayıp, Yapay Zeka (AI) desteğiyle bu tasarımı fotorealistik bir görsele dönüştürebildiği interaktif bir web uygulamasıdır.

## 🌟 Özellikler

*   **İnteraktif Sahne:** Duvar, tavan, zemin, kapı, pencere ve sütun gibi yapı elemanlarını dokunarak değiştirin.
*   **Dekorasyon Sistemi:** Halılar, müzik aletleri (Dutar, Rawap), sofra ve meyveler gibi geleneksel öğeleri ekleyin/çıkarın.
*   **Kişiselleştirme:** Kendi fotoğrafınızı yükleyerek oluşturulan sahneye kendinizi (geleneksel kıyafetlerle) ekleyin.
*   **Yapay Zeka (AI) Desteği:**
    *   **Google Gemini Vision:** Sahnenizi analiz eder ve detaylı bir "prompt" oluşturur.
    *   **Replicate AI (Flux Schnell):** Tasarımınızı fotorealistik bir görsele dönüştürür.
*   **Akıllı Yedekleme Sistemi:** AI servisi yoğun olduğunda otomatik olarak yedek modellere geçerek kesintisiz deneyim sunar.

## 🛠️ Kurulum ve Çalıştırma

Bu projeyi kendi bilgisayarınızda çalıştırmak için aşağıdaki adımları izleyin.

### Gereksinimler
*   [Node.js](https://nodejs.org/) (Sürüm 18 veya üzeri)
*   Google Gemini API Anahtarı
*   Replicate API Anahtarı

### 1. Projeyi İndirin
```bash
git clone https://github.com/mrfrkgl/koklaboyliri.git
cd koklaboyliri
```

### 2. Bağımlılıkları Yükleyin
```bash
npm install
```

### 3. Çevresel Değişkenleri Ayarlayın
Ana dizinde `.env` adında bir dosya oluşturun ve API anahtarlarınızı ekleyin:

```env
GEMINI_API_KEY=AIzaSy...
REPLICATE_API_TOKEN=r8_...
```

### 4. Yerel Sunucuyu Başlatın
Uygulamayı çalıştırmak için:

```bash
node local-server.js
```

Tarayıcınızda `http://localhost:3000` adresine giderek uygulamayı kullanabilirsiniz.

## 🚀 Canlı Yayınlama (Deployment)

Projeniz Vercel ile tam uyumludur.

1.  GitHub deponuzu Vercel'e bağlayın.
2.  Vercel ayarlarında **Environment Variables** kısmına `GEMINI_API_KEY` ve `REPLICATE_API_TOKEN` ekleyin.
3.  Deploy tuşuna basın!

## 📂 Proje Yapısı

*   `index.html`: Ana uygulama sayfası.
*   `script.js`: Oyun mantığı ve etkileşimler.
*   `style.css`: Tasarım ve animasyonlar.
*   `api/`: Backend API fonksiyonları (Vercel Serverless Functions).
    *   `generate-image.js`: Replicate AI ile görsel oluşturma.
    *   `optimize-prompt.js`: Gemini ile prompt oluşturma.
*   `assets/`: Görseller ve dokular.

## 🤖 Kullanılan Teknolojiler

*   **Frontend:** HTML5, CSS3, Vanilla JavaScript
*   **Backend:** Node.js, Express (Local), Vercel Serverless Functions
*   **AI Modelleri:**
    *   Google Gemini 2.0 Flash (Görüntü Analizi)
    *   Replicate: Google Nano Banana / Flux Schnell (Görsel Üretimi)
    *   Replicate: Lucataco FaceSwap (Yüz Değiştirme)

---
Developed by **Ömer Faruk Gül** | KÖKLAB © 2026
