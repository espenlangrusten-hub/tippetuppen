/** Standalone holiday edition: never recorded as a daily or ranked game. */
export const EDITION = { from: "2026-12-30", through: "2027-01-03", label: "30. des. – 3. jan.", key: "tt1:nyttarsquiz:2026-27:v1" } as const;
export const isNewYear = (osloDay: string) => osloDay >= EDITION.from && osloDay <= EDITION.through;

const nff = "https://www.fotball.no";
const vm = nff + "/landslag/norge-a-herrer/vm-2026/";
const senegal = "https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/norway-senegal-match-report-highlights";
const england = nff + "/landslag/norge-a-herrer/2026/norge-moter/";
export const questions = [
  { scene: "Avspark", prompt: "Hvem møtte Norge i sin første kamp i herre-VM i 2026?", options: ["Senegal", "Irak", "Frankrike", "Marokko"], correct: 1, fact: "Irak ventet i åpningskampen. Norge vant 4–1.", source: senegal },
  { scene: "Tilbakeblikk", prompt: "Før sommeren 2026: Når spilte Norge sist i et VM-sluttspill for menn?", options: ["1994", "2002", "2006", "1998"], correct: 3, fact: "I Frankrike i 1998 slo Norge Brasil og gikk videre til åttedelsfinalen.", source: vm },
  { scene: "Gjennombruddet", prompt: "Hvem sendte Norge i ledelsen mot Senegal like før pause?", options: ["Marcus Holmgren Pedersen", "Erling Braut Haaland", "Antonio Nusa", "Alexander Sørloth"], correct: 0, fact: "Holmgren Pedersen utnyttet en feil i forsvaret og scoret i det 43. minutt. Norge vant 3–2.", source: senegal },
  { scene: "Utslagsrunden", prompt: "Norge vant 2–1 i Dallas i den første utslagsrunden. Hvem sto på motsatt banehalvdel?", options: ["Ghana", "Mexico", "Elfenbenskysten", "Senegal"], correct: 2, fact: "Norge slo Elfenbenskysten i Dallas 30. juni.", source: nff + "/fotballdata/turnering/hjem/?fiksId=39899&underside=kamper" },
  { scene: "Reprisen", prompt: "Hvilket landslag tapte 2–1 for Norge i både herre-VM 1998 og herre-VM 2026?", options: ["Italia", "Brasil", "Marokko", "Skottland"], correct: 1, fact: "I 1998 skjedde det i Marseille. I 2026 slo Norge Brasil på New York/New Jersey Stadium.", source: nff + "/fotballdata/kamp/?fiksId=9209359" },
  { scene: "Kvartfinalen", prompt: "Hvem skrudde ballen i krysset og ga Norge ledelsen i VM-kvartfinalen mot England?", options: ["Oscar Bobb", "Martin Ødegaard", "Jens Petter Hauge", "Andreas Schjelderup"], correct: 3, fact: "Schjelderup scoret i det 36. minutt i Miami. England vant etter ekstraomganger.", source: nff + "/landslag/mesterskap/mesterskapsside-vm-2026/artikkeloversikt/kamp/england-kampen/" },
  { scene: "Høstsesongen", prompt: "I hvilken by avsluttet Norge gruppespillet i Nations League med en 3–2-seier?", options: ["København", "Lisboa", "Oslo", "Cardiff"], correct: 0, fact: "Norge slo Danmark i Parken og ble nummer to i gruppa.", source: england },
  { scene: "På overtid", prompt: "Hvem ble trukket som Norges motstander i kvartfinalen i Nations League våren 2027?", options: ["Portugal", "Spania", "England", "Tyskland"], correct: 2, fact: "Trekningen ga Norge et nytt møte med England, først på Ullevaal og så på Wembley.", source: england },
] as const;

export type QuizSlip = { answers: number[]; cursor: number };
export function readSlip(raw: string | null): QuizSlip {
  const empty = { answers: [], cursor: 0 };
  try {
    if (!raw) return empty;
    const x = JSON.parse(raw);
    if (!Array.isArray(x?.answers) || x.answers.length > questions.length ||
        x.answers.some((a: unknown) => !Number.isInteger(a) || Number(a) < 0 || Number(a) >= 4) ||
        !Number.isInteger(x.cursor) || x.cursor < 0 ||
        (x.cursor !== x.answers.length && x.cursor !== x.answers.length - 1)) return empty;
    return { answers: x.answers, cursor: x.cursor };
  } catch { return empty; }
}
export const scoreSlip = (answers: number[]) => answers.reduce((sum, a, i) => sum + Number(a === questions[i]?.correct), 0);
