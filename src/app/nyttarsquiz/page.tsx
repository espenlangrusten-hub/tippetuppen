import type { Metadata } from "next";
import { NewYearQuiz } from "@/components/home/NewYearQuiz";
export const metadata: Metadata = { title: "Nyttårsquiz: Fotballåret 2026", description: "Åtte spørsmål om Norges fotballår. Spill nyttårsutgaven av Tippetuppen.", alternates: { canonical: "/nyttarsquiz/" } };
export default function Page() { return <NewYearQuiz />; }
