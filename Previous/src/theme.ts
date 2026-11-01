export const colors = {
  lime: "#EAFF34",
  ink: "#0D100D",
  background: "#0D100D",
  screen: "#101310",
  panel: "#181D1C",
  panelRaised: "#1B201E",
  panelSoft: "#141915",
  line: "#303838",
  muted: "#C1C6CA",
  white: "#F8F9FA",
  black: "#11140E",
  danger: "#F04B4B",
  success: "#EAFF34",
  imageScrim: "rgba(10, 15, 10, .72)",
  shadow: "0 5px 16px rgba(195, 239, 22, .13)"
} as const;
export const spacing = { screenX: 18, small: 8, medium: 14, large: 22, cardRadius: 14, controlRadius: 12 } as const;
export const type = {
  brand: { fontSize: 29, fontWeight: "900" as const, fontStyle: "italic" as const, letterSpacing: -1.2, color: colors.white },
  title: { fontSize: 28, fontWeight: "800" as const, color: colors.white },
  section: { fontSize: 21, fontWeight: "800" as const, color: colors.white },
  card: { fontSize: 17, fontWeight: "700" as const, color: colors.white },
  body: { fontSize: 15, lineHeight: 21, color: colors.white },
  caption: { fontSize: 12, lineHeight: 17, color: colors.muted }
} as const;
