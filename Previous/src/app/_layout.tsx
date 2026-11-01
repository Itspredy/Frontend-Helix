import { Stack } from "expo-router";
import { useEffect } from "react";
import { Appearance, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { WorkoutAppProvider, useWorkoutApp } from "@/state/workout-app-state";
import { colors } from "@/theme";

function AppNavigator() {
  const { preferences, hydrated } = useWorkoutApp();
  useEffect(() => { Appearance.setColorScheme(preferences.theme === "dark" ? "dark" : null); }, [preferences.theme]);
  if (!hydrated) return <View style={{ flex: 1, backgroundColor: colors.ink }} />;
  return <><StatusBar style="light" /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} /></>;
}
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}><KeyboardProvider><WorkoutAppProvider><AppNavigator /></WorkoutAppProvider></KeyboardProvider></GestureHandlerRootView>
  );
}
