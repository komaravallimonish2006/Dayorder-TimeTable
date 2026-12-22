import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, FlaskConical, Search } from 'lucide-react';
import { getActiveSubjects } from '../data/subjects';
import { getElectiveBatch } from '../data/timetable';
import type { AppState } from '../types';
import { computeSyllabusStats } from '../utils/academic';
import { Badge, ProgressBar } from './ui/Primitives';

interface SyllabusViewProps {
  state: AppState;
  initialScope?: 'All' | 'CT1' | 'CT2' | 'Model';
  initialSubjectId?: string;
  onToggleTopic: (topicId: string) => void;
  onSetUnitCompletion: (topicIds: string[], done: boolean) => void;
}

export function SyllabusView({
  state,
  initialScope = 'All',
  initialSubjectId,
  onToggleTopic,
  onSetUnitCompletion,
}: SyllabusViewProps) {
  const batch = getElectiveBatch(state.settings.electiveBatch);
  const subjects = useMemo(() => getActiveSubjects(batch.subjectId), [batch.subjectId]);

  const [activeSubjectId, setActiveSubjectId] = useState(
    initialSubjectId && subjects.some((s) => s.id === initialSubjectId) ? initialSubjectId : subjects[0].id
  );
  const [scope, setScope] = useState<'All' | 'CT1' | 'CT2' | 'Model'>(initialScope);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [query, setQuery] = useState('');
  const [expandedUnits, setExpandedUnits] = useState<Record<number, boolean>>({ 1: true, 2: true });

  useEffect(() => {
    if (initialScope) setScope(initialScope);
  }, [initialScope]);

  useEffect(() => {
    if (initialSubjectId && subjects.some((s) => s.id === initialSubjectId)) {
      setActiveSubjectId(initialSubjectId);
    }
  }, [initialSubjectId, subjects]);

  const subject = subjects.find((s) => s.id === activeSubjectId) ?? subjects[0];
  const stats = computeSyllabusStats(subject, state.completedTopics, scope === 'All' ? undefined : scope);

  function toggleUnitAccordion(num: number) {
    setExpandedUnits((prev) => ({ ...prev, [num]: !prev[num] }));
  }

  return (
    <div className="animate-view space-y-4">
      {/* Subject Selector Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {subjects.map((s) => {
          const active = s.id === subject.id;
          const st = computeSyllabusStats(s, state.completedTopics);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSubjectId(s.id)}
              className="flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-all"
              style={{
                background: active ? 'var(--accent)' : 'var(--glass-surface)',
                borderColor: active ? 'var(--accent)' : 'var(--glass-border)',
                color: active ? 'var(--on-accent)' : 'var(--text-secondary)',
              }}
            >
              <span>{s.shortTitle}</span>
              <span
                className="rounded-full px-1.5 py-0.5 text-xs tabular-nums"
                style={{
                  background: active ? 'rgba(255,255,255,0.22)' : 'var(--glass-surface-subtle)',
                  color: active ? 'var(--on-accent)' : 'var(--text-muted)',
                }}
              >
                {st.percent}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Subject Progress & Filters */}
      <section className="glass-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
              {subject.code} · {subject.ltpc}
            </span>
            <h2 className="font-display mt-0.5 text-lg font-semibold leading-snug sm:text-xl" style={{ color: 'var(--text-primary)' }}>
              {subject.title}
            </h2>
          </div>
          <div className="shrink-0 text-left sm:text-right">
            <div className="font-display text-2xl font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
              {stats.percent}%
            </div>
            <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {stats.done} of {stats.total} topics done
            </div>
          </div>
        </div>

        <div className="mt-3">
          <ProgressBar value={stats.percent} tone={stats.percent >= 80 ? 'ok' : 'accent'} height="h-2" />
        </div>

        {/* Search + Scope + Status filters */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter topics..."
              className="glass-input min-h-[40px] w-full rounded-xl pl-9 pr-3 text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'CT1', 'CT2', 'Model'] as const).map((sc) => {
              const active = scope === sc;
              return (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScope(sc)}
                  className="min-h-[34px] cursor-pointer rounded-full border px-3 text-xs font-medium transition-colors"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--glass-surface-subtle)',
                    borderColor: active ? 'var(--accent-border)' : 'var(--glass-border)',
                    color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {sc === 'All' ? 'All units' : sc}
                </button>
              );
            })}
            <span className="mx-1 hidden h-4 w-px sm:inline-block" style={{ background: 'var(--divider)' }} />
            {(['all', 'pending', 'done'] as const).map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className="min-h-[34px] cursor-pointer rounded-full border px-3 text-xs font-medium capitalize transition-colors"
                  style={{
                    background: active ? 'var(--glass-surface-strong)' : 'transparent',
                    borderColor: active ? 'var(--glass-border-strong)' : 'var(--glass-border)',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Unit Accordions */}
      <div className="space-y-3">
        {subject.units.map((unit) => {
          if (scope !== 'All' && !unit.examScope.includes(scope)) return null;
          const q = query.trim().toLowerCase();
          const unitDone = unit.topics.filter((t) => state.completedTopics[t.id]).length;
          const allDone = unitDone === unit.topics.length;
          const unitPct = Math.round((unitDone / unit.topics.length) * 100);
          const visibleTopics = unit.topics.filter((t) => {
            const done = Boolean(state.completedTopics[t.id]);
            if (statusFilter === 'pending' && done) return false;
            if (statusFilter === 'done' && !done) return false;
            if (q && !t.title.toLowerCase().includes(q) && !t.so.toLowerCase().includes(q)) return false;
            return true;
          });

          if (q && visibleTopics.length === 0) return null;
          const isOpen = expandedUnits[unit.unitNumber] ?? Boolean(q);

          return (
            <section key={unit.unitNumber} className="glass-panel overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between gap-2 px-4 py-3.5 sm:px-5">
                <button
                  type="button"
                  onClick={() => toggleUnitAccordion(unit.unitNumber)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                >
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold tabular-nums"
                    style={{ background: allDone ? 'var(--status-ok-soft)' : 'var(--accent-soft)', color: allDone ? 'var(--status-ok)' : 'var(--accent)' }}
                  >
                    U{unit.unitNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-display truncate text-sm font-semibold sm:text-[15px]" style={{ color: 'var(--text-primary)' }}>
                        {unit.title}
                      </h3>
                      <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {unit.hours}h
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="w-24 sm:w-32">
                        <ProgressBar value={unitPct} tone={allDone ? 'ok' : 'accent'} height="h-1" />
                      </div>
                      <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {unitDone}/{unit.topics.length}
                      </span>
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--text-muted)' }}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onSetUnitCompletion(unit.topics.map((t) => t.id), !allDone)}
                  className="glass-subtle min-h-[36px] shrink-0 cursor-pointer rounded-lg px-2.5 text-xs font-medium transition-opacity hover:opacity-80"
                  style={{ color: allDone ? 'var(--text-muted)' : 'var(--accent)' }}
                >
                  {allDone ? 'Clear' : 'All done'}
                </button>
              </div>

              {isOpen && (
                <div className="border-t px-3 py-2 sm:px-4" style={{ borderColor: 'var(--divider)' }}>
                  {visibleTopics.length === 0 ? (
                    <p className="px-2 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                      No topics in this filter.
                    </p>
                  ) : (
                    <ul className="divide-y" style={{ borderColor: 'var(--divider)' }}>
                      {visibleTopics.map((topic) => {
                        const checked = Boolean(state.completedTopics[topic.id]);
                        return (
                          <li key={topic.id} style={{ borderColor: 'var(--divider)' }}>
                            <button
                              type="button"
                              onClick={() => onToggleTopic(topic.id)}
                              className="flex min-h-[46px] w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[var(--glass-surface-subtle)]"
                            >
                              <span
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors"
                                style={{
                                  background: checked ? 'var(--status-ok)' : 'var(--input-bg)',
                                  borderColor: checked ? 'var(--status-ok)' : 'var(--glass-border-strong)',
                                  color: '#fff',
                                }}
                              >
                                {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                              </span>
                              <span className="w-14 shrink-0 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                                {topic.so}
                              </span>
                              <span
                                className={`min-w-0 flex-1 text-[13px] leading-snug sm:text-sm ${checked ? 'line-through opacity-60' : ''}`}
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {topic.title}
                              </span>
                              {topic.isPractice && (
                                <Badge tone="lab" className="shrink-0">
                                  <FlaskConical className="h-3 w-3" />
                                  Lab
                                </Badge>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Note on exam scope */}
      <p className="px-1 text-xs" style={{ color: 'var(--text-muted)' }}>
        Default exam-scope tags map CT1 → Units 1–2, CT2 → Units 3–4, Model → All 5 units. Exact syllabus from SRMIST MCA Gen AI (Regulations 2025).
      </p>
    </div>
  );
}
