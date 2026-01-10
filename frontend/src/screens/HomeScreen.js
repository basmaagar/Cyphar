import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getUserProfile,
  getTopTracks,
  storeUserPreferences,
  getRecommendations,
} from '../services/api';
import TrackCard from '../components/TrackCard';
import LoadingSpinner from '../components/LoadingSpinner';
import colors from '../../constants/colors';

const HomeScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Charger le profil utilisateur
      const profile = await getUserProfile();
      setUser(profile);
      await AsyncStorage.setItem('user_profile', JSON.stringify(profile));

      // Charger les recommandations si déjà synced
      const userId = profile.id;
      try {
        const recs = await getRecommendations(userId);
        console.log('Recommendations response:', recs);
        if (recs && recs.length > 0) {
          setRecommendations(recs);
          setSynced(true);
        }
      } catch (error) {
        console.log('No recommendations yet:', error.message);
      }
    } catch (error) {
      console.error('Load data error:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setLoading(true);
    try {
      const topTracksData = await getTopTracks('medium_term', 20);
      const topTracks = topTracksData.items;

      console.log('Storing preferences for', topTracks.length, 'tracks');

      // Stocker dans Neo4j
      await storeUserPreferences(user.id, topTracks, []);

      // Récupérer les recommandations
      const recs = await getRecommendations(user.id);
      console.log('Sync recommendations response:', recs);
      setRecommendations(recs || []);
      setSynced(true);

      Alert.alert('Success', 'Your music taste has been synced!');
    } catch (error) {
      console.error('Sync error:', error);
      Alert.alert('Error', 'Failed to sync your music');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleTrackPress = (track) => {
    navigation.navigate('TrackDetail', { track });
  };

  if (loading) {
    return <LoadingSpinner message="Loading your music..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Welcome, {user?.display_name || 'User'}!
        </Text>
        {!synced && (
          <TouchableOpacity style={styles.syncButton} onPress={handleSync}>
            <Text style={styles.syncButtonText}>Sync My Music</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Recommendations */}
      {recommendations.length > 0 ? (
        <FlatList
          data={recommendations}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={({ item }) => <TrackCard track={item} onPress={handleTrackPress} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.spotifyGreen}
            />
          }
          ListHeaderComponent={
            <Text style={styles.sectionTitle}>Recommended for You</Text>
          }
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            {synced
              ? 'No recommendations yet. Try syncing again!'
              : 'Sync your Spotify data to get personalized recommendations'}
          </Text>
        </View>
      )}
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
    backgroundColor: colors.spotifyDarkGrey,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 16,
  },
  syncButton: {
    backgroundColor: colors.spotifyGreen,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  syncButtonText: {
    color: colors.spotifyWhite,
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginTop: 24,
    marginBottom: 16,
    marginHorizontal: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
});

export default HomeScreen;