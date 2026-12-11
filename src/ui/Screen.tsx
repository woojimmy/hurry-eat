import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, type } from "./theme";

export function Screen({ children, style, dark }: { children: ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  return (
    <SafeAreaView style={[styles.screen, dark && { backgroundColor: colors.camera }, style]} edges={["top", "bottom"]}>
      {children}
    </SafeAreaView>
  );
}

export function BackIcon({ color = colors.ink }: { color?: string }) {
  return <Text style={[styles.icon, { color }]}>‹</Text>;
}

interface HeaderProps {
  title?: string;
  right?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
}

export function Header({ title, right, onBack, backLabel = "뒤로" }: HeaderProps) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))}
        style={styles.iconBtn}
        testID="btn-back"
      >
        <BackIcon />
      </Pressable>
      {title ? (
        <Text style={[type.title, styles.title]} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={styles.title} />
      )}
      {right}
    </View>
  );
}

export function ProgressDots({ total, index }: { total: number; index: number }) {
  return (
    <View style={styles.dots} accessibilityLabel={`${total}단계 중 ${index + 1}단계`}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.dot, i === index && styles.dotOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 8, gap: 4 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 34, lineHeight: 38, marginTop: -4 },
  title: { flex: 1 },
  dots: { flexDirection: "row", gap: 6, alignItems: "center" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.dotOff },
  dotOn: { width: 24, backgroundColor: colors.ink },
});
