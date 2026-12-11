import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { initAi } from "@/ai/recognize";
import { getDb } from "@/db/client";
import { getSetting } from "@/db/settings";
import { ensureChannel, rescheduleNotifications } from "@/notifications/schedule";
import { BootContext } from "@/state/boot";
import { onDataChanged, setAfterDataChange } from "@/state/events";
import { SnackbarProvider } from "@/ui/Snackbar";
import { colors, fontAssets } from "@/ui/theme";

SplashScreen.preventAutoHideAsync();
setAfterDataChange(rescheduleNotifications);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  // DB 초기화 + 첫 실행 여부
  useEffect(() => {
    (async () => {
      await getDb();
      setOnboarded((await getSetting("onboarding_done")) === "1");
      await ensureChannel().catch(() => {});
      initAi();
      onDataChanged(); // 앱을 열 때마다 14일치 알림을 다시 맞춘다
    })().catch((e) => {
      console.error("앱 초기화 실패", e);
      setOnboarded(true);
    });
  }, []);

  // 앱으로 돌아올 때 날짜가 바뀌었을 수 있으니 화면과 알림을 새로 계산한다.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && onDataChanged());
    return () => sub.remove();
  }, []);

  // 알림을 누르면 홈으로 (v1)
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(() => router.navigate("/"));
    return () => sub.remove();
  }, []);

  const ready = (fontsLoaded || fontError != null) && onboarded != null;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  const boot = useMemo(() => ({ onboarded: !!onboarded, setOnboarded }), [onboarded]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BootContext.Provider value={boot}>
          <SnackbarProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
                animation: "slide_from_right",
              }}
            >
              <Stack.Screen name="register/camera" options={{ animation: "slide_from_bottom" }} />
            </Stack>
          </SnackbarProvider>
        </BootContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
