import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Platform } from "react-native";

const KEY = "repcut.import-processing-consent.v1";
const DISCLOSURE = "Your public workout link and source content go to our backend. Depending on the post, external download providers, Groq, and Google Gemini may process its media, audio, caption, or transcript to build your routine. Allow this for imports?";

export async function hasImportProcessingConsent() {
  return (await AsyncStorage.getItem(KEY)) === "agreed";
}

export async function revokeImportProcessingConsent() {
  await AsyncStorage.removeItem(KEY);
}

export async function ensureImportProcessingConsent(): Promise<boolean> {
  if (await hasImportProcessingConsent()) return true;
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || !window.confirm(DISCLOSURE)) return false;
    await AsyncStorage.setItem(KEY, "agreed");
    return true;
  }
  return new Promise(resolve => {
    Alert.alert("Allow workout analysis?", DISCLOSURE, [
      { text: "Not now", style: "cancel", onPress: () => resolve(false) },
      { text: "Allow imports", onPress: () => { void AsyncStorage.setItem(KEY, "agreed").then(() => resolve(true)).catch(() => resolve(false)); } },
    ], { cancelable: false });
  });
}
