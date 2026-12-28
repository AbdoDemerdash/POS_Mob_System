import { Stack, useRouter, useSegments } from 'expo-router';
import { I18nManager, View, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';

import { initDatabase } from '../database/initDatabase';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider, useAuth } from '../context/AuthContext';



I18nManager.forceRTL(false);

function RootLayoutNav() {
  const { user } = useAuth();
  const segments = useSegments();
  const router = useRouter();




  useEffect(() => {
    const inAuthGroup = segments[0] === 'login';

    if (!user && !inAuthGroup) {
      router.replace('/login');
    } else if (user && inAuthGroup) {
      router.replace('/home');
    }
  }, [user, segments]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
      
    />
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    CairoBold: require('../../assets/fonts/Cairo-Bold.ttf'),
    CairoMedium: require('../../assets/fonts/Cairo-Medium.ttf'),
    CairoLight: require('../../assets/fonts/Cairo-Light.ttf'),
  });

  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    async function setupDatabase() {
      try {
        await initDatabase();
        setDbReady(true);
      } catch (error) {
        console.error('Database initialization failed:', error);
      }
    }

    setupDatabase();
  }, []);

  if (!loaded || !dbReady) {
    return null
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </ThemeProvider>
  );
}