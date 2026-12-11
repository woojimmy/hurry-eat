import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { addSection, listSections, removeEmptySection } from "@/db/sections";
import { ENV_LABEL, type Env, type Section } from "@/domain/types";
import { useBoot } from "@/state/boot";
import { finishOnboarding } from "@/state/onboarding";
import { Button } from "@/ui/Button";
import { Chip } from "@/ui/Chip";
import { ProgressDots, Screen } from "@/ui/Screen";
import { Sheet } from "@/ui/Sheet";
import { colors, fonts, radius, type } from "@/ui/theme";
import { useData } from "@/ui/useAsync";

/** 보관 장소 확인. 체크를 푼 기본 섹션은 [시작하기]에서 지운다. */
export default function OnboardingSections() {
  const { setOnboarded } = useBoot();
  const sections = useData(listSections);
  const [off, setOff] = useState<Set<number>>(new Set());
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [env, setEnv] = useState<Env | null>(null);

  if (!sections) return <Screen>{null}</Screen>;
  const keptCount = sections.filter((s) => !off.has(s.id)).length;

  const toggle = (s: Section) => {
    const next = new Set(off);
    if (next.has(s.id)) next.delete(s.id);
    else if (keptCount > 1) next.add(s.id); // 최소 1개는 남긴다
    setOff(next);
  };

  const add = async () => {
    if (!name.trim() || !env) return;
    await addSection(name.trim(), env);
    setAdding(false);
    setName("");
    setEnv(null);
  };

  const start = async () => {
    for (const id of off) await removeEmptySection(id);
    await finishOnboarding(setOnboarded);
  };

  return (
    <Screen>
      <View style={styles.top}>
        <ProgressDots total={5} index={4} />
        <Button title="건너뛰기" variant="ghost" testID="btn-skip" onPress={() => finishOnboarding(setOnboarded)} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.head}>
          <Text style={type.hero} accessibilityRole="header">
            우리 집엔 뭐가 있어?
          </Text>
          <Text style={type.body}>없는 곳은 빼줘. 식품을 넣을 때 고를 칸이야.</Text>
        </View>
        <View style={styles.list}>
          {sections.map((s) => {
            const on = !off.has(s.id);
            return (
              <Pressable
                key={s.id}
                testID={`place-${s.name}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(s)}
                style={[styles.row, on && styles.rowOn]}
              >
                <View style={[styles.box, on && styles.boxOn]}>{on ? <Text style={styles.check}>✓</Text> : null}</View>
                <Text style={styles.name}>{s.name}</Text>
                <Text style={type.small}>
                  {ENV_LABEL[s.env]}
                  {s.alert_enabled ? "" : " · 알림 꺼짐"}
                </Text>
              </Pressable>
            );
          })}
          <Pressable onPress={() => setAdding(true)} style={styles.addBtn} accessibilityRole="button" testID="btn-add-place">
            <Text style={styles.addText}>+ 직접 추가 (예: 베란다)</Text>
          </Pressable>
        </View>
        <Text style={type.small}>
          냉동 칸은 기한 알림이 꺼진 채로 시작해.{"\n"}대신 &quot;냉동 N일째&quot;로 얼마나 있었는지 보여줄게.
        </Text>
      </ScrollView>
      <View style={styles.footer}>
        <Button testID="btn-finish" title="다 됐어! 시작하기" onPress={start} />
      </View>

      <Sheet visible={adding} onClose={() => setAdding(false)} title="새 보관 장소" subtitle="어떤 환경인지 꼭 골라줘">
        <TextInput
          testID="input-place-name"
          value={name}
          onChangeText={setName}
          placeholder="베란다"
          placeholderTextColor={colors.inkMuted}
          style={styles.input}
          maxLength={12}
        />
        <View style={styles.envRow}>
          {(Object.keys(ENV_LABEL) as Env[]).map((e) => (
            <Chip key={e} label={ENV_LABEL[e]} selected={env === e} onPress={() => setEnv(e)} style={styles.flex} />
          ))}
        </View>
        <Button title="추가" disabled={!name.trim() || !env} onPress={add} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  body: { paddingHorizontal: 24, paddingVertical: 16, gap: 24 },
  head: { gap: 8 },
  list: { gap: 8 },
  row: {
    minHeight: 60,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowOn: { borderWidth: 2, borderColor: colors.brandLine, backgroundColor: colors.brandSoft },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#B4B6A8",
    alignItems: "center",
    justifyContent: "center",
  },
  boxOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  check: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  name: { flex: 1, fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  addBtn: {
    minHeight: 56,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.brandLine,
    alignItems: "center",
    justifyContent: "center",
  },
  addText: { fontFamily: fonts.medium, fontSize: 15, color: colors.link },
  footer: { paddingHorizontal: 24, paddingBottom: 16 },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
  },
  envRow: { flexDirection: "row", gap: 8 },
});
