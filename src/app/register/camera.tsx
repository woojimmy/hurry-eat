import { CameraView, useCameraPermissions } from "expo-camera";
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View, type LayoutRectangle } from "react-native";

import { recognize } from "@/ai/recognize";
import { getRemainingToday } from "@/ai/usageLimit";
import { copy } from "@/copy/ko";
import { inferDates } from "@/domain/dateInference";
import { today } from "@/e2e/clock";
import { getAiFixture } from "@/e2e/mode";
import { registerDraft } from "@/state/registerDraft";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { colors, fonts, radius } from "@/ui/theme";

const BOX_HEIGHT = 120;
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const MAX_WIDTH = 1024;

const FAIL_COPY = {
  limit: copy.aiLimit,
  offline: copy.aiOffline,
  busy: copy.aiBusy,
  failed: copy.aiFailed,
  unavailable: copy.aiUnavailable,
} as const;

/** 미리보기(cover)에서 보이는 가이드 박스를 원본 사진 좌표로 옮긴다. 위아래로 조금 여유를 둔다. */
function boxToPhotoRect(view: LayoutRectangle, box: LayoutRectangle, photo: { width: number; height: number }) {
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  const offX = (photo.width * scale - view.width) / 2;
  const offY = (photo.height * scale - view.height) / 2;
  const padX = box.width * 0.05;
  const padY = box.height * 0.2;
  const x = Math.max(0, (box.x - padX + offX) / scale);
  const y = Math.max(0, (box.y - padY + offY) / scale);
  const w = Math.min(photo.width - x, (box.width + padX * 2) / scale);
  const h = Math.min(photo.height - y, (box.height + padY * 2) / scale);
  return { originX: Math.round(x), originY: Math.round(y), width: Math.round(w), height: Math.round(h) };
}

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [focused, setFocused] = useState(true);
  const viewRect = useRef<LayoutRectangle | null>(null);
  const boxRect = useRef<LayoutRectangle | null>(null);
  const [loadingText, setLoadingText] = useState(copy.recognizing[0]);

  // 카메라 미리보기는 화면이 보일 때만 켠다.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setBusy(false);
      getRemainingToday().then(setRemaining);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    if (permission?.status === "undetermined") requestPermission();
  }, [permission?.status, requestPermission]);

  const goConfirm = () => router.push("/register/confirm");

  const manual = () => {
    registerDraft.setPending(null, null);
    goConfirm();
  };

  const shoot = async () => {
    if (busy) return;
    setLoadingText(copy.recognizing[Math.floor(Math.random() * copy.recognizing.length)]);
    setBusy(true);
    let photoUri: string | null = null;
    let croppedUri: string | null = null;
    try {
      let base64 = "";
      // E2E 모드의 AI fixture는 실제 사진이 필요 없다.
      if (!getAiFixture()) {
        if (!camera.current || !viewRect.current || !boxRect.current) throw new Error("camera not ready");
        const photo = await camera.current.takePictureAsync({ quality: 0.9, shutterSound: false });
        photoUri = photo.uri;
        const rect = boxToPhotoRect(viewRect.current, boxRect.current, photo);
        const ctx = ImageManipulator.manipulate(photo.uri).crop(rect);
        if (rect.width > MAX_WIDTH) ctx.resize({ width: MAX_WIDTH, height: null });
        const image = await ctx.renderAsync();
        const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
        croppedUri = saved.uri;
        base64 = saved.base64 ?? "";
      }
      const res = await recognize(base64);
      if (res.ok) {
        registerDraft.setPending(inferDates(res.data, today()), null);
      } else {
        registerDraft.setPending(null, FAIL_COPY[res.reason]);
      }
    } catch (e) {
      console.warn("촬영 실패", e);
      registerDraft.setPending(null, copy.aiFailed);
    } finally {
      // 사진은 인식에만 쓰고 기기에 남기지 않는다.
      for (const uri of [photoUri, croppedUri]) {
        if (!uri) continue;
        try {
          new File(uri).delete();
        } catch {}
      }
    }
    goConfirm();
  };

  const denied = permission != null && !permission.granted && permission.status !== "undetermined";

  return (
    <Screen dark>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          onPress={() => router.back()}
          style={styles.iconBtn}
        >
          <Text style={styles.close}>✕</Text>
        </Pressable>
        {remaining != null ? (
          <Text style={styles.remaining} testID="ai-remaining">
            오늘 인식 {remaining}회 남음
          </Text>
        ) : null}
      </View>

      <View
        style={styles.preview}
        onLayout={(e) => {
          viewRect.current = e.nativeEvent.layout;
        }}
      >
        {permission?.granted && focused ? (
          <CameraView
            ref={camera}
            style={StyleSheet.absoluteFill}
            facing="back"
            onCameraReady={() => setReady(true)}
            animateShutter={false}
          />
        ) : null}

        {permission?.granted ? (
          <View style={styles.overlay} pointerEvents="none">
            <Text style={styles.guideText}>날짜를 이 칸에 맞춰줘</Text>
            <View
              style={styles.box}
              onLayout={(e) => {
                // overlay가 preview를 꽉 채우므로 그대로 preview 좌표다.
                boxRect.current = e.nativeEvent.layout;
              }}
            />
            <Text style={styles.tip}>이 칸 안만 잘라서 읽어요{"\n"}반짝이는 비닐은 살짝 기울이면 잘 보여</Text>
          </View>
        ) : denied ? (
          <View style={styles.denied}>
            <Text style={styles.guideText}>{copy.cameraDenied}</Text>
            <Button
              title="카메라 허용하기"
              compact
              onPress={async () => {
                // 다시 묻지 못하는 상태면 시스템 설정으로 보낸다.
                const res = await requestPermission();
                if (!res.granted && !res.canAskAgain) Linking.openSettings();
              }}
            />
          </View>
        ) : null}

        {busy ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.brand} size="large" />
            <Text style={styles.loadingText}>{loadingText}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <Pressable
          testID="btn-manual"
          accessibilityRole="button"
          onPress={manual}
          style={styles.manual}
          disabled={busy}
        >
          <Text style={styles.manualText}>직접 입력</Text>
        </Pressable>
        <Pressable
          testID="btn-shoot"
          accessibilityRole="button"
          accessibilityLabel="촬영"
          onPress={shoot}
          disabled={busy || (!getAiFixture() && (!permission?.granted || !ready))}
          style={({ pressed }) => [styles.shutter, pressed && { opacity: 0.7 }]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
        <View style={styles.manual} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 8 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  close: { color: colors.surface, fontSize: 22 },
  remaining: { color: "#D3D1C7", fontFamily: fonts.regular, fontSize: 13, paddingRight: 12 },
  preview: { flex: 1, backgroundColor: "#2A2926", overflow: "hidden" },
  overlay: { ...fill, alignItems: "center", justifyContent: "center", gap: 20 },
  guideText: { color: colors.surface, fontFamily: fonts.medium, fontSize: 18, textAlign: "center" },
  box: {
    width: "80%",
    maxWidth: 320,
    height: BOX_HEIGHT,
    borderWidth: 3,
    borderColor: colors.brand,
    borderRadius: radius.md,
  },
  tip: { color: "#D3D1C7", fontFamily: fonts.regular, fontSize: 13, textAlign: "center", lineHeight: 20 },
  denied: { ...fill, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  loading: {
    ...fill,
    backgroundColor: "rgba(20,20,19,0.75)",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  loadingText: { color: colors.surface, fontFamily: fonts.medium, fontSize: 17 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24, paddingVertical: 28 },
  manual: { width: 88, minHeight: 44, justifyContent: "center" },
  manualText: { color: colors.brand, fontFamily: fonts.medium, fontSize: 15 },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.surface },
});
