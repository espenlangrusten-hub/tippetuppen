import Image from "next/image";
import Link from "next/link";
import { EDITION, questions } from "@/lib/nyttarsquiz";
import { BASE_PATH } from "@/lib/site";
import s from "./NewYear.module.css";

export function NewYearHero() {
  return <section className={s.cover} aria-labelledby="edition-title">
    <div className={s.folio}><span>TT / KAMPPROGRAM</span><span>SPESIALUTGAVE · NR. 01</span></div>
    <div className={s.spread}>
      <div className={s.coverCopy}>
        <p className={s.kicker}>Nyttårsutgaven <i/> 2026 / 27</p>
        <h1 id="edition-title">For et <em>fotballår!</em></h1>
        <p className={s.ingress}>Fra avspark mot Irak til dramaet i Miami. Hvor godt husker du Norges fotballår 2026?</p>
        <div className={s.actions}><Link href="/nyttarsquiz/" className={s.gold}>Spill nyttårsquizen <span aria-hidden="true">→</span></Link><Link href="#spill" className={s.secondary}>Dagens spill ↓</Link></div>
        <p className={s.meta}>{questions.length} spørsmål <span>·</span> Ingen tidtaking <span>·</span> Gratis</p>
      </div>
      <figure className={s.poster}><div className={s.printHead}><span>TIPPETUPPENS STADION</span><b>★ ★ ★</b></div>
        <Image src={BASE_PATH + "/design/nyttarsstadion.svg"} width={640} height={310} alt="" priority />
        <figcaption><span>TRIBUNEBILLETT / FELT N</span><strong>{EDITION.label}</strong><i aria-hidden="true"/></figcaption>
      </figure>
    </div>
  </section>;
}
