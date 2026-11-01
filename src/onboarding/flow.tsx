import { useEffect, useState } from "react";
import { Alert, Animated, BackHandler, Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import type { ImageSourcePropType, TextStyle, ViewStyle } from "react-native";
import { useFonts } from "expo-font";
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { requestNotificationOptIn } from "@/lib/notifications";
import { useOnboarding } from "./state";
import RevenueCatOnboardingPaywall from "./revenuecat-paywall";
import type { Answers } from "./state";

const ink = "#090a09";
const cream = "#f5f1ea";
const regular = "OnboardingArial";
const bold = "OnboardingArialBold";
const art = {
  welcome: require("../../assets/onboarding/welcome-hero.png") as ImageSourcePropType,
  encouragement: require("../../assets/onboarding/encouragement.png") as ImageSourcePropType,
  comparison: require("../../assets/onboarding/problem-solution.png") as ImageSourcePropType,
  intro: require("../../assets/onboarding/product-intro.png") as ImageSourcePropType,
};

const place = (top: number, left: number, width?: number, height?: number): ViewStyle => ({ position: "absolute", top, left, width, height });
const textBase: TextStyle = { color: ink, fontFamily: regular, includeFontPadding: false };
const title: TextStyle = { ...textBase, fontFamily: bold, fontSize: 38, lineHeight: 41, letterSpacing: -1.8 };
const subtitle: TextStyle = { ...textBase, fontSize: 20, lineHeight: 26, letterSpacing: -0.4 };

type IconName = "muscle" | "strong" | "flame" | "fitness" | "clipboard" | "friend" | "other" | "notes" | "image" | "table" | "reel" | "calendar" | "person" | "chart";
const iconPaths: Record<IconName, string[]> = {
  muscle: ["M8 29c-3-3-3-8-1-11l4-2 1-5c-2-1-2-5 1-6 2-1 5-1 7 0 2 2 1 5-1 6l1 5 4 2c2 3 2 8-1 11H8Z", "M12 19v9m8-9v9"],
  strong: ["M4 15h5m14 0h5M9 11v8m14-8v8M13 9c3-3 8-2 10 2m-10 8c3 3 8 2 10-2", "M23 21v6m-3-3h6"],
  flame: ["M18 29c-7 0-11-5-10-11 0-4 3-6 4-10 2 2 2 4 2 6 5-4 4-8 5-10 7 7 10 14 6 20-2 3-4 5-7 5Z"],
  fitness: ["m11 18 4-4 5 1 3 4 6 5-2 3-7-4-5 1-6 4-4-2 5-5Z"],
  clipboard: ["M14 7c0-4 7-4 7 0v3h-7V7Zm-1 13 4 4 7-8"],
  friend: ["M5 27v-3c0-5 4-8 10-8 3 0 6 1 8 3m2 3v9m-5-4h10"],
  other: ["M17 11v12m-6-6h12"],
  notes: ["M12 11h11m-11 6h9m-9 6h6"],
  image: ["m8 26 7-8 5 5 4-4 4 7"],
  table: ["M5 12h25M5 19h25M13 5v25m8-25v25"],
  reel: ["M7 12h21m-15-7 4 7m4-7 4 7m-8 5 7 4-7 4v-8Z"],
  calendar: ["M5 13h25M11 4v6m13-6v6M11 19h2m5 0h2m5 0h2m-16 6h2m5 0h2"],
  person: ["M7 29v-3c0-6 4-9 10-9s10 3 10 9v3H7Z"],
  chart: ["M5 29V18h6v11m5 0V14h6v15m5 0V8h5v21M5 29h27M7 12l8-6 7 3 8-7m-6 0h6v6"],
};

function Icon({ name, size = 38 }: { name: IconName; size?: number }) {
  if (name === "muscle") return <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="#090a09" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15.5 14.2c-1.7-1.1-2.7-2.8-2.7-4.8 0-3.4 2.9-6.1 6.6-6.1 2.3 0 4.1.8 5.2 2.4-1.2 1.1-2.4 2.5-4.4 2.6.5 1.6-.2 3.3-1.4 4.1" />
    <Path d="M15.4 15.1c-2.3-.6-4.4.2-5.5 2.2-2.1.4-3.9 2.3-4.4 4.8l-1 9.1c-.2 2.2 1.4 4.1 3.6 4.1h23.8c2.2 0 3.8-1.9 3.6-4.1l-1-9.1c-.5-2.5-2.3-4.4-4.4-4.8-1.1-2-3.2-2.8-5.5-2.2" />
    <Path d="M11.2 25.1v9.8m17.6-9.8v9.8" />
  </Svg>;
  if (name === "strong") return <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="#090a09" strokeWidth={3.1} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 20h4m8 0h4M7 14v12m4-15v18m4-11v4M20 14c0-5 3.3-8 8-8 4.3 0 7 3 7 7m-11 1c0-2.1 1.7-3.8 4-3.8 2.2 0 3.8 1.6 3.8 3.8" />
    <Circle cx={28.5} cy={28.5} r={8.2} fill="#090a09" stroke="#090a09" />
    <Path d="M28.5 24.6v7.8m-3.9-3.9h7.8" stroke="white" strokeWidth={2.5} />
  </Svg>;
  if (name === "flame") return <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="#090a09" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M20.8 3.5c3.8 4.8 4.6 8 3.1 11.8 2.9-1.4 4.7-3.8 5.1-6.4 5.6 5.4 8.2 11.1 6.9 17.2-1.3 6.9-7.4 11.7-14.1 11.7-8.2 0-14.8-5.6-14.8-13.7 0-5 2.8-8.9 6.5-12 .4 2.5.2 4.2-1.1 6.1 5-2.3 7.7-7.9 8.5-12.7Z" />
  </Svg>;
  if (name === "fitness") return <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="#090a09" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={20} cy={8.3} r={5.2} />
    <Path d="M13 20.4c1.5-3.6 4.1-5.5 7-5.5s5.5 1.9 7 5.5l3.7 6.8-5.6 1.5-5.1-5-5.1 5-5.6-1.5 3.7-6.8Z" />
    <Path d="M15 27.2 7 30.4c-2.6 1-2.6 4.8.2 5.4h25.6c2.8-.6 2.8-4.4.2-5.4l-8-3.2" />
  </Svg>;
  if (name === "clipboard") return <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="#090a09" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={8} y={7} width={24} height={30} rx={3.5} />
    <Path d="M15 7.3V6c0-2 1.7-3.6 3.7-3.6h2.6C23.3 2.4 25 4 25 6v3.3H15V7.3Z" />
    <Path d="m14.2 23 4.8 4.7 8-9" />
  </Svg>;
  if (name === "friend") return <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="#090a09" strokeWidth={3.1} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={17.5} cy={10.2} r={5.1} />
    <Path d="M5.4 30.7v-2.1c0-6.2 4.8-10 12.1-10 3.8 0 6.9 1 8.9 3.1M5.4 30.7h19.4" />
    <Path d="M30.5 23v12m-6-6h12" strokeWidth={3.6} />
  </Svg>;
  if (name === "other") return <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="#090a09" strokeWidth={3.1} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={20} cy={20} r={15.2} /><Path d="M20 12.2v15.6m-7.8-7.8h15.6" strokeWidth={3.8} />
  </Svg>;
  return <Svg width={size} height={size} viewBox="0 0 34 34" fill="none" stroke="#0a0b0a" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
    {name === "image" && <Circle cx={22} cy={12} r={2} />}
    {name === "person" && <Circle cx={17} cy={10} r={5} />}
    {name === "notes" && <Rect x={7} y={4} width={21} height={27} rx={2} />}
    {name === "image" && <Rect x={5} y={5} width={25} height={25} rx={2} />}
    {name === "table" && <Rect x={5} y={5} width={25} height={25} rx={2} />}
    {name === "reel" && <Rect x={7} y={5} width={21} height={25} rx={3} />}
    {name === "calendar" && <Rect x={5} y={7} width={25} height={23} rx={2} />}
    {iconPaths[name].map((d, i) => <Path key={i} d={d} />)}
  </Svg>;
}

function SocialIcon({ label }: { label: string }) {
  if (label === "Instagram") return <Svg width={34} height={34} viewBox="0 0 34 34">
    <Defs><LinearGradient id="instagram" x1="0%" y1="100%" x2="100%" y2="0%"><Stop offset="0%" stopColor="#ffcf4a" /><Stop offset="28%" stopColor="#fc6535" /><Stop offset="55%" stopColor="#dd2a7b" /><Stop offset="78%" stopColor="#8134af" /><Stop offset="100%" stopColor="#515bd4" /></LinearGradient></Defs>
    <Rect width={34} height={34} rx={7} fill="url(#instagram)" />
    <Rect x={6.5} y={6.5} width={21} height={21} rx={6.4} fill="none" stroke="white" strokeWidth={2.5} />
    <Circle cx={17} cy={17} r={5.1} fill="none" stroke="white" strokeWidth={2.5} />
    <Circle cx={24} cy={10} r={1.5} fill="white" />
  </Svg>;
  if (label === "TikTok") return <Svg width={34} height={34} viewBox="0 0 34 34" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Rect width={34} height={34} rx={7} fill="#101010" />
    <Path d="M19.1 5.6v15.8a5.5 5.5 0 1 1-5.5-5.5m5.5-10.3c.1 5.5 3.1 8.3 8.1 8.5" transform="translate(-1.2 1.2)" stroke="#25f4ee" strokeWidth={3.8} />
    <Path d="M19.1 5.6v15.8a5.5 5.5 0 1 1-5.5-5.5m5.5-10.3c.1 5.5 3.1 8.3 8.1 8.5" transform="translate(1 -1)" stroke="#fe2c55" strokeWidth={3.8} />
    <Path d="M19.1 5.6v15.8a5.5 5.5 0 1 1-5.5-5.5m5.5-10.3c.1 5.5 3.1 8.3 8.1 8.5" stroke="white" strokeWidth={3.4} />
  </Svg>;
  return <Svg width={34} height={27} viewBox="0 0 34 27">
    <Rect width={34} height={27} rx={6.5} fill="#e00000" />
    <Path d="m14 7.3 10 6.2-10 6.2V7.3Z" fill="white" />
  </Svg>;
}

function Header({ progress, back }: { progress?: number; back: () => void }) {
  return <View style={{ ...place(65, 21, 332, 32), flexDirection: "row", alignItems: "center", gap: 22 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Previous screen" onPress={back} style={{ width: 30, height: 30, justifyContent: "center" }}>
      <Text style={{ ...textBase, fontSize: 30, lineHeight: 30 }}>←</Text>
    </Pressable>
    {progress && <><View style={{ flex: 1, height: 7, borderRadius: 9, overflow: "hidden", backgroundColor: "#dedbd6" }}><View style={{ width: `${progress * 12.5}%`, height: 7, borderWidth: 1, borderColor: "#282623", borderRadius: 9, backgroundColor: "#f4c84d" }} /></View><Text style={{ ...textBase, minWidth: 39, fontSize: 18, textAlign: "right" }}>{progress}/8</Text></>}
  </View>;
}

function Primary({ label = "Continue", disabled = false, onPress, bottom = 46 }: { label?: string; disabled?: boolean; onPress: () => void; bottom?: number }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{ position: "absolute", left: 20, bottom, width: 334, height: 68, borderWidth: 3, borderColor: "#060606", borderRadius: 17, overflow: "hidden", backgroundColor: "#ffd362", shadowColor: "#171717", shadowOffset: { width: 1, height: 5 }, shadowOpacity: 1, shadowRadius: 0, elevation: 5, opacity: disabled ? 0.48 : 1, justifyContent: "center", alignItems: "center" }}>
    <Svg style={{ position: "absolute" }} width="100%" height="100%"><Defs><LinearGradient id="button" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ffd362" /><Stop offset="0.55" stopColor="#ffda70" /><Stop offset="1" stopColor="#ffd25a" /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#button)" /></Svg>
    <Text style={{ ...textBase, fontFamily: bold, color: "#060606", fontSize: 22, letterSpacing: -0.6 }}>{label}</Text>
  </Pressable>;
}

type OptionKey = "goals" | "heard" | "days" | "sources" | "age" | "organize";
function OptionRows({ keyName, entries, answers, choose, compact = false, simple = false, gap = 11 }: { keyName: OptionKey; entries: [string, IconName | "instagram" | "tiktok" | "youtube" | ""][]; answers: Answers; choose: (key: OptionKey, value: string) => void; compact?: boolean; simple?: boolean; gap?: number }) {
  return <View style={{ gap }}>{entries.map(([label, icon]) => {
    const current = answers[keyName];
    const selected = Array.isArray(current) ? current.includes(label) : current === label;
    const height = compact ? 51 : simple ? 59 : 65;
    return <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => choose(keyName, label)} style={{ height, borderWidth: 1.5, borderColor: "#2c2c2b", borderRadius: 12, backgroundColor: selected ? "#b9e4d7" : "#f9f6f0", flexDirection: "row", alignItems: "center", paddingLeft: 17, paddingRight: 15 }}>
      {!!icon && <View style={{ width: compact ? 36 : 43, height: compact ? 36 : 43, marginRight: compact ? 11 : 16, justifyContent: "center", alignItems: "center" }}>
        {icon === "instagram" || icon === "tiktok" || icon === "youtube" ? <SocialIcon label={label} /> : <Icon name={icon} size={compact ? 30 : 38} />}
      </View>}
      <Text style={{ ...textBase, flex: 1, color: "#111", fontSize: 20, lineHeight: 22 }}>{label}</Text>
      <View style={{ width: compact ? 22 : 26, height: compact ? 22 : 26, borderWidth: 2, borderColor: selected ? "#004d39" : "#555", borderRadius: 20, backgroundColor: selected ? "#004d39" : "transparent", alignItems: "center", justifyContent: "center" }}>
        {selected && <Text style={{ color: "white", fontFamily: bold, fontSize: compact ? 14 : 17, includeFontPadding: false }}>✓</Text>}
      </View>
    </Pressable>;
  })}</View>;
}

function Crop({ source, x, y, width, height, style }: { source: ImageSourcePropType; x: number; y: number; width: number; height: number; style?: ViewStyle }) {
  return <View style={[{ width, height, overflow: "hidden" }, style]}><Image source={source} resizeMode="stretch" style={{ position: "absolute", left: x, top: y, width: 470, height: 836 }} /></View>;
}

function Gear() {
  const [spin] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const cycle = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1400, useNativeDriver: true, isInteraction: false }));
    cycle.start();
    return () => cycle.stop();
  }, [spin]);
  return <Animated.View style={{ width: 95, height: 95, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }}>
    <Svg width={95} height={95} viewBox="0 0 100 100" fill="none" stroke="#111" strokeWidth={3} strokeLinejoin="round"><Path d="M44 6h12l3 12 8 4 10-7 9 9-7 10 4 8 12 3v12l-12 3-4 8 7 10-9 9-10-7-8 4-3 12H44l-3-12-8-4-10 7-9-9 7-10-4-8-12-3V44l12-3 4-8-7-10 9-9 10 7 8-4Z" /><Circle cx={50} cy={50} r={17} /></Svg>
  </Animated.View>;
}

