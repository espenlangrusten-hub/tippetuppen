import { test, expect } from "@playwright/test";
import { questions } from "../src/lib/nyttarsquiz";

test("fra forsiden til utfylt nyttårskupong, også etter oppfriskning", async ({ page }, info) => {
  await page.clock.install({ time: new Date("2026-12-31T12:00:00+01:00") });
  await page.goto("/");
  const cta = page.getByRole("link", {name:"Spill nyttårsquizen"});
  await expect(cta).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/xmas-season/);
  await expect(page.getByRole("link", {name:"Spill dagens XI"})).toBeVisible();
  await expect(page.getByRole("link", {name:/Spill Julespesialen/})).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath("nyttarsforside-" + info.project.name + ".png")});
  await cta.click();
  await expect(page).toHaveURL(/\/nyttarsquiz\/$/);
  await expect(page.getByText("Spørsmål 1 av 8", {exact:false})).toBeVisible();
  await page.screenshot({path:info.outputPath("nyttarsquiz-" + info.project.name + ".png")});
  for (const [i, q] of questions.entries()) {
    const option = i === 1 ? (q.correct + 1) % 4 : q.correct;
    await page.getByRole("button", {name:q.options[option], exact:true}).click();
    const next = page.getByRole("button", {name:i === 7 ? "Se resultat" : "Neste spørsmål", exact:false});
    if (i===0) { await page.reload(); await expect(page.getByRole("link", {name:"Kilde: FIFA"})).toBeVisible(); }
    await next.click();
  }
  await expect(page.getByRole("heading", {name:"Du fikk 7 av 8 riktige!"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", {name:"Du fikk 7 av 8 riktige!"})).toBeVisible();
  await page.getByText("Se svarene dine").click();
  await expect(page.getByText(/Ditt svar: 1994. Fasit: 1998/)).toBeVisible();
  await page.getByRole("link", {name:"Spill dagens spill"}).click();
  await expect(page).toHaveURL(/\/#spill$/);
});

test("siste julerunde er tilgjengelig 30. desember; nyttårsutgaven forsvinner ved midnatt 4. januar", async ({page})=>{
  await page.clock.install({time:new Date("2026-12-30T12:00:00+01:00")});
  await page.goto("/");
  await expect(page.getByRole("link",{name:"Spill nyttårsquizen"})).toBeVisible();
  await expect(page.getByRole("link",{name:/Siste julerunde/})).toHaveAttribute("href","/julespesial/");
  await page.clock.setSystemTime(new Date("2027-01-03T23:59:57+01:00"));
  await page.reload();
  await expect(page.getByRole("link",{name:"Spill nyttårsquizen"})).toBeVisible();
  await page.clock.fastForward(6000);
  await expect(page.getByRole("link",{name:"Spill nyttårsquizen"})).toHaveCount(0);
  await page.goto("/nyttarsquiz/");
  await expect(page.getByRole("heading",{name:"Sluttfløyta har gått"})).toBeVisible();
});
