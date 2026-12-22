import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Grid2x2,
  List,
  MapPin,
  Radio,
  RotateCcw,
  User,
} from 'lucide-react';
import { ACADEMIC_DAYS, KEY_MILESTONES } from '../data/calendar';
import { getElectiveBatch, TIMETABLE, TIMETABLE_BREAKS, TIMETABLE_SESSIONS } from '../data/timetable';
import type { AppState, AttendanceStatus, DayOrder } from '../types';
import {
  cycleAttendanceStatus,
  diffDaysFromToday,
  findNextWorkingDate,
  formatShortDate,
  getAllEventsForDate,
  getAttendanceKey,
  getCurrentSessionStatus,
  getDayOrderRoman,
  getResolvedDayOrder,
  getResolvedPeriod,
} from '../utils/academic';
import { Badge } from './ui/Primitives';

interface TimetableViewProps {
  state: AppState;
  todayIso: string;
  selectedDayOrder: DayOrder;
  onSelectDayOrder: (d: DayOrder) => void;
  onSetOverride: (date: string, d: DayOrder | null) => void;
  onSetAttendance: (dateIso: string, sessionId: string, status: AttendanceStatus | undefined) => void;
  onOpenSubject: (subjectId: string) => void;
  onJumpToCalendar: () => void;
  onOpenSettings: () => void;
}

