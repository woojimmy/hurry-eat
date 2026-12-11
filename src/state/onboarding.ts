import { router } from "expo-router";

import { saveNotifySettings, setSetting } from "@/db/settings";
import { DEFAULT_NOTIFY } from "@/domain/types";
import { onDataChanged } from "@/state/events";

/** 첫 실행을 끝낸다. 건너뛴 단계는 기본값(1일 전 + 3일 전, 오전 9시, 섹션 4개)이 이미 들어 있다. */
export async function finishOnboarding(setOnboarded: (v: boolean) => void, options: { applyDefaults?: boolean } = {}) {
  if (options.applyDefaults) await saveNotifySettings(DEFAULT_NOTIFY);
  await setSetting("onboarding_done", "1");
  setOnboarded(true);
  onDataChanged();
  // 첫 실행 화면들을 스택에서 걷어내고 홈만 남긴다.
  if (router.canDismiss()) router.dismissAll();
  router.replace("/");
}
