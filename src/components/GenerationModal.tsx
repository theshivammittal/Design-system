import React, { useEffect, useRef, useState } from 'react';
import type { GenerationStage, ScopeManifest } from '../types/system';
import { AppIcon } from './ui/AppIcon';

interface GenerationModalProps {
  projectName: string;
  manifest: ScopeManifest;
  onCancel: () => void;
  onComplete: () => void;
}

function createInitialStages(manifest: ScopeManifest): GenerationStage[] {
  return [
    {
      id: 'foundations',
      label: 'Foundations & platform rules',
      status: 'pending',
      detail: `Scoping ${manifest.platforms.join(' + ')} shared foundations`,
    },
    {
      id: 'tokens',
      label: 'OKLCH tonal & semantic tokens',
      status: 'pending',
      detail: `Resolving ${manifest.resolvedTokenIds.length} referenced semantic tokens`,
    },
    {
      id: 'components',
      label: 'Eligible component definitions',
      status: 'pending',
      detail: `Compiling ${manifest.countsByPlatform.total} approved definitions`,
    },
    {
      id: 'variants',
      label: 'Platform adapters & variants',
      status: 'pending',
      detail: `${manifest.countsByPlatform.excluded} ineligible definitions omitted`,
    },
    {
      id: 'documentation',
      label: 'Usage guidelines & code templates',
      status: 'pending',
      detail: 'Generating anatomy, keyboard, and code references',
    },
    {
      id: 'qa',
      label: 'WCAG 2.2 AA & alias verification',
      status: 'pending',
      detail: `Checking manifest hash ${manifest.deterministicHash}`,
    },
  ];
}

export const GenerationModal: React.FC<GenerationModalProps> = ({
  projectName,
  manifest,
  onCancel,
  onComplete,
}) => {
  const [stages, setStages] = useState<GenerationStage[]>(() => createInitialStages(manifest));
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [done, setDone] = useState(false);
  const timerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);

  const runPipeline = (shouldFail: boolean) => {
    const currentRun = ++runIdRef.current;
    const base = createInitialStages(manifest);
    setStages(base);
    setFailed(false);
    setCancelled(false);
    setDone(false);

    let step = 0;
    const tick = () => {
      if (runIdRef.current !== currentRun) return;
      if (step >= base.length) {
        setDone(true);
        timerRef.current = window.setTimeout(() => {
          if (runIdRef.current === currentRun) onComplete();
        }, 550);
        return;
      }

      if (shouldFail && step === 3) {
        setStages((prev) =>
          prev.map((s, idx) =>
            idx === step
              ? { ...s, status: 'failed', detail: 'Simulated adapter error — previous approved snapshot remains intact.' }
              : s
          )
        );
        setFailed(true);
        return;
      }

      setStages((prev) =>
        prev.map((s, idx) => ({
          ...s,
          status: idx < step ? 'completed' : idx === step ? 'running' : 'pending',
        }))
      );

      timerRef.current = window.setTimeout(() => {
        if (runIdRef.current !== currentRun) return;
        setStages((prev) => prev.map((s, idx) => (idx === step ? { ...s, status: 'completed' } : s)));
        step++;
        tick();
      }, 320);
    };

    tick();
  };

  useEffect(() => {
    runPipeline(false);
    return () => {
      runIdRef.current++;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancel = () => {
    runIdRef.current++;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setCancelled(true);
    setStages((prev) => prev.map((s) => (s.status === 'running' ? { ...s, status: 'cancelled' } : s)));
    window.setTimeout(onCancel, 200);
  };

  const completedCount = stages.filter((s) => s.status === 'completed').length;
  const pct = Math.round((completedCount / stages.length) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gen-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="gen-title" className="text-lg font-semibold text-[var(--shell-text)]">
              {done
                ? 'Design system committed'
                : failed
                ? 'Generation interrupted'
                : cancelled
                ? 'Cancelling generation…'
                : `Generating ${projectName}`}
            </h2>
            <p className="mt-1 text-xs text-[var(--shell-text-muted)] font-mono-tabular">
              {pct}% complete · Atomic commit on success · Hash {manifest.deterministicHash}
            </p>
          </div>
          {!done && (
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Cancel generation"
              className="shell-focus p-1.5 rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)]"
            >
              <AppIcon name="close" size={16} />
            </button>
          )}
        </div>

        <div className="mt-4 h-1.5 w-full rounded-full bg-[var(--shell-surface-subtle)] overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              backgroundColor: failed ? '#dc2626' : 'var(--shell-accent)',
            }}
          />
        </div>

        <ol className="mt-5 divide-y divide-[var(--shell-border)] border border-[var(--shell-border)] rounded-lg">
          {stages.map((stage) => (
            <li key={stage.id} className="px-4 py-3 flex items-start gap-3">
              <span className="mt-0.5 shrink-0">
                {stage.status === 'completed' ? (
                  <AppIcon name="check_circle" size={16} filled className="text-emerald-600 dark:text-emerald-400" />
                ) : stage.status === 'running' ? (
                  <AppIcon name="progress_activity" size={16} className="animate-spin text-[var(--shell-text)]" />
                ) : stage.status === 'failed' ? (
                  <AppIcon name="warning" size={16} filled className="text-red-600 dark:text-red-400" />
                ) : (
                  <span className="block w-4 h-4 rounded-full border border-[var(--shell-border-strong)]" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[var(--shell-text)]">{stage.label}</p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    stage.status === 'failed' ? 'text-red-600 dark:text-red-400' : 'text-[var(--shell-text-muted)]'
                  }`}
                >
                  {stage.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {failed ? (
            <label className="inline-flex items-center gap-2 text-xs text-[var(--shell-text-secondary)]">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
              />
              Keep failure simulation active
            </label>
          ) : (
            <button
              type="button"
              disabled={done || cancelled}
              onClick={() => runPipeline(true)}
              className="shell-focus text-[11px] text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] underline underline-offset-2 disabled:opacity-40"
            >
              Test failed-job recovery
            </button>
          )}

          <div className="flex items-center gap-2">
            {failed && (
              <button
                type="button"
                onClick={() => runPipeline(simulateFailure)}
                className="shell-focus h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)]"
              >
                <AppIcon name="refresh" size={16} />
                Retry generation
              </button>
            )}
            <button
              type="button"
              onClick={handleCancel}
              disabled={done}
              className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] disabled:opacity-40"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
