import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { and, eq, gt, notInArray } from "drizzle-orm";
import { DATA_DIR } from "@/data/load";
import { osloDateKey } from "@/lib/dates";
import type { Db } from "@/server/db";
import { schema as s } from "@/server/db";
import {
  LEVELS,
  QUESTIONS_PER_LEVEL,
  juleDates,
  juleRoundNumber,
  type JulePayload,
  type JuleQuestion,
} from "@/lib/julespesial";

const questionSchema = z.object({
  id: z.string().min(3),
  level: z.enum(LEVELS),
  prompt: z.string().min(8),
  options: z.array(z.string().min(1)).length(4),
  answer: z.string().min(1),
  fact: z.string().min(10),
  sources: z.array(z.object({ title: z.string().min(2), url: z.string().url() })).min(1),
});

const daySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  questions: z.array(questionSchema).length(LEVELS.length * QUESTIONS_PER_LEVEL),
});

const fileSchema = z.array(daySchema);

export type JulePuzzle = {
  id: string;
  game: "julespesial";
  kind: "jule-quiz";
  title: string;
  payload: JulePayload;
  difficulty: number;
  quality: number;
  era: number | null;
  tags: string[];
  fingerprint: string;
  sourceRef: string;
};

function toQuestion(raw: z.infer<typeof questionSchema>, date: string): JuleQuestion {
  const unique = new Set(raw.options.map((o) => o.trim().toLocaleLowerCase("nb-NO")));
  if (unique.size !== 4) throw new Error(`Duplicate options: ${raw.id}`);
  const answerIndex = raw.options.indexOf(raw.answer);
  if (answerIndex < 0) throw new Error(`Answer is not among the options: ${raw.id}`);
  if (!raw.id.startsWith(`jul-${date}-`)) throw new Error(`Question id must start with jul-${date}-: ${raw.id}`);
  return {
    id: raw.id,
    level: raw.level,
    prompt: raw.prompt.trim(),
    options: raw.options,
    answerIndex,
    fact: raw.fact.trim(),
    sources: raw.sources,
  };
}

export function loadJuleBank() {
  return fileSchema.parse(JSON.parse(readFileSync(path.join(DATA_DIR, "julespesial.json"), "utf8")));
}

export function buildJulePuzzles(): JulePuzzle[] {
  const bank = loadJuleBank();
  const expected = juleDates();
  if (bank.map((d) => d.date).join() !== expected.join()) {
    throw new Error(`Jule bank must cover each day from ${expected[0]} to ${expected.at(-1)} exactly once.`);
  }
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();
  return bank.map((day) => {
    const questions = day.questions.map((q) => toQuestion(q, day.date));
    for (const level of LEVELS) {
      const n = questions.filter((q) => q.level === level).length;
      if (n !== QUESTIONS_PER_LEVEL) throw new Error(`${day.date} has ${n} ${level} questions, expected ${QUESTIONS_PER_LEVEL}.`);
    }
    for (const q of questions) {
      if (seenIds.has(q.id)) throw new Error(`Duplicate question id: ${q.id}`);
      seenIds.add(q.id);
      const key = q.prompt.trim().toLocaleLowerCase("nb-NO");
      if (seenPrompts.has(key)) throw new Error(`Duplicate prompt: ${q.prompt}`);
      seenPrompts.add(key);
    }
    const number = juleRoundNumber(day.date);
    const fingerprint = questions.map((q) => q.id).join("|");
    const payload: JulePayload = { status: "verified", date: day.date, questions };
    return {
      id: `jule-${day.date}`,
      game: "julespesial" as const,
      kind: "jule-quiz",
      title: `Julespesial #${number}`,
      payload,
      difficulty: 3,
      quality: 5,
      era: Number(day.date.slice(0, 4)),
      tags: [...LEVELS],
      fingerprint,
      sourceRef: "julespesial.json",
    };
  });
}

/** Pin each reviewed day to its calendar date. Never extend the event past 31 December. */
export async function scheduleJuleSpecial(db: Db): Promise<{ upserted: number; scheduled: number }> {
  const puzzles = buildJulePuzzles();
  const rows = puzzles.map((p) => ({
    id: p.id,
    game: p.game,
    kind: p.kind,
    title: p.title,
    payload: p.payload as unknown as Record<string, unknown>,
    difficulty: p.difficulty,
    quality: p.quality,
    era: p.era,
    tags: p.tags,
    fingerprint: p.fingerprint,
    sourceRef: p.sourceRef,
  }));
  // Write each puzzle individually so one day's payload cannot overwrite another.
  // A day that has already opened stays frozen, like the other daily games.
  const today = osloDateKey();
  let upserted = 0;
  for (const row of rows) {
    const date = row.id.slice("jule-".length);
    if (date <= today) {
      const existing = await db.select({ id: s.puzzles.id }).from(s.puzzles).where(eq(s.puzzles.id, row.id));
      if (existing.length) continue;
    }
    await db.insert(s.puzzles).values(row).onConflictDoUpdate({
      target: s.puzzles.id,
      set: {
        eligible: true,
        enabled: true,
        title: row.title,
        payload: row.payload,
        difficulty: row.difficulty,
        quality: row.quality,
        era: row.era,
        tags: row.tags,
        fingerprint: row.fingerprint,
        sourceRef: row.sourceRef,
      },
    });
    upserted++;
  }

  // Unique (game, number) means we cannot upsert 7.12 as round 1 while the old
  // 8.12 row still holds that number. Drop future rows first; opened days stay.
  await db.delete(s.schedule).where(and(eq(s.schedule.game, "julespesial"), gt(s.schedule.date, today)));

  let scheduled = 0;
  for (const puzzle of puzzles) {
    const date = puzzle.payload.date;
    const number = juleRoundNumber(date);
    if (number == null) throw new Error(`Refusing to schedule ${date} outside the Jule window.`);
    const existing = await db
      .select({ date: s.schedule.date, locked: s.schedule.locked, puzzleId: s.schedule.puzzleId })
      .from(s.schedule)
      .where(and(eq(s.schedule.game, "julespesial"), eq(s.schedule.date, date)));
    // Future locked rows may be rewritten (e.g. the window moved); a day that has already opened stays frozen.
    if (existing[0]?.locked && date <= today) continue;
    await db
      .insert(s.schedule)
      .values({ game: "julespesial", date, number, puzzleId: puzzle.id, locked: true })
      .onConflictDoUpdate({
        target: [s.schedule.game, s.schedule.date],
        set: { puzzleId: puzzle.id, number, locked: true },
      });
    scheduled++;
  }
  const keep = juleDates();
  await db.delete(s.schedule).where(and(eq(s.schedule.game, "julespesial"), notInArray(s.schedule.date, keep)));
  return { upserted, scheduled };
}
