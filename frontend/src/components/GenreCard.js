import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import colors from '../../constants/colors';

const GenreCard = ({ genre, onPress }) => {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <Text style={styles.genreName}>{genre.genre}</Text>
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{genre.trackCount}</Text>
          <Text style={styles.statLabel}>Tracks</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{genre.artistCount}</Text>
          <Text style={styles.statLabel}>Artists</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {Math.round(genre.avgPopularity || 0)}
          </Text>
          <Text style={styles.statLabel}>Popularity</Text>
        </View>
      </View>
      <View style={styles.scoreContainer}>
        <Text style={styles.scoreLabel}>Centrality Score:</Text>
        <Text style={styles.scoreValue}>{genre.centralityScore}</Text>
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
    marginHorizontal: 0,
    width: '100%',
  },
  genreName: {
    color: colors.spotifyGreen,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  scoreContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.spotifyGrey,
  },
  scoreLabel: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  scoreValue: {
    color: colors.spotifyGreen,
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default GenreCard;