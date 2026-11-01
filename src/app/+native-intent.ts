let shareEvent = 0;

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (new URL(path).hostname === "expo-sharing") {
      return `/analyzing?incoming=${++shareEvent}`;
    }
  } catch { /* Relative app routes are not share intents. */ }
  return path;
}
