import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useApp } from '../../context/AppContext';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const LETTERS = ['S', 'E', 'E', 'D', 'H', 'A'];

export default function SplashScreen() {
  const { setTab } = useApp();
  const isNative = Platform.OS !== 'web';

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
      translateX: new Animated.Value(10),
    }))
  ).current;

  const navigateNext = () => {
    setTab('home');
  };

  useEffect(() => {
        // Sequence of animations matching the video:
        Animated.sequence([
          // Stage 1: Light beam drops down into the center (0 - 360ms)
          Animated.parallel([
            Animated.timing(beamY, {
              toValue: 0,
              duration: 360,
              easing: Easing.bezier(0.2, 0.8, 0.35, 1),
              useNativeDriver: isNative,
            }),
            Animated.timing(beamScaleY, {
              toValue: 1.3,
              duration: 250,
              useNativeDriver: isNative,
            }),
          ]),

          // Stage 2: Beam impacts center & squircle pops open with juicy spring bounce (360 - 750ms)
          Animated.parallel([
            Animated.timing(beamOpacity, {
              toValue: 0,
              duration: 90,
              useNativeDriver: isNative,
            }),
            Animated.spring(cardScale, {
              toValue: 1,
              friction: 6,
              tension: 65,
              useNativeDriver: isNative,
            }),
          ]),

          // Stage 3: Black handshake house icon fades in inside card (750 - 1050ms)
          Animated.parallel([
            Animated.timing(iconOpacity, {
              toValue: 1,
              duration: 280,
              useNativeDriver: isNative,
            }),
            Animated.spring(iconScale, {
              toValue: 1,
              friction: 7,
              tension: 70,
              useNativeDriver: isNative,
            }),
          ]),

          // Short pause before shift
          Animated.delay(120),

          // Stage 4: Card slides left while "SEEDHA" reveals letter-by-letter (1170 - 1650ms)
          Animated.parallel([
            Animated.timing(cardTranslateX, {
              toValue: -68,
              duration: 400,
              easing: Easing.bezier(0.18, 0.9, 0.3, 1),
              useNativeDriver: isNative,
            }),
            Animated.stagger(
              65,
              letterAnims.map((anim) =>
                Animated.parallel([
                  Animated.timing(anim.opacity, {
                    toValue: 1,
                    duration: 160,
                    useNativeDriver: isNative,
                  }),
                  Animated.timing(anim.translateX, {
                    toValue: 0,
                    duration: 180,
                    easing: Easing.out(Easing.ease),
                    useNativeDriver: isNative,
                  }),
                ])
              )
            ),
          ]),

          // Stage 5: Hold finished brand on screen
          Animated.delay(1400),

          // Stage 6: Smooth fade transition to app
          Animated.timing(screenOpacity, {
            toValue: 0,
            duration: 320,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: isNative,
          }),
    ]).start(() => {
          navigateNext();
        });

      // Fallback safety timer
      const safetyTimer = setTimeout(() => {
        navigateNext();
    }, 4200);

  return () => clearTimeout(safetyTimer);
}, []);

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
                  transform: [
                    { translateX: cardTranslateX },
                    { scale: cardScale },
                  ],
                },
              ]}
            >
              <Animated.Image
                source={require('../../../assets/logo_icon_black.png')}
                style={[
                  styles.cardIcon,
                  {
                    opacity: iconOpacity,
                    transform: [{ scale: iconScale }],
                  },
                ]}
                resizeMode="contain"
              />
            </Animated.View>

            {/* Staggered Typewriter Wordmark "SEEDHA" */}
            <View style={styles.textContainer} pointerEvents="none">
              {LETTERS.map((char, index) => (
                <Animated.Text
                  key={index}
                  style={[
                    styles.letter,
                    {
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
                fontWeight: '900',
                color: '#FFFFFF',
                letterSpacing: 2,
                fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-black',
              },
            });
