"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { apiPost, apiBeacon } from "@/lib/api";
import { storedUser } from "@/lib/auth";
import { formatDateNo, osloDateKey } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";
import { addRecord } from "@/lib/storage";
import {
  LEVELS,
  LEVEL_LABEL,
  MAX_DAY_POINTS,
  POINTS_PER_CORRECT,
  isJuleOpen,
  type JuleLevel,
  type JuleResponse,
} from "@/lib/julespesial";
import s from "./Julespesial.module.css";

type Reply = JuleResponse | { ok: false; error: string };

export function JulespesialGame() {
  const [game, setGame] = useState<JuleResponse | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shareText, setShareText] = useState("");
  const [restart, setRestart] = useState(0);
  const [newDay, setNewDay] = useState(false);
  const [closed, setClosed] = useState(false);
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const recorded = useRef("");

  useEffect(() => {
    let active = true;
    if (!isJuleOpen(osloDateKey())) {
      setClosed(true);
      return;
    }
    const user = storedUser();
    const key = `tt-jule-attempt:${user?.id ?? "guest"}`;
    let attemptId: string | undefined;
    try { attemptId = localStorage.getItem(key) ?? undefined; } catch { /* optional */ }
    apiPost<Reply>("/julespesial/start", { attemptId }).then((r) => {
      if (!active) return;
      if (!r.ok) {
        if (r.error === "closed") { setClosed(true); return; }
        setError(
          r.error === "no-round" ? "Dagens julerunde er ikke klar ennå. Prøv igjen litt senere."
          : r.error === "unauthorised" ? "Innloggingen har utløpt. Logg inn på nytt for å spille."
          : "Dagens runde kunne ikke åpnes.",
        );
        return;
      }
      try { localStorage.setItem(key, r.attemptId); } catch { /* optional */ }
      setGame(r); setError(""); setNewDay(false); setChoice(null);
      apiBeacon({ name: "game_start", game: "julespesial" });
    }).catch(() => { if (active) setError("Fikk ikke kontakt med julerunden. Prøv igjen."); });
    return () => { active = false; };
  }, [restart]);

  useEffect(() => {
    if (!game || !game.complete || recorded.current === game.attemptId) return;
    recorded.current = game.attemptId;
    addRecord("julespesial", {
      date: game.date,
      won: game.points === MAX_DAY_POINTS,
      score: game.points,
      archive: false,
      completedAt: new Date().toISOString(),
    });
    apiBeacon({ name: "game_complete", game: "julespesial", props: { score: game.points } });
  }, [game]);

  const act = useCallback(async (action: "select" | "answer" | "next" | "hub", level?: JuleLevel) => {
    if (!game || pending.current) return;
    pending.current = true; setBusy(true); setError("");
    try {
      const r = await apiPost<Reply>(`/julespesial/${action}`, {
        attemptId: game.attemptId,
        ...(action === "select" || action === "answer" || action === "next" ? { level: level ?? game.current } : {}),
        ...(action === "answer" || action === "next" ? { index: game.index } : {}),
        ...(action === "answer" ? { option: choice } : {}),
      });
      if (!r.ok) {
        if (r.error === "day-changed") { setNewDay(true); setError("En ny dag har begynt. Åpne dagens runde for å spille videre."); }
        else if (r.error === "closed") { setClosed(true); }
        else if (r.error === "unauthorised" || r.error === "not-found") setError("Innloggingen er endret. Åpne runden på nytt eller logg inn igjen.");
        else setError("Svaret kunne ikke lagres. Prøv igjen.");
        return;
      }
      setGame(r);
      setChoice(null);
      if (action === "next" || action === "select" || action === "hub") requestAnimationFrame(() => heading.current?.focus());
    } catch {
      setError("Forbindelsen ble brutt. Prøv igjen – svaret teller bare én gang.");
    } finally {
      pending.current = false; setBusy(false);
    }
  }, [game, choice]);

  const share = async () => {
    if (!game) return;
    const text = `Julespesial #${game.number} · ${game.date}\n${LEVELS.map((level) => `${LEVEL_LABEL[level]}: ${game.levels[level].correct}/5`).join(" · ")}\n${game.points}/100 poeng\n${SITE_URL}/julespesial/`;
    try { await navigator.clipboard.writeText(text); setShareText("Resultatet er kopiert!"); }
    catch { setShareText(text); }
  };

  const reveal = game?.phase === "reveal";
  const playing = !!game?.current && game.phase !== "done" && !game.complete;
  const last = game?.reveal;

  return (
    <div className={s.shell}>
      <div className={s.ribbon} aria-hidden="true" />
      <div className={s.flakes} aria-hidden="true" />
      <Link className={s.back} href="/">← Alle spill</Link>
      <div className={s.stage}>
        <header className={s.header}>
          <div>
            <p className={s.kicker}>Julespesial · 8.–31. desember</p>
            <h1>Jule<span>spesial</span></h1>
            <p>Fem lette, fem middels og fem vanskelige spørsmål. Poengene teller i månedsligaen.</p>
          </div>
          <span className={s.holly} aria-hidden="true" />
          <div className={s.score} aria-label={`${game?.points ?? 0} poeng`}>
            <strong>{game?.points ?? 0}</strong>
            <span>POENG</span>
          </div>
        </header>

        {closed && (
          <section className={s.closed}>
            <h2>Julespesialen er stengt</h2>
            <p>Julespesialen går fra 8. til 31. desember 2026. Utenom denne perioden vises den ikke på forsiden.</p>
            <Link className={s.primary} href="/" style={{ marginTop: 22, maxWidth: 280 }}>Til forsiden</Link>
          </section>
        )}

        {!closed && !game && !error && (
          <div className={s.loading} role="status">
            <span className={s.badge}>DAGENS RUNDE</span>
            <h2>De femten julespørsmålene lastes inn …</h2>
            <div /><div /><div />
          </div>
        )}

        {error && (
          <div className={s.error} role="alert">
            <p>{error}</p>
            <button onClick={() => { setGame(null); setError(""); setRestart((n) => n + 1); }}>{newDay ? "Åpne dagens runde" : "Åpne runden på nytt"}</button>
            <Link href="/liga/#login">Logg inn</Link>
          </div>
        )}

        {game && !playing && !game.complete && (
          <section>
            <p className={s.badge}>DAGENS RUNDE #{game.number} · {formatDateNo(game.date)}</p>
            <h2 ref={heading} tabIndex={-1} className={s.question}>Velg vanskelighetsgrad</h2>
            <div className={s.levels}>
              {LEVELS.map((level) => {
                const row = game.levels[level];
                return (
                  <button
                    key={level}
                    className={`${s.level} ${row.status === "done" ? s.done : row.status === "in_progress" ? s.inProgress : ""}`}
                    disabled={busy || newDay || row.status === "done"}
                    onClick={() => void act("select", level)}
                  >
                    <strong>{row.label}</strong>
                    <p>Fem spørsmål · {POINTS_PER_CORRECT[level]} poeng per riktig svar · maks {row.maxPoints} poeng</p>
                    <small>
                      {row.status === "done" ? `Fullført · ${row.correct}/5 · ${row.points} poeng` : row.status === "in_progress" ? `Spill videre · ${row.answered}/5` : "Ikke spilt ennå"}
                    </small>
                  </button>
                );
              })}
            </div>
            <p className={s.note}>Du kan spille alle tre nivåene samme dag. Et fullført nivå kan ikke spilles på nytt.</p>
            <details className={s.rules}>
              <summary>Slik spiller du</summary>
              <p>Hver dag kommer det femten nye fotballspørsmål: fem lette (4 poeng hver), fem middels (6 hver) og fem vanskelige (10 hver). Til sammen gir det maks 100 ligapoeng.</p>
              <p>Logg inn før du starter, så havner poengene i månedsligaen. Fasiten vises etter hvert svar.</p>
            </details>
          </section>
        )}

        {game && playing && (
          <section className={s.panel} aria-busy={busy}>
            <div className={s.progress}>
              <span>{LEVEL_LABEL[game.current!].toUpperCase()} · SPØRSMÅL {game.index + 1} AV 5</span>
              <ol aria-label="Fremdrift">
                {[0, 1, 2, 3, 4].map((i) => {
                  const past = game.currentAnswers[i];
                  const cls = past ? (past.correct ? s.correctStep : s.wrongStep) : game.index === i ? s.activeStep : "";
                  return (
                    <li key={i} aria-current={game.index === i && !past ? "step" : undefined} className={cls}>
                      {past ? (past.correct ? "✓" : "×") : i + 1}
                    </li>
                  );
                })}
              </ol>
            </div>
            <div className={s.badge}>{LEVEL_LABEL[game.current!]} · SPØRSMÅL {game.index + 1} AV 5</div>
            <h2 ref={heading} tabIndex={-1} className={s.question}>{game.question?.prompt}</h2>
            <div className={s.options} role="group" aria-label="Svaralternativer">
              {game.question?.options.map((option, i) => {
                const correct = reveal && game.reveal?.answerIndex === i;
                const wrong = reveal && last && last.option === i && !last.correct;
                return (
                  <button
                    key={i}
                    disabled={busy || reveal || newDay}
                    aria-pressed={!reveal && choice === i}
                    onClick={() => setChoice(i)}
                    className={`${s.option} ${choice === i && !reveal ? s.selected : ""} ${correct ? s.correct : ""} ${wrong ? s.wrong : ""}`}
                  >
                    <span className={s.letter}>{correct ? "✓" : wrong ? "×" : "ABCD"[i]}</span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
            {reveal && game.reveal ? (
              <div className={s.reveal} role="status">
                <div className={s.revealTitle}>
                  <strong>{game.reveal.correct ? "Riktig!" : "Riktig svar:"} {game.reveal.answer}</strong>
                  <b>{game.reveal.delta > 0 ? "+" : ""}{game.reveal.delta} poeng</b>
                </div>
                <p>{game.reveal.fact}</p>
                <details>
                  <summary>Se kilde</summary>
                  {game.reveal.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>)}
                </details>
                <button className={s.primary} disabled={busy || newDay} onClick={() => void act("next", game.current!)}>
                  {game.index === 4 ? "Tilbake til nivåvalget" : "Neste spørsmål"} →
                </button>
              </div>
            ) : (
              <>
                <button className={s.primary} disabled={choice === null || busy || newDay} onClick={() => void act("answer", game.current!)}>
                  {busy ? "Lagrer …" : "Lås svaret"}
                </button>
                <p className={s.note}>{choice === null ? "Velg et svar først" : `Riktig svar gir ${POINTS_PER_CORRECT[game.current!]} poeng.`}</p>
              </>
            )}
          </section>
        )}

        {game && game.complete && (
          <section className={s.results}>
            <span className={s.badge}>JULERUNDEN ER FULLFØRT</span>
            <h2>{game.points === 100 ? "Full pott!" : game.points >= 50 ? "Sterk runde!" : "Nye spørsmål i morgen!"}</h2>
            <div className={s.finalScore}>{game.points}<span>/100 poeng</span></div>
            <p>{LEVELS.map((level) => `${LEVEL_LABEL[level]} ${game.levels[level].correct}/5`).join(" · ")}</p>
            <p className={s.rankNote}>{game.ranked ? "Poengene er registrert i månedsligaen." : "Du spilte som gjest. Logg inn før neste runde for å samle ligapoeng."}</p>
            <div className={s.recap}>
              {game.recap.map((q, i) => (
                <details key={`${q.level}-${i}`}>
                  <summary>
                    <span className={q.correct ? s.yes : s.no}>{q.correct ? "✓" : "×"}</span>
                    {LEVEL_LABEL[q.level]} · Spørsmål {(i % 5) + 1}
                    <strong>{q.delta > 0 ? "+" : ""}{q.delta} p</strong>
                  </summary>
                  <p>{q.prompt}</p>
                  <b>{q.answer}</b>
                  <p>{q.fact}</p>
                </details>
              ))}
            </div>
            <button className={s.primary} onClick={() => void share()}>Del resultatet ↗</button>
            {shareText && <p className={s.shareText} role="status">{shareText}</p>}
            <div className={s.resultLinks}><Link href="/liga/">Se månedsligaen →</Link><Link href="/">Flere spill →</Link></div>
            <p className={s.note}>Nye spørsmål kl. 00.00 norsk tid · til og med 31. desember</p>
          </section>
        )}
      </div>
    </div>
  );
}
