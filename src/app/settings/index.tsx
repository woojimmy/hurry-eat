import Constants from "expo-constants";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import type { ReactNode } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import { copy } from "@/copy/ko";
import { getMonthStats } from "@/db/disposals";
import { getNotifySettings, saveNotifySettings } from "@/db/settings";
import { formatTime } from "@/domain/date";
import { NOTIFY_OFFSETS } from "@/domain/types";
import { E2E_ENABLED } from "@/e2e/mode";
import { hasNotificationPermission } from "@/notifications/schedule";
import { Header, Screen } from "@/ui/Screen";
import { colors, fonts, radius, type } from "@/ui/theme";
import { useData } from "@/ui/useAsync";

/** 개인정보처리방침 공개 페이지. 출시 전에 실제 주소로 바꾼다. */
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? "";

async function load() {
  const [notify, stats, permitted] = await Promise.all([
    getNotifySettings(),
    getMonthStats(),
    hasNotificationPermission().catch(() => true),
  ]);
  return { notify, stats, permitted };
}

export default function Settings() {
  const data = useData(load);
  if (!data) return <Screen>{null}</Screen>;
  const { notify, stats, permitted } = data;
  const offsetText = NOTIFY_OFFSETS.filter((o) => notify.offsets.includes(o.value))
    .map((o) => o.label)
    .join(", ");

  return (
    <Screen>
      <Header title="설정" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>기한 안에 챙김</Text>
            <Text style={styles.statValue} testID="stat-within">
              {stats.withinDeadline}개
            </Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>이번 달 정리</Text>
            <Text style={styles.statValue} testID="stat-total">
              {stats.total}개
            </Text>
          </View>
        </View>

        <Group title="알림" foot="챙길 게 있는 날만, 하루 한 번 알려줘요">
          {!permitted && notify.enabled ? (
            <Row
              testID="row-permission"
              label={copy.permissionOff}
              labelStyle={styles.warn}
              onPress={() => Linking.openSettings()}
            />
          ) : null}
          <View style={styles.row}>
            <Text style={type.body}>매일 알림 받기</Text>
            <Switch
              testID="switch-notify"
              accessibilityLabel="매일 알림 받기"
              value={notify.enabled}
              onValueChange={(v) => saveNotifySettings({ ...notify, enabled: v })}
              trackColor={{ true: colors.brand, false: colors.border }}
              thumbColor={colors.surface}
            />
          </View>
          {notify.enabled ? (
            <Row
              testID="row-offsets"
              label="언제 알려줄까"
              value={`${offsetText} · ${formatTime(notify.time)}`}
              onPress={() => router.push("/settings/alarm")}
            />
          ) : null}
        </Group>

        <Group title="정보">
          <Row
            testID="row-guide"
            label="사용법 다시 보기"
            onPress={() => router.push({ pathname: "/onboarding/guide", params: { replay: "1" } })}
          />
          <Row
            testID="row-privacy"
            label="개인정보처리방침"
            onPress={() => PRIVACY_URL && WebBrowser.openBrowserAsync(PRIVACY_URL)}
          />
          <Row testID="row-licenses" label="오픈소스 라이선스" onPress={() => router.push("/settings/licenses")} />
          {E2E_ENABLED ? <Row testID="row-debug" label="디버그 메뉴" onPress={() => router.push("/debug")} /> : null}
        </Group>

        <Text style={[type.tiny, styles.center]} testID="data-notice">
          {copy.dataNotice} · 버전 {Constants.expoConfig?.version ?? "1.0.0"}
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Group({ title, foot, children }: { title: string; foot?: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={type.section} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
      {foot ? <Text style={type.tiny}>{foot}</Text> : null}
    </View>
  );
}

function Row({
  label,
  value,
  onPress,
  testID,
  labelStyle,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  testID?: string;
  labelStyle?: object;
}) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text style={[type.body, styles.flex, labelStyle]}>{label}</Text>
      {value ? <Text style={[type.small, styles.value]}>{value}</Text> : null}
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: "center" },
  body: { paddingHorizontal: 20, paddingBottom: 32, gap: 24 },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, padding: 16, borderRadius: radius.lg, backgroundColor: colors.brandTint, gap: 4 },
  statLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.brandInk },
  statValue: { fontFamily: fonts.display, fontSize: 26, color: colors.brandInk },
  group: { gap: 8 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.xl, overflow: "hidden" },
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  pressed: { backgroundColor: colors.bg },
  value: { flexShrink: 1, textAlign: "right" },
  chevron: { fontSize: 22, color: colors.inkMuted },
  warn: { color: colors.overdueFg, fontFamily: fonts.medium },
});
