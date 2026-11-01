import type { TextStyle, ViewStyle } from "react-native";

export const colors = {
  canvas: "#F5F1EA",
  surface: "#FFFDF8",
  ink: "#202120",
  muted: "#676862",
  yellow: "#F4C84D",
  lightYellow: "#FFF0BC",
  mint: "#B9E4D7",
  coral: "#ED7668",
  rust: "#B96643",
  error: "#A63629",
  track: "#DED8CF",
};

export const shadow: ViewStyle = {
  shadowColor: colors.ink,
  shadowOffset: { width: 3, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 3,
};
export const textStyles = {
  h1: { color: colors.ink, fontSize: 31, fontWeight: "900", lineHeight: 33, letterSpacing: -1.6 } as TextStyle,
  h2: { color: colors.ink, fontSize: 20, fontWeight: "800", letterSpacing: -0.7 } as TextStyle,
  body: { color: colors.ink, fontSize: 14, lineHeight: 20 } as TextStyle,
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 } as TextStyle,
  label: { color: colors.ink, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.8 } as TextStyle,
};
