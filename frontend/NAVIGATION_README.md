# Navigation Setup Instructions

## Dependencies Installation

To use the enhanced navigation system, install the required dependencies:

```bash
npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs @expo/vector-icons
```

Or if using Expo:

```bash
expo install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs @expo/vector-icons
```

## Navigation Structure

The app now uses a comprehensive navigation system with:

### Stack Navigator
- **Login Screen**: Authentication flow
- **Main Tabs**: Main app interface (authenticated users)

### Tab Navigator
- **Home**: Personalized music recommendations
- **Trends**: Music trends and analytics  
- **Connect**: Social features (PathFinder)
- **Profile**: User profile and settings

## UX Features Implemented

### Visual Design
- **Spotify-themed colors** consistent throughout
- **Custom icons** using Ionicons for each tab
- **Proper spacing and typography** for readability
- **Accessibility labels** for screen readers

### Navigation Behavior
- **Smooth transitions** between screens
- **Gesture support** for navigation
- **Tab bar animations** with active/inactive states
- **Status bar styling** matching the app theme

### User Experience
- **Loading states** with custom spinner components
- **Error handling** with user-friendly alerts
- **Responsive design** for different screen sizes
- **Intuitive tab labels** and icons

## Screen Components

### ProfileScreen
- User profile display with avatar
- Account statistics (followers, product type)
- Logout functionality with confirmation
- Cached data support for offline viewing

### Enhanced AppNavigator
- Icon-based tab navigation
- Accessibility support
- Smooth animations
- Proper gesture handling

## Usage

1. Install dependencies
2. The app will automatically use the new navigation system
3. Users will see the login screen first
4. After authentication, they can navigate between tabs

## Customization

### Colors
Edit `constants/colors.js` to customize the theme:

```javascript
export default {
  spotifyGreen: '#1DB954',
  spotifyBlack: '#191414',
  // ... other colors
};
```

### Tab Icons
Modify the icon mapping in `AppNavigator.js`:

```javascript
tabBarIcon: ({ focused, color, size }) => {
  let iconName;
  if (route.name === 'Home') {
    iconName = focused ? 'home' : 'home-outline';
  }
  // ... other tabs
  return <Ionicons name={iconName} size={size} color={color} />;
},
```

### Tab Styling
Customize the tab bar appearance in the `screenOptions`:

```javascript
tabBarStyle: {
  backgroundColor: colors.spotifyDarkGrey,
  height: 60,
  // ... other styles
},
```
