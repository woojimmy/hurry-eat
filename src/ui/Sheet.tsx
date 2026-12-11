import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, type } from "./theme";

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** 가운데 팝업 (지난 날짜 확인 등). 기본은 아래에서 올라오는 시트. */
  center?: boolean;
  testID?: string;
}

export function Sheet({ visible, onClose, title, subtitle, children, center, testID }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.scrim, center ? styles.center : styles.bottom]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="닫기" />
        <View
          testID={testID}
          accessibilityViewIsModal
          style={[
            styles.card,
            center ? styles.dialog : [styles.sheet, { paddingBottom: 24 + insets.bottom }],
          ]}
        >
          {!center && <View style={styles.handle} />}
          {title ? (
            <View style={styles.head}>
              <Text style={[type.title, center && styles.dialogTitle]} accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? <Text style={type.small}>{subtitle}</Text> : null}
            </View>
          ) : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim },
  bottom: { justifyContent: "flex-end" },
  center: { justifyContent: "center", padding: 24 },
  card: { backgroundColor: colors.surface, gap: 16 },
  sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  dialog: { borderRadius: radius.sheet, padding: 20, paddingTop: 24 },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border },
  head: { gap: 6 },
  dialogTitle: { lineHeight: 30 },
});
