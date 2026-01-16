import React, { useState, useEffect } from 'react';
import { StatusBar } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';

const App = () => {
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashFinish = () => {
    setShowSplash(false);
  };

  if (showSplash) {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor="#191414" hidden={true} />
        <SplashScreen onAnimationFinish={handleSplashFinish} />
      </>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#191414" />
      <AppNavigator />
    </>
  );
};

export default App;