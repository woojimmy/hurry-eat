import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import dayjs from "dayjs";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { formatDate, isDateString, toDateString, type DateString } from "@/domain/date";
import { isTextDateInput } from "@/e2e/mode";
import { today } from "@/e2e/clock";

import { colors, fonts, radius } from "./theme";

interface Props {
  value: DateString | null;
  onChange: (v: DateString | null) => void;
  placeholder?: string;
  /** AI가 채운 칸 (연두 테두리) */
  ai?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  clearable?: boolean;
}

/** 탭하면 달력이 뜨는 날짜 칸. E2E 모드에서는 텍스트(YYYY-MM-DD)로 입력한다. */
export function DateField({ value, onChange, placeholder = "날짜 고르기", ai, testID, accessibilityLabel, clearable = true }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(value ?? "");

  if (isTextDateInput()) {
    return (
      <TextInput
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        value={text === "" || isDateString(text) ? (value ?? "") : text}
        placeholder="YYYY-MM-DD"
        onChangeText={(t) => {
          setText(t);
          onChange(isDateString(t) ? t : null);
        }}
        style={[styles.box, styles.input, ai && styles.ai]}
      />
    );
  }

  const handle = (e: DateTimePickerEvent, d?: Date) => {
    if (Platform.OS === "android") setOpen(false);
    if (e.type === "set" && d) onChange(toDateString(d));
  };

  return (
    <View>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="날짜를 고를 수 있어요"
        onPress={() => setOpen(true)}
        style={[styles.box, ai && styles.ai]}
      >
        <Text style={[styles.value, !value && styles.placeholder]}>{value ? formatDate(value) : placeholder}</Text>
        {value && clearable ? (
          <Pressable
            accessibilityLabel="날짜 지우기"
            hitSlop={10}
            onPress={() => onChange(null)}
            style={styles.clear}
          >
            <Text style={styles.clearText}>×</Text>
          </Pressable>
        ) : null}
      </Pressable>
      {open ? (
        <DateTimePicker
          value={value ? dayjs(value).toDate() : dayjs(today()).toDate()}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={handle}
          locale="ko-KR"
        />
      ) : null}
      {open && Platform.OS === "ios" ? (
        <Pressable onPress={() => setOpen(false)} style={styles.done}>
          <Text style={styles.doneText}>완료</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
  },
  input: { fontFamily: fonts.regular, fontSize: 18, color: colors.ink },
  ai: { borderWidth: 2, borderColor: colors.brandLine, backgroundColor: colors.brandSoft },
  value: { flex: 1, fontFamily: fonts.medium, fontSize: 18, color: colors.ink },
  placeholder: { color: colors.inkMuted, fontFamily: fonts.regular, fontSize: 16 },
  clear: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  clearText: { fontSize: 22, color: colors.inkMuted },
  done: { alignSelf: "flex-end", padding: 12 },
  doneText: { fontFamily: fonts.bold, color: colors.link, fontSize: 16 },
});
