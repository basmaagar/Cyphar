import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import TrendsScreen from '../screens/TrendsScreen';
import PathFinderScreen from '../screens/PathFinderScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SearchScreen from '../screens/SearchScreen';
import TrackDetailScreen from '../screens/TrackDetailScreen';

import colors from '../../constants/colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.spotifyDarkGrey,
          borderTopColor: colors.spotifyGrey,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.spotifyGreen,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Trends') {
            iconName = focused ? 'trending-up' : 'trending-up-outline';
          } else if (route.name === 'Search') {
            iconName = focused ? 'search' : 'search-outline';
          } else if (route.name === 'PathFinder') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ 
          tabBarLabel: 'Home',
          tabBarAccessibilityLabel: 'Home screen with recommendations'
        }}
      />
      
      <Tab.Screen
        name="Trends"
        component={TrendsScreen}
        options={{ 
          tabBarLabel: 'Trends',
          tabBarAccessibilityLabel: 'Music trends and analytics'
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{ 
          tabBarLabel: 'Recherche',
          tabBarAccessibilityLabel: 'Global search for tracks, artists, and genres'
        }}
      />
      <Tab.Screen
        name="PathFinder"
        component={PathFinderScreen}
        options={{ 
          tabBarLabel: 'Connect',
          tabBarAccessibilityLabel: 'Connect with other users'
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ 
          tabBarLabel: 'Profile',
          tabBarAccessibilityLabel: 'User profile and settings'
        }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator 
        screenOptions={{ 
          headerShown: false,
          gestureEnabled: true,
          gestureDirection: 'horizontal',
          animationTypeForReplace: 'push',
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen 
          name="Login" 
          component={LoginScreen}
          options={{ 
            gestureEnabled: false 
          }}
        />
        <Stack.Screen 
          name="Main" 
          component={MainTabs}
          options={{ 
            gestureEnabled: false 
          }}
        />
        <Stack.Screen 
          name="TrackDetail" 
          component={TrackDetailScreen}
          options={{ 
            headerShown: true,
            headerStyle: {
              backgroundColor: colors.spotifyDarkGrey,
            },
            headerTintColor: colors.textPrimary,
            headerTitleStyle: {
              fontWeight: 'bold',
            },
            title: 'Track Details'
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
