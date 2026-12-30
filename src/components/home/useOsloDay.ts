"use client";
import { useEffect, useState } from "react";
import { msUntilNextOsloMidnight, osloDateKey } from "@/lib/dates";

export function useOsloDay() {
  const [day, setDay] = useState("");
  useEffect(() => {
    let timer: number;
    const sync = () => {
      window.clearTimeout(timer);
      setDay(osloDateKey());
      timer = window.setTimeout(sync, msUntilNextOsloMidnight() + 50);
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", sync); };
  }, []);
  return day;
}
