import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { authenticateWithSpotify } from '../services/spotifyAuth';
import { testConnection } from '../services/api';
import colors from '../../constants/colors';

const LoginScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      // Tester la connexion au backend d'abord
      await testConnection();
      
      // Lancer l'authentification Spotify
      const result = await authenticateWithSpotify();
      
      if (result.success) {
        Alert.alert('Success', 'Connected to Spotify!');
        navigation.replace('Main');
      } else {
        Alert.alert('Error', 'Authentication failed. Please try again.');
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert(
        'Connection Error',
        'Cannot connect to the server. Make sure the backend is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>🎵 Music Recommender</Text>
        <Text style={styles.subtitle}>
          Discover music powered by Neo4j and Spotify
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color={colors.spotifyGreen} />
        ) : (
          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Connect with Spotify</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.disclaimer}>
          We'll access your top tracks and artists to provide personalized
          recommendations
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyBlack,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  title: {
    fontSize: 40,
    fontWeight: 'bold',
    color: colors.spotifyGreen,
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 48,
  },
  button: {
    backgroundColor: colors.spotifyGreen,
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 30,
    marginBottom: 24,
  },
  buttonText: {
    color: colors.spotifyWhite,
    fontSize: 18,
    fontWeight: 'bold',
  },
  disclaimer: {
    fontSize: 12,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});

export default LoginScreen;