import { describe, expect, it } from "vitest";
import { EDITION, isNewYear, questions, readSlip, scoreSlip } from "../src/lib/nyttarsquiz";
import { osloDateKey } from "../src/lib/dates";

describe("Nyttårsutgaven 2026/27", () => {
  it("opens and closes at Oslo midnight exactly once", () => {
    for (const [instant, open] of [
      ["2026-12-29T22:59:59Z", false], ["2026-12-29T23:00:00Z", true],
      ["2026-12-31T23:00:00Z", true], ["2027-01-03T22:59:59Z", true],
      ["2027-01-03T23:00:00Z", false], ["2027-12-31T12:00:00Z", false],
    ] as const) expect(isNewYear(osloDateKey(new Date(instant)))).toBe(open);
  });
  it("uses a unique edition key and eight distinct sourced questions", () => {
    expect(EDITION.key).toBe("tt1:nyttarsquiz:2026-27:v1");
    expect(questions).toHaveLength(8);
    expect(new Set(questions.map(q => q.prompt)).size).toBe(8);
    for (const q of questions) {
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.correct]).toBeTruthy();
      expect(new URL(q.source).hostname).toMatch(/^www\.(fifa\.com|fotball\.no)$/);
    }
    expect(scoreSlip(questions.map(q => q.correct))).toBe(8);
    expect(scoreSlip(questions.map(q => (q.correct+1)%4))).toBe(0);
  });
  it("resumes the selected answer, next question and final result, not corrupt values", () => {
    for (const slip of [{answers:[0],cursor:0}, {answers:[0],cursor:1}, {answers:questions.map(q=>q.correct),cursor:8}]) {
      expect(readSlip(JSON.stringify(slip))).toEqual(slip);
    }
    for (const raw of [null, "", "{", "{}", "null", '{"answers":[6],"cursor":1}', '{"answers":[],"cursor":8}', '{"answers":[2,1],"cursor":0}']) {
      expect(readSlip(raw)).toEqual({ answers: [], cursor: 0 });
    }
  });
});
