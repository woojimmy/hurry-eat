import { addQuickOffset, diffDays } from "../date";
import { ddayLabel, effectiveDeadline, groupForHome } from "../deadline";

import { basicItems, makeItem, sections, TODAY } from "./fixtures";

const sectionMap = new Map(sections.map((s) => [s.id, s]));

describe("effectiveDeadline", () => {
  it("내가 정한 기한이 있으면 그 값을 쓴다", () => {
    expect(effectiveDeadline({ my_deadline: "2026-11-30", expiry_date: "2026-11-03" })).toBe("2026-11-30");
    expect(effectiveDeadline({ my_deadline: null, expiry_date: "2026-11-03" })).toBe("2026-11-03");
  });
});

describe("ddayLabel", () => {
  it.each([
    [0, "오늘"],
    [1, "D-1"],
    [-2, "D+2"],
  ])("%d → %s", (d, label) => expect(ddayLabel(d)).toBe(label));
});

describe("groupForHome (E2E-LIST-01)", () => {
  const groups = groupForHome(basicItems, sectionMap, TODAY, 3);
  const view = (g: string) =>
    groups.find((x) => x.group === g)!.items.map((it) => `${it.name} ${it.view.badge}`);

  it("기한 지남 / 얼른먹어 / 여유 있음으로 나눈다", () => {
    expect(groups.map((g) => g.group)).toEqual(["overdue", "urgent", "calm"]);
    expect(view("overdue")).toEqual(["요거트 D+2"]);
    expect(view("urgent")).toEqual(["두부 D-1", "계란 D-3"]);
    expect(view("calm")).toEqual(["우유 D-4", "배추김치 D-15", "다진 소고기 냉동 12일째"]);
  });

  it("내가 정한 기한이 표시 기한보다 우선한다 (E2E-LIST-04)", () => {
    const yogurt = makeItem({ id: 1, name: "요거트", expiry_date: "2026-11-03", my_deadline: "2026-11-30" });
    const [g] = groupForHome([yogurt], sectionMap, TODAY, 3);
    expect(g.group).toBe("calm");
  });

  it("알림 꺼진 섹션은 기한이 지나도 기한 지남으로 가지 않는다 (LIST-02)", () => {
    const beef = groups.flatMap((g) => g.items).find((it) => it.name === "다진 소고기")!;
    expect(beef.view.group).toBe("calm");
    expect(beef.view.quiet).toBe(true);
  });
});

describe("addQuickOffset (REG-06)", () => {
  it("제조일 10/20에 +1개월 → 11/20", () => {
    expect(addQuickOffset("2026-10-20", "1m")).toBe("2026-11-20");
    expect(addQuickOffset("2026-11-05", "7d")).toBe("2026-11-12");
    expect(addQuickOffset("2026-01-31", "1m")).toBe("2026-02-28");
  });

  it("diffDays", () => {
    expect(diffDays("2026-11-06", "2026-11-05")).toBe(1);
    expect(diffDays("2026-11-03", "2026-11-05")).toBe(-2);
  });
});
