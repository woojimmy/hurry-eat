import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useBoot } from "@/state/boot";
import { finishOnboarding } from "@/state/onboarding";
import { Button } from "@/ui/Button";
import { ProgressDots, Screen } from "@/ui/Screen";
import { colors, fonts, radius, type } from "@/ui/theme";

const PAGES = [
  {
    title: "포장지 날짜를\n찍기만 해",
    body: "AI가 날짜랑 이름을 읽어줘.\n틀리면 한 번 고치면 끝!",
    art: "shoot",
  },
  {
    title: "먹었거나 버렸으면\n옆으로 밀어서 치워",
    body: "실수로 밀었어도 괜찮아.\n바로 되돌리기를 누르면 돼.",
    art: "swipe",
  },
  {
    title: "챙길 게 있는 날만\n하루 한 번 알려줄게",
    body: "알림이 와도 귀찮지 않게,\n여러 개를 한 번에 모아서 보내.",
    art: "notify",
  },
] as const;

function Art({ kind }: { kind: (typeof PAGES)[number]["art"] }) {
  if (kind === "shoot") {
    return (
      <View style={[styles.art, styles.dark]}>
        <Text style={styles.artCaption}>날짜를 이 칸에 맞춰줘</Text>
        <View style={styles.artBox}>
          <Text style={styles.artDate}>26.11.03</Text>
        </View>
        <View style={styles.artShutter} />
      </View>
    );
  }
  if (kind === "swipe") {
    return (
      <View style={[styles.art, { backgroundColor: colors.brandTint, paddingHorizontal: 20 }]}>
        <View style={styles.swipeRow}>
          <View style={styles.swipeCard}>
            <Text style={type.bodyMedium}>우유 ×2</Text>
            <Text style={styles.swipeBadge}>오늘</Text>
          </View>
          <Text style={styles.swipeAction}>처리했어</Text>
        </View>
        <Text style={styles.swipeArrow}>← 쓱</Text>
      </View>
    );
  }
  return (
    <View style={[styles.art, styles.dark, { paddingHorizontal: 18 }]}>
      <Text style={styles.clock}>9:00</Text>
      <View style={styles.noti}>
        <Text style={type.tiny}>얼른먹어 · 지금</Text>
        <Text style={[type.bodyMedium, { fontFamily: fonts.bold }]}>오늘 챙길 거 2개 있어!</Text>
        <Text style={type.small}>우유 내일까지, 두부 3일 남음. 얼른먹어!</Text>
      </View>
    </View>
  );
}

/** 가이드 3장. `replay=1`이면 설정의 "사용법 다시 보기"로 들어온 것이라 끝나면 설정으로 돌아간다. */
export default function Guide() {
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const { setOnboarded } = useBoot();
  const [page, setPage] = useState(0);
  const p = PAGES[page];
  const last = page === PAGES.length - 1;
  const total = replay ? PAGES.length : 5;

  const next = () => {
    if (!last) return setPage(page + 1);
    if (replay) return router.back();
    router.push("/onboarding/alarm");
  };

  return (
    <Screen style={styles.screen}>
      <View style={styles.top}>
        <ProgressDots total={total} index={page} />
        <Button
          title={replay ? "닫기" : "건너뛰기"}
          variant="ghost"
          testID="btn-skip"
          onPress={() => (replay ? router.back() : finishOnboarding(setOnboarded, { applyDefaults: true }))}
        />
      </View>
      <Art kind={p.art} />
      <View style={styles.text}>
        <Text style={type.hero} accessibilityRole="header">
          {p.title}
        </Text>
        <Text style={[type.body, styles.body]}>{p.body}</Text>
      </View>
      <View style={styles.flex} />
      <Button
        testID="btn-next"
        title={last ? (replay ? "다 봤어" : "알림 정하러 가기") : "다음"}
        onPress={next}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 24, paddingBottom: 16, gap: 24 },
  flex: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  text: { gap: 10 },
  body: { fontSize: 17, lineHeight: 27, color: colors.inkMuted },
  art: { height: 300, borderRadius: 28, alignItems: "center", justifyContent: "center", gap: 14 },
  dark: { backgroundColor: "#2A2C24" },
  artCaption: { fontFamily: fonts.regular, fontSize: 14, color: colors.dotOff },
  artBox: {
    width: 220,
    height: 90,
    borderWidth: 3,
    borderColor: colors.brand,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  artDate: { fontFamily: fonts.display, fontSize: 30, color: colors.surface },
  artShutter: { width: 56, height: 56, borderRadius: 28, borderWidth: 4, borderColor: colors.surface },
  swipeRow: {
    alignSelf: "stretch",
    flexDirection: "row",
    height: 68,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.ink,
  },
  swipeCard: {
    flex: 1,
    marginLeft: -60,
    paddingLeft: 76,
    paddingRight: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  swipeBadge: {
    ...type.badge,
    backgroundColor: colors.urgentBg,
    color: colors.urgentFg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: "hidden",
  },
  swipeAction: { width: 100, textAlign: "center", textAlignVertical: "center", lineHeight: 68, fontFamily: fonts.display, fontSize: 16, color: colors.brand },
  swipeArrow: { fontFamily: fonts.display, fontSize: 28, color: colors.link },
  clock: { fontSize: 44, color: colors.surface, fontFamily: fonts.regular },
  noti: { alignSelf: "stretch", backgroundColor: colors.surface, borderRadius: radius.xl, padding: 14, gap: 4 },
});
