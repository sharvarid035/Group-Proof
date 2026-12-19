"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCheck,
  CirclePlay,
  CodeXml,
  FileCheck2,
  Layers,
  Menu,
  MessageCircleQuestion,
  Plus,
  TestTubeDiagonal,
  Users,
  Video,
  X,
} from "lucide-react";
import type { UserRole } from "@/types/domain";
import s from "./landing.module.css";

const examples = [
  {
    label: "Research",
    icon: BookOpen,
    name: "Riya Nair",
    title: "Choosing an alert threshold",
    work: "Riya reviewed six papers on detecting unusual energy use in lecture halls.",
    evidence: "Literature review",
    question:
      "When would a seasonal baseline work better than a rolling average?",
  },
  {
    label: "Development",
    icon: CodeXml,
    name: "Aarav Mehta",
    title: "Storing sensor readings",
    work: "Aarav built the API and SQLite storage for campus energy readings.",
    evidence: "API implementation",
    question: "How would you handle a duplicate reading from a sensor?",
  },
  {
    label: "Testing",
    icon: TestTubeDiagonal,
    name: "Aarav Mehta",
    title: "Checking the alert system",
    work: "Aarav wrote 18 automated tests for sensor data, alert triggers and scheduling conflicts.",
    evidence: "Regression test suite",
    question: "Which test would catch a false alarm during a timetable change?",
  },
  {
    label: "Presentation",
    icon: Video,
    name: "Kabir Sharma",
    title: "Showing the prototype in action",
    work: "Kabir recorded and edited a three-minute walkthrough of the energy monitor.",
    evidence: "Demo recording",
    question:
      "Which part of the demo best shows how the team handles an unexpected energy spike?",
  },
];

const steps = [
  [
    FileCheck2,
    "Log your work",
    "Add a code change, research note or test report. Include the people who helped you.",
  ],
  [
    Users,
    "Confirm shared credit",
    "Teammates can confirm a contribution or flag a detail that needs another look.",
  ],
  [
    MessageCircleQuestion,
    "Prepare for the viva",
    "Students practise explaining their work. Faculty use the evidence to ask focused questions.",
  ],
] as const;

const faq = [
  [
    "What if my work isn’t on GitHub?",
    "You can describe offline research, mentoring, debugging or presentation work and attach a supporting link when available. Teammates can confirm your contribution.",
  ],
  [
    "Can I try it without a class project?",
    "Yes. Choose a demo profile on the sign-in page to explore the sample campus energy project as a student or teacher.",
  ],
  [
    "Does GroupProof assign grades?",
    "No. Faculty decide how to assess the work. Activity warnings are prompts for a conversation, never automatic penalties.",
  ],
  [
    "Does viva practice require an AI key?",
    "No. The app can generate questions using built-in rules when Gemini is unavailable.",
  ],
];

export default function Landing({ role }: { role?: UserRole }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const item = examples[index];
  const target = role
    ? role === "teacher"
      ? "/teacher"
      : "/student"
    : "/login";
  const brand = (
    <a className={s.brand} href="#top">
      <Layers aria-hidden size={32} strokeWidth={2.6} />
      GroupProof
    </a>
  );
  return (
    <div id="top" className={s.page}>
      <header className={s.wrap}>
        {brand}
        <nav
          id="landing-nav"
          className={open ? s.open : ""}
          onClick={() => setOpen(false)}
        >
          <a href="#how">How it works</a>
          <a href="#example">Explore demo</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className={s.actions}>
          <a className={s.sign} href="/login">
            {role ? "Switch account" : "Sign in"}
          </a>
          <a className={s.primary} href={target}>
            {role ? "Dashboard" : "Get started"}
            <ArrowUpRight size={18} />
          </a>
          <button
            className={s.menu}
            aria-label="Toggle navigation"
            aria-controls="landing-nav"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <section className={s.wrap + " " + s.hero}>
          <div>
            <div className={s.kicker}>
              <span />
              Group project assessment
            </div>
            <h1>
              Give credit
              <br />
              where it’s <em>due.</em>
            </h1>
            <p>
              Show who did what in your group project, from the first research
              note to the final line of code.
            </p>
            <div className={s.buttons}>
              <a className={s.primary} href={target}>
                {role ? "Open dashboard" : "Get started"}
                <ArrowRight size={20} />
              </a>
              <a className={s.secondary} href="#example">
                <CirclePlay size={20} />
                See an example
              </a>
            </div>
          </div>
          <Image
            src="/landing/team.webp"
            alt="Three students comparing code, research notes and a testing checklist"
            width={1350}
            height={1066}
            priority
            unoptimized
          />
        </section>
        <section id="how" className={s.how}>
          <div className={s.wrap}>
            <h2>How GroupProof works</h2>
            <div className={s.steps}>
              {steps.map(([Icon, title, copy]) => (
                <article key={title}>
                  <Icon size={32} strokeWidth={1.75} />
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="example" className={s.wrap + " " + s.demo}>
          <div>
            <div className={s.kicker}>
              <span />
              Interactive example
            </div>
            <h2>One project, many ways to contribute</h2>
            <p>
              Explore the work behind a student team’s Smart Campus Energy
              Monitor.
            </p>
            <div
              className={s.filters}
              role="group"
              aria-label="Contribution type"
            >
              {examples.map(({ label, icon: Icon }, i) => (
                <button
                  key={label}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                >
                  <Icon size={17} />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <article className={s.record} aria-live="polite">
            <div className={s.by}>
              <span>
                {item.name
                  .split(" ")
                  .map((v) => v[0])
                  .join("")}
              </span>
              {item.name}
            </div>
            <h3>{item.title}</h3>
            <p>{item.work}</p>
            <div className={s.evidence}>
              <CheckCheck size={19} />
              {item.evidence}
            </div>
            <hr />
            <strong>Sample viva question</strong>
            <p>{item.question}</p>
          </article>
        </section>
        <section id="faq" className={s.wrap + " " + s.faq}>
          <h2>Common questions</h2>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className={s.wrap}>
        {brand}
        <a href={target}>
          {role ? "Open dashboard" : "Try GroupProof"} <ArrowRight size={18} />
        </a>
      </footer>
    </div>
  );
}
