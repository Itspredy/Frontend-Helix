import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { colors, type } from "@/theme";
import { useWorkoutApp } from "@/state/workout-app-state";
import { AppButton, Brand, catalogArt, EmptyCard, ErrorCard, Frame, Header, Icon, RoutineImage, TabBar } from "@/components/design";
import type { Routine } from "@/types/workout";

const categories = ["Abs", "Chest", "Shoulders", "Biceps"] as const;
function matchingCategory(routine: Routine, category: string) {
  return routine.exercises.some(exercise => (exercise.muscleGroup ?? "").toLowerCase().includes(category.toLowerCase()));
}
function RoutineTile({ routine }: { routine: Routine }) {
  return <Pressable onPress={() => router.push({ pathname: "/routine/[id]", params: { id: routine.id } })}
    accessibilityRole="button" accessibilityLabel={`Open ${routine.title}`}
    style={{ height: 153, backgroundColor: colors.panel, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: colors.line }}>
    <RoutineImage routine={routine} style={{ width: "100%", height: "100%" }} />
    <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: colors.imageScrim, padding: 10 }}>
      <Text style={type.card} numberOfLines={1}>{routine.title}</Text>
      <Text style={type.caption}>{routine.exercises.length} exercises · {routine.estimatedDurationMinutes ?? "—"} min</Text>
      {routine.source.platform ? <Text style={{ color: colors.lime, fontSize: 11 }}>{routine.source.platform}</Text> : null}
    </View>
  </Pressable>;
}
export function HomeScreen() {
  const { routines, libraryLoading, libraryError, refreshLibrary, activeImport, activeDraft, session } = useWorkoutApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => routines.filter(r => r.title.toLowerCase().includes(query.trim().toLowerCase())), [routines, query]);
  return <Frame footer={<TabBar active="home" />}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View style={{ flex: 1 }}><Brand small /></View>
      <Pressable accessibilityLabel="Search workouts" accessibilityRole="button" onPress={() => setSearchOpen(value => !value)}
        style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.panel, alignItems: "center", justifyContent: "center" }}>
        <Icon name="magnifyingglass" size={19} />
      </Pressable>
      <Pressable accessibilityLabel="Profile" accessibilityRole="button" onPress={() => router.push("/profile")}
        style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.panel, alignItems: "center", justifyContent: "center" }}>
        <Icon name="person.fill" size={19} />
      </Pressable>
    </View>
    {searchOpen ? <TextInput value={query} onChangeText={setQuery} placeholder="Search saved workouts" placeholderTextColor={colors.muted}
      style={{ backgroundColor: colors.panel, color: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.line, minHeight: 48, paddingHorizontal: 14 }} /> : null}
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Text style={type.section}>My Catalogs</Text>
      {activeDraft ? <Pressable onPress={() => router.push("/review-routine")}><Text style={{ color: colors.lime, fontSize: 12 }}>Ready to review →</Text></Pressable> : null}
    </View>
    {activeImport && !activeDraft ? <Pressable onPress={() => router.push("/analyzing")}
      style={{ backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.lime, borderRadius: 12, padding: 13 }}>
      <Text style={{ color: colors.lime, fontWeight: "700" }}>Continue analyzing your workout →</Text>
    </Pressable> : null}
    {session ? <Pressable onPress={() => router.push("/workout")}
      style={{ backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.lime, borderRadius: 12, padding: 13 }}>
      <Text style={{ color: colors.lime, fontWeight: "700" }}>Resume {session.routine.title} →</Text>
    </Pressable> : null}
    {libraryError ? <ErrorCard message={libraryError} onRetry={() => void refreshLibrary()} /> : null}
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Pressable onPress={() => router.push("/add-workout")} style={{ width: "48.8%", height: 176, borderRadius: 14, borderWidth: 1,
        borderStyle: "dashed", borderColor: colors.lime, backgroundColor: colors.panelSoft, alignItems: "center", justifyContent: "center", gap: 9 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.lime, alignItems: "center", justifyContent: "center" }}>
          <Icon name="plus" size={26} color={colors.lime} fallback="+" />
        </View><Text style={{ ...type.card, textAlign: "center" }}>Import Workout</Text>
        <Text style={type.caption}>Paste a social video link</Text>
        <Text style={{ color: colors.lime }}>◎  ♪  f</Text>
      </Pressable>
      {categories.map(category => {
        const count = routines.filter(routine => matchingCategory(routine, category)).length;
        return <Pressable key={category} onPress={() => router.push({ pathname: "/catalog/[group]", params: { group: category } })}
          style={{ width: "48.8%", height: 176, backgroundColor: colors.panel, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: colors.line }}>
          <Image source={catalogArt[category]} contentFit="cover" style={{ width: "100%", height: "100%" }} />
          <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: colors.imageScrim, padding: 10 }}>
            <Text style={type.card}>{category}</Text><Text style={type.caption}>{count} {count === 1 ? "routine" : "routines"}</Text>
          </View>
        </Pressable>;
      })}
      <Pressable onPress={() => router.push({ pathname: "/catalog/[group]", params: { group: "All" } })}
        style={{ width: "48.8%", height: 176, backgroundColor: colors.panel, borderRadius: 14, borderWidth: 1, borderColor: colors.line,
          alignItems: "center", justifyContent: "center", gap: 7 }}>
        <Icon name="square.grid.2x2.fill" size={30} color={colors.lime} fallback="▦" />
        <Text style={type.card}>All Workouts</Text><Text style={type.caption}>{routines.length} saved</Text>
      </Pressable>
    </View>
    {libraryLoading && !routines.length ? <ActivityIndicator color={colors.lime} /> : null}
    {query ? <View style={{ gap: 10 }}><Text style={type.section}>Search Results</Text>
      {filtered.length ? filtered.map(r => <RoutineTile key={r.id} routine={r} />) : <EmptyCard title="No workouts found" detail="Try another name or clear your search." />}</View> : null}
    {!query && routines.length ? <View style={{ gap: 10 }}><Text style={type.section}>Recently Saved</Text>{routines.slice(0, 4).map(r => <RoutineTile key={r.id} routine={r} />)}</View> : null}
    {!query && !routines.length && !libraryLoading && !libraryError ? <EmptyCard title="Save your first workout" detail="Import a social workout link to turn it into a routine you can train." onPress={() => router.push("/add-workout")} action="Import Workout" /> : null}
  </Frame>;
}
export function CatalogScreen() {
  const { group } = useLocalSearchParams<{ group: string }>();
  const { routines, libraryLoading, libraryError, refreshLibrary } = useWorkoutApp();
  const [query, setQuery] = useState("");
  const selected = routines.filter(r => (group === "All" || matchingCategory(r, group ?? "")) && r.title.toLowerCase().includes(query.toLowerCase()));
  return <Frame><Header title={group === "All" ? "Saved Workouts" : group} />
    <TextInput value={query} onChangeText={setQuery} placeholder="Search workouts" placeholderTextColor={colors.muted}
      style={{ backgroundColor: colors.panel, color: colors.white, borderRadius: 12, paddingHorizontal: 14, minHeight: 48 }} />
    {libraryError ? <ErrorCard message={libraryError} onRetry={() => void refreshLibrary()} /> : null}
    {libraryLoading && !routines.length ? <ActivityIndicator color={colors.lime} /> : null}
    {selected.map(r => <RoutineTile key={r.id} routine={r} />)}
    {!selected.length && !libraryLoading ? <EmptyCard title="Nothing here yet" detail={query ? "Try another search." : "Import a workout to fill this catalog."}
      onPress={() => router.push("/add-workout")} action="Import Workout" /> : null}
  </Frame>;
}
