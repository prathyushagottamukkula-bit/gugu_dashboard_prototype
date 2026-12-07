import { STEPS, isDone, nextStep, type Setup, type Step } from "@/lib/gugu";

type Props = {
  /** Null until the browser has loaded this person's progress. */
  setup: Setup | null;
  onNext: (step: Step) => void;
};

/** Slim setup progress pinned under the header: the steps, and the one thing to do next. */
export default function SetupStrip({ setup, onNext }: Props) {
  const next = setup ? nextStep(setup) : STEPS[0];

  if (!next)
    return (
      <section className="strip done" aria-label="Setup">
        <p>
          <i aria-hidden="true">✓</i>
          You’re all set
        </p>
      </section>
    );

  return (
    // While progress is loading the strip keeps its size, with empty step markers and no button.
    <section className={setup ? "strip" : "strip pending"} aria-label="Setup progress">
      <ol className="steps">
        {STEPS.map((s, i) => {
          const ok = setup !== null && isDone(setup, s.id);
          return (
            <li key={s.id} className={ok ? "ok" : setup && s === next ? "now" : undefined}>
              <i aria-hidden="true">{setup ? (ok ? "✓" : i + 1) : ""}</i>
              <span className="lbl">
                {s.label}
                {setup && <span className="sr-only">{ok ? " (done)" : " (to do)"}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <button className="opt pri" disabled={!setup} onClick={() => onNext(next)}>
        {next.cta}
      </button>
    </section>
  );
}
