import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { getActiveSubjects } from '../data/subjects';
import { getElectiveBatch } from '../data/timetable';
import type { AppState, CourseCategory } from '../types';
import {
  computeAttendanceBySubject,
  computeSubjectMarks,
  computeSyllabusStats,
} from '../utils/academic';
import { Badge, ProgressBar } from './ui/Primitives';

interface SubjectsViewProps {
  state: AppState;
  onOpenSubject: (subjectId: string) => void;
  onOpenSettings: () => void;
}

export function SubjectsView({ state, onOpenSubject, onOpenSettings }: SubjectsViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | CourseCategory>('All');

  const batch = getElectiveBatch(state.settings.electiveBatch);
  const subjects = useMemo(() => getActiveSubjects(batch.subjectId), [batch.subjectId]);
  const attendanceMap = useMemo(() => computeAttendanceBySubject(state), [state]);
  const totalCredits = useMemo(() => subjects.reduce((sum, s) => sum + s.credits, 0), [subjects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subjects.filter((s) => {
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.shortTitle.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.faculty ?? '').toLowerCase().includes(q)
      );
    });
  }, [subjects, query, categoryFilter]);

  return (
    <div className="animate-view space-y-5">
      {/* Compact Header & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            {subjects.length} courses · {totalCredits} credits
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            Elective batch:{' '}
            <button
              type="button"
              onClick={onOpenSettings}
              className="cursor-pointer font-medium underline decoration-dotted"
              style={{ color: 'var(--accent)' }}
            >
              {batch.shortLabel}
            </button>
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subject or code"
            className="glass-input min-h-[42px] w-full rounded-xl pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
        {(['All', 'Core', 'Elective', 'Skill', 'Ability'] as ('All' | CourseCategory)[]).map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className="min-h-[36px] shrink-0 cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors"
              style={{
                background: active ? 'var(--accent)' : 'var(--glass-surface)',
                borderColor: active ? 'var(--accent)' : 'var(--glass-border)',
                color: active ? 'var(--on-accent)' : 'var(--text-secondary)',
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Single flat frosted ledger divided by crisp hairlines — no redundant rings or card-in-card */}
      <section className="glass-panel overflow-hidden rounded-2xl">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No subjects match your search.
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--divider)' }}>
            {filtered.map((s) => {
              const syl = computeSyllabusStats(s, state.completedTopics);
              const marks = computeSubjectMarks(
                s,
                state.marks[s.id],
                state.customAssessments,
                state.settings.targetOverallPercent
              );
              const att = attendanceMap[s.id];
              const faculty = s.isElectiveOption ? batch.faculty : s.faculty;

              const attTone =
                att?.percent == null
                  ? 'neutral'
                  : att.percent >= state.settings.attendanceTarget
                    ? 'ok'
                    : att.percent >= state.settings.attendanceTarget - 5
                      ? 'warn'
                      : 'bad';

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onOpenSubject(s.id)}
                  className="group flex w-full cursor-pointer flex-col gap-3 px-4 py-4 text-left transition-colors hover:bg-[var(--glass-surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5"
                  style={{ borderColor: 'var(--divider)' }}
                >
                  {/* Title & Course Meta */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className="font-display text-[15px] font-semibold leading-snug sm:text-base"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {s.title}
                      </h3>
                      <Badge tone={s.category === 'Elective' ? 'lab' : s.category === 'Skill' ? 'info' : 'neutral'}>
                        {s.category}
                      </Badge>
                    </div>
                    <div
                      className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span className="font-mono">{s.code}</span>
                      <span>·</span>
                      <span className="tabular-nums">{s.credits} credits</span>
                      <span>·</span>
                      <span>{s.hasLab ? 'Theory + Lab' : 'Theory'}</span>
                      {faculty && (
                        <>
                          <span>·</span>
                          <span>Faculty: {faculty}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Single clean metric group: Syllabus bar + Score + Attendance */}
                  <div className="flex items-center gap-4 sm:gap-6">
                    <div className="w-32 shrink-0 sm:w-36">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span style={{ color: 'var(--text-muted)' }}>Syllabus</span>
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {syl.done}/{syl.total} · {syl.percent}%
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <ProgressBar value={syl.percent} tone={syl.percent >= 80 ? 'ok' : 'accent'} />
                      </div>
                    </div>

                    <div className="min-w-[54px] text-right">
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Score
                      </div>
                      <div className="mt-0.5 text-sm font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                        {marks.currentPercent !== null ? `${marks.currentPercent.toFixed(0)}%` : '—'}
                      </div>
                    </div>

                    {state.settings.showAttendance && (
                      <div className="min-w-[58px] text-right">
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Attend.
                        </div>
                        <div className="mt-0.5">
                          <Badge tone={attTone}>
                            {att?.percent != null ? `${Math.round(att.percent)}%` : '—'}
                          </Badge>
                        </div>
                      </div>
                    )}

                    <ChevronRight
                      className="hidden h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 sm:block"
                      style={{ color: 'var(--text-muted)' }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
