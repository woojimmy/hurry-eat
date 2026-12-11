import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { copy } from "@/copy/ko";
import { useBoot } from "@/state/boot";
import { finishOnboarding } from "@/state/onboarding";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { colors, fonts, radius, type } from "@/ui/theme";

export default function Welcome() {
  const { setOnboarded } = useBoot();
  return (
    <Screen style={styles.screen}>
      <View style={styles.skipRow}>
        <Button
          title="건너뛰기"
          variant="ghost"
          testID="btn-skip"
          onPress={() => finishOnboarding(setOnboarded, { applyDefaults: true })}
        />
      </View>
      <View style={styles.logo} accessible={false}>
        <Text style={styles.logoDate}>11.03</Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {copy.welcomeTitle}
        <Text style={styles.mark}>{copy.welcomeHighlight}</Text>
      </Text>
      <View style={styles.list}>
        {copy.welcomePoints.map((p, i) => (
          <View key={p} style={styles.point}>
            <Text style={styles.num}>{i + 1}</Text>
            <Text style={[type.body, styles.flex]}>{p}</Text>
          </View>
        ))}
      </View>
      <View style={styles.flex} />
      <Button title="시작하기" testID="btn-start" onPress={() => router.push("/onboarding/guide")} />
      <Text style={[type.tiny, styles.center]}>{copy.welcomeFoot}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 24, paddingBottom: 16, gap: 24 },
  skipRow: { alignItems: "flex-end" },
  flex: { flex: 1 },
  center: { textAlign: "center" },
  logo: {
    alignSelf: "center",
    width: 160,
    height: 160,
    borderRadius: 36,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  logoDate: { fontFamily: fonts.display, fontSize: 40, color: colors.ink, backgroundColor: colors.brand, paddingHorizontal: 6 },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 42, color: colors.ink, textAlign: "center" },
  mark: { backgroundColor: colors.brand },
  list: { gap: 12 },
  point: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  num: { fontFamily: fonts.display, fontSize: 18, color: colors.link },
});
