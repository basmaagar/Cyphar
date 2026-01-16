import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SearchResults from '../components/SearchResults';
import LoadingSpinner from '../components/LoadingSpinner';
import { globalSearch } from '../services/api';
import colors from '../../constants/colors';

const SearchScreen = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // Recherche globale avec debounce
  const performSearch = useCallback(
    async (searchQuery) => {
      if (!searchQuery || searchQuery.trim().length < 2) {
        setSearchResults([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        console.log('Global search for:', searchQuery);
        const response = await globalSearch(searchQuery);
        console.log('Global search response:', response);

        if (response.success) {
          setSearchResults(response.results || []);
        } else {
          console.error('Global search failed:', response);
          Alert.alert('Error', 'Search failed');
        }
      } catch (error) {
        console.error('Global search error:', error);
        Alert.alert('Error', 'Unable to perform the search');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const searchTimeout = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => {
      clearTimeout(searchTimeout);
    };
  }, [query, performSearch]);

  const handleTrackPress = (track) => {
    navigation.navigate('TrackDetail', { trackId: track.id });
  };

  const handleArtistPress = (artist) => {
    navigation.navigate('ArtistDetail', { artistId: artist.id });
  };

  const handleGenrePress = (genre) => {
    navigation.navigate('GenreDetail', { genreId: genre.id });
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.inputContainer}>
          <Ionicons
            name="search"
            size={20}
            color={colors.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Find an artist or genre..."
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
          />
          {query.length > 0 && !loading && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setQuery('')}
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
          {loading && (
            <View style={styles.loadingContainer}>
              <LoadingSpinner size="small" />
            </View>
          )}
        </View>
      </View>

      {/* Results */}
      {loading && query.length >= 2 ? (
        <LoadingSpinner message="Searching..." />
      ) : (
        <SearchResults
          results={searchResults}
          onTrackPress={handleTrackPress}
          onArtistPress={handleArtistPress}
          onGenrePress={handleGenrePress}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyDarkGrey,
    paddingTop: Platform.OS === 'ios' ? 50 : 0,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.spotifyDarkGrey,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 25,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  loadingContainer: {
    position: 'absolute',
    right: 12,
    top: 12,
  },
  clearButton: {
    padding: 4,
  },
});

export default SearchScreen;
