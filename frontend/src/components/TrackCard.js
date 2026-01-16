import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity 
} from 'react-native';
import colors from '../../constants/colors';
import AlbumCover from './AlbumCover';
import { getNumericValue, formatDisplayValue } from '../utils/dataHelpers';

const TrackCard = ({ track, onPress }) => {
  // Format artists for display
  const artistNames = track.artists && track.artists.length > 0 
    ? track.artists.join(', ') 
    : track.artist || track.artistName || 'Unknown Artist';

  const handlePress = () => {
    if (onPress) {
      onPress(track);
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handlePress}>
      {/* Cover Image */}
      <AlbumCover track={track} size={60} />

      {/* Track Info */}
      <View style={styles.content}>
        <Text style={styles.trackName} numberOfLines={1}>
          {track.name}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {artistNames}
        </Text>
        {track.popularity && (
          <View style={styles.popularityContainer}>
            <View style={[styles.popularityBar, { width: `${Math.min(getNumericValue(track.popularity), 100)}%` }]} />
            <Text style={styles.popularityText}>
              {formatDisplayValue(track.popularity, '%')}
            </Text>
          </View>
        )}
        {track.genreMatch && (
          <Text style={styles.genreMatchText}>
            Genre Match: {formatDisplayValue(track.genreMatch)}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.spotifyDarkGrey,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  content: {
    flex: 1,
    marginLeft: 16,
  },
  trackName: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 6,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: {
      width: 1,
      height: 1,
    },
    textShadowRadius: 2,
  },
  artistName: {
    color: colors.textSecondary,
    fontSize: 15,
    marginBottom: 10,
    fontWeight: '500',
  },
  popularityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: 'rgba(30,215,96,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  popularityBar: {
    height: 6,
    backgroundColor: colors.spotifyGreen,
    borderRadius: 3,
    shadowColor: colors.spotifyGreen,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.5,
    shadowRadius: 3,
  },
  popularityText: {
    color: colors.spotifyGreen,
    fontSize: 13,
    marginLeft: 8,
    fontWeight: 'bold',
  },
  genreMatchText: {
    color: colors.spotifyGreen,
    fontSize: 13,
    marginTop: 6,
    fontStyle: 'italic',
    fontWeight: '600',
    backgroundColor: 'rgba(30,215,96,0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
});

export default TrackCard;