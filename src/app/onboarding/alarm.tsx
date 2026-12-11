import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { saveNotifySettings } from "@/db/settings";
import { DEFAULT_NOTIFY, type NotifyOffset } from "@/domain/types";
import { requestNotificationPermission } from "@/notifications/schedule";
import { Button } from "@/ui/Button";
import { NotifyEditor } from "@/ui/NotifyEditor";
import { ProgressDots, Screen } from "@/ui/Screen";
import { type } from "@/ui/theme";

export default function OnboardingAlarm() {
  const [offsets, setOffsets] = useState<NotifyOffset[]>(DEFAULT_NOTIFY.offsets);
  const [time, setTime] = useState(DEFAULT_NOTIFY.time);

  const skip = async () => {
    await saveNotifySettings(DEFAULT_NOTIFY);
    router.push("/onboarding/sections");
  };

  const confirm = async () => {
    await saveNotifySettings({ enabled: true, offsets, time });
    // 거부해도 앱은 그대로 동작하고, 설정에 "알림이 꺼져 있어요"를 보여준다.
    await requestNotificationPermission().catch(() => false);
    router.push("/onboarding/sections");
  };

  return (
    <Screen>
      <View style={styles.top}>
        <ProgressDots total={5} index={3} />
        <Button title="건너뛰기" variant="ghost" testID="btn-skip" onPress={skip} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.head}>
          <Text style={type.hero} accessibilityRole="header">
            언제 알려줄까?
          </Text>
          <Text style={type.body}>여러 개 골라도 돼. 알림은 하루 한 번만 와.</Text>
        </View>
        <NotifyEditor
          offsets={offsets}
          time={time}
          onChange={(n) => {
            setOffsets(n.offsets);
            setTime(n.time);
          }}
        />
      </ScrollView>
      <View style={styles.footer}>
        <Button testID="btn-notify-ok" title="이렇게 알려줘" disabled={offsets.length === 0} onPress={confirm} />
        <Text style={[type.tiny, styles.center]}>누르면 알림 허용을 물어봐요 · 나중에 설정에서 바꿀 수 있어</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  body: { paddingHorizontal: 24, paddingVertical: 16, gap: 24 },
  head: { gap: 8 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 8 },
  center: { textAlign: "center" },
});
