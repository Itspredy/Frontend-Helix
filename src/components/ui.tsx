import { usePathname, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { colors, shadow, textStyles } from "@/theme";
import { Icon } from "@/components/icons";
import type { IconName } from "@/components/icons";

export function Screen({ children, bottomNav = false, fixedAction }: { children: ReactNode; bottomNav?: boolean; fixedAction?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const fixedBottom = insets.bottom + (bottomNav ? 84 : 12);
  return <View style={styles.screen}>
    <ScrollView contentContainerStyle={{ paddingTop: 52, paddingHorizontal: 20, paddingBottom: fixedAction ? fixedBottom + 88 : bottomNav ? insets.bottom + 105 : insets.bottom + 35 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
    {fixedAction ? <View style={[styles.fixedAction, { bottom: fixedBottom }]}>{fixedAction}</View> : null}
    {bottomNav ? <BottomNav /> : null}
  </View>;
}

export function Header({ title, back = "/", board = false, right, onBack }: { title: string; back?: string; board?: boolean; right?: ReactNode; onBack?: () => void }) {
  const router = useRouter();
  return <View style={[styles.header, { marginBottom: board ? 18 : 22 }]}>
    <Pressable accessibilityLabel="Back" onPress={onBack ?? (() => router.replace(back as never))} style={[styles.iconButton, board && { shadowOpacity: 0, elevation: 0 }]}><Icon name="back" size={20} /></Pressable>
    <Text style={{ color: colors.ink, fontSize: board ? 16 : 15, fontWeight: "800", letterSpacing: -0.3 }}>{title}</Text>
    {right ?? <View style={{ width: 38 }} />}
  </View>;
}

export function IconButton({ name, onPress, label }: { name: IconName; onPress: () => void; label: string }) {
  return <Pressable accessibilityLabel={label} onPress={onPress} style={styles.iconButton}><Icon name={name} /></Pressable>;
}

export function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  return <View style={[styles.nav, { height: 71 + insets.bottom, paddingBottom: 8 + insets.bottom }]}>
    <Pressable onPress={() => router.replace("/")} style={styles.navItem}><View style={[styles.navSymbol, pathname === "/" && styles.navActive]}><Text style={{ fontSize: 19, color: colors.ink }}>▤</Text></View><Text style={styles.navText}>Workouts</Text></Pressable>
    <Pressable accessibilityLabel="Add workout" onPress={() => router.replace("/import")} style={styles.navAdd}><Text style={{ color: colors.ink, fontSize: 29, lineHeight: 32 }}>+</Text></Pressable>
    <Pressable onPress={() => router.replace("/settings")} style={styles.navItem}><View style={[styles.navSymbol, pathname === "/settings" && styles.navActive]}><Icon name="settings" size={19} /></View><Text style={styles.navText}>Settings</Text></Pressable>
  </View>;
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  const cardStyle = [styles.card, style];
  return onPress ? <Pressable onPress={onPress} style={cardStyle}>{children}</Pressable> : <View style={cardStyle}>{children}</View>;
}
export function Button({ title, onPress, variant = "primary", disabled = false, icon }: { title: string; onPress: () => void; variant?: "primary" | "secondary" | "danger"; disabled?: boolean; icon?: IconName }) {
  return <Pressable onPress={onPress} disabled={disabled} style={[styles.button, variant === "primary" ? styles.primary : variant === "danger" ? styles.danger : styles.secondary, disabled && { opacity: 0.55 }]}>
    {icon ? <Icon name={icon} /> : null}<Text style={styles.buttonText}>{title}</Text>
  </Pressable>;
}
export function TextAction({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={{ padding: 13, alignItems: "center" }}><Text style={{ color: colors.ink, textDecorationLine: "underline", fontSize: 13, fontWeight: "800" }}>{title}</Text></Pressable>;
}
export function Field({ label, value, onChangeText, multiline, ...props }: TextInputProps & { label: string; value: string; onChangeText: (text: string) => void }) {
  return <View style={{ marginTop: 16 }}><Text style={[textStyles.label, { marginBottom: 7 }]}>{label}</Text><TextInput value={value} onChangeText={onChangeText} multiline={multiline} placeholderTextColor={colors.muted} style={[styles.field, multiline && { height: 76, textAlignVertical: "top" }]} {...props} /></View>;
}
export function Eyebrow({ children }: { children: ReactNode }) { return <Text style={styles.eyebrow}>{children}</Text>; }
export function Notice({ children, style }: { children: ReactNode; style?: ViewStyle }) { return <View style={[styles.notice, style]}><Text style={{ color: colors.ink, fontSize: 12, lineHeight: 17 }}>{children}</Text></View>; }
export function Ring({ progress, size = 176, children }: { progress: number; size?: number; children: ReactNode }) {
  const r = (size - 12) / 2;
  const circumference = 2 * Math.PI * r;
  return <View style={{ width: size, height: size, alignSelf: "center", alignItems: "center", justifyContent: "center" }}>
    <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}><Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.track} strokeWidth={10} fill={colors.surface} /><Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.yellow} strokeWidth={10} fill="none" strokeDasharray={`${circumference * Math.max(0, Math.min(progress, 100)) / 100} ${circumference}`} strokeLinecap="round" /></Svg>
    <View style={{ width: size - 34, height: size - 34, borderRadius: size, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>{children}</View>
  </View>;
}
export function ProgressBar({ progress }: { progress: number }) { return <View style={styles.progressTrack}><View style={{ width: `${Math.max(0, Math.min(100, progress))}%`, height: "100%", backgroundColor: colors.yellow }} /></View>; }
export function formatTime(seconds: number) { return `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, "0")}:${String(Math.max(0, seconds) % 60).padStart(2, "0")}`; }
export function useNow(interval = 1000) { const [time, setTime] = useState(Date.now); useEffect(() => { const id = setInterval(() => setTime(Date.now()), interval); return () => clearInterval(id); }, [interval]); return time; }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: { height: 42, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  iconButton: { width: 38, height: 38, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, borderRadius: 10, alignItems: "center", justifyContent: "center", ...shadow, shadowOffset: { width: 2, height: 2 } },
  nav: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopWidth: 2, borderTopColor: colors.ink, flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 5 },
  navItem: { flex: 1, alignItems: "center", gap: 3 }, navSymbol: { height: 32, width: 36, borderRadius: 9, alignItems: "center", justifyContent: "center" }, navText: { fontSize: 10, fontWeight: "800", color: colors.ink },
  navActive: { borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.lightYellow },
  navAdd: { width: 51, height: 51, backgroundColor: colors.yellow, borderWidth: 2, borderColor: colors.ink, borderRadius: 15, alignItems: "center", justifyContent: "center", ...shadow },
  card: { borderWidth: 2, borderColor: colors.ink, borderRadius: 12, backgroundColor: colors.surface, padding: 15, ...shadow, shadowOffset: { width: 2, height: 3 } },
  button: { minHeight: 53, borderWidth: 2, borderColor: colors.ink, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, flexDirection: "row", gap: 9, alignItems: "center", justifyContent: "center", ...shadow },
  primary: { backgroundColor: colors.yellow }, secondary: { backgroundColor: colors.surface }, danger: { backgroundColor: "#FFE1DC" }, buttonText: { color: colors.ink, fontSize: 15, fontWeight: "900", textAlign: "center" },
  field: { width: "100%", minHeight: 48, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: colors.ink, fontSize: 14 },
  eyebrow: { marginTop: 22, marginBottom: 11, color: colors.muted, fontSize: 11, fontWeight: "900", letterSpacing: 1.1, textTransform: "uppercase" },
  notice: { backgroundColor: colors.lightYellow, borderWidth: 2, borderColor: colors.ink, borderRadius: 11, padding: 12 },
  fixedAction: { position: "absolute", left: 20, right: 20, paddingTop: 12, backgroundColor: colors.canvas },
  progressTrack: { height: 13, borderWidth: 2, borderColor: colors.ink, borderRadius: 8, backgroundColor: colors.track, overflow: "hidden" },
});
