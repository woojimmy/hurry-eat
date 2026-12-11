import DateTimePicker from "@react-native-community/datetimepicker";
import dayjs from "dayjs";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { copy } from "@/copy/ko";
import { deleteItem, getItem, updateItem } from "@/db/items";
import { listSections } from "@/db/sections";
import { formatDate, isDateString, toDateString, type DateString } from "@/domain/date";
import { daysLeft, deadlineHeadline, storedDays } from "@/domain/deadline";
import { ENV_LABEL, EXPIRY_TYPE_LABEL } from "@/domain/types";
import { today } from "@/e2e/clock";
import { isTextDateInput } from "@/e2e/mode";
import { groupColors } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { DateField } from "@/ui/DateField";
import { Header, Screen } from "@/ui/Screen";
import { Sheet } from "@/ui/Sheet";
import { colors, fonts, radius, type } from "@/ui/theme";
import { useData } from "@/ui/useAsync";
import { useDispose } from "@/ui/useDispose";

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = Number(id);
  const data = useData(async () => {
    const [item, sections] = await Promise.all([getItem(itemId), listSections()]);
    return { item, section: sections.find((s) => s.id === item?.section_id) };
  }, [itemId]);
  const [picking, setPicking] = useState(false);
  const { start, sheet } = useDispose(() => router.dismissTo("/"));

  if (!data) return <Screen>{null}</Screen>;
  const { item, section } = data;
  if (!item || item.status !== "active") {
    return (
      <Screen>
        <Header />
        <Text style={[type.body, styles.gone]}>이미 치운 식품이야</Text>
      </Screen>
    );
  }

  const t = today();
  const quiet = section != null && !section.alert_enabled;
  const days = daysLeft(item, t);
  const head = deadlineHeadline(days);
  const tone = groupColors(quiet || (days != null && days > 3) ? "calm" : days != null && days < 0 ? "overdue" : "urgent");

  const setMyDeadline = async (d: DateString | null) => {
    setPicking(false);
    await updateItem(item.id, { my_deadline: d });
  };

  const confirmDelete = () =>
    Alert.alert(copy.deleteConfirmTitle, copy.deleteConfirmBody, [
      { text: "취소", style: "cancel" },
      {
        text: "삭제",
        style: "destructive",
        onPress: async () => {
          await deleteItem(item.id);
          router.dismissTo("/");
        },
      },
    ]);

  return (
    <Screen>
      <Header
        right={
          <Pressable
            testID="btn-edit"
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/register/confirm", params: { id: String(item.id) } })}
            style={styles.editBtn}
          >
            <Text style={styles.edit}>수정</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.titleBlock}>
          {item.brand ? <Text style={type.small}>{item.brand}</Text> : null}
          <Text style={styles.name} accessibilityRole="header" testID="detail-name">
            {item.name}
            {item.remaining > 1 ? <Text style={styles.qty}> ×{item.remaining}</Text> : null}
          </Text>
        </View>

        <View style={[styles.status, { backgroundColor: tone.bg }]}>
          {quiet ? (
            <>
              <Text style={[styles.statusTitle, { color: tone.fg }]}>
                {section!.name} {storedDays(item, t)}일째
              </Text>
              <Text style={[styles.statusSub, { color: tone.fg }]}>이 칸은 기한 알림을 안 보내</Text>
            </>
          ) : (
            <>
              <Text style={[styles.statusTitle, { color: tone.fg }]}>{head.title}</Text>
              <Text style={[styles.statusSub, { color: tone.fg }]}>{head.sub}</Text>
            </>
          )}
        </View>

        <View style={styles.card}>
          <Row label="표시 기한" testID="detail-expiry">
            {item.expiry_date
              ? `${formatDate(item.expiry_date)} · ${EXPIRY_TYPE_LABEL[item.expiry_type ?? "use_by"]}`
              : "없음"}
          </Row>
          {item.manufactured_date ? (
            <Row label="제조일자" testID="detail-mfg">
              {formatDate(item.manufactured_date)}
            </Row>
          ) : null}
          <Row label="보관" testID="detail-stored">
            {`${section?.name ?? ""}${section && section.name !== ENV_LABEL[section.env] ? `(${ENV_LABEL[section.env]})` : ""} · ${storedDays(item, t)}일째`}
            {"\n"}
            <Text style={type.tiny}>{formatDate(item.stored_since)}부터</Text>
          </Row>
          <View style={[styles.row, styles.lastRow]}>
            <Text style={type.small}>내가 정한 기한</Text>
            {item.my_deadline ? (
              <View style={styles.myDeadline}>
                <Text style={styles.value} testID="detail-my-deadline">
                  {formatDate(item.my_deadline)}
                </Text>
                <Pressable onPress={() => setPicking(true)} style={styles.smallBtn} accessibilityRole="button">
                  <Text style={styles.smallBtnText}>바꾸기</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                testID="btn-set-deadline"
                onPress={() => setPicking(true)}
                style={styles.smallBtn}
                accessibilityRole="button"
              >
                <Text style={styles.smallBtnText}>정하기</Text>
              </Pressable>
            )}
          </View>
        </View>

        <Text style={type.tiny}>{copy.disclaimer}</Text>
      </ScrollView>

      <View style={styles.footer}>
        <Button testID="btn-dispose" title="처리했어" variant="dark" onPress={() => start(item)} />
        <Pressable testID="btn-delete" onPress={confirmDelete} style={styles.deleteBtn} accessibilityRole="button">
          <Text style={styles.delete}>잘못 등록했어 (삭제)</Text>
        </Pressable>
      </View>

      {picking ? (
        <MyDeadlinePicker
          value={item.my_deadline}
          canClear={!!item.my_deadline && !!item.expiry_date}
          onPick={setMyDeadline}
          onClose={() => setPicking(false)}
        />
      ) : null}
      {sheet}
    </Screen>
  );
}

