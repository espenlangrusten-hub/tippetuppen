"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EDITION, isNewYear, questions, readSlip, scoreSlip, type QuizSlip } from "@/lib/nyttarsquiz";
import { useOsloDay } from "./useOsloDay";
import s from "./NewYear.module.css";

export function NewYearQuiz() {
  const day = useOsloDay();
  const [slip, setSlip] = useState<QuizSlip | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const nextFocus = useRef(false);
  useEffect(() => {
    try { setSlip(readSlip(localStorage.getItem(EDITION.key))); }
    catch { setSlip(readSlip(null)); setSaveFailed(true); }
  }, []);
  useEffect(() => {
    if (nextFocus.current) { title.current?.focus(); nextFocus.current = false; }
  }, [slip?.cursor]);
  function save(next: QuizSlip) {
    setSlip(next);
    try { localStorage.setItem(EDITION.key, JSON.stringify(next)); }
    catch { setSaveFailed(true); }
  }
  const finished = slip?.cursor === questions.length;
  const q = questions[slip?.cursor ?? 0];
  const choice = slip?.answers[slip.cursor];
  const revealed = choice !== undefined;
  return <article className={s.quizWrap}>
    <div className={s.mast}><Link href="/">← Tippetuppen</Link><span>KAMPPROGRAM / 26–27</span></div>
    <header className={s.quizHead}><p className={s.kicker}>Tippetuppens nyttårsutgave</p><h1>Nyttårsquiz</h1><p>Norges fotballår 2026 · {questions.length} spørsmål · Ingen tidtaking</p></header>
    {!day || !slip ? <p className={s.panel}>Henter kupongen …</p> : !isNewYear(day) ?
      <section className={s.panel}><h2>{day < EDITION.from ? "Snart avspark" : "Sluttfløyta har gått"}</h2><p>Nyttårsquizen spilles fra 30. desember 2026 til og med 3. januar 2027.</p>{finished && <p>Din kupong: {scoreSlip(slip.answers)} av {questions.length} riktige.</p>}<Link className={s.quizCta} href="/#spill">Til dagens spill →</Link></section> : finished ?
      <section className={s.panel}><p className={s.pre}>Resultatkort / Full tid</p><h2 tabIndex={-1} ref={title}>Du fikk {scoreSlip(slip.answers)} av {questions.length} riktige!</h2><p>Godt nytt fotballår! Dette er en bonusrunde uten ligapoeng.</p>
        <details className={s.review}><summary>Se svarene dine</summary><ol>{questions.map((q, i) => <li key={q.scene}><strong>{q.prompt}</strong><p>Ditt svar: {q.options[slip.answers[i]]}. {q.correct === slip.answers[i] ? "Riktig!" : "Fasit: " + q.options[q.correct] + "."}</p></li>)}</ol></details>
        <Link className={s.quizCta} href="/#spill">Spill dagens spill →</Link></section> :
      <section className={s.panel} aria-label="Spørsmål"><p className={s.pre}>Spørsmål {slip.cursor + 1} av {questions.length} · {q.scene}</p>
        <div className={s.dashes} aria-hidden="true">{questions.map((_, i) => <i key={i} data-fill={i <= slip.cursor}/>)}</div>
        <h2 tabIndex={-1} ref={title}>{q.prompt}</h2>
        <div className={s.answers}>{q.options.map((option, i) => <button key={option} disabled={revealed} data-result={revealed ? i === q.correct ? "right" : i === choice ? "wrong" : undefined : undefined} onClick={() => { if (!revealed) save({ ...slip, answers: [...slip.answers, i] }); }}>
          <b aria-hidden="true">{String.fromCharCode(65 + i)}</b>{option}{revealed && i === q.correct && <span>✓ Riktig</span>}{revealed && i === choice && i !== q.correct && <span>✕ Ditt svar</span>}</button>)}</div>
        <div aria-live="polite">{revealed && <div className={s.reveal}><strong>{choice === q.correct ? "Riktig!" : "Ikke helt."}</strong> {q.fact} <a href={q.source} target="_blank" rel="noreferrer">Kilde: {q.source.includes("fifa.com") ? "FIFA" : "NFF"}</a></div>}</div>
        {revealed && <button className={s.quizCta} onClick={() => { nextFocus.current = true; save({ ...slip, cursor: slip.cursor + 1 }); }}>{slip.cursor + 1 === questions.length ? "Se resultat" : "Neste spørsmål"} →</button>}
      </section>}
    <footer className={s.fine}>Bonusspill uten ligapoeng. {saveFailed ? "Nettleseren kunne ikke lagre kupongen." : "Kupongen lagres på denne enheten."}</footer>
  </article>;
}
