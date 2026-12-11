import { StyleSheet, type TextStyle } from "react-native";

/** 브랜드: 셀러리 (기획서 3장 색 토큰) */
export const colors = {
  brand: "#C2E15E",
  brandTint: "#ECF5C8",
  brandSoft: "#F6FAE6",
  brandLine: "#9CBF2F",
  brandInk: "#3A4512",
  link: "#4F5E12",
  ink: "#26281F",
  inkMuted: "#5E6153",
  bg: "#FBFCF5",
  surface: "#FFFFFF",
  border: "#E6E8DC",
  divider: "#EFF1E6",
  overdueBg: "#FDE3E3",
  overdueFg: "#A1271B",
  urgentBg: "#FFEBD6",
  urgentFg: "#8A3B00",
  calmBg: "#EFF1E6",
  calmFg: "#4A4C40",
  dotOff: "#D9DCCD",
  scrim: "rgba(38, 40, 31, 0.5)",
  camera: "#141413",
} as const;

/** Black Han Sans는 굵기가 하나뿐이라 fontWeight를 지정하지 않는다. */
export const fonts = {
  display: "BlackHanSans",
  regular: "Pretendard",
  medium: "Pretendard-Medium",
  bold: "Pretendard-Bold",
} as const;

export const fontAssets = {
  [fonts.display]: require("@expo-google-fonts/black-han-sans/400Regular/BlackHanSans_400Regular.ttf"),
  [fonts.regular]: require("../../assets/fonts/Pretendard-Regular.otf"),
  [fonts.medium]: require("../../assets/fonts/Pretendard-Medium.otf"),
  [fonts.bold]: require("../../assets/fonts/Pretendard-Bold.otf"),
};

const display = (size: number): TextStyle => ({ fontFamily: fonts.display, fontSize: size, color: colors.ink });

export const type = StyleSheet.create({
  logo: display(28),
  title: display(22),
  hero: { ...display(30), lineHeight: 38 },
  badge: display(14),
  button: display(18),
  body: { fontFamily: fonts.regular, fontSize: 16, color: colors.ink, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkMuted, lineHeight: 19 },
  tiny: { fontFamily: fonts.regular, fontSize: 12, color: colors.inkMuted, lineHeight: 18 },
  section: { fontFamily: fonts.bold, fontSize: 14, color: colors.inkMuted },
});

export const radius = { sm: 10, md: 12, lg: 14, xl: 16, sheet: 20 } as const;
