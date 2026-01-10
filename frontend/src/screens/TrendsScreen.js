import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { getTopGenres } from '../services/api';
import GenreCard from '../components/GenreCard';
import LoadingSpinner from '../components/LoadingSpinner';
import colors from '../../constants/colors';

const TrendsScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    loadGenres();
  }, []);

  const loadGenres = async () => {
    try {
      const data = await getTopGenres();
      setGenres(data.genres || []);
    } catch (error) {
      console.error('Load genres error:', error);
      Alert.alert('Error', 'Failed to load trends');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadGenres();
    setRefreshing(false);
  };

  if (loading) {
    return <LoadingSpinner message="Loading trends..." />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={genres}
        keyExtractor={(item, index) => `${item.genre}-${index}`}
        renderItem={({ item }) => <GenreCard genre={item} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.spotifyGreen}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>🔥 Music Trends</Text>
            <Text style={styles.subtitle}>
              Top genres by centrality score
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyBlack,
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 16,
  },
});

export default TrendsScreen;