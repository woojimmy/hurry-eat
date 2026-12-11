import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts } from "./theme";

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  /** 선택 상태를 연두로 강조 (AI가 추정한 값 확인 유도) */
  highlight?: boolean;
  pill?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Chip({ label, selected, onPress, testID, highlight, pill, style }: Props) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        pill && styles.pill,
        selected && styles.selected,
        highlight && styles.highlight,
        style,
      ]}
    >
      <Text style={[styles.text, selected && styles.selectedText]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: { minHeight: 40, borderRadius: 20 },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  highlight: { borderWidth: 2, borderColor: colors.brandLine },
  text: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  selectedText: { color: colors.surface, fontFamily: fonts.medium },
});
