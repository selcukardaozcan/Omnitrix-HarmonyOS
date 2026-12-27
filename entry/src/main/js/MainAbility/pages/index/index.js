import vibrator from '@system.vibrator';
import brightness from '@system.brightness';

// UZAYLI EKRANLARI (466x466 tam ekran opak RGB, elmas çerçeve + büyük uzaylı gömülü)
var ALIEN_LIST = [
    '/common/images/heatblast.png',
    '/common/images/greymatter.png',
    '/common/images/wildmutt.png',
    '/common/images/ghostfreak.png',
    '/common/images/upgrade.png',
    '/common/images/fourarms.png',
    '/common/images/stinkfly.png',
    '/common/images/ripjaws.png',
    '/common/images/xlr8.png',
    '/common/images/diamondhead.png'
];

var INTRO_IN_MS = 150;
var INTRO_OUT_MS = 220;
var FLASH_IN_MS = 250;
var FLASH_HOLD_MS = 3000;
var FLASH_OUT_MS = 450;
var RECHARGE_MS = 5000;
var AUTO_TIMEOUT_MS = 10 * 60 * 1000; // 10 dakika sonra otomatik kırmızı mod
var DIAL_VIBE_THROTTLE_MS = 45;

// OMNITRIX HAPTİK (TİTREŞİM) DESENLERİ (@system.vibrator: 'short' / 'long')
// Açılış (370ms CSS enerji geçişiyle senkron mekanik çift tık)
var HAPTIC_POPUP = [
    { delay: 0, mode: 'short' },
    { delay: 160, mode: 'short' }
];
// Dönüşüm (basış tıkı + yeşil patlama darbesi)
var HAPTIC_TRANSFORM = [
    { delay: 0, mode: 'short' },
    { delay: 120, mode: 'long' }
];
// Kırmızı Şarj Modu: 5 saniye boyunca kalp atışı ritmi ("lub-dub ... lub-dub ...")
var HAPTIC_HEARTBEAT = [
    { delay: 0, mode: 'short' },
    { delay: 180, mode: 'short' },
    { delay: 1000, mode: 'short' },
    { delay: 1180, mode: 'short' },
    { delay: 2000, mode: 'short' },
    { delay: 2180, mode: 'short' },
    { delay: 3000, mode: 'short' },
    { delay: 3180, mode: 'short' },
    { delay: 4000, mode: 'short' },
    { delay: 4180, mode: 'short' }
];
// Şarj tamamlandı / tekrar hazır (kalp atışından ayırt edilen net onay darbesi)
var HAPTIC_RECHARGED = [
    { delay: 0, mode: 'long' }
];

