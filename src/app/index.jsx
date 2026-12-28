import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useTheme } from '../context/ThemeContext';



export default function Index() {
  const router = useRouter();

  const { theme, } = useTheme();


  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor:theme.background }}>

      <ActivityIndicator size="large" color={theme.primary} />
    </View>
  );
}


