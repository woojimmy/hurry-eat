import { router } from "expo-router";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

import type { ItemStatusView } from "@/domain/deadline";
import type { Item, Section } from "@/domain/types";

import { Badge } from "./Badge";
import { colors, fonts, radius, type } from "./theme";

interface Props {
  item: Item & { view: ItemStatusView };
  section?: Section;
  onDispose: (item: Item) => void;
}

/** 홈 목록 한 줄. 왼쪽으로 밀면 처리했어 (한 방향만). */
export function ItemRow({ item, section, onDispose }: Props) {
  const ref = useRef<SwipeableMethods>(null);
  const meta = [item.brand, section?.name].filter(Boolean).join(" · ");
  const title = item.remaining > 1 ? `${item.name} ×${item.remaining}` : item.name;

  return (
    <Swipeable
      ref={ref}
      friction={1.5}
      rightThreshold={80}
      overshootRight={false}
      containerStyle={styles.container}
      renderRightActions={() => (
        <View style={styles.action}>
          <Text style={styles.actionText}>처리했어</Text>
        </View>
      )}
      onSwipeableOpen={() => {
        ref.current?.close();
        onDispose(item);
      }}
    >
      <Pressable
        testID={`item-${item.name}`}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${item.view.badge}`}
        accessibilityHint="두 번 탭하면 상세를 열어요"
        accessibilityActions={[{ name: "dispose", label: "처리했어" }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === "dispose" && onDispose(item)}
        onPress={() => router.push({ pathname: "/item/[id]", params: { id: String(item.id) } })}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={1}>
            {title}
          </Text>
          {meta ? (
            <Text style={type.small} numberOfLines={1}>
              {meta}
            </Text>
          ) : null}
        </View>
        <Badge label={item.view.badge} group={item.view.group} />
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: radius.md, backgroundColor: colors.ink },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 64,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.bg },
  text: { flex: 1, gap: 2, minWidth: 0 },
  name: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink },
  action: { width: 110, alignItems: "center", justifyContent: "center" },
  actionText: { fontFamily: fonts.display, fontSize: 16, color: colors.brand },
});
