import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const API_URL = Platform.OS === 'web' ? 'http://localhost:3000' : 'http://192.168.22.5:3000'; 


const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token automatiquement
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('spotify_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============================================
// HEALTH & TEST
// ============================================
export const testConnection = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    console.error('Connection test failed:', error.message);
    throw error;
  }
};

export const testDatabase = async () => {
  const response = await api.get('/test-db');
  return response.data;
};

// ============================================
// SPOTIFY AUTH
// ============================================
export const getSpotifyAuthUrl = async (redirectUri, forceReauth = false) => {
  console.log('API: getSpotifyAuthUrl called with redirectUri:', redirectUri);
  const response = await api.get(`/auth/spotify?redirect_uri=${encodeURIComponent(redirectUri)}&force_reauth=${forceReauth}`);
  console.log('API: Response received:', response.data);
  return response.data.authUrl;
};

export const exchangeCodeForTokens = async (code, redirectUri) => {
  console.log('=== TOKEN EXCHANGE DEBUG ===');
  console.log('Code:', code);
  console.log('Redirect URI:', redirectUri);
  console.log('Sending to backend:', { code, redirectUri });
  
  const response = await api.post('/auth/spotify/callback', { code, redirectUri });
  console.log('Backend response:', response.data);
  console.log('Backend status:', response.status);
  return response.data;
};

// ============================================
// SPOTIFY USER DATA
// ============================================
export const getUserProfile = async () => {
  const response = await api.get('/api/me');
  return response.data;
};

export const getTopTracks = async (timeRange = 'medium_term', limit = 50) => {
  const response = await api.get(`/api/top-tracks?time_range=${timeRange}&limit=${limit}`);
  return response.data;
};

export const getTopArtists = async (timeRange = 'medium_term', limit = 50) => {
  const response = await api.get(`/api/top-artists?time_range=${timeRange}&limit=${limit}`);
  return response.data;
};

// ============================================
// NEO4J - USER PREFERENCES
// ============================================
export const storeUserPreferences = async (userId, topTracks, topArtists) => {
  const response = await api.post('/api/store-preferences', {
    userId,
    topTracks,
    topArtists,
  });
  return response.data;
};

export const getRecommendations = async (userId) => {
  const response = await api.get(`/api/recommendations?userId=${userId}`);
  return response.data;
};

// ============================================
// ACADEMIC ROUTES (5 Requêtes)
// ============================================
export const getTopGenres = async () => {
  const response = await api.get('/api/academic/stats/top-genres');
  return response.data;
};

export const getDatasetOverview = async () => {
  const response = await api.get('/api/academic/stats/overview');
  return response.data;
};

export const findArtistPath = async (artistA, artistB) => {
  const response = await api.get(`/api/academic/path/${artistA}/${artistB}`);
  return response.data;
};

export const getExpertRecommendations = async (userId, genre) => {
  const response = await api.get(`/api/academic/recommendations/experts?userId=${userId}&genre=${genre}`);
  return response.data;
};

export const getSimilarArtists = async (artistName) => {
  const response = await api.get(`/api/academic/similar-artists/${artistName}`);
  return response.data;
};

// ============================================
// SMART SEARCH - Recherche Intelligente
// ============================================
export const smartSearch = async (query) => {
  if (!query || query.trim().length < 2) {
    return { success: true, results: [], searchMeta: { exactMatches: 0, similarMatches: 0, recommendations: 0 } };
  }

  try {
    const response = await api.get(`/api/academic/smart-search/${encodeURIComponent(query.trim())}`);
    return response.data;
  } catch (error) {
    console.error('Smart search API error:', error);
    if (error.response?.status === 500) {
      throw new Error('Erreur serveur lors de la recherche intelligente');
    } else if (error.response?.status === 404) {
      throw new Error('Service de recherche intelligente non trouvé');
    } else {
      throw new Error('Erreur de connexion au serveur');
    }
  }
};

// ============================================
// AUTOCOMPLETION - Auto-complétion
// ============================================
export const getAutocomplete = async (query) => {
  if (!query || query.length < 2) {
    return { suggestions: [] };
  }

  try {
    const response = await api.get(`/api/academic/autocomplete/${encodeURIComponent(query)}`);
    return response.data;
  } catch (error) {
    console.error('Autocomplete API error:', error);
    if (error.response?.status === 500) {
      throw new Error('Erreur serveur lors de l\'auto-complétion');
    } else if (error.response?.status === 404) {
      throw new Error('Service d\'auto-complétion non trouvé');
    } else {
      throw new Error('Erreur de connexion au serveur');
    }
  }
};

// ============================================
// GLOBAL SEARCH
// ============================================
export const globalSearch = async (query, type = 'all') => {
  if (!query || query.trim().length === 0) {
    return { success: true, results: [], counts: { tracks: 0, artists: 0, genres: 0 } };
  }
  
  try {
    const response = await api.get(`/api/academic/search/${encodeURIComponent(query.trim())}?type=${type}`);
    return response.data;
  } catch (error) {
    console.error('Global search API error:', error);
    if (error.response?.status === 500) {
      throw new Error('Erreur serveur lors de la recherche');
    } else if (error.response?.status === 404) {
      throw new Error('Service de recherche non trouvé');
    } else {
      throw new Error('Erreur de connexion au serveur');
    }
  }
};

// ============================================
// SPOTIFY TRACK INFO WITH REAL IMAGES
// ============================================
export const getTrackInfoWithImages = async (trackId) => {
  const response = await api.get(`/api/track-info/${trackId}`);
  return response.data;
};

export default api;