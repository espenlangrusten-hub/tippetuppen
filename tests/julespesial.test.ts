import { describe, expect, it } from "vitest";
import {
  LEVELS,
  MAX_DAY_POINTS,
  POINTS_PER_CORRECT,
  QUESTIONS_PER_LEVEL,
  JULE_END,
  JULE_START,
  advanceJule,
  dayComplete,
  initialJuleState,
  isJuleOpen,
  isJuleSeason,
  publicJuleState,
  juleDates,
  julePoints,
  juleRoundNumber,
  juleTotal,
  type JulePayload,
  type JuleState,
} from "../src/lib/julespesial";

function payload(): JulePayload {
  return {
    status: "verified",
    date: "2026-12-15",
    questions: LEVELS.flatMap((level) =>
      Array.from({ length: QUESTIONS_PER_LEVEL }, (_, i) => ({
        id: `secret-${level}-${i}`,
        level,
        prompt: `Spørsmål ${level} ${i}`,
        options: ["A", "B", "C", "D"],
        answerIndex: 2,
        fact: "SECRET_FACT",
        sources: [{ title: "SECRET_SOURCE", url: "https://example.com/secret" }],
      })),
    ),
  };
}

function playLevel(state: JuleState, level: "lett" | "middels" | "vanskelig", correct: boolean[]) {
  const p = payload();
  expect(advanceJule(state, p, { action: "select", level })).toBe(true);
  correct.forEach((ok, i) => {
    expect(advanceJule(state, p, { action: "answer", level, index: i, option: ok ? 2 : 0 })).toBe(true);
    expect(advanceJule(state, p, { action: "next", level, index: i })).toBe(true);
  });
}

describe("Julespesial period", () => {
  it("is open from 7 through 30 December 2026 and hidden otherwise", () => {
    expect(isJuleOpen("2026-12-06")).toBe(false);
    expect(isJuleOpen("2026-12-07")).toBe(true);
    expect(isJuleOpen("2026-12-24")).toBe(true);
    expect(isJuleOpen("2026-12-30")).toBe(true);
    expect(isJuleOpen("2026-12-31")).toBe(false);
    expect(isJuleOpen("2027-01-01")).toBe(false);
    expect(isJuleOpen("2025-12-24")).toBe(false);
    expect(isJuleOpen("not-a-date")).toBe(false);
    expect(juleRoundNumber("2026-12-06")).toBeNull();
    expect(juleRoundNumber("2026-12-07")).toBe(1);
    expect(juleRoundNumber("2026-12-30")).toBe(24);
    expect(juleRoundNumber("2026-12-31")).toBeNull();
    const days = juleDates();
    expect(days).toHaveLength(24);
    expect(days[0]).toBe(JULE_START);
    expect(days.at(-1)).toBe(JULE_END);
  });

  it("shows seasonal decor from 6 December and removes it automatically on 1 January", () => {
    expect(isJuleSeason("2026-12-05")).toBe(false);
    expect(isJuleSeason("2026-12-06")).toBe(true);
    expect(isJuleSeason("2026-12-31")).toBe(true);
    expect(isJuleSeason("2027-01-01")).toBe(false);
  });
});

describe("Julespesial scoring and level choice", () => {
  it("awards 4/6/10 points per correct answer and 100 for a perfect day", () => {
    const state = initialJuleState();
    playLevel(state, "lett", [true, true, true, true, true]);
    playLevel(state, "middels", [true, true, true, true, true]);
    playLevel(state, "vanskelig", [true, true, true, true, true]);
    expect(juleTotal(state)).toBe(MAX_DAY_POINTS);
    expect(julePoints(state)).toBe(100);
    expect(dayComplete(state)).toBe(true);
  });

  it("lets a player finish one level and later play the others, without rescoring a finished level", () => {
    const state = initialJuleState();
    const p = payload();
    playLevel(state, "lett", [true, true, false, true, false]);
    expect(julePoints(state)).toBe(3 * POINTS_PER_CORRECT.lett);
    expect(advanceJule(state, p, { action: "select", level: "lett" })).toBe(true);
    expect(advanceJule(state, p, { action: "answer", level: "lett", index: 0, option: 2 })).toBe(false);
    expect(advanceJule(state, p, { action: "hub" })).toBe(true);
    playLevel(state, "vanskelig", [true, false, true, true, true]);
    expect(julePoints(state)).toBe(3 * 4 + 4 * 10);
    expect(dayComplete(state)).toBe(false);
  });

  it("rejects a mid-round jump to another level, a double answer and a stale next", () => {
    const state = initialJuleState();
    const p = payload();
    expect(advanceJule(state, p, { action: "select", level: "middels" })).toBe(true);
    expect(advanceJule(state, p, { action: "answer", level: "middels", index: 0, option: 9 })).toBe(false);
    expect(advanceJule(state, p, { action: "answer", level: "middels", index: 0, option: 2 })).toBe(true);
    expect(advanceJule(state, p, { action: "answer", level: "middels", index: 0, option: 1 })).toBe(false);
    expect(state.levels.middels?.answers).toHaveLength(1);
    expect(advanceJule(state, p, { action: "select", level: "lett" })).toBe(false);
    expect(advanceJule(state, p, { action: "hub" })).toBe(false);
    expect(advanceJule(state, p, { action: "next", level: "middels", index: 0 })).toBe(true);
    expect(advanceJule(state, p, { action: "next", level: "middels", index: 0 })).toBe(false);
    expect(advanceJule(state, p, { action: "hub" })).toBe(true);
    expect(state.current).toBeNull();
  });

  it("does not leak answers, facts, sources or internal ids on the question screen", () => {
    const state = initialJuleState();
    const p = payload();
    advanceJule(state, p, { action: "select", level: "vanskelig" });
    const view = JSON.stringify(publicJuleState(state, p));
    expect(view).not.toMatch(/SECRET|secret-|answerIndex/);
    expect(view).toContain("Spørsmål vanskelig 0");
    expect(view).not.toContain("Spørsmål vanskelig 1");
    advanceJule(state, p, { action: "answer", level: "vanskelig", index: 0, option: 2 });
    const revealed = publicJuleState(state, p);
    expect(revealed.reveal?.answer).toBe("C");
    expect(revealed.reveal?.fact).toBe("SECRET_FACT");
    expect(revealed.reveal?.delta).toBe(10);
  });
});
