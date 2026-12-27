import vibrator from '@system.vibrator';
import brightness from '@system.brightness';

function buildIntroFrames() {
    var frames = [];
    var i;
    var num;
    for (i = 1; i <= 24; i++) {
        num = i < 10 ? '00' + i : '0' + i;
        frames.push({
            src: '/common/images/intro/ezgif-frame-' + num + '.png'
        });
    }
    return frames;
}

export default {
    data: {
        // DURUMLAR
        isBaseMode: true,      // İlk açılış (Kapalı Saat)
        isIntroPlaying: false, // Açılış animasyonu oynuyor mu?
        isSelectMode: false,   // Uzaylı seçim ekranı aktif mi?
        isTransformed: false,  // Dönüşmüş hali (Beyaz Saat)
        isRecharging: false,   // Şarj modu (Kırmızı Saat)
        isFlashing: false,     // Yeşil Patlama Efekti
        isAnimating: false,    // O an animasyon var mı? (Tıklamayı engellemek için)

        // GÖRSEL DURUM
        bgImageSrc: '/common/images/omnitrix_base.png',
        stackBgColor: '#000000',
        flashOpacity: 0,

        // Intro kareleri (<image-animator>)
        introFrames: [],

        // UZAYLI LİSTESİ (260x260 RGB, #90da44 zemin gömülü)
        alienList: [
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
        ]
    },

    onInit() {
        this.selectedAlienIndex = 0;
        this.introFallbackTimer = null;
        this.crownFocusTimer = null;
        this.fadeTimer = null;
        this.holdTimer = null;
        this.rechargeTimer = null;
        this.rechargeVibeTimer = null;

        this.introFrames = buildIntroFrames();
        this.resetToInitialState(false);
    },

    onShow() {
        this.keepScreenOn(true);
        if (this.isSelectMode) {
            this.scheduleCrownFocus();
        }
    },

    onHide() {
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.keepScreenOn(false);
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
            var swiper = this.$refs && this.$refs.alienSwiper;
            if (swiper && typeof swiper.rotation === 'function') {
                swiper.rotation({ focus: enable });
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

    clearAllTimers() {
        if (this.introFallbackTimer !== null) {
            clearTimeout(this.introFallbackTimer);
            this.introFallbackTimer = null;
        }
        if (this.crownFocusTimer !== null) {
            clearTimeout(this.crownFocusTimer);
            this.crownFocusTimer = null;
        }
        if (this.fadeTimer !== null) {
            clearInterval(this.fadeTimer);
            this.fadeTimer = null;
        }
        if (this.holdTimer !== null) {
            clearTimeout(this.holdTimer);
            this.holdTimer = null;
        }
        if (this.rechargeTimer !== null) {
            clearTimeout(this.rechargeTimer);
            this.rechargeTimer = null;
        }
        if (this.rechargeVibeTimer !== null) {
            clearTimeout(this.rechargeVibeTimer);
            this.rechargeVibeTimer = null;
        }
    },

    // Swiper değiştikçe seçili index'i data binding tetiklemeden güncelle
    onAlienChange(e) {
        this.selectedAlienIndex = e.index;
        this.vibrate('short');
    },

    // --- ANA TIKLAMA FONKSİYONU ---
    transform() {
        // Animasyon oynarken tıklamayı engelle
        if (this.isRecharging || this.isFlashing || this.isAnimating) {
            return;
        }

        // 1. Kapalıysa -> Açılış Animasyonunu Oynat
        if (this.isBaseMode) {
            this.playIntroAnimation();
            return;
        }

        // 2. Seçim modundaysa -> Dönüşüm Başlasın (Yeşil Efekt)
        if (!this.isTransformed) {
            this.runFlashSequence();
        }
        // 3. Zaten dönüşmüşse -> Şarj Moduna Geç
        else {
            this.startRecharge();
        }
    },

    // --- AÇILIŞ ANİMASYONU (<image-animator>) ---
    playIntroAnimation() {
        var self = this;
        this.isAnimating = true;
        this.isBaseMode = false;
        this.isIntroPlaying = true;
        this.vibrate('short');

        if (this.introFallbackTimer !== null) {
            clearTimeout(this.introFallbackTimer);
        }
        // onstop tetiklenmezse kilitli kalmaması için güvenlik zamanlayıcısı
        this.introFallbackTimer = setTimeout(function() {
            self.onIntroStop();
        }, 1100);
    },

    onIntroStop() {
        if (this.introFallbackTimer !== null) {
            clearTimeout(this.introFallbackTimer);
            this.introFallbackTimer = null;
        }
        if (!this.isIntroPlaying) {
            return;
        }
        this.finalizeBaseTransition();
    },

    finalizeBaseTransition() {
        this.isIntroPlaying = false;
        this.isSelectMode = true;
        this.isAnimating = false;
        this.stackBgColor = '#90da44';
        this.selectedAlienIndex = 0;
        this.scheduleCrownFocus();
    },

    // --- DÖNÜŞÜM EFEKTİ ---
    runFlashSequence() {
        var self = this;
        var step = 0;

        this.setCrownFocus(false);
        this.bgImageSrc = '/common/images/omnitrixsecond_base.png';
        this.stackBgColor = '#000000';
        this.isSelectMode = false;
        this.isFlashing = true;
        this.isAnimating = true;
        this.flashOpacity = 0;
        this.vibrate('long');

        if (this.fadeTimer !== null) {
            clearInterval(this.fadeTimer);
        }
        // Fade In (5 adım x 50ms = 250ms)
        this.fadeTimer = setInterval(function() {
            step += 0.2;
            if (step >= 1) {
                self.flashOpacity = 1;
                clearInterval(self.fadeTimer);
                self.fadeTimer = null;

                // Tam yeşil olduğunda arkadaki görseli değiştir
                self.bgImageSrc = '/common/images/omnitrix_whitebase.png';
                self.isTransformed = true;

                // 3 saniye bekle
                self.holdTimer = setTimeout(function() {
                    self.holdTimer = null;
                    self.startFadeOut();
                }, 3000);
            } else {
                self.flashOpacity = step;
            }
        }, 50);
    },

    startFadeOut() {
        var self = this;
        var step = 1;

        if (this.fadeTimer !== null) {
            clearInterval(this.fadeTimer);
        }
        // Fade Out (10 adım x 50ms = 500ms)
        this.fadeTimer = setInterval(function() {
            step -= 0.1;
            if (step <= 0) {
                self.flashOpacity = 0;
                clearInterval(self.fadeTimer);
                self.fadeTimer = null;
                self.isFlashing = false;
                self.isAnimating = false;
            } else {
                self.flashOpacity = step;
            }
        }, 50);
    },

    // --- ŞARJ MODU ---
    startRecharge() {
        var self = this;
        this.isRecharging = true;
        this.isAnimating = true;
        this.bgImageSrc = '/common/images/omnitrix_redbase.png';
        this.vibrate('short');

        this.rechargeVibeTimer = setTimeout(function() {
            self.rechargeVibeTimer = null;
            self.vibrate('short');
        }, 250);

        this.rechargeTimer = setTimeout(function() {
            self.rechargeTimer = null;
            self.resetToInitialState(true);
        }, 5000);
    },

    resetToInitialState(notify) {
        this.setCrownFocus(false);
        this.clearAllTimers();
        this.selectedAlienIndex = 0;
        this.bgImageSrc = '/common/images/omnitrix_base.png';
        this.stackBgColor = '#000000';
        this.isBaseMode = true;
        this.isIntroPlaying = false;
        this.isSelectMode = false;
        this.isTransformed = false;
        this.isRecharging = false;
        this.isFlashing = false;
        this.isAnimating = false;
        this.flashOpacity = 0;
        if (notify) {
            this.vibrate('short');
        }
    }
};