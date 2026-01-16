import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import LottieView from 'lottie-react-native';
import colors from '../../constants/colors';

const { width, height } = Dimensions.get('window');

const SplashScreen = ({ onAnimationFinish }) => {
  const animationRef = useRef(null);
  const fadeOut = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Start the animation
    if (animationRef.current) {
      animationRef.current.play();
    }

    // Set up timer to fade out and finish
    const timer = setTimeout(() => {
      Animated.timing(fadeOut, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        onAnimationFinish?.();
      });
    }, 3000); // 3 seconds for the animation

    return () => clearTimeout(timer);
  }, [onAnimationFinish, fadeOut]);

  return (
    <Animated.View style={[styles.container, { opacity: fadeOut }]}>
      <View style={styles.animationContainer}>
        <LottieView
          ref={animationRef}
          source={require('../animations/Sound Waves.json')}
          style={styles.animation}
          autoPlay={true}
          loop={false}
          resizeMode="contain"
        />
      </View>
      <View style={styles.brandContainer}>
        <Animated.Text style={styles.brandName}>Cyphar</Animated.Text>
        <Animated.Text style={styles.tagline}>Discover Your Music</Animated.Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyDarkGrey,
    justifyContent: 'center',
    alignItems: 'center',
  },
  animationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: width * 0.8,
    maxHeight: height * 0.4,
  },
  animation: {
    width: '100%',
    height: '100%',
  },
  brandContainer: {
    position: 'absolute',
    bottom: height * 0.15,
    alignItems: 'center',
  },
  brandName: {
    fontSize: 42,
    fontWeight: 'bold',
    color: colors.spotifyGreen,
    marginBottom: 8,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: 16,
    color: colors.textSecondary,
    letterSpacing: 1,
    opacity: 0.8,
  },
});

export default SplashScreen;
