"use client";

import { useEffect, useState, type ReactNode } from "react";
import { msUntilNextOsloMidnight, osloDateKey } from "@/lib/dates";
import { isNewYear } from "@/lib/nyttarsquiz";
import { isJuleSeason } from "@/lib/julespesial";

/** Client-only: the static export cannot know the visitor’s Oslo date at build time. */
export function useJuleSesong(): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const sync = () => {
      const today = osloDateKey();
      setOpen(isJuleSeason(today) && !isNewYear(today));
      timer = window.setTimeout(sync, msUntilNextOsloMidnight() + 50);
    };
    sync();
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return open;
}

/** Toggles `html.xmas-season` for the season window 6–31 Dec (Europe/Oslo); gone automatically from 1 January. */
export function JuleSesongRoot() {
  const open = useJuleSesong();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("xmas-season", open);
    return () => root.classList.remove("xmas-season");
  }, [open]);

  return null;
}

/** Ribbon + pixel snow for a relatively positioned hero or page heading. */
export function SeasonHeroDecor() {
  const open = useJuleSesong();
  if (!open) return null;
  return (
    <>
      <span className="xmas-ribbon" aria-hidden="true" />
      <span className="xmas-flakes" aria-hidden="true" />
    </>
  );
}

/** Same 9px uppercase kicker, with a seasonal middle word during the special. */
export function SeasonEyebrow({
  className,
  tail,
  children,
}: {
  className?: string;
  tail: string;
  children?: ReactNode;
}) {
  const xmas = useJuleSesong();
  return (
    <p className={className}>
      Fotballkunnskap <span>•</span> {xmas ? "Juletid" : "Hver dag"} <span>•</span> {tail}
      {children}
    </p>
  );
}
