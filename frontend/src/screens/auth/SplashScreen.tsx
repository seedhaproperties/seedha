import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  TouchableOpacity,
  Dimensions,
  useWindowDimensions,
} from 'react-native';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';

const SPLASH_VIDEO_SRC = require('../../../assets/splash_animation.mp4');

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const LETTERS = ['S', 'E', 'E', 'D', 'H', 'A'];

export default function SplashScreen() {
  const { setTab } = useApp();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const uiScale = Math.min(1.08, Math.max(0.8, windowWidth / 390));
  const cardSize = Math.round(80 * uiScale);
  const iconSize = Math.round(54 * uiScale);
  const letterFontSize = Math.round(30 * uiScale);
  const isNative = Platform.OS !== 'web';
  const hasNavigated = useRef(false);
  const videoRef = useRef<any>(null);

  // Master container opacity for smooth exit
  const screenOpacity = useRef(new Animated.Value(1)).current;

  // 1. Light beam animation: drops from top into screen center
  const beamY = useRef(new Animated.Value(-SCREEN_HEIGHT * 0.45)).current;
  const beamOpacity = useRef(new Animated.Value(1)).current;
  const beamScaleY = useRef(new Animated.Value(1)).current;

  // 2. White squircle card pop and horizontal shift
  const cardScale = useRef(new Animated.Value(0)).current;
  const cardTranslateX = useRef(new Animated.Value(0)).current;

  // 3. Black handshake house icon inside card
  const iconOpacity = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.7)).current;

  // 4. Staggered letter animations for "SEEDHA"
  const letterAnims = useRef(
    LETTERS.map(() => ({
      opacity: new Animated.Value(0),
      translateX: new Animated.Value(8),
    }))
  ).current;

  const navigateNext = () => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    setTab('home');
  };

  useEffect(() => {
    // Warm up backend property list in background while animation runs
    try {
      api.properties.list().catch(() => {});
    } catch {}

    // On web, video handles timing via onEnded, with safety fallback
    if (Platform.OS === 'web') {
      if (videoRef.current) {
        try {
          videoRef.current.defaultMuted = true;
          videoRef.current.muted = true;
          videoRef.current.playbackRate = 0.75; // Smooth, unhurried splash video playback
          const playPromise = videoRef.current.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch((e: any) => {
              console.log('[SplashScreen] Web video autoplay blocked by browser, continuing:', e);
              setTimeout(navigateNext, 1000);
            });
          }
        } catch {
          setTimeout(navigateNext, 1000);
        }
      }

      const safetyTimer = setTimeout(() => {
        navigateNext();
      }, 8500);
      return () => clearTimeout(safetyTimer);
    }

    // Smooth, unhurried native animation sequence (~2.6s):
    Animated.sequence([
      // Stage 1: Dropping light beam
      Animated.parallel([
        Animated.timing(beamY, {
          toValue: 0,
          duration: 350,
          easing: Easing.bezier(0.2, 0.8, 0.35, 1),
          useNativeDriver: isNative,
        }),
        Animated.timing(beamScaleY, {
          toValue: 1.25,
          duration: 280,
          useNativeDriver: isNative,
        }),
      ]),

      // Stage 2: Beam impacts center & squircle pops open
      Animated.parallel([
        Animated.timing(beamOpacity, {
          toValue: 0,
          duration: 120,
          useNativeDriver: isNative,
        }),
        Animated.spring(cardScale, {
          toValue: 1,
          friction: 7,
          tension: 65,
          useNativeDriver: isNative,
        }),
      ]),

      // Stage 3: Black handshake house icon fades in inside card
      Animated.parallel([
        Animated.timing(iconOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: isNative,
        }),
        Animated.spring(iconScale, {
          toValue: 1,
          friction: 7,
          tension: 70,
          useNativeDriver: isNative,
        }),
      ]),

      // Stage 4: Card slides left while "SEEDHA" reveals letter-by-letter
      Animated.parallel([
        Animated.timing(cardTranslateX, {
          toValue: -Math.round(78 * uiScale),
          duration: 380,
          easing: Easing.bezier(0.18, 0.9, 0.3, 1),
          useNativeDriver: isNative,
        }),
        Animated.stagger(
          65,
          letterAnims.map((anim) =>
            Animated.parallel([
              Animated.timing(anim.opacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: isNative,
              }),
              Animated.timing(anim.translateX, {
                toValue: 0,
                duration: 200,
                easing: Easing.out(Easing.ease),
                useNativeDriver: isNative,
              }),
            ])
          )
        ),
      ]),

      // Stage 5: Hold on the completed brand
      Animated.delay(850),

      // Stage 6: Smooth fade transition to app
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 260,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: isNative,
      }),
    ]).start(() => {
      navigateNext();
    });

    // Fallback safety timer (longer on web so the full video plays until onEnded)
    const safetyTimer = setTimeout(() => {
      navigateNext();
    }, !isNative ? 6000 : 3200);

    return () => clearTimeout(safetyTimer);
  }, []);

  // Web platform: play the exact video uploaded by the user with autoPlay, muted, playsInline
  if (Platform.OS === 'web') {
    const resolvedVideoSrc =
      typeof SPLASH_VIDEO_SRC === 'string'
        ? SPLASH_VIDEO_SRC
        : SPLASH_VIDEO_SRC?.uri || SPLASH_VIDEO_SRC?.default || '';
    return (
      <TouchableOpacity
        activeOpacity={1}
        onPress={navigateNext}
        style={styles.webContainer}
      >
        <video
          ref={videoRef}
          src={resolvedVideoSrc}
          autoPlay
          muted
          playsInline
          onEnded={navigateNext}
          onError={navigateNext}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            backgroundColor: '#0A0A14',
          }}
        />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={navigateNext}
      style={styles.container}
    >
      <Animated.View style={[styles.stage, { opacity: screenOpacity }]}>
        {/* Dropping Light Beam */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.beam,
            {
              opacity: beamOpacity,
              transform: [
                { translateY: beamY },
                { scaleY: beamScaleY },
              ],
            },
          ]}
        />

        {/* Center Origin Anchor for Logo & Typography */}
        <View style={styles.origin}>
          {/* White Squircle Card with Black Handshake Icon */}
          <Animated.View
            style={[
              styles.cardContainer,
              {
                width: cardSize,
                height: cardSize,
                left: -cardSize / 2,
                top: -cardSize / 2,
                borderRadius: Math.round(22 * uiScale),
                transform: [
                  { translateX: cardTranslateX },
                  { scale: cardScale },
                ],
              },
            ]}
          >
            <Animated.Image
              source={require('../../../assets/logo_icon_black.png')}
              style={{
                width: iconSize,
                height: iconSize,
                opacity: iconOpacity,
                transform: [{ scale: iconScale }],
              }}
              resizeMode="contain"
            />
          </Animated.View>

          {/* Staggered Typewriter Wordmark "SEEDHA" */}
          <View style={[styles.textContainer, { left: Math.round(-14 * uiScale), top: Math.round(-18 * uiScale) }]} pointerEvents="none">
            {LETTERS.map((char, index) => (
              <Animated.Text
                key={index}
                style={[
                  styles.letter,
                  {
                    fontSize: letterFontSize,
                    opacity: letterAnims[index].opacity,
                    transform: [{ translateX: letterAnims[index].translateX }],
                  },
                ]}
              >
                {char}
              </Animated.Text>
            ))}
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webContainer: {
    flex: 1,
    backgroundColor: '#0A0A14',
    width: '100%',
    height: '100%',
    ...(Platform.OS === 'web' ? { minWidth: '100vw' as any, minHeight: '100vh' as any } : {}),
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer' as any,
  },
  stage: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  beam: {
    position: 'absolute',
    top: 0,
    width: 3,
    height: SCREEN_HEIGHT * 0.45,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 12,
  },
  origin: {
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContainer: {
    position: 'absolute',
    left: -42,
    top: -42,
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 12,
  },
  cardIcon: {
    width: 58,
    height: 58,
  },
  textContainer: {
    position: 'absolute',
    left: -12,
    top: -19,
    flexDirection: 'row',
    alignItems: 'center',
  },
  letter: {
    fontSize: 32,
    fontWeight: '500',
    color: '#FFFFFF',
    letterSpacing: 2,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-black',
  },
});
