import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { copy } from "@/copy/ko";
import { getItem, insertItem, updateItem, type ItemInput } from "@/db/items";
import { listSections } from "@/db/sections";
import { getSetting, setSetting } from "@/db/settings";
import { formatMonthDay, type DateString } from "@/domain/date";
import { resolvePastDate, type Prefill } from "@/domain/dateInference";
import { ENV_LABEL, EXPIRY_TYPE_LABEL, type DateSource, type ExpiryType, type Item, type Section } from "@/domain/types";
import { today } from "@/e2e/clock";
import { registerDraft } from "@/state/registerDraft";
import { Button } from "@/ui/Button";
import { Chip } from "@/ui/Chip";
import { DateField } from "@/ui/DateField";
import { QuickDeadline } from "@/ui/QuickDeadline";
import { Header, Screen } from "@/ui/Screen";
import { Sheet } from "@/ui/Sheet";
import { colors, fonts, radius, type } from "@/ui/theme";

interface Form {
  name: string;
  brand: string;
  expiry_date: DateString | null;
  expiry_type: ExpiryType | null;
  manufactured_date: DateString | null;
  my_deadline: DateString | null;
  section_id: number | null;
  quantity: number;
  stored_since: DateString;
  date_source: DateSource;
}

function formFromPrefill(prefill: Prefill | null): Form {
  const keep = registerDraft.getKeep();
  return {
    name: prefill?.name ?? keep?.name ?? "",
    brand: prefill?.brand ?? keep?.brand ?? "",
    expiry_date: prefill?.expiry_date ?? null,
    expiry_type: prefill?.expiry_type ?? "use_by",
    manufactured_date: prefill?.manufactured_date ?? null,
    my_deadline: null,
    section_id: keep?.sectionId ?? null,
    quantity: 1,
    stored_since: today(),
    date_source: prefill?.date_source ?? "manual",
  };
}

function formFromItem(it: Item): Form {
  return {
    name: it.name,
    brand: it.brand ?? "",
    expiry_date: it.expiry_date,
    expiry_type: it.expiry_type ?? "use_by",
    manufactured_date: it.manufactured_date,
    my_deadline: it.my_deadline,
    section_id: it.section_id,
    quantity: it.quantity,
    stored_since: it.stored_since,
    date_source: it.date_source,
  };
}

/** 저장할 수 없는 이유. 없으면 null. */
function validate(f: Form): string | null {
  if (!f.name.trim()) return copy.needName;
  if (!f.expiry_date && !f.manufactured_date) return copy.needDate;
  if (!f.expiry_date && !f.my_deadline) return copy.needMyDeadline;
  return null;
}

function toInput(f: Form): ItemInput {
  return {
    name: f.name.trim(),
    brand: f.brand.trim() || null,
    quantity: f.quantity,
    section_id: f.section_id!,
    expiry_date: f.expiry_date,
    expiry_type: f.expiry_date ? f.expiry_type : null,
    manufactured_date: f.manufactured_date,
    my_deadline: f.my_deadline,
    stored_since: f.stored_since,
    date_source: f.date_source,
  };
}

