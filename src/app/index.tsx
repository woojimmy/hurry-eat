import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { copy } from "@/copy/ko";
import { getMonthStats } from "@/db/disposals";
import { listActiveItems } from "@/db/items";
import { listSections } from "@/db/sections";
import { getNotifySettings, getSetting, setSetting } from "@/db/settings";
import { GROUP_TITLE, groupForHome } from "@/domain/deadline";
import { today } from "@/e2e/clock";
import { useBoot } from "@/state/boot";
import { registerDraft } from "@/state/registerDraft";
import { groupColors } from "@/ui/Badge";
import { Chip } from "@/ui/Chip";
import { ItemRow } from "@/ui/ItemRow";
import { Screen } from "@/ui/Screen";
import { colors, fonts, radius, type } from "@/ui/theme";
import { useData } from "@/ui/useAsync";
import { useDispose } from "@/ui/useDispose";

async function loadHome() {
  const [items, sections, notify, stats, tipDone] = await Promise.all([
    listActiveItems(),
    listSections(),
    getNotifySettings(),
    getMonthStats(),
    getSetting("home_tip_done"),
  ]);
  return { items, sections, notify, stats, tipDone: tipDone === "1" };
}

export default function Home() {
  const { onboarded } = useBoot();
  const data = useData(loadHome);
  const [tab, setTab] = useState<number | "all">("all");
  const { start, sheet } = useDispose();
  const insets = useSafeAreaInsets();

  if (!onboarded) return <Redirect href="/onboarding/welcome" />;
  if (!data) return <Screen>{null}</Screen>;

  const sectionMap = new Map(data.sections.map((s) => [s.id, s]));
  const urgentWithin = Math.max(0, ...data.notify.offsets);
  const visible = tab === "all" ? data.items : data.items.filter((it) => it.section_id === tab);
  const groups = groupForHome(visible, sectionMap, today(), urgentWithin);
  const empty = data.items.length === 0;

  const openRegister = () => {
    if (!data.tipDone) void setSetting("home_tip_done", "1");
    registerDraft.setKeep(null);
    router.push("/register/camera");
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={type.logo} accessibilityRole="header">
            {copy.appName}
          </Text>
          <Pressable
            testID="btn-settings"
            accessibilityRole="button"
            accessibilityLabel="설정"
            onPress={() => router.push("/settings")}
            style={styles.iconBtn}
          >
            <Text style={styles.gear}>⚙︎</Text>
          </Pressable>
        </View>
        {data.stats.withinDeadline > 0 ? (
          <Text style={type.small} testID="stats-line">
            이번 달 기한 안에 챙긴 식품 <Text style={styles.highlight}> {data.stats.withinDeadline}개 </Text> 🎉
          </Text>
        ) : null}
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          <Chip pill label="전체" selected={tab === "all"} onPress={() => setTab("all")} testID="tab-all" />
          {data.sections.map((s) => (
            <Chip
              key={s.id}
              pill
              label={s.name}
              selected={tab === s.id}
              onPress={() => setTab(s.id)}
              testID={`tab-${s.name}`}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 120 + insets.bottom }]}>
        {empty ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🧊</Text>
            <Text style={[type.bodyMedium, styles.center]}>{copy.homeEmpty}</Text>
          </View>
        ) : groups.length === 0 ? (
          <Text style={[type.small, styles.center, styles.emptyTab]}>이 칸은 비어 있어</Text>
        ) : (
          <>
            {groups.map((g) => (
              <View key={g.group} style={styles.group} testID={`group-${g.group}`}>
                <Text style={[styles.groupTitle, { color: groupColors(g.group).fg }]} accessibilityRole="header">
                  {GROUP_TITLE[g.group]}
                </Text>
                {g.items.map((it) => (
                  <ItemRow key={it.id} item={it} section={sectionMap.get(it.section_id)} onDispose={start} />
                ))}
              </View>
            ))}
            <Text style={[type.small, styles.center]}>{copy.homeSwipeHint}</Text>
          </>
        )}
      </ScrollView>

      {!data.tipDone && empty ? (
        <View style={[styles.bubble, { bottom: 104 + insets.bottom }]} pointerEvents="none">
          <Text style={styles.bubbleText}>{copy.homeFirstTip}</Text>
          <View style={styles.bubbleTail} />
        </View>
      ) : null}

      <Pressable
        testID="fab-register"
        accessibilityRole="button"
        accessibilityLabel="식품 등록"
        onPress={openRegister}
        style={({ pressed }) => [styles.fab, { bottom: 28 + insets.bottom }, pressed && { opacity: 0.8 }]}
      >
        <Text style={styles.fabPlus}>+</Text>
      </Pressable>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 8 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  gear: { fontSize: 26, color: colors.ink },
  highlight: { fontFamily: fonts.bold, color: colors.ink, backgroundColor: colors.brand },
  tabs: { paddingHorizontal: 20, paddingVertical: 8, gap: 8 },
  list: { paddingHorizontal: 20, paddingTop: 8, gap: 20 },
  group: { gap: 8 },
  groupTitle: { fontFamily: fonts.bold, fontSize: 15 },
  center: { textAlign: "center" },
  empty: { alignItems: "center", gap: 12, paddingTop: 96 },
  emptyEmoji: { fontSize: 56 },
  emptyTab: { paddingTop: 48 },
  fab: {
    position: "absolute",
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: colors.ink,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  fabPlus: { fontSize: 36, lineHeight: 40, color: colors.ink, fontFamily: fonts.medium },
  bubble: {
    position: "absolute",
    right: 20,
    maxWidth: 260,
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleText: { color: colors.surface, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  bubbleTail: {
    position: "absolute",
    right: 24,
    bottom: -6,
    width: 12,
    height: 12,
    backgroundColor: colors.ink,
    transform: [{ rotate: "45deg" }],
  },
});