export function TimetableView({
  state,
  todayIso,
  selectedDayOrder,
  onSelectDayOrder,
  onSetOverride,
  onSetAttendance,
  onOpenSubject,
  onJumpToCalendar,
  onOpenSettings,
}: TimetableViewProps) {
  const [viewMode, setViewMode] = useState<'day' | 'matrix'>('day');
  const [now] = useState(() => new Date());

  const batch = getElectiveBatch(state.settings.electiveBatch);
  const todayEntry = ACADEMIC_DAYS[todayIso];
  const todayDayOrder = getResolvedDayOrder(todayIso, state.settings);
  const nextWorking = useMemo(() => findNextWorkingDate(todayIso), [todayIso]);
  const isOverridden = Boolean(
    state.settings.manualDayOrderOverride && state.settings.manualDayOrderOverride.date === todayIso
  );

  const attendanceDateIso = todayDayOrder === selectedDayOrder ? todayIso : null;
  const sessionStatus =
    todayDayOrder === selectedDayOrder
      ? getCurrentSessionStatus(now)
      : { activeSessionId: null, nextSessionId: null };

  const todayEvents = getAllEventsForDate(todayIso, state.customEvents);
  const nextMilestone = KEY_MILESTONES.find((m) => diffDaysFromToday(m.date, todayIso) >= 0);
  const slots = TIMETABLE[selectedDayOrder];

  const dayCountSummary = useMemo(() => {
    const labs = slots.filter((s) => s.kind === 'Lab').length;
    const online = slots.filter((s) => s.kind === 'Online').length;
    const theory = slots.length - labs - online;
    return { total: slots.length, theory, labs, online };
  }, [slots]);

  const formattedToday = new Date(`${todayIso}T12:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="animate-view space-y-5">
      {/* Quiet Status Header — open typography, no nested cards, no uppercase eyebrow */}
      <section className="glass-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>{formattedToday}</span>
              {isOverridden && <Badge tone="warn">Manual override</Badge>}
            </div>

            {todayDayOrder ? (
              <h2
                className="font-display mt-1 text-xl font-semibold sm:text-2xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Day Order {getDayOrderRoman(todayDayOrder)}
                {todayEntry?.workingDay ? (
                  <span
                    className="ml-2 text-sm font-normal tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Working day {todayEntry.workingDay} of 75
                  </span>
                ) : null}
              </h2>
            ) : (
              <div className="mt-1">
                <h2
                  className="font-display text-xl font-semibold sm:text-2xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {todayEntry?.holidayName || 'No regular classes today'}
                </h2>
                {nextWorking && (
                  <button
                    type="button"
                    onClick={() => onSelectDayOrder(nextWorking.dayOrder)}
                    className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ color: 'var(--accent)' }}
                  >
                    Next: {formatShortDate(nextWorking.date)} · Day Order {getDayOrderRoman(nextWorking.dayOrder)} (WD {nextWorking.workingDay})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {todayEvents.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {todayEvents.map((ev) => (
                  <Badge key={ev.id} tone={ev.type === 'exam' ? 'bad' : ev.type === 'deadline' ? 'warn' : 'info'}>
                    {ev.title}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5" style={{ borderColor: 'var(--divider)' }}>
            {nextMilestone && (
              <button
                type="button"
                onClick={onJumpToCalendar}
                className="cursor-pointer text-left transition-opacity hover:opacity-80"
              >
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {nextMilestone.label}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {diffDaysFromToday(nextMilestone.date, todayIso) === 0
                    ? 'Starts today'
                    : `In ${diffDaysFromToday(nextMilestone.date, todayIso)} days · ${formatShortDate(nextMilestone.date)}`}
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              className="glass-subtle min-h-[38px] cursor-pointer rounded-xl px-3 text-xs font-medium transition-colors"
              style={{ color: 'var(--text-secondary)' }}
              title="Change elective batch"
            >
              {batch.shortLabel}
            </button>
          </div>
        </div>
      </section>

      {/* Day Order Switcher + View Mode */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="glass-panel no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl p-1"
          role="tablist"
          aria-label="Day order selector"
        >
          {([1, 2, 3, 4, 5] as DayOrder[]).map((d) => {
            const active = viewMode === 'day' && selectedDayOrder === d;
            const isTodayDO = todayDayOrder === d;
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setViewMode('day');
                  onSelectDayOrder(d);
                }}
                className="relative flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition-colors sm:flex-initial"
                style={{
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--on-accent)' : 'var(--text-secondary)',
                }}
              >
                <span>DO {d}</span>
                {isTodayDO && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: active ? 'var(--on-accent)' : 'var(--accent)' }}
                    title="Today's Day Order"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <div className="flex items-center gap-2">
            {viewMode === 'day' && todayDayOrder !== selectedDayOrder && (
              <button
                type="button"
                onClick={() => onSetOverride(todayIso, selectedDayOrder)}
                className="cursor-pointer px-2 py-1.5 text-xs font-medium underline decoration-dotted transition-opacity hover:opacity-80"
                style={{ color: 'var(--accent)' }}
              >
                Use as today's DO
              </button>
            )}
            {isOverridden && (
              <button
                type="button"
                onClick={() => onSetOverride(todayIso, null)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 px-2 text-xs font-medium"
                style={{ color: 'var(--status-warn)' }}
                aria-label="Reset manual Day Order override"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          <div className="glass-panel inline-flex items-center gap-0.5 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              aria-label="Single day order list view"
              className="inline-flex h-9 w-10 cursor-pointer items-center justify-center rounded-lg transition-colors"
              style={{
                background: viewMode === 'day' ? 'var(--accent-soft)' : 'transparent',
                color: viewMode === 'day' ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              aria-label="Full week day order matrix"
              className="inline-flex h-9 w-10 cursor-pointer items-center justify-center rounded-lg transition-colors"
              style={{
                background: viewMode === 'matrix' ? 'var(--accent-soft)' : 'transparent',
                color: viewMode === 'matrix' ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              <Grid2x2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'day' ? (
        /* Single flat frosted schedule sheet — crisp hairline dividers instead of nested cards */
        <section className="glass-panel overflow-hidden rounded-2xl">
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5"
            style={{ borderColor: 'var(--divider)' }}
          >
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Day Order {getDayOrderRoman(selectedDayOrder)}
              </span>
              <span>·</span>
              <span className="tabular-nums">{dayCountSummary.total} sessions</span>
              <span>·</span>
              <span>
                {dayCountSummary.theory} Theory, {dayCountSummary.labs} Lab
                {dayCountSummary.online > 0 ? `, ${dayCountSummary.online} Online` : ''}
              </span>
            </div>
            {state.settings.showAttendance && (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {attendanceDateIso ? 'Tap P / A / OD to log attendance' : 'Attendance logs on today’s active DO'}
              </span>
            )}
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--divider)' }}>
            {slots.map((slot, idx) => {
              const p = getResolvedPeriod(slot, batch);
              const isActive = sessionStatus.activeSessionId === slot.sessionId;
              const isNext = sessionStatus.nextSessionId === slot.sessionId;
              const prevSlot = idx > 0 ? slots[idx - 1] : null;
              const showMorningBreak =
                prevSlot &&
                ['S1', 'S2', 'S3'].includes(prevSlot.sessionId) &&
                ['S4', 'S5', 'S6', 'S7', 'S8'].includes(slot.sessionId);
              const showLunchBreak =
                prevSlot &&
                ['S4', 'S5', 'S6'].includes(prevSlot.sessionId) &&
                ['S7', 'S8'].includes(slot.sessionId);

              const attKey = attendanceDateIso ? getAttendanceKey(attendanceDateIso, slot.sessionId) : null;
              const attStatus = attKey ? state.attendance[attKey] : undefined;

              return (
                <div key={slot.sessionId} style={{ borderColor: 'var(--divider)' }}>
                  {showMorningBreak && (
                    <div
                      className="flex items-center justify-between border-b px-4 py-1.5 text-xs tabular-nums sm:px-5"
                      style={{
                        borderColor: 'var(--divider)',
                        background: 'var(--glass-surface-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span>{TIMETABLE_BREAKS.morningBreak.label}</span>
                      <span>{TIMETABLE_BREAKS.morningBreak.displayTime}</span>
                    </div>
                  )}
                  {showLunchBreak && (
                    <div
                      className="flex items-center justify-between border-b px-4 py-1.5 text-xs tabular-nums sm:px-5"
                      style={{
                        borderColor: 'var(--divider)',
                        background: 'var(--glass-surface-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span>{TIMETABLE_BREAKS.lunchBreak.label}</span>
                      <span>{TIMETABLE_BREAKS.lunchBreak.displayTime}</span>
                    </div>
                  )}

                  <div
                    className="flex items-stretch gap-3.5 px-4 py-3.5 transition-colors hover:bg-[var(--glass-surface-hover)] sm:gap-5 sm:px-5 sm:py-4"
                    style={
                      isActive
                        ? {
                            background: 'var(--accent-soft)',
                            boxShadow: 'inset 0 0 0 1px var(--accent-border)',
                          }
                        : undefined
                    }
                  >
                    {/* Time column */}
                    <div
                      className="flex w-[94px] shrink-0 flex-col justify-center sm:w-[116px]"
                    >
                      <span className="text-xs font-medium whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                        {p.session.label}
                      </span>
                      <span
                        className="mt-0.5 text-xs font-semibold tabular-nums whitespace-nowrap leading-snug sm:text-sm"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {p.session.displayTime}
                      </span>
                    </div>

                    {/* Subject details */}
                    <button
                      type="button"
                      onClick={() => p.subject && onOpenSubject(p.subject.id)}
                      className="flex min-w-0 flex-1 cursor-pointer flex-col justify-center text-left"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="font-display text-[15px] font-semibold leading-snug sm:text-base"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {p.subject?.shortTitle ?? p.subjectId}
                        </span>
                        <Badge tone={p.kind === 'Lab' ? 'lab' : p.kind === 'Online' ? 'info' : 'neutral'}>
                          {p.kind === 'Online' ? (
                            <>
                              <Radio className="h-3 w-3" />
                              Online
                            </>
                          ) : (
                            p.kind
                          )}
                        </Badge>
                        {p.note && <Badge tone="neutral">{p.note}</Badge>}
                        {isActive && <Badge tone="ok">Now</Badge>}
                        {!isActive && isNext && <Badge tone="warn">Next</Badge>}
                      </div>

                      <p className="mt-0.5 truncate text-xs sm:text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                        {p.subject?.title}
                      </p>

                      <div
                        className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <MapPin className="h-3.5 w-3.5" />
                          Room {p.room}
                        </span>
                        {p.faculty && (
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5" />
                            {p.faculty}
                          </span>
                        )}
                        {p.subject?.code && (
                          <span className="hidden font-mono text-xs sm:inline">{p.subject.code}</span>
                        )}
                      </div>
                    </button>

                    {/* Attendance toggle */}
                    {state.settings.showAttendance && attendanceDateIso && (
                      <div className="flex shrink-0 items-center">
                        <button
                          type="button"
                          onClick={() =>
                            onSetAttendance(attendanceDateIso, slot.sessionId, cycleAttendanceStatus(attStatus))
                          }
                          aria-label={`Mark attendance for ${p.subject?.shortTitle ?? p.subjectId}. Current: ${attStatus ?? 'unmarked'}`}
                          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border text-xs font-semibold transition-all active:scale-95"
                          style={{
                            background:
                              attStatus === 'P'
                                ? 'var(--status-ok-soft)'
                                : attStatus === 'A'
                                  ? 'var(--status-bad-soft)'
                                  : attStatus === 'OD'
                                    ? 'var(--status-info-soft)'
                                    : 'var(--input-bg)',
                            borderColor:
                              attStatus === 'P'
                                ? 'var(--status-ok-border)'
                                : attStatus === 'A'
                                  ? 'var(--status-bad-border)'
                                  : attStatus === 'OD'
                                    ? 'var(--status-info-border)'
                                    : 'var(--glass-border-strong)',
                            color:
                              attStatus === 'P'
                                ? 'var(--status-ok)'
                                : attStatus === 'A'
                                  ? 'var(--status-bad)'
                                  : attStatus === 'OD'
                                    ? 'var(--status-info)'
                                    : 'var(--text-muted)',
                          }}
                        >
                          {attStatus ?? '—'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* Full Week Matrix */
        <section className="glass-panel overflow-hidden rounded-2xl">
          <div
            className="flex items-center justify-between border-b px-4 py-3 sm:px-5"
            style={{ borderColor: 'var(--divider)' }}
          >
            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              <Clock className="h-3.5 w-3.5" />
              All Day Orders · {state.settings.section || 'I MCA Gen AI - D'} (Room {state.settings.room || '906'})
            </div>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Scroll sideways on phone
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b"
                  style={{ borderColor: 'var(--divider)', background: 'var(--glass-surface-subtle)' }}
                >
                  <th
                    className="sticky left-0 z-10 px-3 py-2.5 font-semibold"
                    style={{ background: 'var(--glass-surface-strong)', color: 'var(--text-primary)' }}
                  >
                    DO
                  </th>
                  {TIMETABLE_SESSIONS.map((s) => (
                    <th key={s.id} className="px-2.5 py-2.5 font-medium" style={{ color: 'var(--text-secondary)' }}>
                      <div>{s.label}</div>
                      <div className="text-xs font-normal tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {s.displayTime}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {([1, 2, 3, 4, 5] as DayOrder[]).map((d) => {
                  const isTodayRow = todayDayOrder === d;
                  return (
                    <tr
                      key={d}
                      className="border-b last:border-b-0"
                      style={{
                        borderColor: 'var(--divider)',
                        background: isTodayRow ? 'var(--accent-soft)' : 'transparent',
                      }}
                    >
                      <td
                        className="sticky left-0 z-10 whitespace-nowrap px-3 py-3 font-semibold"
                        style={{
                          background: isTodayRow ? 'var(--glass-surface-strong)' : 'var(--glass-surface)',
                          color: isTodayRow ? 'var(--accent)' : 'var(--text-primary)',
                        }}
                      >
                        DO {getDayOrderRoman(d)}
                      </td>
                      {TIMETABLE_SESSIONS.map((sess) => {
                        const slot = TIMETABLE[d].find((p) => p.sessionId === sess.id);
                        if (!slot) {
                          return (
                            <td key={sess.id} className="px-2.5 py-3" style={{ color: 'var(--text-muted)' }}>
                              —
                            </td>
                          );
                        }
                        const p = getResolvedPeriod(slot, batch);
                        return (
                          <td key={sess.id} className="px-2 py-2 align-top">
                            <button
                              type="button"
                              onClick={() => p.subject && onOpenSubject(p.subject.id)}
                              className="w-full cursor-pointer rounded-xl px-2.5 py-2 text-left transition-opacity hover:opacity-80"
                              style={{
                                background: p.kind === 'Lab' ? 'var(--lab-soft)' : 'var(--glass-surface-subtle)',
                              }}
                            >
                              <div className="font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
                                {p.subject?.shortTitle ?? p.subjectId}
                              </div>
                              <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                                {p.kind} · {p.room}
                                {p.faculty ? ` · ${p.faculty}` : ''}
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
