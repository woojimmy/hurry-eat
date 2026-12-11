import { basicItems, sections } from "@/domain/__tests__/fixtures";
import { DEFAULT_NOTIFY } from "@/domain/types";

import { planNotifications } from "../plan";

const at = (s: string) => new Date(s);
const summary = (plan: ReturnType<typeof planNotifications>) =>
  plan.map((p) => `${p.date.slice(5)} ${p.items.map((i) => i.name).join("·")}`);

describe("planNotifications (NOTI-01)", () => {
  it("하루 1개씩 묶어 예약한다 (E2E-NOTI-01)", () => {
    const plan = planNotifications(basicItems, sections, DEFAULT_NOTIFY, at("2026-11-05T08:00"));
    expect(summary(plan)).toEqual([
      "11-05 두부·계란",
      "11-06 우유",
      "11-07 계란",
      "11-08 우유",
      "11-17 배추김치",
    ]);
    expect(plan.every((p) => p.fireAt.getHours() === 9 && p.fireAt.getMinutes() === 0)).toBe(true);
    // 다진 소고기(냉동, 알림 꺼짐)는 어디에도 없다
    expect(plan.flatMap((p) => p.items).some((i) => i.name === "다진 소고기")).toBe(false);
    // 그날 기준 기한 지난 식품을 한 줄로 덧붙인다 (11/05엔 요거트 1개)
    expect(plan[0].overdueCount).toBe(1);
    expect(plan[0].body).toContain("기한 지난 것도 1개");
    expect(plan[0].title).toBe("오늘 챙길 거 2개 있어!");
  });

  it("오늘 알림 시간이 지났으면 오늘은 건너뛴다 (E2E-NOTI-02)", () => {
    const plan = planNotifications(basicItems, sections, DEFAULT_NOTIFY, at("2026-11-05T10:00"));
    expect(plan[0].date).toBe("2026-11-06");
  });

  it("처리한 식품은 빠진다 (E2E-NOTI-03)", () => {
    const items = basicItems.map((it) => (it.name === "두부" ? { ...it, status: "done" as const } : it));
    const plan = planNotifications(items, sections, DEFAULT_NOTIFY, at("2026-11-05T08:00"));
    expect(summary(plan)[0]).toBe("11-05 계란");
    expect(plan[0].title).toBe("계란 3일 남았어");
  });

  it("당일 시점을 추가하면 알림이 늘어난다 (E2E-NOTI-05)", () => {
    const plan = planNotifications(
      basicItems,
      sections,
      { ...DEFAULT_NOTIFY, offsets: [0, 1, 3] },
      at("2026-11-05T08:00"),
    );
    expect(summary(plan)).toEqual([
      "11-05 두부·계란",
      "11-06 두부·우유",
      "11-07 계란",
      "11-08 계란·우유",
      "11-09 우유",
      "11-17 배추김치",
    ]);
  });

  it("알림을 끄면 예약 0개 (E2E-NOTI-06)", () => {
    expect(planNotifications(basicItems, sections, { ...DEFAULT_NOTIFY, enabled: false }, at("2026-11-05T08:00"))).toEqual([]);
  });

  it("기한 지남만 남으면 알림이 없다 (E2E-NOTI-07)", () => {
    const onlyOverdue = basicItems.filter((it) => it.name === "요거트");
    expect(planNotifications(onlyOverdue, sections, DEFAULT_NOTIFY, at("2026-11-05T08:00"))).toEqual([]);
  });

  it("한 개짜리 알림 문구는 받침에 맞춰 부른다", () => {
    const items = basicItems.filter((it) => it.name === "두부");
    const plan = planNotifications(items, sections, DEFAULT_NOTIFY, at("2026-11-05T08:00"));
    expect(plan[0].title).toBe("두부야 내일이 마지막이래");
  });
});
