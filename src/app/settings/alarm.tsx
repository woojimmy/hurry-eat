import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { getNotifySettings, saveNotifySettings } from "@/db/settings";
import type { NotifySettings } from "@/domain/types";
import { Button } from "@/ui/Button";
import { NotifyEditor } from "@/ui/NotifyEditor";
import { Header, Screen } from "@/ui/Screen";

export default function AlarmSettings() {
  const [s, setS] = useState<NotifySettings | null>(null);

  useEffect(() => {
    getNotifySettings().then(setS);
  }, []);

  if (!s) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <Header title="언제 알려줄까?" />
      <ScrollView contentContainerStyle={styles.body}>
        <NotifyEditor offsets={s.offsets} time={s.time} onChange={(n) => setS({ ...s, ...n })} />
      </ScrollView>
      <View style={styles.footer}>
        <Button
          testID="btn-save"
          title="저장"
          disabled={s.offsets.length === 0}
          onPress={async () => {
            await saveNotifySettings(s);
            router.back();
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingVertical: 8 },
  footer: { paddingHorizontal: 20, paddingBottom: 16 },
});
