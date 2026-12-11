import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts, radius } from "./theme";

interface SnackOptions {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

const SnackbarContext = createContext<(o: SnackOptions) => void>(() => {});

export function useSnackbar() {
  return useContext(SnackbarContext);
}

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snack, setSnack] = useState<(SnackOptions & { key: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  const show = useCallback((o: SnackOptions) => {
    if (timer.current) clearTimeout(timer.current);
    const key = Date.now();
    setSnack({ ...o, key });
    timer.current = setTimeout(() => setSnack((s) => (s?.key === key ? null : s)), o.durationMs ?? 4000);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <SnackbarContext.Provider value={show}>
      {children}
      {snack ? (
        <Animated.View
          key={snack.key}
          entering={FadeInDown}
          exiting={FadeOutDown}
          style={[styles.wrap, { bottom: 24 + insets.bottom }]}
          pointerEvents="box-none"
        >
          <View style={styles.bar} accessibilityLiveRegion="polite">
            <Text style={styles.text}>{snack.message}</Text>
            {snack.actionLabel ? (
              <Pressable
                testID="snackbar-undo"
                accessibilityRole="button"
                hitSlop={8}
                style={styles.action}
                onPress={() => {
                  setSnack(null);
                  snack.onAction?.();
                }}
              >
                <Text style={styles.actionText}>{snack.actionLabel}</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </SnackbarContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16 },
  bar: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    paddingRight: 8,
    gap: 8,
  },
  text: { flex: 1, color: colors.surface, fontFamily: fonts.medium, fontSize: 15 },
  action: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  actionText: { color: colors.brand, fontFamily: fonts.bold, fontSize: 15 },
});
