import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import GlobalSearchBar from '../components/GlobalSearchBar';
import SearchResults from '../components/SearchResults';
import LoadingSpinner from '../components/LoadingSpinner';
import { globalSearch } from '../services/api';
import colors from '../../constants/colors';

const SearchScreen = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);

  // Debounced search function
  const debouncedSearch = useCallback(
    async (searchQuery, type = 'all') => {
      if (!searchQuery || searchQuery.trim().length < 2) {
        setSearchResults([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        console.log('Searching for:', searchQuery, 'Type:', type);
        const response = await globalSearch(searchQuery, type);
        console.log('Search response:', response);
        
        if (response.success) {
          setSearchResults(response.results || []);
        } else {
          console.error('Search failed:', response);
          Alert.alert('Erreur', 'La recherche a échoué');
        }
      } catch (error) {
        console.error('Search error:', error);
        if (error.response?.status === 500) {
          Alert.alert('Erreur serveur', 'Le service de recherche est temporairement indisponible');
        } else if (error.response?.status === 404) {
          Alert.alert('Erreur', 'Service de recherche non trouvé');
        } else {
          Alert.alert('Erreur', 'Impossible de effectuer la recherche');
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      debouncedSearch(query, searchType);
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [query, searchType, debouncedSearch]);

  const handleSearch = (searchQuery, type) => {
    setQuery(searchQuery);
    setSearchType(type);
  };

  const handleTrackPress = (track) => {
    // Navigate to track detail screen
    navigation.navigate('TrackDetail', { trackId: track.id });
  };

  const handleArtistPress = (artist) => {
    // Navigate to artist detail or show artist info
    Alert.alert('Artiste', `Détails pour ${artist.name}`, [
      { text: 'OK', style: 'default' }
    ]);
  };

  const handleGenrePress = (genre) => {
    // Navigate to genre detail or show genre info
    Alert.alert('Genre', `Détails pour ${genre.name}`, [
      { text: 'OK', style: 'default' }
    ]);
  };

  const renderContent = () => {
    if (loading && query.length >= 2) {
      return <LoadingSpinner />;
    }

    if (query.length >= 2) {
      return (
        <SearchResults
          results={searchResults}
          onTrackPress={handleTrackPress}
          onArtistPress={handleArtistPress}
          onGenrePress={handleGenrePress}
        />
      );
    }

    return (
      <View style={styles.placeholderContainer}>
        <View style={styles.placeholderContent}>
          <View style={styles.searchIconContainer}>
            <View style={styles.searchIcon} />
          </View>
          <View style={styles.placeholderLine} />
          <View style={[styles.placeholderLine, { width: '60%' }]} />
        </View>
        <View style={styles.placeholderContent}>
          <View style={styles.searchIconContainer}>
            <View style={styles.searchIcon} />
          </View>
          <View style={styles.placeholderLine} />
          <View style={[styles.placeholderLine, { width: '40%' }]} />
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <GlobalSearchBar
        onSearch={handleSearch}
        placeholder="Rechercher des titres, artistes, genres..."
        autoFocus={true}
      />
      
      <View style={styles.content}>
        {renderContent()}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyDarkGrey,
  },
  content: {
    flex: 1,
    paddingTop: 20,
  },
  placeholderContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  placeholderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  searchIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 4,
    backgroundColor: colors.spotifyGrey,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.textSecondary,
  },
  placeholderLine: {
    flex: 1,
    height: 16,
    backgroundColor: colors.spotifyGrey,
    borderRadius: 4,
    marginBottom: 4,
  },
});

export default SearchScreen;
