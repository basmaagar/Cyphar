import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import AlbumCover from '../components/AlbumCover';
import colors from '../../constants/colors';
import { getNumericValue, formatDisplayValue } from '../utils/dataHelpers';

const TrackDetailScreen = ({ route }) => {
  const { track } = route.params;
  const [trackData, setTrackData] = useState(track);

  // Mettre à jour les données du track quand AlbumCover récupère les infos Spotify
  const handleTrackUpdate = (spotifyData) => {
    console.log('Updating track data with Spotify info:', spotifyData);
    setTrackData(prevData => ({ ...prevData, ...spotifyData }));
  };

  // Créer un objet track avec la fonction de mise à jour
  const trackWithUpdate = { ...trackData, onUpdate: handleTrackUpdate };

  // Get cover image URL
  const coverUrl = trackData.album?.images?.[0]?.url || 
                   trackData.images?.[0]?.url || 
                   trackData.image;

  // Format artists
  const artistNames = trackData.artists && trackData.artists.length > 0 
    ? trackData.artists.join(', ') 
    : trackData.artist || trackData.artistName || 'Unknown Artist';

  return (
    <ScrollView style={styles.container}>
      {/* Large Cover Image */}
      <View style={styles.coverContainer}>
        <AlbumCover track={trackWithUpdate} size={200} />
      </View>

      {/* Track Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.trackTitle}>{trackData.name}</Text>
        <Text style={styles.artistNames}>{artistNames}</Text>
        
        {/* Audio Analysis */}
        <View style={styles.analysisContainer}>
          <Text style={styles.sectionTitle}>🎵 Audio Analysis</Text>
          
          {trackData.popularity && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Popularity</Text>
              <Text style={styles.statValue}>{formatDisplayValue(trackData.popularity, '%')}</Text>
            </View>
          )}

          {trackData.energy !== undefined && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Energy</Text>
              <Text style={styles.statValue}>{Math.round(trackData.energy * 100)}%</Text>
            </View>
          )}

          {trackData.danceability !== undefined && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Danceability</Text>
              <Text style={styles.statValue}>{Math.round(trackData.danceability * 100)}%</Text>
            </View>
          )}

          {trackData.valence !== undefined && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Mood</Text>
              <Text style={styles.statValue}>
                {trackData.valence > 0.7 ? '😊 Happy' : 
                 trackData.valence > 0.3 ? '😐 Neutral' : '😔 Sad'}
              </Text>
            </View>
          )}

          {trackData.tempo && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Tempo</Text>
              <Text style={styles.statValue}>{Math.round(trackData.tempo)} BPM</Text>
            </View>
          )}

          {trackData.year && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Year</Text>
              <Text style={styles.statValue}>{trackData.year}</Text>
            </View>
          )}

          {trackData.release_date && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Release Date</Text>
              <Text style={styles.statValue}>{new Date(trackData.release_date).getFullYear()}</Text>
            </View>
          )}

          {trackData.duration_ms && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statValue}>{Math.floor(trackData.duration_ms / 60000)}:{Math.floor((trackData.duration_ms % 60000) / 1000).toString().padStart(2, '0')}</Text>
            </View>
          )}

          {trackData.acousticness !== undefined && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Acoustic</Text>
              <Text style={styles.statValue}>{Math.round(trackData.acousticness * 100)}%</Text>
            </View>
          )}

          {trackData.instrumentalness !== undefined && trackData.instrumentalness > 0.1 && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Instrumental</Text>
              <Text style={styles.statValue}>{Math.round(trackData.instrumentalness * 100)}%</Text>
            </View>
          )}
        </View>

        {/* Genre Information */}
        {trackData.genreMatch && (
          <View style={styles.genreContainer}>
            <Text style={styles.sectionTitle}>🎼 Genre Match</Text>
            <Text style={styles.genreText}>
              This track matches {formatDisplayValue(trackData.genreMatch)} of your favorite genres
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyBlack,
  },
  coverContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: colors.spotifyDarkGrey,
  },
  infoContainer: {
    padding: 20,
  },
  trackTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  artistNames: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  analysisContainer: {
    backgroundColor: colors.spotifyDarkGrey,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.spotifyBlack,
  },
  statLabel: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.spotifyGreen,
  },
  genreContainer: {
    backgroundColor: colors.spotifyDarkGrey,
    borderRadius: 12,
    padding: 16,
  },
  genreText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});

export default TrackDetailScreen;
