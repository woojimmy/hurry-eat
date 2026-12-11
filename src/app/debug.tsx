import dayjs from "dayjs";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { getUsedToday, setUsedToday } from "@/ai/usageLimit";
import { now } from "@/e2e/clock";
import { E2E_ENABLED } from "@/e2e/mode";
import { listScheduled } from "@/notifications/schedule";
import { Button } from "@/ui/Button";
import { Header, Screen } from "@/ui/Screen";
import { colors, fonts, radius, type } from "@/ui/theme";
import { useData } from "@/ui/useAsync";

function triggerTime(trigger: unknown): string {
  const value = (trigger as { value?: number } | null)?.value;
  // E2E 시계 기준으로 보여준다.
  return value ? dayjs(value + (now().getTime() - Date.now())).format("HH:mm") : "";
}

/** 디버그 메뉴 (개발·테스트 빌드 전용): 예약된 알림 목록, AI 사용 횟수 바꾸기 */
export default function Debug() {
  const [tick, setTick] = useState(0);
  const data = useData(async () => ({ scheduled: await listScheduled(), used: await getUsedToday() }), [tick]);
  if (!E2E_ENABLED || !data) return <Screen>{null}</Screen>;

  const sorted = [...data.scheduled].sort((a, b) =>
    String(a.content.data?.date ?? "").localeCompare(String(b.content.data?.date ?? "")),
  );

  return (
    <Screen>
      <Header title="디버그" />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={type.small}>앱 시각: {dayjs(now()).format("YYYY-MM-DD HH:mm")}</Text>
        <Text style={type.section}>AI 인식 사용: {data.used}회</Text>
        <View style={styles.row}>
          <Button testID="debug-ai-0" compact variant="secondary" title="0회로" style={styles.flex} onPress={() => setUsedToday(0).then(() => setTick(tick + 1))} />
          <Button testID="debug-ai-20" compact variant="secondary" title="20회로" style={styles.flex} onPress={() => setUsedToday(20).then(() => setTick(tick + 1))} />
        </View>

        <Text style={type.section} testID="debug-scheduled-count">
          예약된 알림 {sorted.length}개
        </Text>
        {sorted.map((n) => (
          <View key={n.identifier} style={styles.card} testID={`scheduled-${String(n.content.data?.date ?? "")}`}>
            <Text style={styles.date}>
              {String(n.content.data?.date ?? "")} {triggerTime(n.trigger)}
            </Text>
            <Text style={type.bodyMedium}>{n.content.title}</Text>
            <Text style={type.small}>{n.content.body}</Text>
          </View>
        ))}
        <Button compact variant="secondary" title="새로고침" onPress={() => setTick(tick + 1)} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  row: { flexDirection: "row", gap: 8 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, gap: 2 },
  date: { fontFamily: fonts.bold, fontSize: 13, color: colors.link },
});
