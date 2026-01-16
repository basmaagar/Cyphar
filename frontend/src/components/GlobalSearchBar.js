import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Keyboard,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../constants/colors';

const { width: screenWidth } = Dimensions.get('window');

const GlobalSearchBar = ({ 
  onSearch, 
  onFocus, 
  onBlur, 
  placeholder = "Rechercher des titres, artistes, genres...",
  autoFocus = false 
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [searchType, setSearchType] = useState('all'); // 'all', 'tracks', 'artists', 'genres'
  const animatedWidth = useRef(new Animated.Value(screenWidth * 0.7)).current;
  const inputRef = useRef(null);

  useEffect(() => {
    if (isFocused) {
      Animated.timing(animatedWidth, {
        toValue: screenWidth * 0.85,
        duration: 200,
        useNativeDriver: false,
      }).start();
    } else {
      Animated.timing(animatedWidth, {
        toValue: screenWidth * 0.7,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  }, [isFocused]);

  const handleFocus = () => {
    setIsFocused(true);
    onFocus?.();
  };

  const handleBlur = () => {
    setIsFocused(false);
    onBlur?.();
  };

  const handleChangeText = (text) => {
    setQuery(text);
    onSearch?.(text, searchType);
  };

  const handleClear = () => {
    setQuery('');
    onSearch?.('', searchType);
    inputRef.current?.focus();
  };

  const handleCancel = () => {
    setQuery('');
    setIsFocused(false);
    onSearch?.('', searchType);
    Keyboard.dismiss();
    inputRef.current?.blur();
  };

  const handleSearchTypeChange = (type) => {
    setSearchType(type);
    onSearch?.(query, type);
  };

  const renderSearchTypeButton = (type, label, icon) => (
    <TouchableOpacity
      key={type}
      style={[
        styles.typeButton,
        searchType === type && styles.typeButtonActive
      ]}
      onPress={() => handleSearchTypeChange(type)}
    >
      <Ionicons 
        name={icon} 
        size={16} 
        color={searchType === type ? colors.spotifyGreen : colors.textSecondary} 
      />
      <Text style={[
        styles.typeButtonText,
        searchType === type && styles.typeButtonTextActive
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Type Selector */}
      <View style={styles.typeSelector}>
        {renderSearchTypeButton('all', 'Tout', 'apps')}
        {renderSearchTypeButton('tracks', 'Titres', 'musical-note')}
        {renderSearchTypeButton('artists', 'Artistes', 'person')}
        {renderSearchTypeButton('genres', 'Genres', 'library')}
      </View>
      
      {/* Search Input */}
      <Animated.View style={[styles.searchContainer, { width: animatedWidth }]}>
        <Ionicons 
          name="search" 
          size={20} 
          color={colors.textSecondary} 
          style={styles.searchIcon}
        />
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          value={query}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          autoFocus={autoFocus}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </Animated.View>
      
      {isFocused && (
        <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.spotifyDarkGrey,
    paddingTop: 40,
    marginTop: 20,
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 12,
    backgroundColor: colors.spotifyGrey,
    borderRadius: 20,
    padding: 4,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginHorizontal: 2,
  },
  typeButtonActive: {
    backgroundColor: colors.spotifyGreen,
  },
  typeButtonText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 4,
    fontWeight: '500',
  },
  typeButtonTextActive: {
    color: colors.textPrimary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.spotifyGrey,
    borderRadius: 25,
    paddingHorizontal: 12,
    paddingVertical: 8,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  clearButton: {
    marginLeft: 8,
    padding: 2,
  },
  cancelButton: {
    marginLeft: 12,
    padding: 4,
  },
});

export default GlobalSearchBar;
