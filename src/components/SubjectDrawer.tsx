import { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarClock, Check } from 'lucide-react';
import { SUBJECTS } from '../data/subjects';
import { getElectiveBatch, TIMETABLE, TIMETABLE_SESSIONS } from '../data/timetable';
import type { AppState, DayOrder } from '../types';
import {
  computeAttendanceBySubject,
  computeSubjectMarks,
  computeSyllabusStats,
  formatShortDate,
  getDayOrderRoman,
  getResolvedPeriod,
} from '../utils/academic';
import { Badge, ProgressBar, SheetDrawer } from './ui/Primitives';

interface SubjectDrawerProps {
  subjectId: string | null;
  state: AppState;
  onClose: () => void;
  onOpenSyllabus: (subjectId: string) => void;
  onOpenMarks: () => void;
  onSetBaseline: (subjectId: string, attended: number, total: number) => void;
  onToggleEventDone: (id: string) => void;
}

export function SubjectDrawer({
  subjectId,
  state,
  onClose,
  onOpenSyllabus,
  onOpenMarks,
  onSetBaseline,
  onToggleEventDone,
}: SubjectDrawerProps) {
  const subject = subjectId ? SUBJECTS.find((s) => s.id === subjectId) ?? null : null;
  const batch = getElectiveBatch(state.settings.electiveBatch);

  const [showBaseEdit, setShowBaseEdit] = useState(false);
  const [baseAtt, setBaseAtt] = useState('0');
  const [baseTot, setBaseTot] = useState('0');

  const schedule = useMemo(() => {
    if (!subject) return [];
    const list: { dayOrder: DayOrder; time: string; kind: string; room: string }[] = [];
    for (const d of [1, 2, 3, 4, 5] as DayOrder[]) {
      for (const slot of TIMETABLE[d]) {
        const p = getResolvedPeriod(slot, batch);
        if (p.resolvedSubjectId === subject.id) {
          const sess = TIMETABLE_SESSIONS.find((s) => s.id === slot.sessionId)!;
          list.push({ dayOrder: d, time: sess.displayTime, kind: p.kind, room: p.room });
        }
      }
    }
    return list;
  }, [subject, batch]);

  const attSummary = useMemo(() => {
    if (!subject) return null;
    return computeAttendanceBySubject(state)[subject.id] ?? null;
  }, [subject, state]);

  if (!subject) return null;

  const syl = computeSyllabusStats(subject, state.completedTopics);
  const marks = computeSubjectMarks(
    subject,
    state.marks[subject.id],
    state.customAssessments,
    state.settings.targetOverallPercent
  );
  const faculty = subject.isElectiveOption ? batch.faculty : subject.faculty;
  const subjectDeadlines = state.customEvents
    .filter((e) => e.subjectId === subject.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <SheetDrawer
      open={Boolean(subject)}
      onClose={() => {
        setShowBaseEdit(false);
        onClose();
      }}
      title={subject.shortTitle}
      subtitle={`${subject.code} · L-T-P-C ${subject.ltpc}${faculty ? ` · Faculty: ${faculty}` : ''}`}
    >
      <div className="space-y-5">
        <div>
          <h3 className="font-display text-base font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
            {subject.title}
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="accent">{subject.category}</Badge>
            <Badge tone="neutral">{subject.credits} Credits</Badge>
            <Badge tone="neutral">{subject.department}</Badge>
            {subject.hasLab && <Badge tone="info">Includes Lab</Badge>}
          </div>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="glass-subtle rounded-2xl p-3.5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Syllabus Progress
            </div>
            <div className="font-display mt-1 text-xl font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {syl.percent}%
            </div>
            <div className="mt-1.5">
              <ProgressBar value={syl.percent} tone={syl.percent >= 80 ? 'ok' : 'accent'} />
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSyllabus(subject.id);
              }}
              className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--accent)' }}
            >
              Open checklist <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="glass-subtle rounded-2xl p-3.5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Current Marks
            </div>
            <div className="font-display mt-1 text-xl font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {marks.currentPercent !== null ? `${marks.currentPercent.toFixed(1)}%` : '—'}
            </div>
            <div className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
              CLA: {marks.claEarned.toFixed(1)} / {marks.claWeight}
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMarks();
              }}
              className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--accent)' }}
            >
              Edit marks <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Attendance Section (when enabled) */}
        {state.settings.showAttendance && attSummary && (
          <div className="glass-subtle rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Attendance ({state.settings.attendanceTarget}% target)
                </div>
                <div className="mt-0.5 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {attSummary.attended} attended / {attSummary.total} total
                  {attSummary.od > 0 ? ` (${attSummary.od} OD)` : ''}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-lg font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {attSummary.percent !== null ? `${attSummary.percent.toFixed(1)}%` : '—'}
                </div>
                {attSummary.total > 0 && (
                  <div className="text-[10.5px]" style={{ color: attSummary.needToAttend > 0 ? 'var(--status-bad)' : 'var(--status-ok)' }}>
                    {attSummary.needToAttend > 0 ? `Need next ${attSummary.needToAttend}` : `Can skip ${attSummary.canSkip}`}
                  </div>
                )}
              </div>
            </div>

            {!showBaseEdit ? (
              <button
                type="button"
                onClick={() => {
                  const b = state.attendanceBaseline[subject.id];
                  setBaseAtt(String(b?.attended ?? 0));
                  setBaseTot(String(b?.total ?? 0));
                  setShowBaseEdit(true);
                }}
                className="mt-2.5 cursor-pointer text-[11px] font-medium underline decoration-dotted underline-offset-2"
                style={{ color: 'var(--accent)' }}
              >
                Set initial attendance count (from ERP)
              </button>
            ) : (
              <div className="mt-3 grid grid-cols-3 items-end gap-2">
                <div>
                  <label className="mb-1 block text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    Attended
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={baseAtt}
                    onChange={(e) => setBaseAtt(e.target.value)}
                    className="glass-input min-h-[38px] w-full rounded-lg px-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    Total
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={baseTot}
                    onChange={(e) => setBaseTot(e.target.value)}
                    className="glass-input min-h-[38px] w-full rounded-lg px-2 text-xs tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSetBaseline(subject.id, Number(baseAtt) || 0, Number(baseTot) || 0);
                    setShowBaseEdit(false);
                  }}
                  className="min-h-[38px] cursor-pointer rounded-lg text-xs font-semibold"
                  style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  Save
                </button>
              </div>
            )}
          </div>
        )}

        {/* Weekly Class Slots */}
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            <CalendarClock className="h-3.5 w-3.5" />
            Weekly Schedule ({schedule.length} periods)
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {schedule.map((item, idx) => (
              <div key={idx} className="glass-subtle rounded-xl px-2.5 py-1.5 text-[11px]">
                <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                  DO {getDayOrderRoman(item.dayOrder)}
                </span>{' '}
                <span className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {item.time}
                </span>{' '}
                <span style={{ color: 'var(--text-muted)' }}>
                  ({item.kind} · {item.room})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Deadlines linked to this subject */}
        {subjectDeadlines.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Linked Deadlines
            </h4>
            <div className="space-y-1.5">
              {subjectDeadlines.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onToggleEventDone(ev.id)}
                  className="glass-subtle flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left"
                >
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                    style={{
                      background: ev.done ? 'var(--status-ok)' : 'transparent',
                      borderColor: ev.done ? 'var(--status-ok)' : 'var(--glass-border-strong)',
                      color: '#fff',
                    }}
                  >
                    {ev.done && <Check className="h-3 w-3" />}
                  </span>
                  <span className={`flex-1 text-xs ${ev.done ? 'line-through opacity-60' : ''}`} style={{ color: 'var(--text-primary)' }}>
                    {ev.title}
                  </span>
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatShortDate(ev.date)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Textbooks / Resources */}
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            <BookOpen className="h-3.5 w-3.5" />
            Prescribed Textbooks
          </h4>
          <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {subject.resources.map((r, i) => (
              <li key={i} className="glass-subtle rounded-xl px-3 py-2">
                {r}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SheetDrawer>
  );
}
