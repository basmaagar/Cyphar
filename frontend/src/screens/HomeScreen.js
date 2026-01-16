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
        <View style={styles.recommendationsContainer}>
          <Text style={styles.sectionTitle}>Recommended for You</Text>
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
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        </View>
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
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 16,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: {
      width: 1,
      height: 1,
    },
    textShadowRadius: 2,
  },
  syncButton: {
    backgroundColor: colors.spotifyGreen,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  syncButtonText: {
    color: colors.spotifyWhite,
    fontSize: 16,
    fontWeight: 'bold',
  },
  recommendationsContainer: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.02)',
    marginHorizontal: 16,
    borderRadius: 16,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginTop: 24,
    marginBottom: 20,
    marginHorizontal: 16,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: {
      width: 1,
      height: 1,
    },
    textShadowRadius: 2,
  },
  listContainer: {
    paddingHorizontal: 8,
    paddingBottom: 20,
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
    lineHeight: 24,
  },
});

export default HomeScreen;