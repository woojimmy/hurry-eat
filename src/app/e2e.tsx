import dayjs from "dayjs";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { setNow } from "@/e2e/clock";
import { E2E_ENABLED, setAiFixture, setTextDateInput } from "@/e2e/mode";
import { resetData, seed } from "@/e2e/seed";
import { useBoot } from "@/state/boot";
import { onDataChanged } from "@/state/events";
import { Screen } from "@/ui/Screen";

/**
 * E2E 딥링크 (개발·테스트 빌드 전용)
 *   hurryeat://e2e?today=2026-11-05T08:00  앱이 보는 "지금"을 고정
 *   hurryeat://e2e?ai=use_by_future         Gemini 대신 fixture 응답
 *   hurryeat://e2e?reset=1&seed=basic       데이터 초기화 후 시드
 */
export default function E2E() {
  const params = useLocalSearchParams<{ today?: string; ai?: string; reset?: string; seed?: string }>();
  const { setOnboarded } = useBoot();
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!E2E_ENABLED) return;
    (async () => {
      setTextDateInput(true);
      if (params.today && dayjs(params.today).isValid()) setNow(dayjs(params.today).toDate());
      if (params.ai !== undefined) setAiFixture(params.ai || null);
      if (params.reset === "1") {
        await resetData();
        setOnboarded(true);
      }
      if (params.seed) await seed(params.seed);
      onDataChanged();
      setDone(true);
    })().catch((e) => {
      console.error("E2E 설정 실패", e);
      setDone(true);
    });
  }, [params.today, params.ai, params.reset, params.seed, setOnboarded]);

  return done || !E2E_ENABLED ? <Redirect href="/" /> : <Screen>{null}</Screen>;
}
