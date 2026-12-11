import { StyleSheet, Text, View } from "react-native";

import { addQuickOffset, formatDate, QUICK_OFFSETS, type DateString, type QuickOffset } from "@/domain/date";

import { Chip } from "./Chip";
import { colors, fonts } from "./theme";

interface Props {
  base: DateString;
  value: DateString | null;
  onPick: (d: DateString) => void;
  testIDPrefix?: string;
}

/** [+7일] [+1개월] [+6개월] [+1년]. 기준일에 더할 뿐, 어떤 걸 고르라고 추천하지 않는다. */
export function QuickDeadline({ base, value, onPick, testIDPrefix = "quick" }: Props) {
  const picked = (k: QuickOffset) => value === addQuickOffset(base, k);
  return (
    <View style={styles.wrap}>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="빠른 기한 선택">
        {QUICK_OFFSETS.map((q) => (
          <Chip
            key={q.key}
            testID={`${testIDPrefix}-${q.key}`}
            label={q.label}
            selected={picked(q.key)}
            onPress={() => onPick(addQuickOffset(base, q.key))}
            style={styles.flex}
          />
        ))}
      </View>
      {value ? <Text style={styles.preview}>→ {formatDate(value)}까지</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: "row", gap: 6 },
  flex: { flex: 1, paddingHorizontal: 4 },
  preview: { fontFamily: fonts.medium, fontSize: 13, color: colors.link },
});
