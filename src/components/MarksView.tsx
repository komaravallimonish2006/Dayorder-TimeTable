import { useMemo, useRef, useState } from 'react';
import { Calculator, Plus, Trash2 } from 'lucide-react';
import { getActiveSubjects } from '../data/subjects';
import { getElectiveBatch } from '../data/timetable';
import type { AppState, AssessmentSchemeItem } from '../types';
import { computeSubjectMarks, getSubjectAssessments } from '../utils/academic';
import { Badge, ProgressBar, SheetDrawer } from './ui/Primitives';

interface MarksViewProps {
  state: AppState;
  onSetMark: (subjectId: string, assessmentId: string, scored: number | null, max: number, weight?: number) => void;
  onAddCustomAssessment: (subjectId: string, item: AssessmentSchemeItem) => void;
  onRemoveCustomAssessment: (subjectId: string, assessmentId: string) => void;
  onUpdateTarget: (target: number) => void;
}

export function MarksView({
  state,
  onSetMark,
  onAddCustomAssessment,
  onRemoveCustomAssessment,
  onUpdateTarget,
}: MarksViewProps) {
  const batch = getElectiveBatch(state.settings.electiveBatch);
  const subjects = useMemo(() => getActiveSubjects(batch.subjectId), [batch.subjectId]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0].id);
  const [showAddCol, setShowAddCol] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newMax, setNewMax] = useState('25');
  const [newWeight, setNewWeight] = useState('10');
  const [newGroup, setNewGroup] = useState<'CLA' | 'Final'>('CLA');

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];
  const target = state.settings.targetOverallPercent;
  const editorRef = useRef<HTMLElement>(null);

  const allSummaries = useMemo(
    () =>
      subjects.map((s) => ({
        subject: s,
        summary: computeSubjectMarks(s, state.marks[s.id], state.customAssessments, target),
      })),
    [subjects, state.marks, state.customAssessments, target]
  );

  const overallStats = useMemo(() => {
    const scoredSubjects = allSummaries.filter((x) => x.summary.currentPercent !== null);
    const avgPercent =
      scoredSubjects.length > 0
        ? scoredSubjects.reduce((acc, x) => acc + (x.summary.currentPercent ?? 0), 0) / scoredSubjects.length
        : null;
    const totalClaEarned = allSummaries.reduce((acc, x) => acc + x.summary.claEarned, 0);
    const totalClaAttempted = allSummaries.reduce((acc, x) => acc + x.summary.claAttemptedWeight, 0);
    return {
      scoredCount: scoredSubjects.length,
      avgPercent,
      claPercent: totalClaAttempted > 0 ? (totalClaEarned / totalClaAttempted) * 100 : null,
    };
  }, [allSummaries]);

  const activeScheme = getSubjectAssessments(selectedSubject, state.customAssessments);
  const activeSummary = allSummaries.find((x) => x.subject.id === selectedSubject.id)?.summary;

  function handleAddAssessment(e: React.FormEvent) {
    e.preventDefault();
    const maxNum = Number(newMax);
    const weightNum = Number(newWeight);
    if (!newLabel.trim() || !Number.isFinite(maxNum) || maxNum <= 0 || !Number.isFinite(weightNum) || weightNum < 0)
      return;
    const id = `custom-${Date.now()}`;
    onAddCustomAssessment(selectedSubject.id, {
      id,
      label: newLabel.trim(),
      shortLabel: newLabel.trim().slice(0, 8),
      defaultMax: maxNum,
      weight: weightNum,
      group: newGroup,
      isCustom: true,
    });
    setNewLabel('');
    setNewMax('25');
    setNewWeight('10');
    setShowAddCol(false);
  }

  return (
    <div className="animate-view space-y-5">
      {/* Unified Summary Strip — replaces generic 3-box hero-metric template */}
      <section className="glass-panel grid grid-cols-1 divide-y rounded-2xl sm:grid-cols-3 sm:divide-x sm:divide-y-0" style={{ borderColor: 'var(--divider)' }}>
        <div className="p-4 sm:p-5" style={{ borderColor: 'var(--divider)' }}>
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Overall average
          </div>
          <div className="font-display mt-1 text-2xl font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {overallStats.avgPercent !== null ? `${overallStats.avgPercent.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            {overallStats.scoredCount} of {subjects.length} subjects entered
          </div>
        </div>

        <div className="p-4 sm:p-5" style={{ borderColor: 'var(--divider)' }}>
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Internal (CLA)
          </div>
          <div className="font-display mt-1 text-2xl font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {overallStats.claPercent !== null ? `${overallStats.claPercent.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            Weighted across entered tests
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 p-4 sm:p-5" style={{ borderColor: 'var(--divider)' }}>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <Calculator className="h-3.5 w-3.5" />
              Target score
            </div>
            <div className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Goal for remaining exams
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <input
              type="number"
              min={40}
              max={100}
              value={target}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) onUpdateTarget(Math.max(40, Math.min(100, v)));
              }}
              aria-label="Target overall percentage"
              className="glass-input min-h-[42px] w-16 rounded-xl px-2 text-center text-sm font-semibold tabular-nums"
            />
            <span className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
              %
            </span>
          </div>
        </div>
      </section>

      {/* Flat Subject Breakdown Ledger — no nested bordered cards */}
      <section className="glass-panel overflow-hidden rounded-2xl">
        <div className="border-b px-4 py-3 sm:px-5" style={{ borderColor: 'var(--divider)' }}>
          <h3 className="font-display text-sm font-semibold sm:text-base" style={{ color: 'var(--text-primary)' }}>
            Subjects — tap one to enter or edit marks
          </h3>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--divider)' }}>
          {allSummaries.map(({ subject: s, summary }) => {
            const active = s.id === selectedSubject.id;
            const pct = summary.currentPercent;
            const tone = pct == null ? 'accent' : pct >= target ? 'ok' : pct >= 55 ? 'warn' : 'bad';
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedSubjectId(s.id);
                  if (window.innerWidth < 1024) {
                    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="flex w-full cursor-pointer flex-col gap-2 px-4 py-3.5 text-left transition-colors hover:bg-[var(--glass-surface-hover)] sm:px-5"
                style={{
                  borderColor: 'var(--divider)',
                  background: active ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {s.shortTitle}
                    </span>
                    <span className="hidden font-mono text-xs sm:inline" style={{ color: 'var(--text-muted)' }}>
                      {s.code}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {summary.weightedEarned.toFixed(1)} / {summary.attemptedWeight || 100} wt
                    </span>
                    <Badge tone={pct == null ? 'neutral' : tone === 'ok' ? 'ok' : tone === 'warn' ? 'warn' : 'bad'}>
                      {pct !== null ? `${pct.toFixed(1)}%` : '—'}
                    </Badge>
                  </div>
                </div>
                <ProgressBar value={pct ?? 0} tone={tone} height="h-1.5" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Subject Marks Editor — flat hairline-divided rows */}
      <section ref={editorRef} className="glass-panel scroll-mt-20 overflow-hidden rounded-2xl">
        <div
          className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5"
          style={{ borderColor: 'var(--divider)' }}
        >
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="font-mono">{selectedSubject.code}</span> ·{' '}
              {selectedSubject.id === 'CDC' ? '100% CLA (no final exam)' : '50% CLA / 50% Final'}
            </p>
            <h2 className="font-display mt-0.5 text-lg font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
              {selectedSubject.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowAddCol(true)}
            className="glass-subtle inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors"
            style={{ color: 'var(--accent)' }}
          >
            <Plus className="h-4 w-4" />
            Add Quiz / Assignment
          </button>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--divider)' }}>
          {activeScheme.map((item) => {
            const entry = state.marks[selectedSubject.id]?.[item.id];
            const scoredVal = entry?.scored !== null && entry?.scored !== undefined ? String(entry.scored) : '';
            const maxVal = entry?.max ?? item.defaultMax;
            const weightVal = entry?.weight ?? item.weight;
            const rawPct =
              entry && entry.scored !== null && maxVal > 0 ? Math.min(150, (entry.scored / maxVal) * 100) : null;
            const weightedPts = rawPct !== null ? (rawPct / 100) * weightVal : null;

            return (
              <div key={item.id} className="px-4 py-4 sm:px-5" style={{ borderColor: 'var(--divider)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {item.label}
                    </span>
                    <Badge tone={item.group === 'Final' ? 'accent' : 'neutral'}>{item.group}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs font-semibold tabular-nums"
                      style={{ color: weightedPts !== null ? 'var(--accent)' : 'var(--text-muted)' }}
                    >
                      {weightedPts !== null ? `${weightedPts.toFixed(1)} / ${weightVal} wt` : `— / ${weightVal} wt`}
                    </span>
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomAssessment(selectedSubject.id, item.id)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                        style={{ color: 'var(--status-bad)' }}
                        aria-label={`Remove ${item.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                      Scored
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      inputMode="decimal"
                      value={scoredVal}
                      placeholder="—"
                      onChange={(e) => {
                        const raw = e.target.value;
                        const parsed = raw === '' ? null : Number(raw);
                        if (parsed !== null && (!Number.isFinite(parsed) || parsed < 0)) return;
                        onSetMark(selectedSubject.id, item.id, parsed, maxVal, weightVal);
                      }}
                      className="glass-input min-h-[42px] w-full rounded-xl px-2.5 text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                      Max marks
                    </label>
                    <input
                      type="number"
                      step="1"
                      min={1}
                      inputMode="numeric"
                      value={maxVal}
                      onChange={(e) => {
                        const nextMax = Number(e.target.value);
                        if (!Number.isFinite(nextMax) || nextMax <= 0) return;
                        onSetMark(selectedSubject.id, item.id, entry?.scored ?? null, nextMax, weightVal);
                      }}
                      className="glass-input min-h-[42px] w-full rounded-xl px-2.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                      Weight %
                    </label>
                    <input
                      type="number"
                      step="1"
                      min={0}
                      max={100}
                      inputMode="numeric"
                      value={weightVal}
                      onChange={(e) => {
                        const nextW = Number(e.target.value);
                        if (!Number.isFinite(nextW) || nextW < 0 || nextW > 100) return;
                        onSetMark(selectedSubject.id, item.id, entry?.scored ?? null, maxVal, nextW);
                      }}
                      className="glass-input min-h-[42px] w-full rounded-xl px-2.5 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Predictor Footer */}
        {activeSummary && (
          <div
            className="flex flex-col gap-1.5 border-t px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }}
          >
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Internal (CLA): {activeSummary.claEarned.toFixed(1)} / {activeSummary.claWeight} weighted pts
              </div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Configured weight: {activeSummary.totalWeightConfigured}%
                {activeSummary.totalWeightConfigured !== 100 ? ' (adjust weights to sum to 100%)' : ''}
              </div>
            </div>
            <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
              {activeSummary.neededPercentOnRemaining !== null ? (
                activeSummary.neededPercentOnRemaining <= 0 ? (
                  `Already secured ${target}% goal`
                ) : activeSummary.neededPercentOnRemaining > 100 ? (
                  `Need ${activeSummary.neededPercentOnRemaining.toFixed(1)}% in remaining (>100%)`
                ) : (
                  `Need ${activeSummary.neededPercentOnRemaining.toFixed(1)}% in remaining for ${target}%`
                )
              ) : (
                'Enter a mark to see target'
              )}
            </div>
          </div>
        )}
      </section>

      {/* Add Custom Assessment Drawer */}
      <SheetDrawer
        open={showAddCol}
        onClose={() => setShowAddCol(false)}
        title="Add Custom Assessment"
        subtitle={`For ${selectedSubject.shortTitle} (${selectedSubject.code})`}
      >
        <form onSubmit={handleAddAssessment} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Name
            </label>
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g., Surprise Quiz, Assignment 1, Lab Record"
              className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Max marks
              </label>
              <input
                type="number"
                required
                min={1}
                value={newMax}
                onChange={(e) => setNewMax(e.target.value)}
                className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Weight %
              </label>
              <input
                type="number"
                required
                min={0}
                max={100}
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Category
            </label>
            <select
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value as 'CLA' | 'Final')}
              className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm"
            >
              <option value="CLA">CLA (Internal / Continuous)</option>
              <option value="Final">Final Exam</option>
            </select>
          </div>
          <button
            type="submit"
            className="min-h-[46px] w-full cursor-pointer rounded-xl text-sm font-semibold"
            style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            Add Assessment
          </button>
        </form>
      </SheetDrawer>
    </div>
  );
}