export default function Confirm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editId = id ? Number(id) : null;

  const [pending] = useState(() => (editId ? null : registerDraft.getPending()));
  const [prefill, setPrefill] = useState<Prefill | null>(pending?.prefill ?? null);
  const [form, setForm] = useState<Form>(() => formFromPrefill(pending?.prefill ?? null));
  const [original, setOriginal] = useState<Item | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [showMyDeadline, setShowMyDeadline] = useState(false);
  const [saved, setSaved] = useState(false);
  const [move, setMove] = useState<{ from: Section; to: Section } | null>(null);

  const ai = new Set(prefill?.aiFields ?? []);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    (async () => {
      const secs = await listSections();
      setSections(secs);
      if (editId) {
        const it = await getItem(editId);
        if (!it || it.status !== "active") return router.back();
        setOriginal(it);
        setForm(formFromItem(it));
        setShowMyDeadline(true);
      } else {
        const last = Number(await getSetting("last_section_id"));
        setForm((f) => {
          if (f.section_id && secs.some((s) => s.id === f.section_id)) return f;
          return { ...f, section_id: secs.find((s) => s.id === last)?.id ?? secs[0]?.id ?? null };
        });
      }
    })();
  }, [editId]);

  const mfgOnly = !!form.manufactured_date && !form.expiry_date;
  const error = validate(form);

  const answerPast = (answer: "manufactured" | "expired") => {
    if (!prefill) return;
    const next = resolvePastDate(prefill, answer);
    setPrefill(next);
    setForm((f) => ({
      ...f,
      expiry_date: next.expiry_date ?? f.expiry_date,
      expiry_type: next.expiry_type ?? f.expiry_type,
      manufactured_date: next.manufactured_date ?? f.manufactured_date,
    }));
  };

  const save = async () => {
    if (error || form.section_id == null) return;
    if (editId && original) {
      const from = sections.find((s) => s.id === original.section_id);
      const to = sections.find((s) => s.id === form.section_id);
      if (from && to && from.env !== to.env) {
        setMove({ from, to });
        return;
      }
      await updateItem(editId, toInput(form));
      router.back();
      return;
    }
    await insertItem(toInput(form));
    await setSetting("last_section_id", String(form.section_id));
    setSaved(true);
  };

  const finishMove = async (stored: DateString, myDeadline: DateString | null) => {
    if (!editId) return;
    await updateItem(editId, {
      ...toInput(form),
      stored_since: stored,
      my_deadline: myDeadline ?? form.my_deadline,
    });
    setMove(null);
    router.back();
  };

  const another = () => {
    registerDraft.setKeep({ name: form.name.trim(), brand: form.brand.trim() || null, sectionId: form.section_id! });
    setSaved(false);
    router.back(); // 카메라로
  };

  const done = () => {
    registerDraft.setKeep(null);
    setSaved(false);
    router.dismissTo("/");
  };

  return (
    <Screen>
      <Header title={editId ? "수정" : "이거 맞아?"} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {pending?.notice ? (
            <Text style={[styles.banner, styles.noticeBanner]} testID="ai-notice">
              {pending.notice}
            </Text>
          ) : ai.size > 0 ? (
            <Text style={styles.banner}>{copy.confirmAiHint}</Text>
          ) : null}

          <View style={styles.field}>
            <Text style={type.label}>표시 기한</Text>
            <DateField
              testID="input-expiry"
              accessibilityLabel="표시 기한"
              value={form.expiry_date}
              onChange={(v) => set("expiry_date", v)}
              ai={ai.has("expiry_date")}
              placeholder="포장에 적힌 기한"
            />
            {form.expiry_date ? (
              <View style={styles.row}>
                {(Object.keys(EXPIRY_TYPE_LABEL) as ExpiryType[]).map((t) => (
                  <Chip
                    key={t}
                    testID={`chip-type-${t}`}
                    label={EXPIRY_TYPE_LABEL[t]}
                    selected={form.expiry_type === t}
                    highlight={prefill?.highlightExpiryType && form.expiry_type === t}
                    onPress={() => set("expiry_type", t)}
                    style={styles.flex}
                  />
                ))}
              </View>
            ) : null}
            {prefill?.highlightExpiryType && form.expiry_date ? (
              <Text style={type.tiny}>날짜만 적혀 있어서 소비기한으로 넣었어. 맞는지 골라줘</Text>
            ) : null}
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={type.label}>제조일자</Text>
              {ai.has("manufactured_date") ? <Text style={styles.tag}>제조일 인식됨</Text> : null}
            </View>
            <DateField
              testID="input-mfg"
              accessibilityLabel="제조일자"
              value={form.manufactured_date}
              onChange={(v) => set("manufactured_date", v)}
              ai={ai.has("manufactured_date")}
              placeholder="있으면 적어줘"
            />
          </View>

          {mfgOnly || showMyDeadline || form.my_deadline ? (
            <View style={styles.field}>
              <Text style={type.label}>내가 정한 기한{mfgOnly ? " (필수)" : " (선택)"}</Text>
              <DateField
                testID="input-my-deadline"
                accessibilityLabel="내가 정한 기한"
                value={form.my_deadline}
                onChange={(v) => set("my_deadline", v)}
                placeholder="언제까지 먹을래?"
              />
              {form.manufactured_date && mfgOnly ? (
                <QuickDeadline
                  base={form.manufactured_date}
                  value={form.my_deadline}
                  onPick={(d) => set("my_deadline", d)}
                />
              ) : null}
              <Text style={type.tiny}>{copy.noJudge}</Text>
            </View>
          ) : (
            <Pressable onPress={() => setShowMyDeadline(true)} style={styles.linkBtn} accessibilityRole="button">
              <Text style={styles.link}>+ 내가 정한 기한 따로 정하기</Text>
            </Pressable>
          )}

          <View style={styles.row}>
            <View style={[styles.field, styles.flex]}>
              <Text style={type.label}>이름 (필수)</Text>
              <TextInput
                testID="input-name"
                accessibilityLabel="이름"
                value={form.name}
                onChangeText={(v) => set("name", v)}
                placeholder="예) 우유"
                placeholderTextColor={colors.inkMuted}
                style={[styles.input, ai.has("name") && styles.inputAi]}
                maxLength={40}
              />
            </View>
            <View style={[styles.field, styles.flex]}>
              <Text style={type.label}>브랜드</Text>
              <TextInput
                testID="input-brand"
                accessibilityLabel="브랜드"
                value={form.brand}
                onChangeText={(v) => set("brand", v)}
                placeholder="예) 서울우유"
                placeholderTextColor={colors.inkMuted}
                style={[styles.input, ai.has("brand") && styles.inputAi]}
                maxLength={40}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={type.label}>어디에 넣을까?</Text>
            <View style={styles.wrap}>
              {sections.map((s) => (
                <Chip
                  key={s.id}
                  pill
                  testID={`section-${s.name}`}
                  label={s.name}
                  selected={form.section_id === s.id}
                  onPress={() => set("section_id", s.id)}
                />
              ))}
            </View>
          </View>

          <View style={[styles.labelRow, styles.qtyRow]}>
            <Text style={type.label}>수량</Text>
            <View style={styles.stepper}>
              <Pressable
                testID="qty-minus"
                accessibilityRole="button"
                accessibilityLabel="수량 줄이기"
                onPress={() => set("quantity", Math.max(1, form.quantity - 1))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.qty} accessibilityLabel={`수량 ${form.quantity}개`} testID="qty-value">
                {form.quantity}
              </Text>
              <Pressable
                testID="qty-plus"
                accessibilityRole="button"
                accessibilityLabel="수량 늘리기"
                onPress={() => set("quantity", Math.min(99, form.quantity + 1))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
          </View>

          {editId ? (
            <View style={styles.field}>
              <Text style={type.label}>보관 시작일</Text>
              <DateField
                testID="input-stored-since"
                accessibilityLabel="보관 시작일"
                value={form.stored_since}
                onChange={(v) => v && set("stored_since", v)}
                clearable={false}
              />
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {error ? (
            <Text style={styles.error} testID="save-error">
              {error}
            </Text>
          ) : null}
          <Button testID="btn-save" title={editId ? "저장" : "냉장고에 넣기"} disabled={!!error} onPress={save} />
        </View>
      </KeyboardAvoidingView>

      {/* 지난 날짜 확인 팝업 (FR-29) */}
      <Sheet
        center
        visible={!!prefill?.pastDate}
        onClose={() => {}}
        title={prefill?.pastDate ? `${formatMonthDay(prefill.pastDate)}은\n이미 지난 날이야` : ""}
        subtitle="포장지에 날짜만 적혀 있었어. 이 날짜가 뭐야?"
      >
        <Button testID="popup-mfg" title="제조일자야" onPress={() => answerPast("manufactured")} />
        <Button testID="popup-expired" title="기한이 지난 거야" variant="secondary" onPress={() => answerPast("expired")} />
        <Text style={type.tiny}>
          제조일자면 다음 칸에서 언제까지 먹을지 정해줘. 기한이 지났으면 그대로 넣고 &quot;기한 지남&quot;에 보여줄게.
        </Text>
      </Sheet>

      {/* 완료 시트 */}
      <Sheet visible={saved} onClose={done} title={copy.saved}>
        <View style={styles.row}>
          <Button testID="btn-another" title="하나 더 등록" variant="secondary" style={styles.flex} onPress={another} />
          <Button testID="btn-done" title="끝" style={styles.flex} onPress={done} />
        </View>
      </Sheet>

      {move ? (
        <MoveSheet
          name={form.name}
          from={move.from}
          to={move.to}
          onClose={() => setMove(null)}
          onKeep={(stored) => finishMove(stored, null)}
          onSet={(stored, d) => finishMove(stored, d)}
        />
      ) : null}
    </Screen>
  );
}

/** 보관 환경이 바뀌는 섹션 이동 (FR-27). 보관 시작일을 오늘로, 내가 정한 기한은 선택. */
function MoveSheet({
  name,
  from,
  to,
  onClose,
  onKeep,
  onSet,
}: {
  name: string;
  from: Section;
  to: Section;
  onClose: () => void;
  onKeep: (stored: DateString) => void;
  onSet: (stored: DateString, deadline: DateString) => void;
}) {
  const [stored, setStored] = useState(today());
  const [deadline, setDeadline] = useState<DateString | null>(null);
  return (
    <Sheet
      visible
      onClose={onClose}
      testID="move-sheet"
      title={`${name}, ${ENV_LABEL[from.env]} → ${ENV_LABEL[to.env]}으로 옮겼어`}
      subtitle="보관 환경이 바뀌었어. 기한도 새로 정할래?"
    >
      <View style={styles.field}>
        <Text style={type.small}>
          {to.name} 보관 시작일{stored === today() ? " (오늘)" : ""}
        </Text>
        <DateField
          testID="move-stored-since"
          value={stored}
          onChange={(v) => v && setStored(v)}
          clearable={false}
        />
      </View>
      <View style={styles.field}>
        <Text style={type.label}>내가 정한 기한</Text>
        <QuickDeadline base={stored} value={deadline} onPick={setDeadline} testIDPrefix="move-quick" />
      </View>
      <Text style={type.tiny}>{copy.noJudge}</Text>
      <View style={styles.row}>
        <Button testID="move-keep" title="그대로 둘게" variant="secondary" style={styles.flex} onPress={() => onKeep(stored)} />
        <Button
          testID="move-set"
          title="이걸로 정할래"
          style={styles.flex}
          disabled={!deadline}
          onPress={() => deadline && onSet(stored, deadline)}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: 20, paddingBottom: 24, gap: 18 },
  banner: {
    padding: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.brandTint,
    color: colors.brandInk,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  noticeBanner: { backgroundColor: colors.urgentBg, color: colors.urgentFg },
  field: { gap: 8 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tag: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.brandInk,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
  },
  row: { flexDirection: "row", gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: {
    minHeight: 52,
    paddingHorizontal: 12,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  inputAi: { borderWidth: 2, borderColor: colors.brandLine, backgroundColor: colors.brandSoft },
  qtyRow: { justifyContent: "space-between" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 4 },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: { fontSize: 20, color: colors.ink },
  qty: { minWidth: 40, textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  linkBtn: { minHeight: 44, justifyContent: "center" },
  link: { fontFamily: fonts.medium, fontSize: 14, color: colors.link },
  footer: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.overdueFg, textAlign: "center" },
});
