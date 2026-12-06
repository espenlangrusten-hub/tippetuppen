import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LEVELS, QUESTIONS_PER_LEVEL, juleDates } from "../src/lib/julespesial";
import { loadJuleBank } from "../src/server/puzzles/julespesial";

type Prompted = { prompt?: string };

function promptsFrom(file: string): string[] {
  const raw = JSON.parse(readFileSync(path.join(process.cwd(), "data/source", file), "utf8")) as unknown;
  const out: string[] = [];
  const walk = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") {
      const rec = value as Prompted;
      if (typeof rec.prompt === "string") out.push(rec.prompt);
      Object.values(value as Record<string, unknown>).forEach(walk);
    }
  };
  walk(raw);
  return out;
}

function norm(text: string): string {
  return text.toLocaleLowerCase("nb-NO").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

describe("Julespesial question bank", () => {
  const bank = loadJuleBank();
  const expected = juleDates();

  it("covers each day from 8 to 31 December 2026 with 15 questions, five per level", () => {
    expect(bank.map((d) => d.date)).toEqual(expected);
    expect(expected).toHaveLength(24);
    expect(expected[0]).toBe("2026-12-08");
    expect(expected.at(-1)).toBe("2026-12-31");
    for (const day of bank) {
      expect(day.questions).toHaveLength(LEVELS.length * QUESTIONS_PER_LEVEL);
      for (const level of LEVELS) {
        expect(day.questions.filter((q) => q.level === level)).toHaveLength(QUESTIONS_PER_LEVEL);
      }
    }
  });

  it("has unique ids, four distinct options, the answer among them, and at least one source URL", () => {
    const ids = new Set<string>();
    for (const day of bank) {
      for (const q of day.questions) {
        expect(q.id.startsWith(`jul-${day.date}-`)).toBe(true);
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map((o) => o.trim().toLocaleLowerCase("nb-NO"))).size).toBe(4);
        expect(q.options).toContain(q.answer);
        expect(q.prompt.trim().length).toBeGreaterThan(8);
        expect(q.fact.trim().length).toBeGreaterThan(10);
        expect(q.sources.length).toBeGreaterThan(0);
        for (const source of q.sources) {
          expect(source.title.trim().length).toBeGreaterThan(1);
          expect(source.url).toMatch(/^https?:\/\//);
        }
      }
    }
    expect(ids.size).toBe(360);
  });

  it("does not repeat prompts inside the bank or against Straffespark and Trener Genius", () => {
    const seen = new Map<string, string>();
    for (const day of bank) {
      for (const q of day.questions) {
        const key = norm(q.prompt);
        expect(seen.has(key), `internal duplicate: ${q.prompt} / ${seen.get(key)}`).toBe(false);
        seen.set(key, q.id);
      }
    }
    const existing = new Set(
      [...promptsFrom("straffespark.json"), ...promptsFrom("trenerquiz.json"), ...promptsFrom("kjappen.json")].map(norm),
    );
    for (const day of bank) {
      for (const q of day.questions) {
        expect(existing.has(norm(q.prompt)), `pool clash: ${q.prompt}`).toBe(false);
      }
    }
  });

  it("does not invert the winner in «slo X» questions", () => {
    // Cause: "Hvilket land/lag slo X" treats X as the object (the loser).
    // Several items were written as if X were the subject ("who did X beat"),
    // so the fact correctly said X won while no option was right.
    const start = /^(Hvilket|Hvilken)\s+.+\s+slo(?:\s+ut)?\s+/u;
    const forbidden = [
      "Hvilket land slo Norge 2–1 i 1981",
      "Hvilket land slo Norge i bronsefinalen i OL 1936",
      "Hvilket vertsland slo Norge 2–0 i OL-kvartfinalen 1936",
      "Hvilket land slo Norge 2–0 i VM-finalen for kvinner i 1995",
      "Hvilket lag slo Real Madrid i Champions League-finalen 2024",
      "Hvilket tyrkisk lag slo Rosenborg ut",
    ];
    for (const day of bank) {
      for (const q of day.questions) {
        for (const bad of forbidden) {
          expect(q.prompt.startsWith(bad), `${q.id} still has inverted prompt`).toBe(false);
        }
        const m = q.prompt.match(start);
        if (!m) continue;
        const rest = q.prompt.slice(m[0].length);
        const obj = rest.split(/\s+\d|[?,]|\s+i\s/)[0]?.trim();
        if (!obj) continue;
        const escaped = obj.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const factSaysObjectWon = new RegExp(`^${escaped}\\s+(vant|slo)\\b`, "u").test(q.fact);
        expect(
          factSaysObjectWon,
          `inverted subject ${q.id}: prompt treats «${obj}» as loser, but fact says they won. Q: ${q.prompt} F: ${q.fact}`,
        ).toBe(false);
      }
    }
  });

  it("keeps the share of items where the correct option is uniquely longest around 25%", () => {
    let unique = 0;
    let amongLongest = 0;
    let total = 0;
    for (const day of bank) {
      for (const q of day.questions) {
        total += 1;
        const lengths = q.options.map((option) => option.length);
        const longest = Math.max(...lengths);
        if (q.answer.length === longest) {
          amongLongest += 1;
          if (lengths.filter((length) => length === longest).length === 1) {
            unique += 1;
          }
        }
      }
    }
    expect(total).toBe(360);
    const share = unique / total;
    expect(share).toBeGreaterThanOrEqual(0.2);
    expect(share).toBeLessThanOrEqual(0.3);
    // Ties should be rare, so "correct is among the longest" stays close to the unique share.
    expect(amongLongest / total).toBeLessThanOrEqual(0.35);
  });

});
