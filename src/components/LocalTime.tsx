"use client";

import { useSyncExternalStore } from "react";

const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
const tick = (f: () => void) => {
  const id = setInterval(f, 5000);
  return () => clearInterval(id);
};

// The time in Gurugram, the same as on the clock tower in the park (src/scene/City.tsx).
export default function LocalTime() {
  const now = useSyncExternalStore(tick, () => time.format(new Date()), () => "");
  return <p className="text-muted">{now ? `The clock tower is right: it's ${now} in Gurugram.` : "The clock tower shows the time in Gurugram."}</p>;
}
