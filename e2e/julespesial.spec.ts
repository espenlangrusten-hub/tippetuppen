import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import { mkdirSync, accessSync, constants } from "node:fs";

const PREFERRED_OUT = "/workspace/einstein/tippetuppen-julespesial/screenshots-e2e";
const FROZEN = "2026-12-15T12:00:00+01:00";

function shotDir() {
  try {
    mkdirSync(PREFERRED_OUT, { recursive: true });
    accessSync(PREFERRED_OUT, constants.W_OK);
    return PREFERRED_OUT;
  } catch {
    const fallback = path.join(process.cwd(), "test-results", "jule-shots");
    mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

function shot(name: string, project: string) {
  return path.join(shotDir(), `${name}-${project}.png`);
}

function hub() {
  return {
    ok: true,
    attemptId: "e2e-jul-1",
    date: "2026-12-15",
    number: 9,
    ranked: false,
    userId: null,
    open: true,
    current: null,
    phase: "hub",
    index: 0,
    total: 15,
    points: 0,
    complete: false,
    levels: {
      lett: { label: "Lett", pointsEach: 4, maxPoints: 20, status: "open", answered: 0, correct: 0, points: 0 },
      middels: { label: "Middels", pointsEach: 6, maxPoints: 30, status: "open", answered: 0, correct: 0, points: 0 },
      vanskelig: { label: "Vanskelig", pointsEach: 10, maxPoints: 50, status: "open", answered: 0, correct: 0, points: 0 },
    },
    question: null,
    currentAnswers: [],
    reveal: null,
  };
}

function quiz() {
  return {
    ...hub(),
    current: "lett",
    phase: "question",
    index: 0,
    levels: {
      ...hub().levels,
      lett: { label: "Lett", pointsEach: 4, maxPoints: 20, status: "in_progress", answered: 0, correct: 0, points: 0 },
    },
    question: {
      level: "lett",
      prompt: "På hvilken dato spilles den tradisjonelle Boxing Day-runden i engelsk fotball?",
      options: ["24. desember", "26. desember", "27. desember", "25. desember"],
      category: "Lett",
    },
  };
}

async function freezeAndMock(page: Page, mode: "hub" | "quiz") {
  await page.clock.install({ time: new Date(FROZEN) });
  await page.route("**/api/julespesial/start", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(mode === "quiz" ? quiz() : hub()) });
  });
  await page.route("**/api/julespesial/select", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(quiz()) });
  });
  await page.route("**/api/events", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "{\"ok\":true}" });
  });
}

test.describe("Julespesial visuals", () => {
  test("home hides the entrance outside the period", async ({ page }, info) => {
    await page.clock.install({ time: new Date("2026-12-05T12:00:00+01:00") });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Julespesial/ })).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/xmas-season/);
    await expect(page.getByText("Juletid")).toHaveCount(0);
    await page.screenshot({ path: shot("home-outside", info.project.name), fullPage: true });
  });

  test("home shows seasonal design on 6 December, but not the quiz entrance", async ({ page }, info) => {
    await page.clock.install({ time: new Date("2026-12-06T12:00:00+01:00") });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Julespesial/ })).toHaveCount(0);
    await expect(page.locator("html")).toHaveClass(/xmas-season/);
    await expect(page.getByText("Juletid").first()).toBeVisible();
    await page.screenshot({ path: shot("home-season-before-open", info.project.name), fullPage: true });
  });

  test("home shows the Julespesial entrance in period, then level select and a quiz page", async ({ page }, info) => {
    await freezeAndMock(page, "hub");
    await page.goto("/");
    const entrance = page.getByRole("link", { name: /Spill Julespesialen/ });
    await expect(entrance).toBeVisible();
    await expect(page.getByRole("heading", { name: /Jule/ })).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/xmas-season/);
    await expect(page.getByText("Juletid").first()).toBeVisible();
    await page.screenshot({ path: shot("home-xmas", info.project.name), fullPage: true });
    await page.screenshot({ path: shot("home-season", info.project.name), fullPage: true });

    await page.goto("/julespesial/");
    await expect(page.getByRole("heading", { name: "Velg vanskelighetsgrad" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Lett/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Middels/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Vanskelig/ })).toBeVisible();
    await page.screenshot({ path: shot("level-select", info.project.name), fullPage: true });
  });

  test("quiz page reuses Trener Genius typography and a question panel", async ({ page }, info) => {
    await freezeAndMock(page, "quiz");
    await page.goto("/julespesial/");
    await expect(page.getByRole("heading", { level: 1, name: /Jule/ })).toBeVisible();
    await expect(page.getByText(/Boxing Day|SPØRSMÅL 1 AV 5|Lett/i).first()).toBeVisible();
    await page.screenshot({ path: shot("quiz-page", info.project.name), fullPage: true });

    await page.goto("/trener-genius/");
    await page.screenshot({ path: shot("trener-genius-ref", info.project.name), fullPage: true });
  });

  test("site-wide season chrome appears on the home page and a regular game", async ({ page }, info) => {
    await page.clock.install({ time: new Date(FROZEN) });
    await page.goto("/straffespark/");
    await expect(page.locator("html")).toHaveClass(/xmas-season/);
    await expect(page.getByText(/Julerunde|Juletid/).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Straffespark/ })).toBeVisible();
    await page.screenshot({ path: shot("game-season", info.project.name), fullPage: true });
  });
});