function Row({ label, children, testID }: { label: string; children: React.ReactNode; testID?: string }) {
  return (
    <View style={styles.row}>
      <Text style={type.small}>{label}</Text>
      <Text style={styles.value} testID={testID}>
        {children}
      </Text>
    </View>
  );
}

/** 상세의 [정하기]. 달력에서 바로 고른다 (E2E 모드는 텍스트 입력 시트). */
function MyDeadlinePicker({
  value,
  canClear,
  onPick,
  onClose,
}: {
  value: DateString | null;
  canClear: boolean;
  onPick: (d: DateString | null) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<DateString | null>(value);
  if (isTextDateInput() || Platform.OS === "ios") {
    return (
      <Sheet visible onClose={onClose} title="언제까지 먹을래?">
        <DateField testID="input-my-deadline" value={draft} onChange={setDraft} />
        <Text style={type.tiny}>{copy.noJudge}</Text>
        <View style={styles.sheetRow}>
          {canClear ? (
            <Button title="지우기" variant="secondary" style={styles.flex} onPress={() => onPick(null)} />
          ) : null}
          <Button
            testID="btn-deadline-ok"
            title="이걸로 정할래"
            style={styles.flex}
            disabled={!isDateString(draft)}
            onPress={() => onPick(draft)}
          />
        </View>
      </Sheet>
    );
  }
  return (
    <DateTimePicker
      value={dayjs(value ?? today()).toDate()}
      mode="date"
      onChange={(e, d) => (e.type === "set" && d ? onPick(toDateString(d)) : onClose())}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gone: { textAlign: "center", marginTop: 80 },
  editBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  edit: { fontFamily: fonts.medium, fontSize: 16, color: colors.link },
  body: { paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
  titleBlock: { gap: 4 },
  name: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  qty: { fontFamily: fonts.medium, fontSize: 20, color: colors.inkMuted },
  status: { padding: 20, borderRadius: radius.xl, gap: 4 },
  statusTitle: { fontFamily: fonts.display, fontSize: 32 },
  statusSub: { fontFamily: fonts.regular, fontSize: 15 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.xl },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  lastRow: { borderBottomWidth: 0, paddingVertical: 10 },
  value: { flexShrink: 1, textAlign: "right", fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  myDeadline: { flexDirection: "row", alignItems: "center", gap: 8 },
  smallBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    justifyContent: "center",
  },
  smallBtnText: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  footer: { paddingHorizontal: 20, paddingBottom: 8, gap: 4 },
  deleteBtn: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  delete: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkMuted, textDecorationLine: "underline" },
  sheetRow: { flexDirection: "row", gap: 10 },
});
