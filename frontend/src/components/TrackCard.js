import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import colors from '../../constants/colors';

const TrackCard = ({ track, onPress }) => {
  // Format artists for display
  const artistNames = track.artists && track.artists.length > 0 
    ? track.artists.join(', ') 
    : track.artist || track.artistName || 'Unknown Artist';

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.content}>
        <Text style={styles.trackName} numberOfLines={1}>
          {track.name}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {artistNames}
        </Text>
        {track.popularity && (
          <View style={styles.popularityContainer}>
            <View style={[styles.popularityBar, { width: `${typeof track.popularity === 'object' ? track.popularity.low || track.popularity.high : track.popularity}%` }]} />
            <Text style={styles.popularityText}>
              {typeof track.popularity === 'object' ? track.popularity.low || track.popularity.high : track.popularity}%
            </Text>
          </View>
        )}
        {track.genreMatch && (
          <Text style={styles.genreMatchText}>
            Genre Match: {track.genreMatch}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.spotifyDarkGrey,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 16,
  },
  content: {
    flex: 1,
  },
  trackName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  artistName: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 8,
  },
  popularityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  popularityBar: {
    height: 4,
    backgroundColor: colors.spotifyGreen,
    borderRadius: 2,
  },
  popularityText: {
    color: colors.textTertiary,
    fontSize: 12,
    marginLeft: 8,
  },
  genreMatchText: {
    color: colors.spotifyGreen,
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
});

export default TrackCard;