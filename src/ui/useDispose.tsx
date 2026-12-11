import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { copy } from "@/copy/ko";
import { disposeItem, undoDisposal } from "@/db/disposals";
import type { Item } from "@/domain/types";

import { Button } from "./Button";
import { Sheet } from "./Sheet";
import { useSnackbar } from "./Snackbar";
import { type } from "./theme";

type Target = Pick<Item, "id" | "name" | "remaining" | "brand">;

/**
 * 처리했어 흐름. 수량이 2개 이상이면 "1개만 / 전부" 시트를 띄우고,
 * 처리 후 되돌리기 스낵바를 보여준다.
 */
export function useDispose(onDone?: () => void) {
  const [target, setTarget] = useState<Target | null>(null);
  const snackbar = useSnackbar();

  const run = async (item: Target, qty: number) => {
    setTarget(null);
    try {
      const disposalId = await disposeItem(item.id, qty);
      onDone?.();
      snackbar({
        message: qty >= item.remaining ? `${item.name} ${copy.disposed}` : `${item.name} 1개 ${copy.disposed}`,
        actionLabel: "되돌리기",
        onAction: () => void undoDisposal(disposalId),
      });
    } catch (e) {
      snackbar({ message: e instanceof Error ? e.message : "처리하지 못했어" });
    }
  };

  const start = (item: Target) => {
    if (item.remaining > 1) setTarget(item);
    else void run(item, 1);
  };

  const sheet = (
    <Sheet
      visible={target != null}
      onClose={() => setTarget(null)}
      title={target ? `${target.name} ${target.remaining}개 있어. 몇 개 치울까?` : ""}
      subtitle={target?.brand ?? undefined}
    >
      {target ? (
        <>
          <View style={styles.row}>
            <Button
              testID="sheet-qty-one"
              title="1개만"
              variant="secondary"
              style={styles.flex}
              onPress={() => void run(target, 1)}
            />
            <Button
              testID="sheet-qty-all"
              title={`전부 (${target.remaining}개)`}
              style={styles.flex}
              onPress={() => void run(target, target.remaining)}
            />
          </View>
          <Text style={type.small}>
            1개만 치우면 {target.name} {target.remaining - 1}개가 목록에 남아요
          </Text>
          <Button title="취소" variant="ghost" onPress={() => setTarget(null)} />
        </>
      ) : null}
    </Sheet>
  );

  return { start, sheet };
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
});
