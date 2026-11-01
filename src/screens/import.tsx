import { useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { Pressable, Text, TextInput, View } from "react-native";
import { useApp } from "@/state/app";
import { Icon } from "@/components/icons";
import { Button, Header, Screen } from "@/components/ui";
import { colors, shadow, textStyles } from "@/theme";
import { ensureImportProcessingConsent } from "@/lib/import-consent";

const platforms = [{ name: "Instagram", icon: "camera" }, { name: "TikTok", icon: "music" }, { name: "Facebook", icon: "play" }] as const;
const benefits = [{ text: "Find exercises in the reel", icon: "dumbbell" }, { text: "Extract sets and rep ranges", icon: "file" }, { text: "Build an editable routine", icon: "edit" }, { text: "Save it and start training", icon: "bookmark" }] as const;
export default function ImportScreen() {
  const router = useRouter();
  const { data, setSourceUrl, startImport, importSubmitting } = useApp();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const alive = useRef(true);
  const pending = useRef(false);
  const clipboardRevision = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const busy = submitting || importSubmitting;
  const input = useRef<TextInput>(null);
  const paste = async () => {
    if (busy || pending.current) return;
    const revision = ++clipboardRevision.current;
    try {
      const value = await Clipboard.getStringAsync();
      if (!alive.current || pending.current || revision !== clipboardRevision.current) return;
      if (value) { setSourceUrl(value); setError(""); } else input.current?.focus();
    } catch { if (alive.current && !pending.current && revision === clipboardRevision.current) { input.current?.focus(); setError("Clipboard unavailable. Paste into the field manually."); } }
  };
  const analyze = async () => {
    if (busy || pending.current) return;
    pending.current = true; clipboardRevision.current++; setSubmitting(true); setError("");
    try {
      if (!(await ensureImportProcessingConsent())) {
        if (alive.current) setError("Allow workout analysis to import a workout. You can change this in Settings.");
        return;
      }
      const result = await startImport();
      if (!alive.current) return;
      if (result) setError(result); else router.push("/analyzing");
    } catch {
      if (alive.current) setError("Could not save your analysis choice. Please try again.");
    } finally { pending.current = false; if (alive.current) setSubmitting(false); }
  };
  return <Screen bottomNav>
    <Header title="Import workout" board />
    <View style={{ width: 100, height: 100, borderWidth: 2, borderColor: colors.ink, borderRadius: 50, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 2, marginBottom: 19, ...shadow, shadowColor: colors.rust, shadowOffset: { width: 4, height: 5 } }}><Icon name="link" size={32} /></View>
    <Text style={[textStyles.h1, { textAlign: "center", marginBottom: 8 }]}>Import workout</Text><Text style={[textStyles.muted, { textAlign: "center", alignSelf: "center", maxWidth: 300, marginBottom: 24 }]}>Turn a public workout video or TikTok slideshow into an editable routine.</Text>
    <Text style={[textStyles.label, { marginBottom: 7 }]}>Public workout link</Text>
    <View style={{ height: 60, borderWidth: 2, borderColor: colors.ink, borderRadius: 11, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 11 }}><Icon name="link" size={25} /><TextInput ref={input} editable={!busy} value={data.sourceUrl} onChangeText={value => { clipboardRevision.current++; setSourceUrl(value); setError(""); }} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="Paste Instagram, TikTok or Facebook link" placeholderTextColor={colors.muted} style={{ flex: 1, minWidth: 0, color: colors.ink, fontSize: 12 }} /><Pressable disabled={busy} onPress={paste} style={{ paddingVertical: 10, paddingLeft: 11, borderLeftWidth: 2, borderColor: colors.ink }}><Text style={{ color: colors.ink, fontSize: 12, fontWeight: "900" }}>Paste</Text></Pressable></View>
    {error ? <Text style={{ color: colors.error, marginTop: 9, fontWeight: "700" }}>{error}</Text> : null}
    <View style={{ flexDirection: "row", gap: 8, marginTop: 15, marginBottom: 24 }}>{platforms.map(item => <View key={item.name} style={{ flex: 1, alignItems: "center", backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, borderRadius: 12, paddingVertical: 11, ...shadow, shadowOffset: { width: 2, height: 3 } }}><Icon name={item.icon} size={25} /><Text style={{ color: colors.ink, fontSize: 11, fontWeight: "800", marginTop: 5 }}>{item.name}</Text></View>)}</View>
    <Button title={busy ? "Checking link…" : data.importId ? "Resume import  ›" : "Analyze workout  ›"} onPress={() => data.importId ? router.push("/analyzing") : void analyze()} disabled={busy} />
    <Text style={{ color: colors.muted, fontSize: 11, textAlign: "center", marginTop: 12 }}>Public videos up to 90 seconds or TikTok photo posts · 10 imports per day, 100 per month</Text>
    <View style={{ borderTopWidth: 2, borderColor: colors.ink, marginTop: 25 }}>{benefits.map(item => <View key={item.text} style={{ flexDirection: "row", alignItems: "center", gap: 11, borderBottomWidth: 2, borderColor: colors.ink, paddingVertical: 11 }}><View style={{ width: 37, height: 37, borderRadius: 19, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" }}><Icon name={item.icon} /></View><Text style={{ flex: 1, color: colors.ink, fontSize: 13, fontWeight: "800" }}>{item.text}</Text><Icon name="chevron" size={16} /></View>)}</View>
  </Screen>;
}