function LoadingScreen() {
  const [fill] = useState(() => new Animated.Value(12));
  useEffect(() => {
    const animation = Animated.timing(fill, { toValue: 78, duration: 1700, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [fill]);
  return <View style={{ ...place(205, 25, 324), alignItems: "center" }}>
    <Text style={[title, { fontSize: 33, lineHeight: 36, textAlign: "center" }]}>Setting up{"\n"}your profile...</Text>
    <Text style={[subtitle, { fontSize: 18, lineHeight: 23, marginTop: 30, textAlign: "center" }]}>Creating your personalized{"\n"}experience.</Text>
    <View style={{ marginTop: 31, marginBottom: 22 }}><Gear /></View>
    <View accessibilityRole="progressbar" accessibilityLabel="Setting up your profile" style={{ alignSelf: "stretch", height: 26, marginTop: 19, borderWidth: 1.5, borderColor: "#171717", borderRadius: 20, backgroundColor: "#faf8f4", overflow: "hidden" }}>
      <Animated.View style={{ height: 24, width: fill.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }), borderRightWidth: 1.5, borderColor: "#171717", borderRadius: 20, backgroundColor: "#f4c84d" }} />
    </View>
    <Text style={[textBase, { fontSize: 16, marginTop: 15 }]}>This will just take a moment.</Text>
  </View>;
}

export default function OnboardingFlow() {
  const { width, height } = useWindowDimensions();
  const { loaded, step, answers, goTo, choose, setNotifications, cycleReminder } = useOnboarding();
  const [fontsLoaded] = useFonts({ [regular]: require("../../assets/onboarding/arial.ttf"), [bold]: require("../../assets/onboarding/arial-bold.ttf") });
  const scale = Math.min(width / 374, height / 773);
  useEffect(() => {
    if (step !== 11) return;
    const timer = setTimeout(() => goTo(12), 1900);
    return () => clearTimeout(timer);
  }, [step, goTo]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step > 1) { goTo(step - 1); return true; }
      return true;
    });
    return () => subscription.remove();
  }, [step, goTo]);
  if (!loaded || !fontsLoaded) return <View style={{ flex: 1, backgroundColor: cream }} />;
  if (step === 15) return <RevenueCatOnboardingPaywall />;

  const canContinue = step === 2 ? answers.goals.length > 0 : step === 4 ? !!answers.heard : step === 5 ? !!answers.days : step === 6 ? answers.sources.length > 0 : step === 7 ? !!answers.age : step === 8 ? !!answers.organize : step === 12 ? answers.notificationChoiceMade : true;
  const next = () => {
    if (!canContinue) return;
    goTo(step + 1);
  };
  const toggleNotifications = async () => {
    if (answers.notifications) { setNotifications(false); return; }
    try {
      if (await requestNotificationOptIn()) setNotifications(true);
      else { setNotifications(false); Alert.alert("Notifications are off", "You can enable them later in Settings or your device settings."); }
    } catch {
      setNotifications(false);
      Alert.alert("Notifications unavailable", "You can continue onboarding without reminders.");
    }
  };
  const heading = (copy: string, fontSize = 38, lineHeight = 41) => <Text style={[title, { fontSize, lineHeight }]}>{copy}</Text>;
  const subheading = (copy: string, marginTop = 12, fontSize = 20, lineHeight = 26) => <Text style={[subtitle, { marginTop, fontSize, lineHeight }]}>{copy}</Text>;
  const copy = (top = 121) => ({ ...place(top, 22, 330) });
  const optionSet = (keyName: OptionKey, entries: [string, IconName | "instagram" | "tiktok" | "youtube" | ""][], marginTop: number, compact = false, simple = false, gap = 11) => <View style={{ marginTop }}><OptionRows keyName={keyName} entries={entries} answers={answers} choose={choose} compact={compact} simple={simple} gap={gap} /></View>;
  const back = () => goTo(step - 1);

  return <View style={{ flex: 1, backgroundColor: cream, justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
    <View style={{ width: 374, height: 773, transform: [{ scale }], overflow: "hidden", backgroundColor: "#f7f3ed" }}>
      <Svg style={{ position: "absolute" }} width={374} height={773}><Defs><RadialGradient id="bg" cx="54%" cy="39%" rx="70%" ry="65%"><Stop offset="0" stopColor="#fbf8f2" /><Stop offset="0.52" stopColor="#f7f3ed" /><Stop offset="1" stopColor={cream} /></RadialGradient></Defs><Rect width={374} height={773} fill="url(#bg)" /></Svg>

      {step === 1 && <>
        <Pressable accessibilityRole="button" onPress={() => goTo(2)} style={{ position: "absolute", top: 52, right: 18, padding: 4 }}><Text style={{ ...textBase, fontSize: 18 }}>Skip</Text></Pressable>
        <Image source={art.welcome} resizeMode="contain" style={{ position: "absolute", top: 65, left: -24, width: 395, height: 395 }} />
        <View style={place(446, 27, 337)}><Text style={[title, { fontSize: 39, lineHeight: 44, letterSpacing: -2.1 }]}>Turn gym reels{"\n"}into real workouts.</Text><Text style={[subtitle, { marginTop: 10, fontSize: 21, lineHeight: 27, letterSpacing: -0.55 }]}>Save, organize and train from{"\n"}your favorite fitness content.</Text></View>
        <View style={{ position: "absolute", bottom: 137, alignSelf: "center", flexDirection: "row", gap: 14 }}>{[0, 1, 2, 3].map(i => <View key={i} style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: i === 0 ? "#050505" : "#d5d5d5" }} />)}</View>
        <Primary label="Get started" onPress={() => goTo(2)} bottom={47} />
      </>}

      {step === 2 && <><Header progress={1} back={back} /><View style={copy()}>{heading("What do you want\nto get better at?")}{subheading("Choose all that apply.")}{optionSet("goals", [["Build muscle", "muscle"], ["Get stronger", "strong"], ["Lose fat", "flame"], ["Improve fitness", "fitness"], ["Stay consistent", "clipboard"]], 18)}</View><Primary disabled={!canContinue} onPress={next} /></>}

      {step === 3 && <><Header progress={2} back={back} /><Image source={art.encouragement} resizeMode="contain" style={{ position: "absolute", top: 110, left: 2, width: 365, height: 365 }} /><View style={copy(480)}>{heading("That’s great!", 43, 46)}{subheading(answers.goals[0] === "Build muscle" ? "Building muscle is an amazing goal. We’ll help you save the best workouts and stay consistent." : `${answers.goals[0] || "Build muscle"} is an amazing goal. We’ll help you save the best workouts and stay consistent.`, 12, 20, 26)}</View><Primary onPress={next} /></>}

      {step === 4 && <><Header progress={3} back={back} /><View style={copy()}>{heading("Where did you hear\nabout Helix?")}{optionSet("heard", [["Instagram", "instagram"], ["TikTok", "tiktok"], ["YouTube", "youtube"], ["Friend / Trainer", "friend"], ["Other", "other"]], 29)}</View><Primary disabled={!canContinue} onPress={next} /></>}

      {step === 5 && <><Header progress={4} back={back} /><View style={copy()}>{heading("How many days\nper week do you\nwork out?")}{optionSet("days", [["1 – 2 days", ""], ["3 – 4 days", ""], ["5 – 6 days", ""], ["Every day", ""]], 27, false, true, 12)}</View><Primary disabled={!canContinue} onPress={next} /></>}

      {step === 6 && <><Header progress={5} back={back} /><View style={copy()}>{heading("Where do you usually\nfind workouts?", 32, 35)}{subheading("Choose all that apply.", 3, 18, 23)}{optionSet("sources", [["Instagram", "instagram"], ["TikTok", "tiktok"], ["YouTube", "youtube"], ["Trainer / Coach", "friend"], ["Friends", "friend"], ["Other", "other"]], 16, true, false, 7)}</View><Primary disabled={!canContinue} onPress={next} /></>}

      {step === 7 && <><Header progress={6} back={back} /><View style={copy()}>{heading("What’s your age\nrange?")}{optionSet("age", [["Under 18", ""], ["18 – 24", ""], ["25 – 34", ""], ["35 – 44", ""], ["45+", ""]], 27, false, true)}</View><Primary disabled={!canContinue} onPress={next} /></>}

      {step === 8 && <><Header progress={7} back={back} /><View style={copy()}>{heading("How do you currently\norganize your\nworkouts?", 34, 37)}{optionSet("organize", [["I don’t (just watch reels)", "reel"], ["Notes app", "notes"], ["Screenshots", "image"], ["Spreadsheets", "table"], ["Other", "other"]], 20, false, false, 8)}</View><Primary disabled={!canContinue} onPress={next} /></>}

      {step === 9 && <><Header progress={8} back={back} /><View style={copy(141)}>{heading("No more screenshots\nand lost workouts.", 32, 35)}<View style={{ height: 390, marginTop: 26, flexDirection: "row", gap: 6 }}>
        {[false, true].map(after => <View key={String(after)} style={{ flex: 1, borderRadius: 14, paddingTop: 14, paddingHorizontal: 10, backgroundColor: after ? "#dcefe2" : "#f7eae0" }}><Text style={{ ...textBase, alignSelf: "flex-start", borderWidth: 1.5, borderColor: "#151515", borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: after ? "#a7ddbd" : "#f49b83", fontFamily: bold, fontSize: 15 }}>{after ? "With Helix" : "Before"}</Text><Crop source={art.comparison} x={after ? -259 : -70} y={-335} width={145} height={190} style={{ marginTop: 29 }} /><View style={{ marginTop: 20 }}>{(after ? ["Organized", "Easy to follow", "Train anytime"] : ["Hard to find", "Disorganized", "Forgets exercises"]).map(item => <Text key={item} style={{ ...textBase, fontSize: 15, lineHeight: 22 }}>{item}</Text>)}</View></View>)}
        <Text style={{ ...textBase, position: "absolute", top: 235, left: 147, fontFamily: bold, fontSize: 36 }}>➜</Text>
      </View></View><Primary onPress={next} /></>}

      {step === 10 && <><Header back={back} /><View style={copy()}>{heading("Organize your\nworkouts with Helix.", 33, 36)}{subheading("Save any gym reel, get a clean\nworkout plan, and train in the app.", 6, 19, 24)}</View><Crop source={art.intro} x={-70} y={-307} width={335} height={220} style={place(275, 22, 335, 220)} /><View style={{ ...place(513, 16, 342), flexDirection: "row", gap: 5 }}>{[["clipboard", "Paste a reel\nlink"], ["notes", "Get a workout\nplan"], ["chart", "Train & track\nprogress"]].map(([icon, label]) => <View key={icon} style={{ flex: 1, alignItems: "center" }}><Icon name={icon as IconName} size={37} /><Text style={{ ...textBase, marginTop: 4, fontSize: 14, lineHeight: 17, textAlign: "center" }}>{label}</Text></View>)}</View><Primary onPress={next} /></>}

      {step === 11 && <LoadingScreen />}

      {step === 12 && <><Header back={back} /><View style={copy(140)}>{heading("Stay on track\nwith reminders.", 34, 37)}{subheading("Get a setup reminder now. Workout\nreminders can start after setup.")}</View><Svg style={place(309, 162, 50, 50)} width={50} height={50} viewBox="0 0 48 48" fill="none" stroke={ink} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round"><Path d="M11 34h26l-4-5V19c0-5-3-8-9-8s-9 3-9 8v10l-4 5Z" /><Path d="M21 39c1 3 5 3 6 0M24 7v4" /></Svg><View style={{ ...place(393, 22, 330), borderWidth: 1.5, borderColor: "#555", borderRadius: 11, overflow: "hidden" }}><Pressable onPress={() => { void toggleNotifications(); }} style={{ height: 57, paddingHorizontal: 13, backgroundColor: "#f8f5ee", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ ...textBase, fontSize: 17 }}>Enable notifications</Text><View style={{ width: 51, height: 28, padding: 3, borderRadius: 20, backgroundColor: answers.notifications ? "#279877" : "#9b9b9b", alignItems: answers.notifications ? "flex-end" : "flex-start" }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "white" }} /></View></Pressable><Pressable onPress={cycleReminder} style={{ height: 57, paddingHorizontal: 13, borderTopWidth: 1, borderColor: "#bcb9b2", backgroundColor: "#f8f5ee", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ ...textBase, fontSize: 17 }}>Reminder time</Text><Text style={{ ...textBase, fontSize: 17, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: "#edeae4" }}>{answers.reminder}⌄</Text></Pressable></View><Text style={{ ...textBase, ...place(517, 24, 326), fontSize: 13, lineHeight: 17, textAlign: "center" }}>If you leave setup before finishing, we’ll send one reminder. Turn it off anytime in Settings.</Text><Primary disabled={!canContinue} onPress={next} bottom={158} /><Pressable onPress={() => goTo(13)} style={{ position: "absolute", bottom: 112, width: 374, alignItems: "center", padding: 4 }}><Text style={{ ...textBase, fontSize: 16 }}>Skip</Text></Pressable></>}

      {step === 13 && <><Header back={back} /><View style={copy()}>{heading("Here’s your\nfitness profile.", 33, 36)}{subheading("We’ll personalize your experience\nbased on your answers.", 12, 18, 23)}<View style={{ marginTop: 25, borderWidth: 1.5, borderColor: "#777", borderRadius: 10, overflow: "hidden" }}>{[["muscle", "Goal", answers.goals[0] || "—"], ["calendar", "Workout days", `${answers.days} per week`], ["reel", "Main source", answers.sources[0] || "—"], ["person", "Age range", answers.age]].map(([icon, label, value], i) => <View key={label} style={{ height: 58, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", borderBottomWidth: i === 3 ? 0 : 1, borderColor: "#c9c5bf" }}><Icon name={icon as IconName} size={24} /><Text style={{ ...textBase, width: 102, marginLeft: 10, fontSize: 14 }}>{label}</Text><Text numberOfLines={1} style={{ ...textBase, flex: 1, fontSize: 14, textAlign: "right" }}>{value}</Text></View>)}</View></View><Primary onPress={next} /></>}

      {step === 14 && <><Header back={back} /><View style={{ ...place(220, 25, 324), alignItems: "center" }}><View style={{ width: 125, height: 125, borderWidth: 3, borderColor: "#111", borderRadius: 63, backgroundColor: "#b9e4d7", justifyContent: "center", alignItems: "center", marginBottom: 29 }}><Text style={{ ...textBase, fontSize: 80, lineHeight: 90 }}>✓</Text></View><Text style={[title, { fontSize: 40, lineHeight: 43, textAlign: "center" }]}>You’re all set!</Text><Text style={[subtitle, { marginTop: 12, fontSize: 20, textAlign: "center" }]}>Your personalized experience{"\n"}is ready. Let’s turn some reels{"\n"}into real workouts.</Text></View><Primary onPress={next} /></>}


    </View>
  </View>;
}