export default {
    data: {
        // DURUMLAR
        isBaseMode: true,      // İlk açılış (Kapalı Saat)
        isSelectMode: false,   // Uzaylı seçim ekranı aktif mi?
        isTransformed: false,  // Dönüşmüş hali (Beyaz Saat)
        isRecharging: false,   // Şarj modu (Kırmızı Saat)
        isAnimating: false,    // O an geçiş animasyonu var mı?

        // Açılış Aşaması: 0=kapalı, 1=yeşil parlama giriş, 2=açılış çıkış
        introStage: 0,
        // Yeşil Patlama Aşaması: 0=kapalı, 1=fade-in, 2=tam yeşil hold, 3=fade-out
        flashStage: 0,

        // TEK EKRAN GÖRSELİ (1:1 466x466 opak RGB)
        bgImageSrc: '/common/images/omnitrix_base.png'
    },

    onInit() {
        this.selectedAlienIndex = 0;
        this.lastDialVibeTime = 0;
        this.lastCrownValue = 500;
        this.transformedAt = 0;
        this.introTimer = null;
        this.crownFocusTimer = null;
        this.flashTimer = null;
        this.autoTimeoutTimer = null;
        this.rechargeTimer = null;
        this.hapticTimers = [];

        this.resetToInitialState(false);
    },

    onShow() {
        this.keepScreenOn(true);
        if (this.isSelectMode) {
            this.scheduleCrownFocus();
        } else if (this.isTransformed && !this.isRecharging && this.transformedAt > 0) {
            var elapsed = Date.now() - this.transformedAt;
            if (elapsed >= AUTO_TIMEOUT_MS) {
                this.startRecharge();
            } else {
                this.scheduleAutoTimeout(AUTO_TIMEOUT_MS - elapsed);
            }
        }
    },

    onHide() {
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.keepScreenOn(false);

        // Geçiş ortasında ekran kapanırsa kilitli kalmaması için güvenli duruma tamamla
        if (this.introStage !== 0) {
            this.introStage = 0;
            this.selectedAlienIndex = 0;
            this.bgImageSrc = ALIEN_LIST[0];
            this.isBaseMode = false;
            this.isSelectMode = true;
            this.isAnimating = false;
        } else if (this.flashStage !== 0) {
            this.flashStage = 0;
            this.bgImageSrc = '/common/images/omnitrix_whitebase.png';
            this.isTransformed = true;
            this.isAnimating = false;
            this.transformedAt = Date.now();
        } else if (this.isRecharging) {
            this.resetToInitialState(false);
        }
    },

    onDestroy() {
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.keepScreenOn(false);
    },

    // --- YARDIMCI METOTLAR ---
    vibrate(mode) {
        try {
            vibrator.vibrate({
                mode: mode,
                fail: function(data, code) {
                    console.info('Vibrator fail: ' + code + ' ' + data);
                }
            });
        } catch (err) {
            console.info('Vibrator error: ' + err);
        }
    },

    vibrateDial() {
        var now = Date.now();
        if (now - this.lastDialVibeTime < DIAL_VIBE_THROTTLE_MS) {
            return;
        }
        this.lastDialVibeTime = now;
        this.vibrate('short');
    },

    clearHapticTimers() {
        var i;
        if (!this.hapticTimers) {
            this.hapticTimers = [];
            return;
        }
        for (i = 0; i < this.hapticTimers.length; i++) {
            clearTimeout(this.hapticTimers[i]);
        }
        this.hapticTimers = [];
    },

    playHapticPattern(pattern) {
        var self = this;
        var i;
        var step;
        this.clearHapticTimers();
        for (i = 0; i < pattern.length; i++) {
            step = pattern[i];
            if (step.delay === 0) {
                this.vibrate(step.mode);
            } else {
                (function(mode, delay) {
                    var id = setTimeout(function() {
                        self.vibrate(mode);
                    }, delay);
                    self.hapticTimers.push(id);
                })(step.mode, step.delay);
            }
        }
    },

    keepScreenOn(enable) {
        try {
            brightness.setKeepScreenOn({
                keepScreenOn: enable
            });
        } catch (err) {
            console.info('Brightness error: ' + err);
        }
    },

    setCrownFocus(enable) {
        try {
            var proxy = this.$refs && this.$refs.crownProxy;
            if (proxy && typeof proxy.rotation === 'function') {
                proxy.rotation({ focus: enable });
            }
        } catch (err) {
            console.info('Crown focus error: ' + err);
        }
    },

    scheduleCrownFocus() {
        var self = this;
        if (this.crownFocusTimer !== null) {
            clearTimeout(this.crownFocusTimer);
            this.crownFocusTimer = null;
        }
        this.crownFocusTimer = setTimeout(function() {
            self.crownFocusTimer = null;
            if (self.isSelectMode) {
                self.setCrownFocus(true);
            }
        }, 50);
    },

    scheduleAutoTimeout(delayMs) {
        var self = this;
        if (this.autoTimeoutTimer !== null) {
            clearTimeout(this.autoTimeoutTimer);
            this.autoTimeoutTimer = null;
        }
        this.autoTimeoutTimer = setTimeout(function() {
            self.autoTimeoutTimer = null;
            if (self.isTransformed && !self.isRecharging && !self.isAnimating) {
                self.startRecharge();
            }
        }, delayMs);
    },

    clearAllTimers() {
        this.clearHapticTimers();
        if (this.introTimer !== null) {
            clearTimeout(this.introTimer);
            this.introTimer = null;
        }
        if (this.crownFocusTimer !== null) {
            clearTimeout(this.crownFocusTimer);
            this.crownFocusTimer = null;
        }
        if (this.flashTimer !== null) {
            clearTimeout(this.flashTimer);
            this.flashTimer = null;
        }
        if (this.autoTimeoutTimer !== null) {
            clearTimeout(this.autoTimeoutTimer);
            this.autoTimeoutTimer = null;
        }
        if (this.rechargeTimer !== null) {
            clearTimeout(this.rechargeTimer);
            this.rechargeTimer = null;
        }
    },

    // --- ANLIK UZAYLI DEĞİŞTİRME (Swipe + Taç Tekeri, tek opak katman) ---
    stepAlien(delta) {
        var len = ALIEN_LIST.length;
        this.selectedAlienIndex = (this.selectedAlienIndex + delta + len) % len;
        this.bgImageSrc = ALIEN_LIST[this.selectedAlienIndex];
        this.vibrateDial();
    },

    onDialSwipe(e) {
        if (!this.isSelectMode || this.isAnimating || this.introStage !== 0 || this.flashStage !== 0) {
            return;
        }
        if (e.direction === 'left') {
            this.stepAlien(1);
        } else if (e.direction === 'right') {
            this.stepAlien(-1);
        }
    },

    onCrownChange(e) {
        if (!this.isSelectMode || this.isAnimating || this.introStage !== 0 || this.flashStage !== 0) {
            return;
        }
        var delta = e.value - this.lastCrownValue;
        this.lastCrownValue = e.value;
        if (delta > 0) {
            this.stepAlien(1);
        } else if (delta < 0) {
            this.stepAlien(-1);
        }
    },

    // --- ANA TIKLAMA FONKSİYONU ---
    transform() {
        // Animasyon oynarken tıklamayı engelle
        if (this.isRecharging || this.introStage !== 0 || this.flashStage !== 0 || this.isAnimating) {
            return;
        }

        // 1. Kapalıysa -> Native CSS Açılış Geçişi
        if (this.isBaseMode) {
            this.playIntroAnimation();
            return;
        }

        // 2. Seçim modundaysa -> Dönüşüm Başlasın (Yeşil Efekt)
        if (!this.isTransformed) {
            this.runFlashSequence();
        }
        // 3. Zaten dönüşmüşse -> Manuel olarak Kırmızı Şarj Moduna Geç
        else {
            this.startRecharge();
        }
    },

    // --- NATIVE CSS AÇILIŞ GEÇİŞİ (0 PNG karesi, 370ms) ---
    playIntroAnimation() {
        var self = this;
        this.isAnimating = true;
        this.isBaseMode = false;
        this.introStage = 1;
        this.playHapticPattern(HAPTIC_POPUP);

        if (this.introTimer !== null) {
            clearTimeout(this.introTimer);
        }
        // 1) Yeşil parlama zirvesinde ilk büyük uzaylı ekranını yerleştir
        this.introTimer = setTimeout(function() {
            self.selectedAlienIndex = 0;
            self.bgImageSrc = ALIEN_LIST[0];
            self.lastCrownValue = 500;
            self.isSelectMode = true;
            self.introStage = 2;

            // 2) Parlama sönünce kadranı ve tacı aktifleştir
            self.introTimer = setTimeout(function() {
                self.introTimer = null;
                self.introStage = 0;
                self.isAnimating = false;
                self.scheduleCrownFocus();
            }, INTRO_OUT_MS);
        }, INTRO_IN_MS);
    },

    // --- DÖNÜŞÜM EFEKTİ (Native CSS @keyframes: fade-in -> hold -> fade-out) ---
    runFlashSequence() {
        var self = this;

        this.setCrownFocus(false);
        this.isSelectMode = false;
        this.isAnimating = true;
        this.flashStage = 1;
        this.playHapticPattern(HAPTIC_TRANSFORM);

        if (this.flashTimer !== null) {
            clearTimeout(this.flashTimer);
        }
        // 1) Fade-in bitince tam opak yeşil hold + arkadaki görseli beyaza geçir
        this.flashTimer = setTimeout(function() {
            self.bgImageSrc = '/common/images/omnitrix_whitebase.png';
            self.isTransformed = true;
            self.flashStage = 2;

            // 2) 3 saniye bekle -> CSS fade-out başlat + dönüşüm tamamlandı tıkı
            self.flashTimer = setTimeout(function() {
                self.flashStage = 3;
                self.vibrate('short');

                // 3) Fade-out bitince katmanı kaldır ve 10 dk otomatik timeout başlat
                self.flashTimer = setTimeout(function() {
                    self.flashTimer = null;
                    self.flashStage = 0;
                    self.isAnimating = false;
                    self.transformedAt = Date.now();
                    self.scheduleAutoTimeout(AUTO_TIMEOUT_MS);
                }, FLASH_OUT_MS);
            }, FLASH_HOLD_MS);
        }, FLASH_IN_MS);
    },

    // --- KIRMIZI ŞARJ MODU (Kalp Atışı Haptiği + 5 sn) ---
    startRecharge() {
        var self = this;
        if (this.autoTimeoutTimer !== null) {
            clearTimeout(this.autoTimeoutTimer);
            this.autoTimeoutTimer = null;
        }
        this.transformedAt = 0;
        this.isRecharging = true;
        this.isAnimating = true;
        this.bgImageSrc = '/common/images/omnitrix_redbase.png';
        this.playHapticPattern(HAPTIC_HEARTBEAT);

        if (this.rechargeTimer !== null) {
            clearTimeout(this.rechargeTimer);
        }
        this.rechargeTimer = setTimeout(function() {
            self.rechargeTimer = null;
            self.resetToInitialState(true);
        }, RECHARGE_MS);
    },

    resetToInitialState(notify) {
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.selectedAlienIndex = 0;
        this.lastCrownValue = 500;
        this.transformedAt = 0;
        this.bgImageSrc = '/common/images/omnitrix_base.png';
        this.isBaseMode = true;
        this.isSelectMode = false;
        this.isTransformed = false;
        this.isRecharging = false;
        this.isAnimating = false;
        this.introStage = 0;
        this.flashStage = 0;
        if (notify) {
            this.playHapticPattern(HAPTIC_RECHARGED);
        }
    }
};
