import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Feather, Flame, Images, RefreshCw, BookOpen } from "lucide-react";
import { nice, type Entry } from "./data";
import "./home.css";

const prompts = [
  "What’s one small thing you want to remember?",
  "What felt easier today than it used to?",
  "Which moment would you live twice?",
  "What have you been meaning to tell someone?",
  "What surprised you today?",
  "What would you like to leave here on the page?",
  "What made you feel like yourself today?",
];

export function Home({ name, today, entries, visit, compose, composeEntry, children, ready }: {
  name: string;
  today: string;
  entries: Entry[];
  visit: (page: number) => void;
  compose: (kind: Entry["kind"]) => void;
  composeEntry: (entry: Entry) => void;
  children: ReactNode;
  ready: boolean;
}) {
  const [offset, change] = useState(0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const first = name.trim().split(/\s+/)[0];
  const prompt = prompts[(Math.floor(Date.parse(today) / 86400000) + offset) % prompts.length];
  const recent = entries.filter(e => e.kind === "journal").slice(0, 3);
  return (
    <div className="daybook">
      <header className="welcome">
        <img src="/lake.webp" alt="" />
        <div>
          <p>{nice(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1>Good {greeting},<br /><em>{first}.</em></h1>
        </div>
      </header>
      <section className="today-page" aria-label="Write in your journal">
        <div className="inspiration">
          <h2 aria-live="polite">{prompt}</h2>
          <button title="Another prompt" aria-label="Another prompt" onClick={() => change(n => n + 1)}>
            <RefreshCw />
          </button>
        </div>
        {children}
      </section>
      <div className="shortcuts">
        <button onClick={() => compose("note")}><Feather />New note<ArrowUpRight /></button>
        <button onClick={() => compose("photo")}><Images />Add photo<ArrowUpRight /></button>
        <button onClick={() => visit(12)}><Flame />Streaks<ArrowUpRight /></button>
      </div>
      <section className="recent">
        <header>
          <h2>Recent entries</h2>
          <button onClick={() => visit(1)}>Open journal <ArrowRight /></button>
        </header>
        {!ready ? <p role="status">Loading entries…</p> : recent.length ? recent.map(e => (
          <button key={e.id} className="memory" onClick={() => composeEntry(e)}>
            <span>{e.text || e.mood || "Photo"}</span>
            <small>{e.day === today ? "Today" : nice(e.day)}</small>
            <ArrowUpRight />
          </button>
        )) : (
          <p className="start-writing"><BookOpen />Your first entry will appear here.</p>
        )}
      </section>
    </div>
  );
}
