import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUserProfile } from '../services/api';
import colors from '../../constants/colors';

const ProfileScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const profile = await getUserProfile();
      setUser(profile);
    } catch (error) {
      console.error('Error loading profile:', error);
      // Try to load from cache
      const cachedProfile = await AsyncStorage.getItem('user_profile');
      if (cachedProfile) {
        setUser(JSON.parse(cachedProfile));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove([
                'spotify_access_token',
                'spotify_refresh_token',
                'user_profile',
              ]);
              navigation.replace('Login');
            } catch (error) {
              console.error('Logout error:', error);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.spotifyGreen} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      {user && (
        <View style={styles.content}>
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.display_name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <Text style={styles.userName}>{user.display_name || 'User'}</Text>
            <Text style={styles.userEmail}>{user.email || 'No email'}</Text>
            {user.country && (
              <Text style={styles.userCountry}>Country: {user.country}</Text>
            )}
          </View>

          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Account Stats</Text>
            <View style={styles.statsRow}>
              <Text style={styles.statsLabel}>Product</Text>
              <Text style={styles.statsValue}>
                {user.product?.toUpperCase() || 'FREE'}
              </Text>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.statsLabel}>Followers</Text>
              <Text style={styles.statsValue}>{user.followers?.total || 0}</Text>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.statsLabel}>Spotify ID</Text>
              <Text style={styles.statsValue} numberOfLines={1}>
                {user.id || 'Unknown'}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spotifyBlack,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.spotifyBlack,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: colors.spotifyDarkGrey,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.textPrimary,
  },
  content: {
    padding: 20,
  },
  profileCard: {
    backgroundColor: colors.spotifyDarkGrey,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.spotifyGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.spotifyWhite,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  userEmail: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  userCountry: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  statsCard: {
    backgroundColor: colors.spotifyDarkGrey,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsLabel: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  statsValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  logoutButton: {
    backgroundColor: colors.error,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: colors.spotifyWhite,
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;
