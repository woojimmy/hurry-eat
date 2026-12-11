import { AI_FIXTURES } from "@/ai/fixtures";

import { inferDates, resolvePastDate, type AiRecognition } from "../dateInference";

import { TODAY } from "./fixtures";

const fx = (name: string) => AI_FIXTURES[name] as AiRecognition;

describe("inferDates (FR-29)", () => {
  it("글자가 함께 있으면 그대로 쓴다 (E2E-REG-01)", () => {
    const p = inferDates(fx("use_by_future"), TODAY);
    expect(p).toMatchObject({
      expiry_date: "2026-11-12",
      expiry_type: "use_by",
      name: "우유",
      brand: "서울우유",
      date_source: "printed_label",
    });
    expect(p.pastDate).toBeUndefined();
    expect(p.aiFields).toEqual(expect.arrayContaining(["name", "brand", "expiry_date"]));
  });

  it("날짜만 있고 오늘 이전이면 팝업을 띄운다 (E2E-REG-06/07)", () => {
    const p = inferDates(fx("date_only_past"), TODAY);
    expect(p.pastDate).toBe("2026-10-20");
    expect(p.expiry_date).toBeUndefined();

    const mfg = resolvePastDate(p, "manufactured");
    expect(mfg.manufactured_date).toBe("2026-10-20");
    expect(mfg.expiry_date).toBeUndefined();
    expect(mfg.pastDate).toBeUndefined();

    const expired = resolvePastDate(p, "expired");
    expect(expired.expiry_date).toBe("2026-10-20");
    expect(expired.expiry_type).toBe("use_by");
  });

  it("제조일자 글자가 있으면 팝업 없이 제조일자로 넣는다 (E2E-REG-08)", () => {
    const p = inferDates(fx("mfg_printed"), TODAY);
    expect(p.pastDate).toBeUndefined();
    expect(p.manufactured_date).toBe("2026-10-20");
    expect(p.expiry_date).toBeUndefined();
  });

  it("제조일자와 소비기한이 둘 다 있으면 둘 다 넣는다 (E2E-REG-09)", () => {
    const p = inferDates(fx("mfg_and_use_by"), TODAY);
    expect(p).toMatchObject({ expiry_date: "2026-11-10", manufactured_date: "2026-10-20" });
  });

  it("오늘 날짜만 있으면 소비기한으로 추정하고 종류를 강조한다 (E2E-REG-10)", () => {
    const p = inferDates(fx("date_only_today"), TODAY);
    expect(p).toMatchObject({ expiry_date: TODAY, expiry_type: "use_by", highlightExpiryType: true });
    expect(p.pastDate).toBeUndefined();
  });
});
