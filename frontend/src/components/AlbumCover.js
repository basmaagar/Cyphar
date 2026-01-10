import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import colors from '../../constants/colors';
import { getTrackInfoWithImages } from '../services/api';

const AlbumCover = ({ track, size = 60 }) => {
  const [realImageUrl, setRealImageUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Get cover image URL from Spotify data
  const coverUrl = track.album?.images?.[0]?.url || 
                   track.images?.[0]?.url || 
                   track.image;

  useEffect(() => {
    // Essayer de charger la vraie image Spotify si on a un ID de track valide
    const loadRealImage = async () => {
      if (track.id && !coverUrl && !realImageUrl) {
        setLoading(true);
        try {
          console.log('Loading real image for track:', track.id);
          const trackInfo = await getTrackInfoWithImages(track.id);
          if (trackInfo?.album?.images?.[0]?.url) {
            console.log('Found real image URL:', trackInfo.album.images[0].url);
            setRealImageUrl(trackInfo.album.images[0].url);
            
            // Mettre à jour les données du track parent avec les caractéristiques audio
            if (track.onUpdate && typeof track.onUpdate === 'function') {
              track.onUpdate(trackInfo);
            }
          }
        } catch (error) {
          console.log('Failed to load real image for track:', track.id, error.message);
        } finally {
          setLoading(false);
        }
      }
    };

    loadRealImage();
  }, [track.id, coverUrl, realImageUrl]);

  const imageUrl = realImageUrl || coverUrl;

  // Debug logging
  console.log('AlbumCover - Track ID:', track.id);
  console.log('AlbumCover - Track Name:', track.name);
  console.log('AlbumCover - Cover URL:', coverUrl);
  console.log('AlbumCover - Real Image URL:', realImageUrl);
  console.log('AlbumCover - Final Image URL:', imageUrl);

  if (imageUrl && !imageError) {
    return (
      <Image 
        source={{ uri: imageUrl }} 
        style={[
          styles.coverImage, 
          { width: size, height: size, borderRadius: size / 15 }
        ]}
        onError={(error) => {
          console.log('Image load error:', error.nativeEvent.error);
          setImageError(true);
        }}
        onLoad={() => {
          console.log('Image loaded successfully');
        }}
      />
    );
  }

  // Fallback placeholder - maintenant visible vert
  console.log('Using placeholder for track:', track.id);
  return (
    <View style={[
      styles.placeholder, 
      { width: size, height: size, borderRadius: size / 15 }
    ]}>
      <Text style={[styles.placeholderText, { fontSize: size / 2 }]}>
        {loading ? '⏳' : '🎵'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  coverImage: {
    backgroundColor: colors.spotifyBlack,
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.spotifyGreen, // Couleur visible pour debug
  },
  placeholderText: {
    textAlign: 'center',
    color: colors.spotifyWhite,
  },
});

export default AlbumCover;
