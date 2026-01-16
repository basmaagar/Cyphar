import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { findArtistPath } from '../services/api';
import colors from '../../constants/colors';

const PathFinderScreen = () => {
  const [artistA, setArtistA] = useState('');
  const [artistB, setArtistB] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSearch = async () => {
    if (!artistA.trim() || !artistB.trim()) {
      Alert.alert('Error', 'Please enter both artist names');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const data = await findArtistPath(artistA, artistB);
      setResult(data);
    } catch (error) {
      console.error('Path search error:', error);
      Alert.alert('Error', 'Failed to find connection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔗 Artist Connection Finder</Text>
        <Text style={styles.subtitle}>
          Find the shortest path between two artists
        </Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>First Artist</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Drake"
          placeholderTextColor={colors.textSecondary}
          value={artistA}
          onChangeText={setArtistA}
        />

        <Text style={styles.label}>Second Artist</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Kendrick Lamar"
          placeholderTextColor={colors.textSecondary}
          value={artistB}
          onChangeText={setArtistB}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleSearch}
          disabled={loading === true}
        >
          {loading ? (
            <ActivityIndicator color={colors.spotifyWhite} />
          ) : (
            <Text style={styles.buttonText}>Find Connection</Text>
          )}
        </TouchableOpacity>
      </View>

      {result && (
        <View style={styles.resultContainer}>
          {result.found ? (
            <>
              <Text style={styles.resultTitle}>
                ✅ Connection Found! Distance: {result.distance}
              </Text>
              <Text style={styles.explanation}>{result.explanation}</Text>

              {result.path && result.path.map((node, index) => (
                <View key={index} style={styles.pathNode}>
                  <View style={styles.nodeNumber}>
                    <Text style={styles.nodeNumberText}>{index + 1}</Text>
                  </View>
                  <View style={styles.nodeContent}>
                    <Text style={styles.nodeName}>{node.name}</Text>
                    <Text style={styles.nodeType}>{node.type}</Text>
                  </View>
                </View>
              ))}
            </>
          ) : (
            <Text style={styles.noPath}>
              ❌ {result.message || 'No connection found'}
            </Text>
          )}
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
  header: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  inputContainer: {
    padding: 20,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: colors.spotifyDarkGrey,
    color: colors.textPrimary,
    padding: 16,
    borderRadius: 8,
    fontSize: 16,
  },
  button: {
    backgroundColor: colors.spotifyGreen,
    padding: 16,
    borderRadius: 25,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: {
    color: colors.spotifyWhite,
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultContainer: {
    padding: 20,
  },
  resultTitle: {
    color: colors.spotifyGreen,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  explanation: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 20,
  },
  pathNode: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.spotifyDarkGrey,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  nodeNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.spotifyGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  nodeNumberText: {
    color: colors.spotifyWhite,
    fontWeight: 'bold',
  },
  nodeContent: {
    flex: 1,
  },
  nodeName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  nodeType: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  noPath: {
    color: colors.error || '#FF6B6B',
    fontSize: 16,
    textAlign: 'center',
    padding: 20,
  },
});

export default PathFinderScreen;