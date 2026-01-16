import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import { getTopGenres } from '../services/api';
import GenreCard from '../components/GenreCard';
import LoadingSpinner from '../components/LoadingSpinner';
import colors from '../../constants/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.75;
const CARD_SPACING = 12;
const SNAP_THRESHOLD = CARD_WIDTH + CARD_SPACING * 2;

const TrendsScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [genres, setGenres] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    loadGenres();
  }, []);

  useEffect(() => {
    if (scrollViewRef.current && genres.length > 0) {
      scrollViewRef.current.scrollTo({
        x: currentIndex * SNAP_THRESHOLD,
        animated: true,
      });
    }
  }, [currentIndex]);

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

  const handleScroll = (event) => {
    const contentOffset = event.nativeEvent.contentOffset.x;
    const newIndex = Math.round(contentOffset / SNAP_THRESHOLD);
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < genres.length) {
      setCurrentIndex(newIndex);
    }
  };

  const handleMomentumScrollEnd = (event) => {
    const contentOffset = event.nativeEvent.contentOffset.x;
    const newIndex = Math.round(contentOffset / SNAP_THRESHOLD);
    
    // Loop logic
    if (newIndex >= genres.length && genres.length > 0) {
      setCurrentIndex(0);
    } else if (newIndex < 0 && genres.length > 0) {
      setCurrentIndex(genres.length - 1);
    } else if (newIndex !== currentIndex) {
      setCurrentIndex(newIndex);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading trends..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔥 Music Trends</Text>
        <Text style={styles.subtitle}>
          Top genres by centrality score
        </Text>
      </View>
      <View style={styles.carouselWrapper}>
        <ScrollView
          ref={scrollViewRef}
          style={styles.carouselContainer}
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carouselContent}
          decelerationRate="fast"
          snapToInterval={SNAP_THRESHOLD}
          snapToAlignment="center"
          onScroll={handleScroll}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.spotifyGreen}
            />
          }
        >
          {genres.map((item, index) => (
            <View key={`${item.genre}-${index}`} style={styles.cardWrapper}>
              <GenreCard genre={item} />
            </View>
          ))}
        </ScrollView>
      </View>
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
    alignItems: 'center', 
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 20,
    textAlign: 'center',
  },
  carouselWrapper: {
    flex: 1,
    alignItems: 'center', 
    justifyContent: 'center',
  },
  carouselContainer: {
    flex: 1,
  },
  carouselContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SCREEN_WIDTH * 0.06, 
    paddingBottom: 20,
  },
  cardWrapper: {
    width: CARD_WIDTH,
    height: 400,
    marginHorizontal: CARD_SPACING,
    alignItems: 'center',
  },
});

export default TrendsScreen;