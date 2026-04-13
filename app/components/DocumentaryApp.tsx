"use client";

import { useCallback, useEffect, useState } from "react";
import type { CatInterview } from "@/lib/cat-interview";

function pickDocumentaryVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const score = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    if (lang.startsWith("en-gb")) return 0;
    if (n.includes("daniel") || n.includes("martha") || n.includes("arthur"))
      return 1;
    if (lang.startsWith("en-au")) return 2;
    if (lang.startsWith("en")) return 3;
    return 4;
  };

  return [...voices].sort((a, b) => score(a) - score(b))[0] ?? null;
}

const initialForm: CatInterview = {
  name: "",
  breedOrColor: "",
  annoyingHabit: "",
  greatestAchievement: "",
  villainOrigin: "",
  mondays: "",
};

const questions: { key: keyof CatInterview; label: string; placeholder: string }[] = [
  {
    key: "name",
    label: "What is your cat's name?",
    placeholder: "e.g. Professor Whiskers",
  },
  {
    key: "breedOrColor",
    label: "What breed or color are they?",
    placeholder: "e.g. Orange chaos orb / British Shorthair",
  },
  {
    key: "annoyingHabit",
    label: "What is their most annoying habit?",
    placeholder: "e.g. 4am opera recitals on the hardwood",
  },
  {
    key: "greatestAchievement",
    label: "What is their greatest achievement in life?",
    placeholder: "e.g. Successfully tripped a human carrying soup",
  },
  {
    key: "villainOrigin",
    label: "What is their villain origin story?",
    placeholder: "e.g. The day the red dot betrayed them",
  },
  {
    key: "mondays",
    label: "How do they feel about Mondays?",
    placeholder: "e.g. Personal affront to their kingdom",
  },
];

