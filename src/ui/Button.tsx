import { Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts, radius, type } from "./theme";

type Variant = "primary" | "dark" | "secondary" | "ghost";

interface Props extends Omit<PressableProps, "style" | "children"> {
  title: string;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
  /** 작은 높이 (44) */
  compact?: boolean;
}

export function Button({ title, variant = "primary", style, compact, disabled, ...rest }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        styles[variant],
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
      {...rest}
    >
      <Text style={[styles.text, textStyles[variant], compact && styles.compactText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  compact: { minHeight: 44, borderRadius: radius.sm },
  primary: { backgroundColor: colors.brand },
  dark: { backgroundColor: colors.ink },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  ghost: { backgroundColor: "transparent", minHeight: 44 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.75 },
  text: { textAlign: "center" },
  compactText: { fontSize: 14 },
});

const textStyles = StyleSheet.create({
  // 라임 위 글자는 항상 ink. 흰 글자 금지.
  primary: { ...type.button, color: colors.ink },
  dark: { fontFamily: fonts.bold, fontSize: 17, color: colors.surface },
  secondary: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink },
  ghost: { fontFamily: fonts.regular, fontSize: 15, color: colors.inkMuted },
});
