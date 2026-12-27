import vibrator from '@system.vibrator';
import brightness from '@system.brightness';

// UZAYLI PENCERELERİ (208x272 opak RGB, omnitrixsecond_base.png üzerine tam merkez)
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

// EKRAN MODLARI (Birbirini dışlayan tek durum değişkeni)
var MODE_BASE = 0;    // Kapalı / Hazır (Yeşil Omnitrix)
var MODE_SELECT = 1;  // Uzaylı seçim ekranı
var MODE_WHITE = 2;   // Dönüşmüş / Uzaylı seçili (Beyaz Omnitrix)
var MODE_RED = 3;     // Şarj / Bekleme modu (Kırmızı Omnitrix)

var INTRO_IN_MS = 150;
var INTRO_OUT_MS = 220;
var FLASH_IN_MS = 250;
var FLASH_HOLD_MS = 3000;
var FLASH_OUT_MS = 450;
var AUTO_TIMEOUT_MS = 10 * 60 * 1000; // Beyaz modda en fazla 10 dakika -> otomatik kırmızı
var RECHARGE_MS = 20 * 1000;          // Kırmızı modda en fazla 20 saniye -> otomatik yeşil
var RECHARGE_TAP_GUARD_MS = 600;      // Beyazdan kırmızıya geçerken kazara çift tıklamayı önle
var STATE_TICK_MS = 1000;             // Tek 1 sn watchdog (uzun setTimeout taşmasına karşı güvenli)
var HEARTBEAT_INTERVAL_MS = 3000;     // Kırmızı modda 3 saniyede bir kalp atışı ritmi
var DIAL_VIBE_THROTTLE_MS = 45;

// OMNITRIX HAPTİK DESENLERİ (Zincirli tek timer: aynı anda en fazla 1 haptic timer çalışır)
// wait: bir önceki adımdan sonra beklenecek göreli süre (ms)
var HAPTIC_POPUP = [
    { wait: 0, mode: 'short' },
    { wait: 160, mode: 'short' }
];
var HAPTIC_TRANSFORM = [
    { wait: 0, mode: 'short' },
    { wait: 120, mode: 'long' }
];
var HAPTIC_HEARTBEAT_BEAT = [
    { wait: 0, mode: 'short' },
    { wait: 180, mode: 'short' }
];
var HAPTIC_RECHARGED = [
    { wait: 0, mode: 'long' }
];

