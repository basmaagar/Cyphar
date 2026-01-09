import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as AuthSession from 'expo-auth-session';
import { getSpotifyAuthUrl, exchangeCodeForTokens } from './api';
import { Platform } from 'react-native';

// This is necessary for WebBrowser to work correctly on web.
WebBrowser.maybeCompleteAuthSession();

// ============================================
// SPOTIFY AUTHENTICATION WITH DEEP LINKING
// ============================================
export const authenticateWithSpotify = async () => {
  try {
    console.log('=== SPOTIFY AUTH DEBUG START ===');
    
    // Use custom scheme for deep linking
    let redirectUri;
    if (Platform.OS === 'web') {
      redirectUri = 'http://127.0.0.1:3000/callback';
    } else if (Platform.OS === 'ios') {
      // For iOS, use custom scheme
      redirectUri = 'cyphar://callback';
    } else {
      // Android
      redirectUri = 'cyphar://callback';
    }
    
    console.log('Platform:', Platform.OS);
    console.log('Using redirectUri:', redirectUri);
    console.log('IMPORTANT: Make sure this exact URI is in your Spotify Dashboard:', redirectUri);
    
    // Test the redirect URI by logging it
    console.log('Testing redirect URI format...');
    console.log('Scheme:', redirectUri.split('://')[0]);
    console.log('Path:', redirectUri.split('://')[1]);
    
    // Get the auth URL directly without backend
    console.log('Generating auth URL directly...');
    const scopes = 'user-top-read user-read-private user-read-email user-read-recently-played';
    const authUrl = `https://accounts.spotify.com/authorize?` +
      `client_id=795b7b0108084589bc6340f5429b227e` +
      `&response_type=code` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent(scopes)}` +
      `&show_dialog=true`;
    
    console.log('Direct auth URL generated:', authUrl);
    console.log('Full redirect URI for debugging:', redirectUri);
    console.log('Encoded redirect URI:', encodeURIComponent(redirectUri));
    
    // Simple string parsing for React Native compatibility
    const redirectMatch = authUrl.match(/redirect_uri=([^&]+)/);
    if (redirectMatch) {
      const decodedUri = decodeURIComponent(redirectMatch[1]);
      console.log('Redirect URI in auth URL:', decodedUri);
      console.log('Redirect URI length:', decodedUri.length);
      console.log('Redirect URI chars:', Array.from(decodedUri).map(c => c.charCodeAt(0)));
    }

    if (Platform.OS === 'web') {
      console.log('Opening web popup for authentication...');
      // For web, use popup window for OAuth flow
      const popup = window.open(authUrl, 'spotify-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      
      if (!popup) {
        console.error('Popup blocked!');
        throw new Error('Popup blocked! Please allow popups for this site.');
      }

      console.log('Popup opened successfully');

      // Listen for messages from popup
      return new Promise((resolve) => {
        const messageHandler = async (event) => {
          if (event.data.type === 'spotify_auth_success') {
            window.removeEventListener('message', messageHandler);
            popup.close();
            
            // Store tokens
            AsyncStorage.setItem('spotify_access_token', event.data.access_token);
            if (event.data.refresh_token) {
              AsyncStorage.setItem('spotify_refresh_token', event.data.refresh_token);
            }
            
            resolve({ 
              success: true, 
              accessToken: event.data.access_token, 
              refreshToken: event.data.refresh_token 
            });
          } else if (event.data.type === 'spotify_auth_code') {
            window.removeEventListener('message', messageHandler);
            popup.close();
            
            // Exchange code for tokens
            try {
              const tokenData = await exchangeCodeForTokens(event.data.code, 'http://127.0.0.1:3000/callback');
              
              // Store tokens
              AsyncStorage.setItem('spotify_access_token', tokenData.access_token);
              if (tokenData.refresh_token) {
                AsyncStorage.setItem('spotify_refresh_token', tokenData.refresh_token);
              }
              
              resolve({ 
                success: true, 
                accessToken: tokenData.access_token, 
                refreshToken: tokenData.refresh_token 
              });
            } catch (error) {
              resolve({ success: false, error: 'Failed to exchange code for tokens' });
            }
          }
        };

        window.addEventListener('message', messageHandler);

        // Check if popup was closed manually
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            window.removeEventListener('message', messageHandler);
            resolve({ success: false, error: 'Authentication cancelled.' });
          }
        }, 1000);
      });
    } else {
      // For mobile, use WebBrowser.openAuthSessionAsync for proper deep linking
      console.log('Opening auth with WebBrowser.openAuthSessionAsync...');
      
      try {
        // Use the exact redirect URI that's registered in Spotify Dashboard
        const redirectUri = 'cyphar://callback';
        
        console.log('WebBrowser redirectUri:', redirectUri);
        
        const authUrlWithRedirect = `https://accounts.spotify.com/authorize?` +
          `client_id=795b7b0108084589bc6340f5429b227e` +
          `&response_type=code` +
          `&redirect_uri=${encodeURIComponent(redirectUri)}` +
          `&scope=${encodeURIComponent('user-top-read user-read-private user-read-email user-read-recently-played')}` +
          `&show_dialog=true`;
        
        console.log('WebBrowser auth URL:', authUrlWithRedirect);
        
        // Use WebBrowser.openAuthSessionAsync which handles deep linking properly
        const result = await WebBrowser.openAuthSessionAsync(authUrlWithRedirect, redirectUri);

        console.log('WebBrowser result:', result);

        if (result.type === 'success') {
          const { url } = result;
          // Normalize URL by removing trailing slash before parsing
          const normalizedUrl = url.replace('/?', '?');
          const { queryParams } = Linking.parse(normalizedUrl);
          const code = queryParams.code;
          
          if (code) {
            console.log('Received authorization code from WebBrowser, exchanging for tokens...');
            const tokenData = await exchangeCodeForTokens(code, 'cyphar://callback');

            // Store tokens securely
            await AsyncStorage.setItem('spotify_access_token', tokenData.access_token);
            if (tokenData.refresh_token) {
              await AsyncStorage.setItem('spotify_refresh_token', tokenData.refresh_token);
            }
            
            console.log('Tokens stored successfully via WebBrowser');
            return { success: true, accessToken: tokenData.access_token, refreshToken: tokenData.refresh_token };
          }
        } else if (result.type === 'cancel') {
          return { success: false, error: 'Authentication cancelled.' };
        } else {
          return { success: false, error: 'Authentication failed.' };
        }
      } catch (webBrowserError) {
        console.error('WebBrowser error:', webBrowserError);
        
        // Fallback to direct Linking
        try {
          console.log('Falling back to direct Linking...');
          const authUrlWithRedirect = `https://accounts.spotify.com/authorize?` +
            `client_id=795b7b0108084589bc6340f5429b227e` +
            `&response_type=code` +
            `&redirect_uri=${encodeURIComponent('cyphar://callback')}` +
            `&scope=${encodeURIComponent('user-top-read user-read-private user-read-email user-read-recently-played')}` +
            `&show_dialog=true`;
          await Linking.openURL(authUrlWithRedirect);
          return { 
            success: false, 
            error: 'Opened in Safari. Please return to app after authorizing.' 
          };
        } catch (linkError) {
          console.error('Fallback failed:', linkError);
          return { success: false, error: 'Failed to open authentication page. Please try again.' };
        }
      }
    }

  } catch (error) {
    console.error('Spotify auth error:', error);
    Alert.alert('Authentication Error', 'Could not connect to Spotify. Please try again.');
    throw error;
  }
};

