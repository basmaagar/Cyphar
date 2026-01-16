import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../constants/colors';

const { width: screenWidth } = Dimensions.get('window');

const SearchResults = ({ results, onTrackPress, onArtistPress, onGenrePress }) => {
  console.log('SearchResults received:', results);
  console.log('Results length:', results.length);
  
  const tracks = results.filter(item => item.type === 'track');
  const artists = results.filter(item => item.type === 'artist');
  const genres = results.filter(item => item.type === 'genre');
  
  console.log('Filtered results - Tracks:', tracks.length, 'Artists:', artists.length, 'Genres:', genres.length);

  const renderTrackItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.trackItem}
      onPress={() => onTrackPress?.(item)}
    >
      <Image 
        source={{ uri: item.image || 'https://via.placeholder.com/50' }} 
        style={styles.trackImage}
      />
      <View style={styles.trackInfo}>
        <Text style={styles.trackName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.artistName} numberOfLines={1}>{item.artist}</Text>
      </View>
      <Ionicons name="play-circle-outline" size={24} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  const renderArtistItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.artistItem}
      onPress={() => onArtistPress?.(item)}
    >
      <Image 
        source={{ uri: item.image || 'https://via.placeholder.com/60' }} 
        style={styles.artistImage}
      />
      <View style={styles.artistInfo}>
        <Text style={styles.artistTitle} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.artistDetails}>{item.trackCount} titres</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  const renderGenreItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.genreItem}
      onPress={() => onGenrePress?.(item)}
    >
      <View style={styles.genreIcon}>
        <Ionicons name="musical-notes" size={24} color={colors.spotifyGreen} />
      </View>
      <View style={styles.genreInfo}>
        <Text style={styles.genreName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.genreDetails}>
          {item.artistCount} artistes • {item.trackCount} titres
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  const renderSection = (title, data, renderItem, key) => {
    if (data.length === 0) return null;

    return (
      <View key={key} style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <FlatList
          data={data}
          renderItem={renderItem}
          keyExtractor={(item, index) => `${key}-${item.id || index}`}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
        />
      </View>
    );
  };

  if (results.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="search" size={48} color={colors.textSecondary} />
        <Text style={styles.emptyText}>Aucun résultat trouvé</Text>
        <Text style={styles.emptySubtext}>Essayez avec d'autres mots-clés</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderSection('Titres', tracks, renderTrackItem, 'tracks')}
      {renderSection('Artistes', artists, renderArtistItem, 'artists')}
      {renderSection('Genres', genres, renderGenreItem, 'genres')}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyDarkGrey,
    paddingTop: 8,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.spotifyDarkGrey,
  },
  trackImage: {
    width: 50,
    height: 50,
    borderRadius: 4,
    marginRight: 12,
  },
  trackInfo: {
    flex: 1,
  },
  trackName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  artistName: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  artistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.spotifyDarkGrey,
  },
  artistImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  artistInfo: {
    flex: 1,
  },
  artistTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  artistDetails: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  genreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.spotifyDarkGrey,
  },
  genreIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.spotifyGrey,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  genreInfo: {
    flex: 1,
  },
  genreName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  genreDetails: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default SearchResults;
