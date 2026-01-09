import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  FlatList,
  View,
  ActivityIndicator,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { authenticateWithSpotify, handleSpotifyCallback } from './src/services/spotifyAuth';
import { getTopTracks, getTopArtists } from './src/services/api';

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [topTracks, setTopTracks] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualCode, setManualCode] = useState('');

  // Handle deep linking for Spotify callback
  useEffect(() => {
    const handleDeepLink = (event) => {
      console.log('=== DEEP LINK DEBUG ===');
      console.log('Deep link received:', event.url);
      console.log('Event type:', event.type);
      console.log('Platform:', Platform.OS);
      
      // Check for multiple possible callback URLs for better compatibility
      const validCallbacks = [
        'cyphar://callback',
        'exp://192.168.22.4:8081/callback',
        // Add potential variations for iOS
        'cyphar://callback/',
        'cyphar://auth/callback'
      ];
      
      console.log('Valid callbacks:', validCallbacks);
      
      // Only process if it's a Spotify callback (has authorization code or error)
      const isValidCallback = validCallbacks.some(callback => 
        event.url && (event.url.includes(callback) || event.url.startsWith(callback))
      ) && (event.url.includes('code=') || event.url.includes('error='));
      
      console.log('Is valid callback:', isValidCallback);
      
      if (isValidCallback) {
        console.log('Processing Spotify callback...');
        
        // Prevent multiple simultaneous callback processing
        if (loading) {
          console.log('Already processing authentication, ignoring duplicate callback');
          return;
        }
        
        setLoading(true);
        
        handleSpotifyCallback(event.url).then((result) => {
          console.log('Callback result:', result);
          if (result.success) {
            setIsAuthenticated(true);
            setShowManualInput(false);
            loadUserData();
          } else {
            Alert.alert('Error', 'Failed to process authorization code');
          }
        }).catch((error) => {
          console.error('Callback processing error:', error);
          Alert.alert('Error', 'An error occurred during authentication');
        }).finally(() => {
          setLoading(false);
        });
      } else {
        console.log('Ignoring URL - not a valid callback');
      }
    };

    // Listen for incoming deep links
    const subscription = Linking.addEventListener('url', handleDeepLink);

    // Check if app was opened via a deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('Initial URL:', url);
        handleDeepLink({ url });
      }
    }).catch((error) => {
      console.error('Error getting initial URL:', error);
    });

    // Also add a polling mechanism for iOS as backup
    const pollInterval = setInterval(async () => {
      try {
        const url = await Linking.getInitialURL();
        if (url && url.includes('cyphar://')) {
          console.log('Polling found callback URL:', url);
          handleDeepLink({ url });
        }
      } catch (error) {
        // Ignore polling errors
      }
    }, 1000);

    // Clear polling after 30 seconds
    const timeout = setTimeout(() => {
      clearInterval(pollInterval);
    }, 30000);

    return () => {
      subscription?.remove();
      clearInterval(pollInterval);
      clearTimeout(timeout);
    };
  }, [loading]);

  const handleLogin = async () => {
    try {
      setLoading(true);
      const result = await authenticateWithSpotify();
      
      if (result.success) {
        console.log('Authentication successful, updating UI state');
        setIsAuthenticated(true);
        setShowManualInput(false);
        loadUserData();
      } else if (!result.success && result.error && !result.error.includes('return to the app')) {
        console.log('Authentication failed:', result.error);
        Alert.alert('Error', result.error);
      } else if (!result.success) {
        console.log('Authentication initiated, waiting for callback...');
        // Only show manual input as a last resort for iOS users
        if (Platform.OS === 'ios') {
          setShowManualInput(true);
        }
      }
    } catch (error) {
      console.error('Login failed:', error);
      Alert.alert('Error', 'Failed to start authentication');
    } finally {
      setLoading(false);
    }
  };

  const handleManualCodeSubmit = async (code) => {
    if (!code.trim()) {
      Alert.alert('Error', 'Please enter a valid authorization code.');
      return;
    }
    
    try {
      setLoading(true);
      console.log('Submitting manual code:', code);
      const tokenData = await exchangeCodeForTokens(code, 'cyphar://callback');
      
      if (tokenData.access_token) {
        await AsyncStorage.setItem('spotify_access_token', tokenData.access_token);
        if (tokenData.refresh_token) {
          await AsyncStorage.setItem('spotify_refresh_token', tokenData.refresh_token);
        }
        
        setIsAuthenticated(true);
        setShowManualInput(false);
        setManualCode('');
        loadUserData();
      } else {
        Alert.alert('Error', 'Failed to process authorization code');
      }
    } catch (error) {
      console.error('Manual code submission error:', error);
      Alert.alert('Error', 'Failed to process authorization code');
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async () => {
    try {
      setLoading(true);
      const tracks = await getTopTracks();
      const artists = await getTopArtists();
      setTopTracks(tracks.items);
      // Store in Neo4j and get recommendations
      // Make API calls to your backend here
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        {!isAuthenticated ? (
          <View style={styles.loginContainer}>
            <Text style={styles.title}>Music Recommender</Text>
            <TouchableOpacity style={styles.button} onPress={handleLogin}>
              <Text style={styles.buttonText}>Login with Spotify</Text>
            </TouchableOpacity>
            {showManualInput && (
              <View style={styles.manualInputContainer}>
                <Text style={styles.subtitle}>Manual Code Entry</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter authorization code"
                  value={manualCode}
                  onChangeText={setManualCode}
                />
                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={() => handleManualCodeSubmit(manualCode)}
                >
                  <Text style={styles.submitButtonText}>Submit Code</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.content}>
            <Text style={styles.subtitle}>Your Top Tracks</Text>
            {loading ? (
              <ActivityIndicator size="large" color="#1DB954" />
            ) : (
              <FlatList
                data={topTracks}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.trackItem}>
                    <Text style={styles.trackName}>{item.name}</Text>
                    <Text style={styles.artistName}>
                      {item.artists.map(a => a.name).join(', ')}
                    </Text>
                  </View>
                )}
              />
            )}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#191414',
  },
  loginContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1DB954',
    marginBottom: 40,
  },
  button: {
    backgroundColor: '#1DB954',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  subtitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  trackItem: {
    backgroundColor: '#282828',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
  },
  trackName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  artistName: {
    color: '#b3b3b3',
    fontSize: 14,
    marginTop: 5,
  },
  manualInputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  textInput: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 5,
    fontSize: 16,
    marginBottom: 10,
  },
  submitButton: {
    backgroundColor: '#1DB954',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
    marginTop: 10,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default App;