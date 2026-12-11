import { StyleSheet, Text } from "react-native";

import type { Group } from "@/domain/deadline";

import { colors, type } from "./theme";

const tone: Record<Group, { bg: string; fg: string }> = {
  overdue: { bg: colors.overdueBg, fg: colors.overdueFg },
  urgent: { bg: colors.urgentBg, fg: colors.urgentFg },
  calm: { bg: colors.calmBg, fg: colors.calmFg },
};

export function Badge({ label, group }: { label: string; group: Group }) {
  const t = tone[group];
  return <Text style={[styles.badge, { backgroundColor: t.bg, color: t.fg }]}>{label}</Text>;
}

export function groupColors(group: Group) {
  return tone[group];
}

const styles = StyleSheet.create({
  badge: {
    ...type.badge,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
});