export default function DocumentaryApp() {
  const [form, setForm] = useState<CatInterview>(initialForm);
  const [script, setScript] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [narrationOn, setNarrationOn] = useState(false);
  const [voiceReady, setVoiceReady] = useState(false);
  const [clientReady, setClientReady] = useState(false);
  const ttsSupported =
    clientReady &&
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined";

  useEffect(() => {
    setClientReady(true);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const sync = () => {
      setVoiceReady(window.speechSynthesis.getVoices().length > 0);
    };
    sync();
    window.speechSynthesis.addEventListener("voiceschanged", sync);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", sync);
    };
  }, []);

  useEffect(() => {
    if (!clientReady || !ttsSupported) return;
    const t = window.setTimeout(() => setVoiceReady(true), 2000);
    return () => window.clearTimeout(t);
  }, [clientReady, ttsSupported]);

  const stopNarration = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setNarrationOn(false);
  }, []);

  const playNarration = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !window.speechSynthesis || !text.trim()) {
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voice = pickDocumentaryVoice();
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = "en-GB";
      }
      u.rate = 0.9;
      u.pitch = 0.96;
      u.onend = () => setNarrationOn(false);
      u.onerror = () => setNarrationOn(false);
      setNarrationOn(true);
      window.speechSynthesis.speak(u);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function updateField(key: keyof CatInterview, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setScript(null);
    setLoading(true);
    try {
      const res = await fetch("/api/documentary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { script?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      setScript(data.script ?? null);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const paragraphs =
    script?.split(/\n\n+/).filter((p) => p.trim()) ?? [];

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <header className="mb-10 text-center">
        <p className="mb-2 text-sm font-medium uppercase tracking-[0.25em] text-amber-700/90">
          Field notes
        </p>
        <h1 className="font-[family-name:var(--font-documentary)] text-4xl font-semibold tracking-tight text-stone-800 sm:text-5xl">
          My Cat&apos;s Documentary
        </h1>
        <p className="mt-3 text-lg text-stone-600">
          Six questions. One Attenborough-grade saga. No cats were consulted
          (ethically questionable).
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {questions.map((q, i) => (
          <label key={q.key} className="block">
            <span className="flex items-baseline gap-2 text-base font-medium text-stone-800">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-900">
                {i + 1}
              </span>
              {q.label}
            </span>
            <textarea
              required
              rows={2}
              className="mt-2 w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-800 outline-none ring-amber-400/40 transition placeholder:text-stone-400 focus:border-amber-300 focus:ring-4"
              placeholder={q.placeholder}
              value={form[q.key]}
              onChange={(e) => updateField(q.key, e.target.value)}
            />
          </label>
        ))}

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center rounded-xl bg-stone-900 px-6 py-3 text-base font-semibold text-amber-100 shadow-md transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Summoning Sir David…" : "Roll camera — generate script"}
          </button>
          {script && (
            <button
              type="button"
              onClick={() => {
                stopNarration();
                setScript(null);
                setForm(initialForm);
              }}
              className="text-sm font-medium text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline"
            >
              New interview
            </button>
          )}
        </div>
      </form>

      {error && (
        <div
          className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900"
          role="alert"
        >
          {error}
        </div>
      )}

      {script && (
        <article
          className="documentary-reveal mt-10 overflow-hidden rounded-2xl border border-amber-900/30 shadow-2xl"
          style={{
            background:
              "radial-gradient(ellipse 120% 80% at 50% -20%, rgba(201, 162, 39, 0.12), transparent), var(--doc-bg)",
          }}
        >
          <div className="border-b border-amber-900/25 bg-black/40 px-5 py-4 sm:px-8">
            <p className="text-center text-[0.65rem] font-medium uppercase tracking-[0.35em] text-[var(--doc-accent)]">
              BBC Earth presents (unofficially)
            </p>
            <h2 className="mt-1 text-center font-[family-name:var(--font-documentary)] text-xl font-medium text-[var(--doc-fg)] sm:text-2xl">
              The Private Life of {form.name.trim()}
            </h2>
            <div className="mt-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-center sm:gap-3">
              {!clientReady ? null : !ttsSupported ? (
                <p className="text-center text-xs text-[var(--doc-muted)]">
                  Spoken narration needs a browser that supports speech (try
                  Chrome or Safari).
                </p>
              ) : !voiceReady ? (
                <p className="text-center text-xs text-[var(--doc-muted)]">
                  Loading narrator voice…
                </p>
              ) : narrationOn ? (
                <button
                  type="button"
                  onClick={stopNarration}
                  className="rounded-lg border border-amber-700/50 bg-amber-950/40 px-4 py-2 text-sm font-medium text-[var(--doc-fg)] transition hover:bg-amber-950/70"
                >
                  Stop narration
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => playNarration(script)}
                  className="rounded-lg border border-amber-600/60 bg-amber-900/30 px-4 py-2 text-sm font-medium text-[var(--doc-accent)] transition hover:bg-amber-900/50"
                >
                  Play narration (UK-style voice)
                </button>
              )}
              <p className="max-w-md text-center text-[0.65rem] leading-snug text-[var(--doc-muted)] sm:text-left">
                This uses your device&apos;s text-to-speech — not Sir
                David&apos;s voice (that would need separate licensed audio).
              </p>
            </div>
          </div>
          <div className="px-5 py-8 sm:px-10 sm:py-10">
            <div className="mx-auto max-w-2xl space-y-6">
              {paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="font-[family-name:var(--font-documentary)] text-lg leading-relaxed text-[var(--doc-fg)] first:text-[1.05rem] first:leading-[1.75] sm:text-xl sm:first:text-[1.15rem]"
                  style={{
                    textShadow: "0 0 40px rgba(201, 162, 39, 0.08)",
                  }}
                >
                  {para.trim()}
                </p>
              ))}
            </div>
            <p className="mt-10 text-center text-xs uppercase tracking-[0.2em] text-[var(--doc-muted)]">
              Narration generated for entertainment — your cat remains above criticism.
            </p>
          </div>
        </article>
      )}
    </main>
  );
}
