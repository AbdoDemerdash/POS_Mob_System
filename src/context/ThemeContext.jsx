import React, { createContext, useContext, useEffect, useState, } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext(null);


export const colorPalettes = {
  green: {
    primary: '#2A7A4D',
    primaryDark: '#26763A',
    primaryLight: '#E8F5EB',
  },

  bule: {
    primary: '#365392',
    primaryDark: '#1D4ED8',
    primaryLight: '#DBEAFE',
  },

  purple: {
    primary: '#583792',
    primaryDark: '#6D28D9',
    primaryLight: '#EDE9FE',
  },


  cyan: {
    primary: '#277285',
    primaryDark: '#0E7490',
    primaryLight: '#CFFAFE',
  },

  indigo: {
    primary: '#3f3a96',
    primaryDark: '#3730A3',
    primaryLight: '#E0E7FF',
  },

  pink: {
    primary: '#923861',
    primaryDark: '#BE185D',
    primaryLight: '#FCE7F3',
  },

};


const themes = {
  light: {
    background: '#F7F9F8',
    surface: '#FFFFFF',
    card: '#FFFFFF',
    text: '#1F2937',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    border: '#E5E7EB',
    input: '#FFFFFF',
    success: '#16A34A',
    danger: '#930b0b',
    warning: '#F59E0B',
    overlay: 'rgba(0,0,0,0.4)',
  },

  dark: {
    background: '#111714',
    surface: '#18201B',
    card: '#202A23',
    text: '#F3F4F6',
    textSecondary: '#A7B0AA',
    textMuted: '#737D76',
    border: '#303B34',
    input: '#202A23',
    success: '#22C55E',
    danger: '#930b0b',
    warning: '#FBBF24',
    overlay: 'rgba(0,0,0,0.6)',
  },
};

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const [colorName, setColorName] = useState('green');
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const savedMode = await AsyncStorage.getItem('themeMode');
        const savedColor = await AsyncStorage.getItem('themeColor');

        if (savedMode === 'light' || savedMode === 'dark') {
          setMode(savedMode);
        }

        if (savedColor && colorPalettes[savedColor]) {
          setColorName(savedColor);
        }
      } catch (error) {
        console.log('Theme settings error:', error);
      } finally {
        setSettingsLoaded(true);
      }
    }

    loadSettings();
  }, []);

  const theme = {
    ...themes[mode],
    ...colorPalettes[colorName],
    mode,
    colorName,
    palettes: colorPalettes,
  };

  const changeMode = async (newMode) => {
    if (newMode !== 'light' && newMode !== 'dark') {
      return;
    }

    setMode(newMode);

    try {
      await AsyncStorage.setItem('themeMode', newMode);
    } catch (error) {
      console.log('Save theme mode error:', error);
    }
  };


  const changeColor = async (newColor) => {
    if (!colorPalettes[newColor]) {
      return;
    }

    setColorName(newColor);

    try {
      await AsyncStorage.setItem('themeColor', newColor);
    } catch (error) {
      console.log('Save theme color error:', error);
    }
  };

  if (!settingsLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        mode,
        actualMode: mode,
        colorName,
        changeMode,
        changeColor,
        palettes: colorPalettes,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  return context;
}
