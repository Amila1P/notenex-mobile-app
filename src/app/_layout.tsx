import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";
import "../global.css";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { Stack } from "expo-router";

void SplashScreen.preventAutoHideAsync().catch((error) => {
  console.error("Prevent Native Splash Auto-Hide Error:", error);
});

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="create" />
        <Stack.Screen name="note/[id]" />
        <Stack.Screen name="archive" />
      </Stack>
    </ThemeProvider>
  );
}
