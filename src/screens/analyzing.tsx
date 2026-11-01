import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { Platform, Text, View } from "react-native";
import { Button, Header, Ring, Screen } from "@/components/ui";
import { useApp } from "@/state/app";
import { useOnboarding } from "@/onboarding/state";
import { clearPendingInstagramShare, getPendingInstagramShare, instagramUrlFromPayloads, savePendingInstagramShare } from "@/lib/incoming-share";
import { Icon } from "@/components/icons";
import { colors, textStyles } from "@/theme";
import { ensureImportProcessingConsent } from "@/lib/import-consent";

const steps = [["Reading the link", "Checking the public reel"], ["Finding workout details", "Analyzing the workout"], ["Building the routine", "Preparing an editable draft"]];
export default function AnalyzingScreen() {
  const router = useRouter();
  const { incoming } = useLocalSearchParams<{ incoming?: string }>();
  const { loaded, completed } = useOnboarding();
  const { data, pollImport, startImport, setSourceUrl } = useApp();
  const [failed, setFailed] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [preparing, setPreparing] = useState(!!incoming);
  const handledEvent = useRef<string | null>(null);
  const shareStarting = useRef(!!incoming);
  const checking = useRef(false);
  const stage = data.importStage ?? "CREATED";
  const phase = ["CREATED", "DOWNLOADING", "DOWNLOADED", "CAPTION_CHECK"].includes(stage) ? 0 : ["AUDIO_EXTRACT", "TRANSCRIBING", "TEXT_ANALYSIS", "FRAME_ANALYSIS"].includes(stage) ? 1 : 2;
  useEffect(() => {
    if (!incoming || !loaded || handledEvent.current === incoming) return;
    handledEvent.current = incoming;
    shareStarting.current = true;
    setPreparing(true);
    setSubmissionError("");
    setFailed(false);
    let active = true;
    const receive = async () => {
      try {
        const payloads = Platform.OS === "ios" && incoming !== "pending" ? Sharing.getSharedPayloads() : [];
        const sharedUrl = payloads.length ? instagramUrlFromPayloads(payloads) : await getPendingInstagramShare();
        if (!sharedUrl) {
          if (Platform.OS === "ios" && payloads.length) Sharing.clearSharedPayloads();
          throw new Error("No Instagram link was received. Share a public reel link and try again.");
        }
        await savePendingInstagramShare(sharedUrl);
        if (Platform.OS === "ios" && payloads.length) Sharing.clearSharedPayloads();
        if (!completed) { if (active) router.replace("/onboarding"); return; }
        if (!(await ensureImportProcessingConsent())) {
          setSourceUrl(sharedUrl);
          await clearPendingInstagramShare();
          if (active) router.replace("/import");
          return;
        }
        const error = await startImport(sharedUrl);
        await clearPendingInstagramShare();
        if (!active) return;
        if (error) { setSubmissionError(error); setFailed(true); }
        shareStarting.current = false;
        setPreparing(false);
      } catch (error) {
        if (!active) return;
        setSubmissionError(error instanceof Error ? error.message : "Could not receive the shared link.");
        setFailed(true);
        shareStarting.current = false;
        setPreparing(false);
      }
    };
    void receive();
    return () => { active = false; };
  }, [incoming, loaded, completed, router, startImport, setSourceUrl]);
  useEffect(() => {
    if (shareStarting.current || preparing || !data.importId) return;
    let alive = true;
    const check = async () => { if (checking.current || failed) return; checking.current = true; try { const status = await pollImport(); if (!alive) return; if (status === "review") router.replace("/review"); else if (status === "failed") setFailed(true); } finally { checking.current = false; } };
    void check(); const timer = setInterval(() => { void check(); }, 2500);
    return () => { alive = false; clearInterval(timer); };
  }, [pollImport, router, failed, preparing, data.importId]);
  return <Screen><Header title="" back="/import" board /><Text style={[textStyles.h1, { fontSize: 27, textAlign: "center", marginTop: 13, marginBottom: 4 }]}>Analyzing workout</Text><Text style={[textStyles.muted, { fontSize: 13, textAlign: "center" }]}>Preparing your routine from the video or slides.</Text>
    <View style={{ marginVertical: 25 }}><Ring progress={[18, 50, 85][phase]}><Icon name="weight" size={32} /><Text style={{ color: colors.ink, fontSize: 24, fontWeight: "900", lineHeight: 41 }}>{failed ? "Stopped" : "Working"}</Text><Text style={{ color: colors.muted, fontSize: 11 }}>{stage.replaceAll("_", " ").toLowerCase()}</Text></Ring></View>
    <View style={{ gap: 14, marginHorizontal: 3 }}>{steps.map((item, index) => <View key={item[0]} style={{ flexDirection: "row", gap: 11, alignItems: "center" }}><View style={{ width: 25, height: 25, borderRadius: 13, borderWidth: 2, borderColor: colors.ink, backgroundColor: index <= phase ? colors.yellow : colors.surface, justifyContent: "center", alignItems: "center" }}><Text style={{ fontSize: 12, fontWeight: "800" }}>{index + 1}</Text></View><View><Text style={{ color: colors.ink, fontSize: 14, fontWeight: "700" }}>{item[0]}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>{item[1]}</Text></View></View>)}</View>
    {submissionError || (!preparing && data.error) ? <Text style={{ color: colors.error, marginTop: 20 }}>{submissionError || data.error}</Text> : null}
    {failed ? <View style={{ marginTop: 12 }}><Button title={submissionError || !data.importId ? "Edit link" : "Retry status check"} onPress={() => submissionError || !data.importId ? router.replace("/import") : setFailed(false)} /></View> : null}
  </Screen>;
}
