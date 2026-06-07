"use client";

import Dexie, { Table } from "dexie";
import { useEffect, useState } from "react";

type Problem = {
  id: string;
  title: string;
  problemObserved: string;
  whoSuffers: string;
  costOfProblem: string;
  existingSolution: string;
  whySolutionSucks: string;
  whereDelay: string;
  whoWasFrustrated: string;
  whatWasRepeated: string;
  notes: string;
  opportunityScore: number;
  createdAt: string;
  day: string;
};

type Tab = "dashboard" | "capture" | "system";

class ProblemBankDB extends Dexie {
  problems!: Table<Problem, string>;

  constructor() {
    super("ProblemBankDB");
    this.version(1).stores({
      problems: "id, title, createdAt, day, opportunityScore",
    });
  }
}

const db = new ProblemBankDB();

const emptyForm = {
  problemObserved: "",
  whoSuffers: "",
  costOfProblem: "",
  existingSolution: "",
  whySolutionSucks: "",
  whereDelay: "",
  whoWasFrustrated: "",
  whatWasRepeated: "",
  notes: "",
  opportunityScore: 3,
};

export default function Home() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);

  useEffect(() => {
    loadProblems();
  }, []);

  async function loadProblems() {
    const savedProblems = await db.problems
      .orderBy("createdAt")
      .reverse()
      .toArray();

    setProblems(savedProblems);
  }

  function updateForm(field: keyof typeof emptyForm, value: string | number) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function generateTitle() {
    const shortProblem = form.problemObserved
      .trim()
      .split(" ")
      .slice(0, 7)
      .join(" ");

    if (shortProblem && form.whoSuffers.trim()) {
      return `${shortProblem} for ${form.whoSuffers}`;
    }

    return shortProblem || "Untitled Problem";
  }

  async function saveProblem() {
    if (!form.problemObserved.trim()) return;

    const newProblem: Problem = {
      id: crypto.randomUUID(),
      title: generateTitle(),
      ...form,
      createdAt: new Date().toISOString(),
      day: new Date().toLocaleDateString("en-US", { weekday: "long" }),
    };

    await db.problems.add(newProblem);
    await loadProblems();
    setForm(emptyForm);
    setTab("dashboard");
  }

  async function deleteProblem(id: string) {
    await db.problems.delete(id);
    await loadProblems();
    setSelectedProblem(null);
  }

  async function exportProblems() {
    const allProblems = await db.problems.toArray();

    const blob = new Blob([JSON.stringify(allProblems, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = `problem-bank-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();

    URL.revokeObjectURL(url);
  }

  async function importProblems(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const importedProblems: Problem[] = JSON.parse(text);

      await db.problems.bulkPut(importedProblems);
      await loadProblems();

      alert(`${importedProblems.length} problems imported successfully.`);
      event.target.value = "";
    } catch {
      alert("Import failed. Please select a valid Problem Bank JSON file.");
    }
  }

  const filteredProblems = problems.filter((problem) =>
    JSON.stringify(problem).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#0b1326] text-[#dae2fd] pb-28">
      <header className="sticky top-0 z-20 border-b border-[#464554] bg-[#0b1326]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
          <div className="flex items-center gap-4">
            <div className="grid h-9 w-9 place-items-center rounded-md border border-[#c0c1ff] text-[#c0c1ff]">
              ▥
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#c0c1ff]">
              Problem Bank
            </h1>
          </div>

          <div className="flex gap-5 text-3xl text-[#c7c4d7]">
            <button onClick={exportProblems}>⇧</button>
            <button onClick={() => setTab("system")}>⚙</button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-5 py-6">
        {selectedProblem ? (
          <ProblemDetails
            problem={selectedProblem}
            onBack={() => setSelectedProblem(null)}
            onDelete={() => deleteProblem(selectedProblem.id)}
          />
        ) : tab === "dashboard" ? (
          <>
            <div className="mb-6 flex items-center gap-4 rounded-3xl border border-[#464554] bg-[#060e20] px-5 py-4">
              <span className="text-3xl text-[#908fa0]">⌕</span>
              <input
                placeholder="Search problems..."
                className="w-full bg-transparent text-xl outline-none placeholder:text-[#6f7488]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="mb-8 flex items-center justify-between">
              <p className="font-mono text-sm uppercase tracking-[0.25em] text-[#c7c4d7]">
                Total Problems:{" "}
                <span className="font-bold text-[#c0c1ff]">
                  {problems.length}
                </span>
              </p>

              <button className="font-mono text-sm uppercase tracking-[0.25em] text-[#c0c1ff]">
                Filter
              </button>
            </div>

            <div className="space-y-5">
              {filteredProblems.map((problem) => (
                <article
                  key={problem.id}
                  onClick={() => setSelectedProblem(problem)}
                  className="cursor-pointer rounded-3xl border border-[#464554] bg-[#060e20] p-6 transition hover:border-[#8083ff]"
                >
                  <div className="mb-8 flex items-start justify-between gap-5">
                    <h2 className="max-w-[70%] text-2xl font-bold leading-snug text-[#e8edff]">
                      {problem.title}
                    </h2>

                    <span className="rounded-full bg-[#39485a] px-5 py-2 font-mono text-sm font-bold text-[#c7c4d7]">
                      Score: {problem.opportunityScore}/5
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-6 font-mono text-sm tracking-widest text-[#c7c4d7]">
                    <span>▣ {problem.day}</span>
                    <span>
                      {problem.opportunityScore >= 4
                        ? "♨ High Impact"
                        : problem.opportunityScore >= 3
                        ? "◷ Moderate"
                        : "↺ Low Signal"}
                    </span>
                  </div>
                </article>
              ))}
            </div>

            <button
              onClick={() => setTab("capture")}
              className="fixed bottom-28 right-6 grid h-20 w-20 place-items-center rounded-full bg-[#c0c1ff] text-5xl text-[#1000a9] shadow-[0_0_25px_rgba(192,193,255,0.35)]"
            >
              +
            </button>
          </>
        ) : tab === "capture" ? (
          <CaptureForm
            form={form}
            updateForm={updateForm}
            saveProblem={saveProblem}
          />
        ) : (
          <SystemPanel
            exportProblems={exportProblems}
            importProblems={importProblems}
            total={problems.length}
          />
        )}
      </section>

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#464554] bg-[#0b1326]">
        <div className="mx-auto grid max-w-3xl grid-cols-3 px-5 py-3">
          <NavButton
            active={tab === "dashboard" && !selectedProblem}
            label="Dashboard"
            icon="▦"
            onClick={() => {
              setSelectedProblem(null);
              setTab("dashboard");
            }}
          />
          <NavButton
            active={tab === "capture"}
            label="Capture"
            icon="⊕"
            onClick={() => {
              setSelectedProblem(null);
              setTab("capture");
            }}
          />
          <NavButton
            active={tab === "system"}
            label="System"
            icon="⚙"
            onClick={() => {
              setSelectedProblem(null);
              setTab("system");
            }}
          />
        </div>
      </nav>
    </main>
  );
}

function CaptureForm({
  form,
  updateForm,
  saveProblem,
}: {
  form: typeof emptyForm;
  updateForm: (field: keyof typeof emptyForm, value: string | number) => void;
  saveProblem: () => void;
}) {
  return (
    <div>
      <h2 className="mb-6 text-center text-2xl font-bold text-[#c0c1ff]">
        Log New Problem
      </h2>

      <div className="mb-8 rounded-3xl border border-[#464554] bg-[#171f33] p-5">
        <p className="text-lg leading-8 text-[#dae2fd]">
          💡 Every high-value business starts by capturing recurring friction.
          Be detailed about the pain.
        </p>
      </div>

      <Field
        label="Problem Observed"
        textarea
        placeholder="What specific friction or frustration did you notice?"
        value={form.problemObserved}
        onChange={(v) => updateForm("problemObserved", v)}
      />

      <Field
        label="Who Suffers?"
        placeholder="Who is the primary person feeling this pain?"
        value={form.whoSuffers}
        onChange={(v) => updateForm("whoSuffers", v)}
      />

      <Field
        label="Cost of Problem"
        placeholder="Time, money, or emotional energy lost..."
        value={form.costOfProblem}
        onChange={(v) => updateForm("costOfProblem", v)}
      />

      <Field
        label="Existing Solutions"
        textarea
        placeholder="How are people solving this today?"
        value={form.existingSolution}
        onChange={(v) => updateForm("existingSolution", v)}
      />

      <Field
        label="Why Does The Solution Suck?"
        textarea
        placeholder="What is missing or broken about current workarounds?"
        value={form.whySolutionSucks}
        onChange={(v) => updateForm("whySolutionSucks", v)}
      />

      <Field
        label="Where Was The Delay?"
        placeholder="Where did things slow down?"
        value={form.whereDelay}
        onChange={(v) => updateForm("whereDelay", v)}
      />

      <Field
        label="Who Was Frustrated?"
        placeholder="Who showed visible frustration?"
        value={form.whoWasFrustrated}
        onChange={(v) => updateForm("whoWasFrustrated", v)}
      />

      <Field
        label="What Was Repeated?"
        placeholder="What manual task kept happening again?"
        value={form.whatWasRepeated}
        onChange={(v) => updateForm("whatWasRepeated", v)}
      />

      <Field
        label="Notes"
        textarea
        placeholder="Extra details..."
        value={form.notes}
        onChange={(v) => updateForm("notes", v)}
      />

      <div className="mb-8 rounded-3xl border border-[#464554] bg-[#171f33] p-6">
        <div className="mb-6 flex items-center justify-between">
          <p className="font-mono text-sm uppercase tracking-[0.2em] text-[#c7c4d7]">
            Opportunity Score
          </p>
          <span className="rounded-full bg-[#39485a] px-5 py-2 font-mono font-bold">
            Score: {form.opportunityScore}
          </span>
        </div>

        <input
          type="range"
          min="1"
          max="5"
          value={form.opportunityScore}
          onChange={(e) => updateForm("opportunityScore", Number(e.target.value))}
          className="w-full accent-[#8083ff]"
        />

        <div className="mt-5 flex justify-between font-mono text-xs uppercase tracking-widest text-[#c7c4d7]">
          <span>Minor Annoyance</span>
          <span>Global Opportunity</span>
        </div>
      </div>

      <button
        onClick={saveProblem}
        className="w-full rounded-2xl bg-[#8083ff] py-5 text-lg font-bold text-[#1000a9] shadow-[0_0_25px_rgba(128,131,255,0.35)]"
      >
        ▣ Save Problem
      </button>

      <p className="mt-5 text-center text-sm text-[#c7c4d7]">
        Saved entries appear in your private Opportunity Tracker.
      </p>
    </div>
  );
}

function ProblemDetails({
  problem,
  onBack,
  onDelete,
}: {
  problem: Problem;
  onBack: () => void;
  onDelete: () => void;
}) {
  return (
    <div>
      <button onClick={onBack} className="mb-6 text-3xl text-[#c0c1ff]">
        ←
      </button>

      <p className="font-mono text-xl uppercase tracking-[0.25em] text-[#c0c1ff]">
        Problem #{problem.id.slice(0, 4)}
      </p>

      <h2 className="mb-6 text-xl font-bold text-[#dae2fd]">{problem.title}</h2>

      <div className="mb-6 rounded-3xl border border-[#464554] bg-[#2d3449] p-8 text-center">
        <p className="mb-4 font-mono text-lg uppercase tracking-[0.3em] text-[#c0c1ff]">
          Opportunity Score
        </p>

        <div className="mx-auto mb-5 grid h-36 w-36 place-items-center rounded-full border-[12px] border-[#c0c1ff]">
          <div>
            <p className="text-5xl font-bold">{problem.opportunityScore}.0</p>
            <p className="text-xs">OF 5.0</p>
          </div>
        </div>

        <span className="rounded-full border border-[#8083ff] px-12 py-2 font-bold text-[#c0c1ff]">
          ⚡{" "}
          {problem.opportunityScore >= 4
            ? "HIGH POTENTIAL"
            : problem.opportunityScore >= 3
            ? "PROMISING"
            : "LOW SIGNAL"}
        </span>
      </div>

      <DetailCard title="⚠ The Friction">
        <Detail label="Problem Observed" value={problem.problemObserved} />
        <Detail label="Who Suffers" value={problem.whoSuffers} />
      </DetailCard>

      <DetailCard title="↘ The Impact">
        <Detail label="Estimated Cost" value={problem.costOfProblem} />
        <Detail label="Who Was Frustrated" value={problem.whoWasFrustrated} />
      </DetailCard>

      <DetailCard title="↺ Current State">
        <Detail label="Existing Solutions" value={problem.existingSolution} />
        <Detail label="Why They Suck" value={problem.whySolutionSucks} />
      </DetailCard>

      <DetailCard title="◴ Efficiency Leak">
        <Detail label="Where Is The Delay?" value={problem.whereDelay} />
        <Detail label="What Was Repeated?" value={problem.whatWasRepeated} />
        <Detail label="Notes" value={problem.notes} />
      </DetailCard>

      <button
        onClick={onDelete}
        className="mt-3 w-full rounded-2xl bg-[#93000a] py-4 font-bold text-[#ffdad6]"
      >
        Delete Problem
      </button>
    </div>
  );
}

function SystemPanel({
  exportProblems,
  importProblems,
  total,
}: {
  exportProblems: () => void;
  importProblems: (event: React.ChangeEvent<HTMLInputElement>) => void;
  total: number;
}) {
  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold text-[#c0c1ff]">System</h2>

      <div className="rounded-3xl border border-[#464554] bg-[#171f33] p-6">
        <p className="mb-6 text-[#c7c4d7]">
          IndexedDB storage active. Total saved problems:{" "}
          <strong className="text-[#dae2fd]">{total}</strong>
        </p>

        <button
          onClick={exportProblems}
          className="mb-4 w-full rounded-2xl bg-[#8083ff] py-4 font-bold text-[#1000a9]"
        >
          Export Backup
        </button>

        <label className="block w-full cursor-pointer rounded-2xl bg-[#39485a] py-4 text-center font-bold text-[#dae2fd]">
          Import Backup
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={importProblems}
          />
        </label>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  textarea?: boolean;
}) {
  return (
    <label className="mb-5 block">
      <span className="mb-2 block font-mono text-sm uppercase tracking-[0.2em] text-[#908fa0]">
        {label}
      </span>

      {textarea ? (
        <textarea
          rows={4}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-[#464554] bg-[#060e20] p-4 text-lg text-[#dae2fd] outline-none placeholder:text-[#656b7f] focus:border-[#8083ff]"
        />
      ) : (
        <input
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-[#464554] bg-[#060e20] p-4 text-lg text-[#dae2fd] outline-none placeholder:text-[#656b7f] focus:border-[#8083ff]"
        />
      )}
    </label>
  );
}

function DetailCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-5 rounded-3xl border border-[#464554] bg-[#171f33] p-6">
      <h3 className="mb-5 text-lg font-bold text-[#c0c1ff]">{title}</h3>
      {children}
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  if (!value) return null;

  return (
    <div className="mb-5">
      <p className="mb-2 font-mono text-sm uppercase tracking-widest text-[#c7c4d7]">
        {label}
      </p>
      <p className="whitespace-pre-wrap text-lg font-semibold leading-8 text-[#dae2fd]">
        {value}
      </p>
    </div>
  );
}

function NavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`mx-auto flex w-28 flex-col items-center rounded-2xl py-2 font-mono text-sm ${
        active
          ? "bg-[#8083ff] text-[#1000a9]"
          : "text-[#c7c4d7]"
      }`}
    >
      <span className="text-3xl">{icon}</span>
      {label}
    </button>
  );
}