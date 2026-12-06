import type { Metadata } from "next";
import { JulespesialGame } from "./JulespesialGame";

export const metadata: Metadata = {
  title: "Julespesial – 15 fotballspørsmål om dagen",
  description: "Julespesial på Tippetuppen: hver dag fem lette, fem middels og fem vanskelige fotballspørsmål. Poengene teller i ligaen. Fra 8. til 31. desember 2026.",
  alternates: { canonical: "/julespesial" },
};

export default function Page() {
  return <JulespesialGame />;
}
