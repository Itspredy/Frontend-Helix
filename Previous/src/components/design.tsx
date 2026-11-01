import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View, type TextInputProps } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { router } from "expo-router";
import { Image } from "expo-image";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing, type } from "@/theme";
import type { Routine } from "@/types/workout";

export const catalogArt = {
  Abs: require("../../assets/design/abs.jpg"),
  Chest: require("../../assets/design/chest.jpg"),
  Shoulders: require("../../assets/design/shoulders.jpg"),
  Biceps: require("../../assets/design/biceps.jpg")
};
export const reviewArt = require("../../assets/design/review-hero.jpg");
export const avatarArt = require("../../assets/design/avatar.jpg");

export function Icon({ name, size = 22, color = colors.white, fallback = "•" }: { name: SFSymbol; size?: number; color?: string; fallback?: string }) {
  return <SymbolView name={name} size={size} tintColor={color} fallback={<Text style={{ color, fontSize: size }}>{fallback}</Text>} />;
}
export function Frame({ children, footer, scroll = true }: { children: ReactNode; footer?: ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  return <View style={{ flex: 1, backgroundColor: colors.screen, paddingTop: insets.top }}>
    {scroll ? <KeyboardAwareScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: spacing.screenX, paddingTop: 12, paddingBottom: insets.bottom + (footer ? 116 : 32), gap: 16 }}>
      {children}
    </KeyboardAwareScrollView> : <View style={{ flex: 1, paddingHorizontal: spacing.screenX }}>{children}</View>}
    {footer ? <View style={{ paddingBottom: Math.max(insets.bottom, 8), backgroundColor: colors.panelSoft }}>{footer}</View> : null}
  </View>;
}
export function Brand({ small = false }: { small?: boolean }) {
  return <Text style={[type.brand, small && { fontSize: 23 }]}><Text>Workout</Text><Text style={{ color: colors.lime }}> Library</Text></Text>;
}
export function Header({ title, back = true, action }: { title?: string; back?: boolean; action?: ReactNode }) {
  return <View style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12 }}>
    {back ? <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" }}>
      <Icon name="chevron.left" size={17} fallback="‹" />
    </Pressable> : null}
    <Text style={[type.section, { flex: 1 }]}>{title}</Text>{action}
  </View>;
}
export function AppButton({ title, onPress, loading = false, disabled = false, secondary = false, icon }: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean; secondary?: boolean; icon?: SFSymbol;
}) {
  return <Pressable onPress={onPress} disabled={loading || disabled} accessibilityRole="button" accessibilityLabel={title}
    accessibilityState={{ disabled: disabled || loading, busy: loading }}
    style={({ pressed }) => ({ minHeight: 52, backgroundColor: secondary ? colors.panel : colors.lime,
      borderWidth: secondary ? 1 : 0, borderColor: colors.line, borderRadius: 15, borderCurve: "continuous",
      flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
      opacity: disabled ? .45 : pressed ? .8 : 1, transform: [{ scale: pressed ? .98 : 1 }] })}>
    {loading ? <ActivityIndicator color={secondary ? colors.lime : colors.black} /> : icon ? <Icon name={icon} size={17} color={secondary ? colors.white : colors.black} /> : null}
    <Text style={{ color: secondary ? colors.white : colors.black, fontWeight: "800", fontSize: 16 }}>{title}</Text>
  </Pressable>;
}
export function Field({ value, onChangeText, placeholder, label, keyboardType, multiline = false, autoCapitalize }: TextInputProps & { label?: string; value: string; onChangeText: (value: string) => void }) {
  return <View style={{ gap: 6 }}>
    {label ? <Text style={type.caption}>{label}</Text> : null}
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted}
      keyboardType={keyboardType} multiline={multiline} autoCapitalize={autoCapitalize}
      style={{ minHeight: multiline ? 76 : 50, borderRadius: 12, borderCurve: "continuous", borderWidth: 1,
        borderColor: colors.line, backgroundColor: colors.panelRaised, color: colors.white, fontSize: 15,
        paddingHorizontal: 14, paddingVertical: multiline ? 12 : 8 }} />
  </View>;
}
export function ErrorCard({ message, onRetry, label = "Retry" }: { message: string; onRetry?: () => void; label?: string }) {
  return <View style={{ backgroundColor: colors.panel, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.danger, gap: 10 }}>
    <Text selectable style={{ color: colors.white, lineHeight: 21 }}>{message}</Text>
    {onRetry ? <Pressable onPress={onRetry} accessibilityRole="button"><Text style={{ color: colors.lime, fontWeight: "700" }}>{label}</Text></Pressable> : null}
  </View>;
}
export function EmptyCard({ title, detail, onPress, action }: { title: string; detail: string; onPress?: () => void; action?: string }) {
  return <View style={{ backgroundColor: colors.panel, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 20, gap: 10 }}>
    <Text style={type.card}>{title}</Text><Text style={type.caption}>{detail}</Text>
    {onPress && action ? <AppButton title={action} onPress={onPress} secondary /> : null}
  </View>;
}
export function TabBar({ active }: { active: "home" | "profile" }) {
  return <View style={{ height: 66, flexDirection: "row", alignItems: "center", justifyContent: "space-around",
    borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.panelSoft }}>
    <Pressable onPress={() => router.replace("/")} style={{ width: 86, alignItems: "center", gap: 2 }} accessibilityRole="tab" accessibilityState={{ selected: active === "home" }}>
      <Icon name={active === "home" ? "house.fill" : "house"} color={active === "home" ? colors.lime : colors.muted} />
      <Text style={{ color: active === "home" ? colors.lime : colors.muted, fontSize: 12 }}>Home</Text>
    </Pressable>
    <Pressable onPress={() => router.push("/add-workout")} style={{ width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center", backgroundColor: colors.lime, boxShadow: "0 0 20px rgba(234,255,52,.34)" }} accessibilityRole="button" accessibilityLabel="Import workout">
      <Icon name="plus" size={30} color={colors.black} fallback="+" />
    </Pressable>
    <Pressable onPress={() => router.replace("/profile")} style={{ width: 86, alignItems: "center", gap: 2 }} accessibilityRole="tab" accessibilityState={{ selected: active === "profile" }}>
      <Icon name={active === "profile" ? "person.fill" : "person"} color={active === "profile" ? colors.lime : colors.muted} />
      <Text style={{ color: active === "profile" ? colors.lime : colors.muted, fontSize: 12 }}>Profile</Text>
    </Pressable>
  </View>;
}
const artByMuscle: Record<string, number> = { Abs: catalogArt.Abs, Chest: catalogArt.Chest, Shoulders: catalogArt.Shoulders, Biceps: catalogArt.Biceps };
export function artForRoutine(routine: Routine) {
  const group = routine.exercises.find(exercise => exercise.muscleGroup)?.muscleGroup ?? "Chest";
  const key = Object.keys(artByMuscle).find(item => group.toLowerCase().includes(item.toLowerCase()));
  return artByMuscle[key ?? "Chest"];
}
export function RoutineImage({ routine, style }: { routine: Routine; style: object }) {
  const fallback = artForRoutine(routine);
  return <Image source={routine.source?.thumbnailUrl ? { uri: routine.source.thumbnailUrl } : fallback}
    placeholder={fallback} contentFit="cover" transition={120} style={style} onError={() => {}} />;
}
export function MenuRow({ title, icon, onPress, subtitle }: { title: string; icon: SFSymbol; onPress: () => void; subtitle?: string }) {
  return <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 55, paddingHorizontal: 13, flexDirection: "row",
    alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: pressed ? colors.panelRaised : colors.panel })}>
    <Icon name={icon} color={colors.white} size={20} /><Text style={{ ...type.body, flex: 1 }}>{title}</Text>
    {subtitle ? <Text style={type.caption}>{subtitle}</Text> : null}<Icon name="chevron.right" size={13} color={colors.muted} fallback="›" />
  </Pressable>;
}
