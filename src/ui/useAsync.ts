import { useEffect, useState } from "react";

import { useDataVersion } from "@/state/events";

/** 데이터가 바뀔 때마다 다시 불러오는 비동기 로더. */
export function useData<T>(load: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const version = useDataVersion();
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let alive = true;
    load()
      .then((v) => alive && setValue(v))
      .catch((e) => console.warn("불러오기 실패", e));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);
  return value;
}
