import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../constants/colors';

const TestScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Navigation Test Screen</Text>
      <Text style={styles.subtext}>If you can see this, the basic setup works!</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.spotifyBlack,
    padding: 20,
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.spotifyGreen,
    marginBottom: 16,
  },
  subtext: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default TestScreen;
