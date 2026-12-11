import DateTimePicker from "@react-native-community/datetimepicker";
import dayjs from "dayjs";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { copy } from "@/copy/ko";
import { addDays, formatMonthDay, formatTime } from "@/domain/date";
import { NOTIFY_OFFSETS, type NotifyOffset } from "@/domain/types";

import { Button } from "./Button";
import { colors, fonts, radius, type } from "./theme";

interface Props {
  offsets: NotifyOffset[];
  time: string;
  onChange: (next: { offsets: NotifyOffset[]; time: string }) => void;
}

const EXAMPLE_DEADLINE = "2026-11-05";

/** 알림 시점(복수 선택) + 시간. 첫 실행과 설정에서 함께 쓴다. */
export function NotifyEditor({ offsets, time, onChange }: Props) {
  const [picking, setPicking] = useState(false);

  const toggle = (v: NotifyOffset) => {
    const next = offsets.includes(v) ? offsets.filter((o) => o !== v) : [...offsets, v];
    onChange({ offsets: next.sort((a, b) => a - b), time });
  };

  const example = [...offsets]
    .sort((a, b) => b - a)
    .map((o) => formatMonthDay(addDays(EXAMPLE_DEADLINE, -o)))
    .join(", ");

  return (
    <View style={styles.wrap}>
      <View style={styles.list} accessibilityLabel="알림 시점">
        {NOTIFY_OFFSETS.map((o) => {
          const on = offsets.includes(o.value);
          return (
            <Pressable
              key={o.value}
              testID={`offset-${o.value}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => toggle(o.value)}
              style={[styles.opt, on && styles.optOn]}
            >
              <Text style={styles.optLabel}>{o.label}</Text>
              <View style={[styles.box, on && styles.boxOn]}>{on ? <Text style={styles.check}>✓</Text> : null}</View>
            </Pressable>
          );
        })}
      </View>
      {offsets.length === 0 ? (
        <Text style={styles.warn} testID="offset-warning">
          {copy.pickOneOffset}
        </Text>
      ) : null}

      <View style={styles.timeRow}>
        <Text style={type.label}>몇 시에?</Text>
        <Button testID="btn-time" compact variant="secondary" title={formatTime(time)} onPress={() => setPicking(true)} />
      </View>
      {picking ? (
        <DateTimePicker
          value={dayjs(`2000-01-01T${time}`).toDate()}
          mode="time"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(e, d) => {
            setPicking(false);
            if (e.type === "set" && d) onChange({ offsets, time: dayjs(d).format("HH:mm") });
          }}
        />
      ) : null}

      {offsets.length > 0 ? (
        <Text style={type.small}>
          예) 두부 기한이 {formatMonthDay(EXAMPLE_DEADLINE)}이면{"\n"}
          {example} {formatTime(time)}에 알려줘.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  list: { gap: 8 },
  opt: {
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optOn: { borderWidth: 2, borderColor: colors.brandLine, backgroundColor: colors.brandSoft },
  optLabel: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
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
  warn: { fontFamily: fonts.medium, fontSize: 14, color: colors.overdueFg },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
