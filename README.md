# Omnitrix for HarmonyOS (Huawei Watch GT 5)

![Platform](https://img.shields.io/badge/Platform-HarmonyOS%20Lite%20Wearable-0A59F7?style=flat-square)
![Device](https://img.shields.io/badge/Tested%20On-HUAWEI%20WATCH%20GT%205-2EA043?style=flat-square)
![Status](https://img.shields.io/badge/Status-Stable-2EA043?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

A lightweight, smooth, and stable **Ben 10 Classic Omnitrix** app built for **HUAWEI WATCH GT 5** (`466×466` round display, HarmonyOS Lite Wearable / LiteOS-M).

<p align="center">
  <img src="docs/preview.png" alt="Omnitrix Watch GT 5 Preview: Ready, Alien Selection, Transformed, and Recharge Modes" width="100%">
</p>

---

## Features

- **10 Classic Aliens** with crisp, centered silhouettes:
  1. Heatblast *(Ateş Topu)*
  2. Grey Matter *(Gri Madde)*
  3. Wildmutt *(Yaban Köpek)*
  4. Ghostfreak *(Gölge Hayalet)*
  5. Upgrade *(Güncelleme)*
  6. Four Arms *(Dört Kol)*
  7. Stinkfly *(Pul Kanat)*
  8. Ripjaws *(Yüzen Çene)*
  9. XLR8 *(Şimşek Hız)*
  10. Diamondhead *(Elmas Kafa)*
- **Rotating Crown & Touch Swipe Support:** Browse aliens seamlessly using the Watch GT 5 **rotating crown** or **left/right swipe** gestures.
- **Native CSS Energy Transitions:** Zero-frame green activation flash and 3-second transformation burst using hardware-friendly `@keyframes`.
- **Haptic Feedback Patterns (`@system.vibrator`):**
  - Mechanical double-click on activation
  - Dial tick feedback on swipe/crown rotation
  - Impact pulse on transformation
  - Heartbeat rhythm (*lub-dub*) during red recharge mode and a long confirmation pulse when ready again
- **Automatic & Manual Timers:**
  - **Active / White Mode:** Stays active for up to **10 minutes**, then automatically switches to Red Recharge mode (or tap anytime to enter Red mode manually).
  - **Recharge / Red Mode:** Stays in recharge for up to **20 seconds**, then automatically returns to Green Ready mode (or tap after a short `600 ms` guard to return to Green early).
  - Properly tracks elapsed time even if the screen turns off (`onHide` / `onShow`).
- **Keep Screen On:** Prevents screen dimming while interacting with the Omnitrix (`@system.brightness`).

---

## Controls & State Flow

| State | Screen | Action | Result |
| --- | --- | --- | --- |
| **Ready** | Green Hourglass | Tap | Plays activation flash & opens Alien Selector |
| **Alien Selector** | Green Diamond + Alien | Swipe Left/Right or Rotate Crown | Cycles through all 10 aliens with dial haptics |
| **Alien Selector** | Green Diamond + Alien | Tap | Triggers green transformation flash → White Mode |
| **Transformed** | White Hourglass | Tap *(or wait 10 min)* | Enters Red Recharge Mode |
| **Recharging** | Red Hourglass | Wait 20 s *(or tap after 0.6 s)* | Returns to Green Ready Mode with confirmation vibration |

---

## Watch GT 5 / LiteOS-M Optimizations

Huawei Watch GT 5 runs **LiteOS-M (`ace_engine_lite` / JerryScript)** with tight graphics cache and JS timer limits. This project includes specific optimizations so all 10 aliens and timers run smoothly without glitches or freezes:

- **Memory-Safe Graphics Budget (`1,000,072 px` / 234 KB total):**
  - Green, White, and Red hourglass screens share a single `466×466` frame (`omnitrix_hourglass_frame.png`) over zero-cost CSS background colors.
  - All 10 alien sprites are `208×272` opaque RGB windows (16-pixel aligned, zero border seam) rendered centered over `omnitrixsecond_base.png`, keeping the entire app under 4.61 full-screen frames and preventing Watch GT 5 image-cache corruption.
- **Timer Pool Safety (Max 2 Concurrent Timers):**
  - Uses a single chained `setTimeout` for haptic patterns and a single 1-second timestamp watchdog (`Date.now()`) for the 10-minute white timeout and 20-second red recharge, preventing LiteOS timer-slot exhaustion.
- **HarmonyOS 5+ / Watch GT 5 Packaging Fix (`entry/hvigorfile.ts`):**
  - Includes `fixLiteWearableConfigPlugin`, which patches the compiled `config.json` intermediate `apiVersion` to Lite Wearable `7` (`Release`) to prevent installation errors on newer DevEco Studio SDKs.

> **Note on Audio:** `@system.audio` is restricted by Huawei's system trustlist for individual developers on Lite Wearable devices, so feedback is delivered via custom haptic patterns instead.

---

## Build & Install

### Requirements
- **DevEco Studio** (HarmonyOS SDK installed)
- **HUAWEI WATCH GT 5** (or compatible `466×466` HarmonyOS Lite Wearable device)
- Huawei Developer signing certificate / debug profile configured in DevEco Studio

### Steps
1. Clone the repository:
   ```bash
   git clone https://github.com/selcukardaozcan/Omnitrix-HarmonyOS.git
   ```
2. Open the project folder in **DevEco Studio**.
3. Configure your signing profile under **File → Project Structure → Project → Signing Configs**.
4. Run **Build → Clean Project**, then **Build → Build Hap(s)/APP(s) → Build Hap(s)**.
5. Install the generated `.hap` onto your Watch GT 5 via DevEco Studio or Huawei's wearable installation flow.

---

## Project Structure

```text
Omnitrix-HarmonyOS/
├── build-profile.json5
├── entry/
│   ├── hvigorfile.ts                          # Custom Lite Wearable config patch plugin
│   └── src/main/
│       ├── config.json                        # App manifest & VIBRATE permission
│       ├── resources/                         # App icon & strings
│       └── js/MainAbility/
│           ├── common/images/                 # Optimized PNG assets (12 files, 234 KB total)
│           └── pages/index/
│               ├── index.hml                  # Layered Watch GT 5 layout + crown proxy
│               ├── index.css                  # Native @keyframes animations & static themes
│               └── index.js                   # ES5 state machine, crown/swipe, haptics & timers
├── docs/
│   └── preview.png                            # README preview banner
└── LICENSE                                    # MIT License
```

---

## Türkçe Özet

**HUAWEI WATCH GT 5** (`466×466` yuvarlak ekran, HarmonyOS Lite Wearable) için geliştirilmiş, stabil ve akıcı çalışan **Ben 10 Klasik Omnitrix** uygulamasıdır.

- **10 Klasik Uzaylı:** Döner taç (crown) veya sağa/sola kaydırma ile akıcı geçiş.
- **Titreşim Efektleri:** Açılış çift tıkı, kadran tıkı, dönüşüm darbesi ve kırmızı modda kalp atışı ritmi.
- **Akıllı Süre Kontrolü:**
  - **Beyaz Mod (Dönüşmüş):** En fazla **10 dakika** açık kalır, süre bitince otomatik kırmızıya geçer (istenirse dokunarak hemen kırmızıya geçilebilir).
  - **Kırmızı Mod (Şarj):** En fazla **20 saniye** sürer ve otomatik yeşile döner (istenirse 0.6 sn sonra dokunarak hemen yeşile dönülebilir).
- **Watch GT 5 Optimizasyonları:** Bellek dostu `208×272` opak uzaylı pencereleri (tüm görseller toplam 234 KB) ve LiteOS zamanlayıcı sınırına takılmayan en fazla 2 eşzamanlı timer mimarisi ile takılmadan, çiziksiz çalışır.

---

## License

This project is licensed under the [MIT License](LICENSE).

*Disclaimer: Ben 10 and Omnitrix are trademarks of Cartoon Network / Warner Bros. Discovery. This is a non-commercial fan project created for educational and personal use.*
