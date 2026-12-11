import { ScrollView, StyleSheet, Text, View } from "react-native";

import { FONTS, LIBRARIES, OFL_TEXT } from "@/copy/licenses";
import { Header, Screen } from "@/ui/Screen";
import { colors, fonts, radius, type } from "@/ui/theme";

export default function Licenses() {
  return (
    <Screen>
      <Header title="오픈소스 라이선스" />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={type.section} accessibilityRole="header">
          폰트 (SIL Open Font License 1.1)
        </Text>
        {FONTS.map((f) => (
          <View key={f.name} style={styles.card}>
            <Text style={styles.name}>{f.name}</Text>
            <Text style={type.small}>{f.copyright}</Text>
          </View>
        ))}
        <View style={styles.card}>
          <Text style={styles.license} testID="ofl-text">
            {OFL_TEXT}
          </Text>
        </View>

        <Text style={type.section} accessibilityRole="header">
          라이브러리
        </Text>
        <View style={styles.card}>
          {LIBRARIES.map((l) => (
            <View key={l.name} style={styles.lib}>
              <Text style={[type.body, styles.flex]}>
                {l.name} <Text style={type.tiny}>{l.version}</Text>
              </Text>
              <Text style={type.small}>{l.license}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14, gap: 4 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  license: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.inkMuted },
  lib: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
});