// Handle the deep link callback when the app is opened via the redirect URI
export const handleSpotifyCallback = async (url) => {
  try {
    console.log('Handling Spotify callback:', url);
    
    // Extract code from the URL
    const { queryParams } = Linking.parse(url);
    const code = queryParams?.code;
    const error = queryParams?.error;

    if (error) {
      console.error('Spotify auth error from callback:', error);
      return { success: false, error: `Authentication error: ${error}` };
    }

    if (code) {
      console.log('Received authorization code, exchanging for tokens...');
      
      // Exchange code for tokens
      const tokenData = await exchangeCodeForTokens(code, 'cyphar://callback');

      // Store tokens securely
      await AsyncStorage.setItem('spotify_access_token', tokenData.access_token);
      if (tokenData.refresh_token) {
        await AsyncStorage.setItem('spotify_refresh_token', tokenData.refresh_token);
      }
      
      console.log('Tokens stored successfully');
      return { success: true, accessToken: tokenData.access_token, refreshToken: tokenData.refresh_token };
    }

    return { success: false, error: 'No authorization code received' };

  } catch (error) {
    console.error('Spotify callback error:', error);
    Alert.alert('Authentication Error', 'Could not complete Spotify authentication. Please try again.');
    return { success: false, error: error.message };
  }
};


// ============================================
// TOKEN MANAGEMENT (This part remains the same)
// ============================================
export const getAccessToken = async () => {
  try {
    return await AsyncStorage.getItem('spotify_access_token');
  } catch (error) {
    console.error('Get access token error:', error);
    return null;
  }
};

export const isAuthenticated = async () => {
  const token = await getAccessToken();
  return !!token;
};

const API_URL = Platform.OS === 'web' ? 'http://localhost:3000' : 'http://192.168.22.4:3000';

export const refreshAccessToken = async () => {
  try {
    const refreshToken = await AsyncStorage.getItem('spotify_refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    const data = await response.json();
    
    if (data.access_token) {
      await AsyncStorage.setItem('spotify_access_token', data.access_token);
      if (data.refresh_token) {
        await AsyncStorage.setItem('spotify_refresh_token', data.refresh_token);
      }
      return data.access_token;
    }
    
    throw new Error('Token refresh failed');
  } catch (error) {
    console.error('Refresh token error:', error);
    // If refresh fails, logout the user
    await logout();
    throw error;
  }
};

export const getValidAccessToken = async () => {
  try {
    let token = await getAccessToken();
    
    if (!token) {
      throw new Error('No access token available');
    }
    
    // Try to use the token, if it fails, refresh it
    try {
      const response = await fetch('https://api.spotify.com/v1/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        return token;
      }
    } catch (error) {
      // Token is invalid, refresh it
      console.log('Token invalid, refreshing...');
    }
    
    // Refresh the token
    return await refreshAccessToken();
  } catch (error) {
    console.error('Get valid access token error:', error);
    throw error;
  }
};

export const logout = async () => {
  try {
    await AsyncStorage.removeItem('spotify_access_token');
    await AsyncStorage.removeItem('spotify_refresh_token');
    await AsyncStorage.removeItem('user_profile');
    return true;
  } catch (error) {
    console.error('Logout error:', error);
    return false;
  }
};