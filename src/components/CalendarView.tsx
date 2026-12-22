import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { ACADEMIC_DAYS, KEY_MILESTONES } from '../data/calendar';
import { getActiveSubjects } from '../data/subjects';
import { getElectiveBatch, TIMETABLE } from '../data/timetable';
import type { AppState, CalendarEvent, CalendarEventType, DayOrder } from '../types';
import {
  diffDaysFromToday,
  formatFullDate,
  formatShortDate,
  getAllEventsForDate,
  getDayOrderRoman,
  getResolvedDayOrder,
  getResolvedPeriod,
  toIsoDate,
} from '../utils/academic';
import { Badge, SheetDrawer } from './ui/Primitives';

const MONTHS = [
  { year: 2026, month: 5, label: 'June 2026' },
  { year: 2026, month: 6, label: 'July 2026' },
  { year: 2026, month: 7, label: 'August 2026' },
  { year: 2026, month: 8, label: 'September 2026' },
  { year: 2026, month: 9, label: 'October 2026' },
  { year: 2026, month: 10, label: 'November 2026' },
  { year: 2026, month: 11, label: 'December 2026' },
  { year: 2027, month: 0, label: 'January 2027' },
  { year: 2027, month: 1, label: 'February 2027' },
  { year: 2027, month: 2, label: 'March 2027' },
  { year: 2027, month: 3, label: 'April 2027' },
  { year: 2027, month: 4, label: 'May 2027' },
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface CalendarViewProps {
  state: AppState;
  todayIso: string;
  onAddEvent: (ev: Omit<CalendarEvent, 'id' | 'isCustom'>) => void;
  onToggleEventDone: (id: string) => void;
  onDeleteEvent: (id: string) => void;
  onOpenDayInTimetable: (doNum: DayOrder) => void;
  onOpenSubject: (subjectId: string) => void;
  onOpenSyllabusScope: (scope: 'CT1' | 'CT2' | 'Model') => void;
}

type FilterType = 'all' | 'exam' | 'deadline' | 'holiday' | 'milestone';

export function CalendarView({
  state,
  todayIso,
  onAddEvent,
  onToggleEventDone,
  onDeleteEvent,
  onOpenDayInTimetable,
  onOpenSubject,
  onOpenSyllabusScope,
}: CalendarViewProps) {
  const initialIdx = useMemo(() => {
    const d = new Date(`${todayIso}T12:00:00`);
    const found = MONTHS.findIndex((m) => m.year === d.getFullYear() && m.month === d.getMonth());
    return found >= 0 ? found : 6; // Dec 2026 default
  }, [todayIso]);

  const [monthIdx, setMonthIdx] = useState(initialIdx);
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add event form state
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<CalendarEventType>('deadline');
  const [newDate, setNewDate] = useState(todayIso);
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const batch = getElectiveBatch(state.settings.electiveBatch);
  const activeSubjects = getActiveSubjects(batch.subjectId);
  const currentMonth = MONTHS[monthIdx];

  const cells = useMemo(() => {
    const first = new Date(currentMonth.year, currentMonth.month, 1);
    const daysInMonth = new Date(currentMonth.year, currentMonth.month + 1, 0).getDate();
    // Monday-based offset (Mon=0..Sun=6)
    const offset = (first.getDay() + 6) % 7;
    const out: ({ iso: string; day: number } | null)[] = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({ iso: toIsoDate(new Date(currentMonth.year, currentMonth.month, d)), day: d });
    }
    return out;
  }, [currentMonth]);

  const upcomingDeadlines = useMemo(() => {
    return state.customEvents
      .filter((e) => e.type === 'deadline' && !e.done)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [state.customEvents]);

  const selectedEntry = selectedIso ? ACADEMIC_DAYS[selectedIso] : undefined;
  const selectedDO = selectedIso ? getResolvedDayOrder(selectedIso, state.settings) : null;
  const selectedEvents = selectedIso ? getAllEventsForDate(selectedIso, state.customEvents) : [];

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) return;
    onAddEvent({
      title: newTitle.trim(),
      type: newType,
      date: newDate,
      subjectId: newSubjectId || undefined,
      notes: newNotes.trim() || undefined,
      done: false,
    });
    setNewTitle('');
    setNewNotes('');
    setNewSubjectId('');
    setShowAddForm(false);
    setSelectedIso(newDate);
  }

  return (
    <div className="animate-view space-y-4">
      {/* Upcoming Exam Milestones Strip */}
      <section className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
        {KEY_MILESTONES.map((ms) => {
          const days = diffDaysFromToday(ms.date, todayIso);
          const isPast = days < 0;
          return (
            <button
              key={ms.id}
              type="button"
              onClick={() => {
                if (ms.tag === 'CT1' || ms.tag === 'CT2' || ms.tag === 'Model') {
                  onOpenSyllabusScope(ms.tag);
                } else {
                  setSelectedIso(ms.date);
                  const d = new Date(`${ms.date}T12:00:00`);
                  const idx = MONTHS.findIndex((m) => m.year === d.getFullYear() && m.month === d.getMonth());
                  if (idx >= 0) setMonthIdx(idx);
                }
              }}
              className="glass-panel flex min-w-[144px] shrink-0 cursor-pointer flex-col rounded-2xl px-3.5 py-2.5 text-left transition-opacity hover:opacity-85"
              style={{ opacity: isPast ? 0.55 : 1 }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {formatShortDate(ms.date)}
                </span>
                <Badge tone={ms.tag === 'CT1' || ms.tag === 'CT2' ? 'bad' : ms.tag === 'Model' ? 'warn' : 'accent'}>
                  {ms.tag}
                </Badge>
              </div>
              <div className="mt-1 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                {ms.label}
              </div>
              <div className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {isPast ? 'Completed' : days === 0 ? 'Today' : `In ${days} days`}
              </div>
            </button>
          );
        })}
      </section>

      {/* Toolbar: Month switcher + Add Event + Filters */}
      <section className="glass-panel rounded-2xl p-3.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={monthIdx <= 0}
              onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous month"
              className="glass-subtle inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40"
              style={{ color: 'var(--text-primary)' }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="font-display min-w-[144px] text-center text-base font-semibold sm:text-lg" style={{ color: 'var(--text-primary)' }}>
              {currentMonth.label}
            </h2>
            <button
              type="button"
              disabled={monthIdx >= MONTHS.length - 1}
              onClick={() => setMonthIdx((i) => Math.min(MONTHS.length - 1, i + 1))}
              aria-label="Next month"
              className="glass-subtle inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40"
              style={{ color: 'var(--text-primary)' }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setNewDate(selectedIso ?? todayIso);
              setShowAddForm(true);
            }}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <CalendarPlus className="h-4 w-4" />
            Add deadline / event
          </button>
        </div>

        {/* Filter chips */}
        <div className="mt-3 flex flex-wrap gap-1.5 pb-0.5">
          {([
            { id: 'all', label: 'All' },
            { id: 'exam', label: 'Exams' },
            { id: 'deadline', label: 'Deadlines' },
            { id: 'holiday', label: 'Holidays' },
            { id: 'milestone', label: 'Milestones' },
          ] as { id: FilterType; label: string }[]).map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className="min-h-[34px] shrink-0 cursor-pointer rounded-full border px-2.5 text-xs font-medium transition-colors sm:px-3"
                style={{
                  background: active ? 'var(--accent-soft)' : 'var(--glass-surface-subtle)',
                  borderColor: active ? 'var(--accent-border)' : 'var(--glass-border)',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Weekday headers */}
        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {w}
            </div>
          ))}
        </div>

        {/* Calendar Grid — phone-friendly cells */}
        <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map((cell, i) => {
            if (!cell) return <div key={`empty-${i}`} className="min-h-[54px] sm:min-h-[72px]" />;
            const entry = ACADEMIC_DAYS[cell.iso];
            const doNum = getResolvedDayOrder(cell.iso, state.settings);
            const events = getAllEventsForDate(cell.iso, state.customEvents);
            const isToday = cell.iso === todayIso;
            const isHoliday = Boolean(entry?.isHoliday && !entry?.workingDay);

            const hasExam = events.some((e) => e.type === 'exam');
            const hasDeadline = events.some((e) => e.type === 'deadline');
            const hasMilestone = events.some((e) => e.type === 'milestone');
            const hasOther = events.some((e) => e.type === 'event');

            const matchesFilter =
              filter === 'all' ||
              (filter === 'holiday' && isHoliday) ||
              (filter === 'exam' && hasExam) ||
              (filter === 'deadline' && hasDeadline) ||
              (filter === 'milestone' && hasMilestone);

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedIso(cell.iso)}
                className="relative flex min-h-[56px] cursor-pointer flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-all sm:min-h-[74px] sm:p-2"
                style={{
                  background: isToday
                    ? 'var(--accent-soft)'
                    : isHoliday
                      ? 'var(--glass-surface-subtle)'
                      : 'var(--input-bg)',
                  borderColor: isToday
                    ? 'var(--accent)'
                    : hasExam && matchesFilter
                      ? 'var(--status-bad-border)'
                      : 'var(--glass-border)',
                  opacity: matchesFilter ? 1 : 0.32,
                }}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span
                    className="text-xs font-semibold tabular-nums"
                    style={{ color: isToday ? 'var(--accent)' : isHoliday ? 'var(--text-muted)' : 'var(--text-primary)' }}
                  >
                    {cell.day}
                  </span>
                  {doNum && (
                    <span
                      className="rounded px-1 text-[11px] font-semibold tabular-nums sm:px-1.5"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      D{doNum}
                    </span>
                  )}
                </div>

                {/* Holiday label (desktop) & dot markers (mobile + desktop) */}
                <div className="mt-1 flex w-full flex-col gap-0.5">
                  {entry?.holidayName && entry.holidayName !== 'Weekend Holiday' && entry.holidayName !== 'Sunday Holiday' && (
                    <span className="hidden truncate text-[11px] leading-tight sm:block" style={{ color: 'var(--text-muted)' }}>
                      {entry.holidayName}
                    </span>
                  )}
                  <div className="flex flex-wrap items-center gap-1">
                    {hasExam && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--status-bad)' }} title="Exam" />}
                    {hasDeadline && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--status-warn)' }} title="Deadline" />}
                    {hasMilestone && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--status-info)' }} title="Milestone" />}
                    {hasOther && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} title="Event" />}
                    {isHoliday && entry?.holidayName && !entry.holidayName.includes('Weekend') && !entry.holidayName.includes('Sunday') && (
                      <span className="h-1.5 w-1.5 rounded-full sm:hidden" style={{ background: 'var(--text-muted)' }} title={entry.holidayName} />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Compact legend */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-xs" style={{ borderColor: 'var(--divider)', color: 'var(--text-muted)' }}>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--status-bad)' }} /> Exam
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--status-warn)' }} /> Deadline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--status-info)' }} /> Milestone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded px-1.5 text-[11px] font-semibold" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>D1</span> Day Order
          </span>
        </div>
      </section>

      {/* Personal Assignment Deadlines — flat hairline list */}
      <section className="glass-panel overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3.5 sm:px-5" style={{ borderColor: 'var(--divider)' }}>
          <div>
            <h3 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Assignment Deadlines
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Track assignments, lab records, or reminders right on the calendar.
            </p>
          </div>
          <Badge tone="neutral">{upcomingDeadlines.length} pending</Badge>
        </div>

        {upcomingDeadlines.length === 0 ? (
          <p className="px-4 py-5 text-xs sm:px-5" style={{ color: 'var(--text-muted)' }}>
            No pending deadlines yet. Tap <strong>Add deadline / event</strong> above to track one.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--divider)' }}>
            {upcomingDeadlines.map((ev) => {
              const days = diffDaysFromToday(ev.date, todayIso);
              const subj = activeSubjects.find((s) => s.id === ev.subjectId);
              return (
                <div key={ev.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5" style={{ borderColor: 'var(--divider)' }}>
                  <button
                    type="button"
                    onClick={() => onToggleEventDone(ev.id)}
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border"
                    style={{ borderColor: 'var(--glass-border-strong)', background: 'var(--input-bg)' }}
                    aria-label={`Mark ${ev.title} done`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {ev.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <span className="tabular-nums">{formatShortDate(ev.date)}</span>
                      <span>·</span>
                      <span style={{ color: days <= 2 ? 'var(--status-bad)' : 'var(--text-muted)' }}>
                        {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `In ${days}d`}
                      </span>
                      {subj && <Badge tone="accent">{subj.shortTitle}</Badge>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(ev.id)}
                    aria-label={`Delete ${ev.title}`}
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-opacity hover:opacity-75"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Date Detail Drawer */}
      <SheetDrawer
        open={Boolean(selectedIso)}
        onClose={() => setSelectedIso(null)}
        title={selectedIso ? formatFullDate(selectedIso) : ''}
        subtitle={
          selectedEntry
            ? `${selectedEntry.semester} Semester${selectedEntry.workingDay ? ` · Working Day ${selectedEntry.workingDay}` : ''}${selectedDO ? ` · Day Order ${getDayOrderRoman(selectedDO)}` : ''}`
            : 'SRMIST Academic Calendar'
        }
      >
        <div className="space-y-4">
          {selectedEntry?.holidayName && (
            <div className="border-b pb-3" style={{ borderColor: 'var(--divider)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Holiday / Status
              </div>
              <div className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {selectedEntry.holidayName}
              </div>
            </div>
          )}

          {/* Events on this date */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Events & Deadlines
              </h4>
              <button
                type="button"
                onClick={() => {
                  if (selectedIso) setNewDate(selectedIso);
                  setShowAddForm(true);
                }}
                className="cursor-pointer text-xs font-medium"
                style={{ color: 'var(--accent)' }}
              >
                + Add here
              </button>
            </div>
            {selectedEvents.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                No scheduled events on this date.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedEvents.map((ev) => (
                  <div key={ev.id} className="glass-subtle flex items-start justify-between gap-2.5 rounded-xl p-3">
                    {ev.isCustom ? (
                      <button
                        type="button"
                        onClick={() => onToggleEventDone(ev.id)}
                        className="mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border"
                        style={{
                          background: ev.done ? 'var(--status-ok)' : 'transparent',
                          borderColor: ev.done ? 'var(--status-ok)' : 'var(--glass-border-strong)',
                          color: '#fff',
                        }}
                        aria-label={`Toggle ${ev.title}`}
                      >
                        {ev.done && <Check className="h-3 w-3" />}
                      </button>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm font-medium ${ev.done ? 'line-through opacity-60' : ''}`}
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {ev.title}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone={ev.type === 'exam' ? 'bad' : ev.type === 'deadline' ? 'warn' : ev.type === 'milestone' ? 'info' : 'accent'}>
                          {ev.type}
                        </Badge>
                        {ev.isCustom && <Badge tone="neutral">Personal</Badge>}
                      </div>
                      {ev.notes && (
                        <p className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {ev.notes}
                        </p>
                      )}
                    </div>
                    {ev.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label="Delete event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Classes running on this Day Order */}
          {selectedDO && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Day Order {getDayOrderRoman(selectedDO)} Classes
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    onOpenDayInTimetable(selectedDO);
                    setSelectedIso(null);
                  }}
                  className="cursor-pointer text-xs font-medium"
                  style={{ color: 'var(--accent)' }}
                >
                  Open in Timetable
                </button>
              </div>
              <div className="space-y-1.5">
                {TIMETABLE[selectedDO].map((slot) => {
                  const p = getResolvedPeriod(slot, batch);
                  return (
                    <button
                      key={slot.sessionId}
                      type="button"
                      onClick={() => {
                        if (p.subject) {
                          setSelectedIso(null);
                          onOpenSubject(p.subject.id);
                        }
                      }}
                      className="glass-subtle flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-opacity hover:opacity-85"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {p.subject?.shortTitle ?? p.subjectId} ({p.kind})
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {p.session.displayTime} · Room {p.room}
                        </div>
                      </div>
                      <Badge tone="neutral">{p.session.label.replace('Session ', 'S')}</Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </SheetDrawer>

      {/* Add Event / Deadline Drawer */}
      <SheetDrawer
        open={showAddForm}
        onClose={() => setShowAddForm(false)}
        title="Add Deadline or Event"
        subtitle="Saved locally on your device"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Title
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., OS Lab Record Submission"
              className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Date
              </label>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Type
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as CalendarEventType)}
                className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm"
              >
                <option value="deadline">Assignment / Deadline</option>
                <option value="exam">Quiz / Exam</option>
                <option value="event">Event / Seminar</option>
                <option value="milestone">Reminder</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Subject (optional)
            </label>
            <select
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
              className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm"
            >
              <option value="">General</option>
              {activeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortTitle} — {s.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Notes (optional)
            </label>
            <textarea
              rows={3}
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Submission link, units covered, room details..."
              className="glass-input w-full rounded-xl px-3 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            className="min-h-[46px] w-full cursor-pointer rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
            style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            Save to Calendar
          </button>
        </form>
      </SheetDrawer>
    </div>
  );
}