export default {
    data: {
        // 0=Yeşil kapalı, 1=Uzaylı seçim, 2=Beyaz dönüşmüş, 3=Kırmızı şarj
        mode: MODE_BASE,
        isAnimating: false,

        // Açılış Aşaması: 0=kapalı, 1=yeşil parlama giriş, 2=açılış çıkış
        introStage: 0,
        // Yeşil Patlama Aşaması: 0=kapalı, 1=fade-in, 2=tam yeşil hold, 3=fade-out
        flashStage: 0,

        // Seçim ekranındaki 208x272 opak uzaylı görseli
        alienImageSrc: '/common/images/heatblast.png'
    },

    onInit() {
        this.selectedAlienIndex = 0;
        this.lastDialVibeTime = 0;
        this.lastCrownValue = 500;
        this.transformedAt = 0;
        this.rechargeStartedAt = 0;
        this.lastHeartbeatAt = 0;
        this.transitionTimer = null;
        this.stateTimer = null;
        this.hapticTimer = null;

        this.resetToInitialState(false);
    },

    onShow() {
        this.keepScreenOn(true);

        if (this.mode === MODE_SELECT && !this.isAnimating) {
            this.scheduleCrownFocus();
        } else if (this.mode === MODE_WHITE && !this.isAnimating) {
            if (this.transformedAt <= 0) {
                this.transformedAt = Date.now();
            }
            if (Date.now() - this.transformedAt >= AUTO_TIMEOUT_MS) {
                this.startRecharge();
            } else {
                this.scheduleStateTick();
            }
        } else if (this.mode === MODE_RED) {
            if (this.rechargeStartedAt <= 0) {
                this.rechargeStartedAt = Date.now();
            }
            if (Date.now() - this.rechargeStartedAt >= RECHARGE_MS) {
                this.resetToInitialState(true);
            } else {
                this.scheduleStateTick();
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
            this.alienImageSrc = ALIEN_LIST[0];
            this.mode = MODE_SELECT;
            this.isAnimating = false;
        } else if (this.flashStage !== 0) {
            this.flashStage = 0;
            this.mode = MODE_WHITE;
            this.isAnimating = false;
            this.transformedAt = Date.now();
        } else if (this.mode === MODE_RED && this.rechargeStartedAt > 0) {
            if (Date.now() - this.rechargeStartedAt >= RECHARGE_MS) {
                this.resetToInitialState(false);
            }
        }
    },

    onDestroy() {
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.keepScreenOn(false);
    },

    // --- TİTREŞİM VE ZAMANLAYICI YARDIMCILARI (Toplam en fazla 2 eşzamanlı timer) ---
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

    clearHapticTimer() {
        if (this.hapticTimer !== null) {
            clearTimeout(this.hapticTimer);
            this.hapticTimer = null;
        }
    },

    clearTransitionTimer() {
        if (this.transitionTimer !== null) {
            clearTimeout(this.transitionTimer);
            this.transitionTimer = null;
        }
    },

    clearStateTimer() {
        if (this.stateTimer !== null) {
            clearTimeout(this.stateTimer);
            this.stateTimer = null;
        }
    },

    clearAllTimers() {
        this.clearHapticTimer();
        this.clearTransitionTimer();
        this.clearStateTimer();
    },

    playHapticPattern(pattern) {
        this.clearHapticTimer();
        if (!pattern || pattern.length === 0) {
            return;
        }
        this.runHapticStep(pattern, 0);
    },

    runHapticStep(pattern, index) {
        var self = this;
        var step;
        if (index >= pattern.length) {
            this.hapticTimer = null;
            return;
        }
        step = pattern[index];
        if (step.wait <= 0) {
            this.vibrate(step.mode);
            this.runHapticStep(pattern, index + 1);
        } else {
            this.hapticTimer = setTimeout(function() {
                self.hapticTimer = null;
                self.vibrate(step.mode);
                self.runHapticStep(pattern, index + 1);
            }, step.wait);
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
        this.clearTransitionTimer();
        this.transitionTimer = setTimeout(function() {
            self.transitionTimer = null;
            if (self.mode === MODE_SELECT && !self.isAnimating) {
                self.setCrownFocus(true);
            }
        }, 50);
    },

    // --- TEK 1 SN DURUM BEKÇİSİ (10 dk Beyaz -> Kırmızı, 20 sn Kırmızı -> Yeşil) ---
    scheduleStateTick() {
        var self = this;
        this.clearStateTimer();
        this.stateTimer = setTimeout(function() {
            self.stateTimer = null;
            self.onStateTick();
        }, STATE_TICK_MS);
    },

    onStateTick() {
        var now = Date.now();
        var elapsed;

        if (this.mode === MODE_WHITE && !this.isAnimating) {
            elapsed = now - this.transformedAt;
            if (elapsed >= AUTO_TIMEOUT_MS) {
                this.startRecharge();
                return;
            }
            this.scheduleStateTick();
            return;
        }

        if (this.mode === MODE_RED) {
            elapsed = now - this.rechargeStartedAt;
            if (elapsed >= RECHARGE_MS) {
                this.resetToInitialState(true);
                return;
            }
            // Son 1 saniye kala onay darbesiyle çakışmaması için yeni kalp atışı başlatma
            if (elapsed <= RECHARGE_MS - 1000 && now - this.lastHeartbeatAt >= HEARTBEAT_INTERVAL_MS) {
                this.lastHeartbeatAt = now;
                this.playHapticPattern(HAPTIC_HEARTBEAT_BEAT);
            }
            this.scheduleStateTick();
        }
    },

    // --- ANLIK UZAYLI DEĞİŞTİRME (Swipe + Taç Tekeri) ---
    stepAlien(delta) {
        var len = ALIEN_LIST.length;
        this.selectedAlienIndex = (this.selectedAlienIndex + delta + len) % len;
        this.alienImageSrc = ALIEN_LIST[this.selectedAlienIndex];
        this.vibrateDial();
    },

    onDialSwipe(e) {
        if (this.mode !== MODE_SELECT || this.isAnimating || this.introStage !== 0 || this.flashStage !== 0) {
            return;
        }
        if (e.direction === 'left') {
            this.stepAlien(1);
        } else if (e.direction === 'right') {
            this.stepAlien(-1);
        }
    },

    onCrownChange(e) {
        if (this.mode !== MODE_SELECT || this.isAnimating || this.introStage !== 0 || this.flashStage !== 0) {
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
        // Geçiş animasyonu oynarken tıklamayı engelle
        if (this.isAnimating || this.introStage !== 0 || this.flashStage !== 0) {
            return;
        }

        // 1. Kapalı Yeşil -> Açılış Geçişi + Uzaylı Seçimi
        if (this.mode === MODE_BASE) {
            this.playIntroAnimation();
            return;
        }

        // 2. Uzaylı Seçimi -> Yeşil Patlama + Beyaz Dönüşüm
        if (this.mode === MODE_SELECT) {
            this.runFlashSequence();
            return;
        }

        // 3. Beyaz Dönüşmüş -> Manuel Kırmızı Şarj Modu
        if (this.mode === MODE_WHITE) {
            this.startRecharge();
            return;
        }

        // 4. Kırmızı Şarj Modu -> Kısa koruma sonrası istenirse manuel Yeşile dön
        if (this.mode === MODE_RED) {
            if (Date.now() - this.rechargeStartedAt >= RECHARGE_TAP_GUARD_MS) {
                this.resetToInitialState(true);
            }
        }
    },

    // --- NATIVE CSS AÇILIŞ GEÇİŞİ (370ms) ---
    playIntroAnimation() {
        var self = this;
        this.clearAllTimers();
        this.isAnimating = true;
        this.introStage = 1;
        this.playHapticPattern(HAPTIC_POPUP);

        // 1) Yeşil parlama zirvesinde seçim ekranına geç
        this.transitionTimer = setTimeout(function() {
            self.selectedAlienIndex = 0;
            self.alienImageSrc = ALIEN_LIST[0];
            self.lastCrownValue = 500;
            self.mode = MODE_SELECT;
            self.introStage = 2;

            // 2) Parlama sönünce kadranı ve tacı aktifleştir
            self.transitionTimer = setTimeout(function() {
                self.transitionTimer = null;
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
        this.clearAllTimers();
        this.isAnimating = true;
        this.flashStage = 1;
        this.playHapticPattern(HAPTIC_TRANSFORM);

        // 1) Fade-in bitince tam opak yeşil hold + arkadaki ekranı beyaza geçir
        this.transitionTimer = setTimeout(function() {
            self.mode = MODE_WHITE;
            self.flashStage = 2;

            // 2) 3 saniye bekle -> CSS fade-out başlat + dönüşüm tamamlandı tıkı
            self.transitionTimer = setTimeout(function() {
                self.flashStage = 3;
                self.vibrate('short');

                // 3) Fade-out bitince katmanı kaldır ve 10 dk beyaz mod bekçisini başlat
                self.transitionTimer = setTimeout(function() {
                    self.transitionTimer = null;
                    self.flashStage = 0;
                    self.isAnimating = false;
                    self.transformedAt = Date.now();
                    self.scheduleStateTick();
                }, FLASH_OUT_MS);
            }, FLASH_HOLD_MS);
        }, FLASH_IN_MS);
    },

    // --- KIRMIZI ŞARJ MODU (En fazla 20 sn, tek watchdog + zincirli kalp atışı) ---
    startRecharge() {
        var now = Date.now();
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.transformedAt = 0;
        this.rechargeStartedAt = now;
        this.lastHeartbeatAt = now;
        this.introStage = 0;
        this.flashStage = 0;
        this.isAnimating = false;
        this.mode = MODE_RED;

        this.playHapticPattern(HAPTIC_HEARTBEAT_BEAT);
        this.scheduleStateTick();
    },

    // --- YEŞİL HAZIR DURUMUNA DÖNÜŞ ---
    resetToInitialState(notify) {
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.selectedAlienIndex = 0;
        this.lastCrownValue = 500;
        this.transformedAt = 0;
        this.rechargeStartedAt = 0;
        this.lastHeartbeatAt = 0;
        this.alienImageSrc = ALIEN_LIST[0];
        this.mode = MODE_BASE;
        this.isAnimating = false;
        this.introStage = 0;
        this.flashStage = 0;
        if (notify) {
            this.playHapticPattern(HAPTIC_RECHARGED);
        }
    }
};
