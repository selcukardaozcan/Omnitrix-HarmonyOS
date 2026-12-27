# Huawei AppGallery Connect (Watch GT 5) Yayınlama Rehberi

Bu klasör, **Alien Watch** (`com.selcukardaozcan.alienwatch`) uygulamasını **Huawei AppGallery Connect** üzerinden **Huawei Health (Watch GT 5 AppGallery)** mağazasına göndermek için gereken tüm metinleri, görselleri ve adımları içerir.

> **Not:** Bu klasör (`store-assets/`) `entry/` dışındadır; `.hap` / `.app` derleme boyutunu etkilemez.

---

## Adım 0: Bireysel Hesapta Release Yetkisini Kontrol Et

1. [AppGallery Connect](https://developer.huawei.com/consumer/en/service/josp/agc/index.html) hesabına giriş yap.
2. **Users and permissions → Certificate management** ve **My apps → New app** bölümünde **HarmonyOS app (Sports Watch / Lite Wearable)** için **Release certificate** oluşturup oluşturamadığını kontrol et.
3. Eğer *"HarmonyOS release permission not granted"* veya Release seçeneği kapalıysa, aşağıdaki maili **`agconnect@huawei.com`** adresine gönder (genelde 1–3 iş günü içinde dönerler):

```text
Subject: Request for HarmonyOS Lite Wearable App Release Permission

Hello Huawei AppGallery Connect Team,

I have completed identity verification on my HUAWEI Developers account and developed a stable HarmonyOS Lite Wearable application ("Alien Watch", bundleName: com.selcukardaozcan.alienwatch) tested on HUAWEI WATCH GT 5.

I would like to request permission to release HarmonyOS Lite Wearable apps on AppGallery Connect.

- Developer Name: Selçuk Arda Özcan
- Developer ID: <BURAYA Project settings > General information içindeki Developer ID'ni yaz>
- Supported Device Type: Lite Wearable / Sports Watch (HUAWEI WATCH GT 5)
- App Category: Entertainment / Interactive Watch Simulator

Thank you for your support.
Best regards,
Selçuk Arda Özcan
```

---

## Adım 1: AppGallery Connect'te Yeni Uygulama Oluştur

1. **My apps → New app** butonuna tıkla.
2. Alanları şu şekilde doldur:
   - **Platform:** `HarmonyOS app`
   - **App name:** `Alien Watch`
   - **Package name (`bundleName`):** `com.selcukardaozcan.alienwatch` *(Kesinlikle `entry/src/main/config.json` ile aynı olmalı!)*
   - **Device type:** `Sports Watch` / `Lite Wearable` (Watch)
   - **Default language:** `English (United States)` (veya `Turkish`) — sonra her iki dili de ekle.
   - **App category:** `App` → `Entertainment` (veya `Tools / Personalization`)

---

## Adım 2: Release Sertifikası ve Release Profili Oluştur

> **Önemli:** Debug sertifikası/profili mağazaya yüklenemez. Mutlaka **Release** tipinde oluşturulmalı.

1. **Certificates, app IDs, and profiles → Certificates → New certificate:**
   - **Certificate type:** `Release certificate`
   - Mevcut `.csr` dosyanı (DevEco Studio'da `.p12` ile ürettiğin) yükle → oluşan **`.cer`** dosyasını indir (ör. `alienwatch_release.cer`).
2. **Profiles → Add (Release profile):**
   - **App:** `Alien Watch` (`com.selcukardaozcan.alienwatch`)
   - **Type:** `Release`
   - **Certificate:** Az önce oluşturduğun `Release certificate`
   - Oluşan **`.p7b`** profilini indir (ör. `alienwatch_release.p7b`).

---

## Adım 3: DevEco Studio'da İmzalı `.app` Paketi Derle

1. PC'de en son kodları çek:
   ```bash
   git pull origin master
   ```
2. DevEco Studio → **File → Project Structure → Project → Signing Configs**:
   - **Store file:** Mevcut `.p12` dosyan
   - **Store password / Key alias / Key password:** Kendi şifrelerin
   - **Certpath file:** Yeni indirdiğin **Release `.cer`**
   - **Profile file:** Yeni indirdiğin **Release `.p7b`**
   - **Apply → OK**
3. Menüden:
   - Önce **Build → Clean Project**
   - Sonra **Build → Build Hap(s)/APP(s) → Build APP(s)**
4. Oluşan `.app` paketini bul:
   - `build/outputs/default/...-signed.app`
   - *(AppGallery Connect'e `.hap` değil, bu **`.app`** dosyası yüklenir.)*

> **Kendi saatinde tekrar debug etmek istersen:** `bundleName` değiştiği için (`com.selcukardaozcan.alienwatch`), saatindeki eski `com.example.omnitrix` uygulamasını kaldırıp yeni paket adıyla Debug profili oluşturarak test edebilirsin.

---

## Adım 4: Mağaza Görsellerini ve Metinlerini Yükle

### Görseller (`store-assets/` klasöründe hazır)
- **Watch App Icon (`216×216` PNG, şeffaf arka plan):** `store-assets/icon_216x216.png`
- **Watch Screenshots (5 adet `840×840` PNG, 1:1):**
  1. `store-assets/screenshot_1_ready_840x840.png`
  2. `store-assets/screenshot_2_selector_a_840x840.png`
  3. `store-assets/screenshot_3_selector_b_840x840.png`
  4. `store-assets/screenshot_4_active_840x840.png`
  5. `store-assets/screenshot_5_cooldown_840x840.png`

### Gizlilik Politikası URL'si
```text
https://github.com/selcukardaozcan/Omnitrix-HarmonyOS/blob/master/PRIVACY.md
```
- **Personal data collection:** `No` (uygulama çevrimdışıdır, veri toplamaz).

### Kopyala-Yapıştır Mağaza Metinleri (İngilizce — Default)
- **App Name:**
  ```text
  Alien Watch
  ```
- **Brief Introduction (max 80 karakter):**
  ```text
  Interactive sci-fi watch dial simulator with crown control & haptic feedback.
  ```
- **Full Introduction:**
  ```text
  Alien Watch is a lightweight, responsive sci-fi dial simulator designed specifically for round HarmonyOS smartwatches such as HUAWEI WATCH GT 5.

  Key Features:
  • 10 Distinct Silhouette Forms: Smoothly cycle through 10 unique sci-fi silhouettes with zero lag.
  • Rotating Crown & Swipe Controls: Browse using your watch's rotating crown or intuitive left/right swipe gestures.
  • Custom Haptic Feedback: Mechanical activation click, dial ticks, activation pulse, and a rhythmic cooldown heartbeat.
  • Smart Mode Timers:
    - Active (White) Mode stays on for up to 10 minutes before entering cooldown automatically (or tap anytime to enter cooldown manually).
    - Cooldown (Red) Mode automatically recharges back to Ready (Green) Mode in 20 seconds (or tap to reset early).
  • 100% Offline & Lightweight: No internet connection, no sign-in, and zero personal data collection.
  ```

### Kopyala-Yapıştır Mağaza Metinleri (Türkçe)
- **Uygulama Adı:**
  ```text
  Alien Watch
  ```
- **Kısa Açıklama (maks. 80 karakter):**
  ```text
  Döner taç ve titreşim destekli etkileşimli bilim kurgu saat kadran simülatörü.
  ```
- **Tam Açıklama:**
  ```text
  Alien Watch, HUAWEI WATCH GT 5 gibi yuvarlak ekranlı HarmonyOS akıllı saatler için özel olarak optimize edilmiş hafif ve akıcı bir etkileşimli kadran simülatörüdür.

  Öne Çıkan Özellikler:
  • 10 Farklı Silüet Formu: Kasma olmadan anında geçiş yapılan 10 farklı bilim kurgu silüeti.
  • Döner Taç (Crown) ve Kaydırma Desteği: Saatinizin döner tacıyla veya sola/sağa kaydırarak kolayca gezinme.
  • Özel Titreşim (Haptik) Efektleri: Açılış çift tıkı, kadran çevirme tıkı, dönüşüm darbesi ve bekleme modunda ritmik kalp atışı titreşimi.
  • Akıllı Süre Kontrolü:
    - Aktif (Beyaz) Mod en fazla 10 dakika açık kalır ve otomatik olarak bekleme moduna geçer (istenirse dokunarak hemen geçilebilir).
    - Bekleme (Kırmızı) Mod en fazla 20 saniye sürer ve otomatik olarak hazır (Yeşil) moda döner (istenirse dokunarak erken dönülebilir).
  • Tamamen Çevrimdışı: İnternet, hesap veya kişisel veri gerektirmez.
  ```

### İnceleme Ekibi Notu (Information for Reviewer)
```text
Alien Watch is a standalone, 100% offline entertainment simulator for HarmonyOS Lite Wearable watches (tested on HUAWEI WATCH GT 5).
No login or network access is required.
How to test:
1. Launch the app (Green Ready screen) and tap once to open the selector dial.
2. Swipe left/right or rotate the watch crown to browse all 10 silhouettes.
3. Tap to trigger the green flash transition into Active (White) Mode.
4. Tap again to enter Cooldown (Red) Mode; wait 20 seconds (or tap after 0.6s) to return to Green Ready Mode.
```

---

## Adım 5: Paketi Yükle ve Gönder

1. Sol menüden **Package management → Upload** → **Usage scenario:** `Testing and official release` → `.app` dosyanı yükle.
2. **Draft → App version → Select version** ile yüklediğin paketi seç.
3. **Country/Region for release:** Türkiye (ve dilersen diğer ülkeler; Çin anakarasını seçersen ek yazılım telif sertifikası ister, **Çin anakarasını hariç tut**!).
4. **Payment:** Free, **Content rating:** uygun yaş derecelendirmesini doldur (`All ages / 3+`).
5. **Submit** butonuna bas ve inceleme sonucunu bekle (genelde 1–3 iş günü).
