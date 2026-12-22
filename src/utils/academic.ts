import { ACADEMIC_DAYS, OFFICIAL_EVENTS } from '../data/calendar';
import { getActiveSubjects, SUBJECTS } from '../data/subjects';
import { getElectiveBatch, TIMETABLE, TIMETABLE_SESSIONS } from '../data/timetable';
import type {
  AppSettings,
  AppState,
  AssessmentSchemeItem,
  AttendanceStatus,
  CalendarEvent,
  DayOrder,
  ElectiveBatch,
  MarkEntry,
  PeriodSlot,
  Subject,
} from '../types';

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromIsoDate(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

export function formatShortDate(iso: string): string {
  const d = fromIsoDate(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatFullDate(iso: string): string {
  const d = fromIsoDate(iso);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function diffDaysFromToday(iso: string, todayIso: string): number {
  const a = fromIsoDate(todayIso).getTime();
  const b = fromIsoDate(iso).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function getResolvedDayOrder(iso: string, settings: AppSettings): DayOrder | null {
  if (settings.manualDayOrderOverride && settings.manualDayOrderOverride.date === iso) {
    return settings.manualDayOrderOverride.dayOrder;
  }
  return ACADEMIC_DAYS[iso]?.dayOrder ?? null;
}

export function findNextWorkingDate(fromIso: string): { date: string; dayOrder: DayOrder; workingDay?: number } | null {
  const cur = fromIsoDate(fromIso);
  for (let i = 0; i < 60; i++) {
    const iso = toIsoDate(cur);
    const entry = ACADEMIC_DAYS[iso];
    if (entry?.dayOrder && !entry.isHoliday) {
      return { date: iso, dayOrder: entry.dayOrder, workingDay: entry.workingDay };
    }
    cur.setDate(cur.getDate() + 1);
  }
  return null;
}

export function getResolvedPeriod(slot: PeriodSlot, batch: ElectiveBatch) {
  const isElective = slot.subjectId === 'ELECTIVE';
  const subjectId = isElective ? batch.subjectId : slot.subjectId;
  const subject = SUBJECTS.find((s) => s.id === subjectId);
  const room = isElective
    ? slot.kind === 'Lab'
      ? batch.labRoom
      : batch.theoryRoom
    : slot.room ?? subject?.defaultRoom ?? '906';
  const faculty = isElective ? batch.faculty : slot.faculty ?? subject?.faculty;
  const session = TIMETABLE_SESSIONS.find((s) => s.id === slot.sessionId)!;
  return {
    ...slot,
    resolvedSubjectId: subjectId,
    subject,
    room,
    faculty,
    session,
    isElective,
  };
}

export function getCurrentSessionStatus(now: Date): {
  activeSessionId: string | null;
  nextSessionId: string | null;
} {
  const mins = now.getHours() * 60 + now.getMinutes();
  let activeSessionId: string | null = null;
  let nextSessionId: string | null = null;

  for (const s of TIMETABLE_SESSIONS) {
    if (s.isOnline) continue;
    const [sh, sm] = s.start.split(':').map(Number);
    const [eh, em] = s.end.split(':').map(Number);
    const start = sh * 60 + sm;
    const end = eh * 60 + em;
    if (mins >= start && mins < end) {
      activeSessionId = s.id;
      break;
    }
    if (mins < start && !nextSessionId) {
      nextSessionId = s.id;
    }
  }
  return { activeSessionId, nextSessionId };
}

export function getAllEventsForDate(iso: string, customEvents: CalendarEvent[]): CalendarEvent[] {
  return [
    ...OFFICIAL_EVENTS.filter((e) => e.date === iso),
    ...customEvents.filter((e) => e.date === iso),
  ];
}

export function getSubjectAssessments(subject: Subject, customAssessments: Record<string, AssessmentSchemeItem[]>): AssessmentSchemeItem[] {
  return [...subject.assessments, ...(customAssessments[subject.id] ?? [])];
}

export interface SubjectMarksSummary {
  totalWeightConfigured: number;
  attemptedWeight: number;
  weightedEarned: number; // points earned toward 100
  claEarned: number;
  claWeight: number;
  claAttemptedWeight: number;
  currentPercent: number | null; // normalized over attempted weight
  remainingWeight: number;
  neededPercentOnRemaining: number | null; // to hit target overall %
}

export function computeSubjectMarks(
  subject: Subject,
  entries: Record<string, MarkEntry> | undefined,
  customAssessments: Record<string, AssessmentSchemeItem[]>,
  targetPercent: number
): SubjectMarksSummary {
  const scheme = getSubjectAssessments(subject, customAssessments);
  let totalWeightConfigured = 0;
  let attemptedWeight = 0;
  let weightedEarned = 0;
  let claEarned = 0;
  let claWeight = 0;
  let claAttemptedWeight = 0;

  for (const item of scheme) {
    const entry = entries?.[item.id];
    const max = entry?.max ?? item.defaultMax;
    const weight = entry?.weight ?? item.weight;
    totalWeightConfigured += weight;
    if (item.group === 'CLA') claWeight += weight;

    if (entry && entry.scored !== null && max > 0) {
      const ratio = Math.max(0, Math.min(1.5, entry.scored / max));
      const pts = ratio * weight;
      weightedEarned += pts;
      attemptedWeight += weight;
      if (item.group === 'CLA') {
        claEarned += pts;
        claAttemptedWeight += weight;
      }
    }
  }

  const remainingWeight = Math.max(0, totalWeightConfigured - attemptedWeight);
  const currentPercent = attemptedWeight > 0 ? (weightedEarned / attemptedWeight) * 100 : null;
  let neededPercentOnRemaining: number | null = null;
  if (remainingWeight > 0 && attemptedWeight > 0) {
    const targetPts = (targetPercent / 100) * totalWeightConfigured;
    neededPercentOnRemaining = ((targetPts - weightedEarned) / remainingWeight) * 100;
  }

  return {
    totalWeightConfigured,
    attemptedWeight,
    weightedEarned,
    claEarned,
    claWeight,
    claAttemptedWeight,
    currentPercent,
    remainingWeight,
    neededPercentOnRemaining,
  };
}

export interface SubjectAttendanceSummary {
  attended: number;
  total: number;
  absent: number;
  od: number;
  percent: number | null;
  canSkip: number;
  needToAttend: number;
}

export function computeAttendanceBySubject(state: AppState): Record<string, SubjectAttendanceSummary> {
  const batch = getElectiveBatch(state.settings.electiveBatch);
  const target = state.settings.attendanceTarget;
  const counts: Record<string, { attended: number; absent: number; od: number; total: number }> = {};

  const activeSubjects = getActiveSubjects(batch.subjectId);
  for (const s of activeSubjects) {
    const base = state.attendanceBaseline[s.id];
    counts[s.id] = {
      attended: base?.attended ?? 0,
      absent: Math.max(0, (base?.total ?? 0) - (base?.attended ?? 0)),
      od: 0,
      total: base?.total ?? 0,
    };
  }

  for (const [key, status] of Object.entries(state.attendance)) {
    const [dateIso, sessionId] = key.split('__');
    if (!dateIso || !sessionId) continue;
    const dayOrder = getResolvedDayOrder(dateIso, state.settings);
    if (!dayOrder) continue;
    const slot = TIMETABLE[dayOrder].find((p) => p.sessionId === sessionId);
    if (!slot) continue;
    const resolved = getResolvedPeriod(slot, batch);
    const sid = resolved.resolvedSubjectId;
    if (!counts[sid]) counts[sid] = { attended: 0, absent: 0, od: 0, total: 0 };
    counts[sid].total += 1;
    if (status === 'P') counts[sid].attended += 1;
    else if (status === 'OD') {
      counts[sid].attended += 1;
      counts[sid].od += 1;
    } else counts[sid].absent += 1;
  }

  const out: Record<string, SubjectAttendanceSummary> = {};
  for (const [sid, c] of Object.entries(counts)) {
    const pct = c.total > 0 ? (c.attended / c.total) * 100 : null;
    let canSkip = 0;
    let needToAttend = 0;
    if (c.total > 0 && target > 0 && target < 100) {
      if (c.attended * 100 >= target * c.total) {
        canSkip = Math.max(0, Math.floor((c.attended * 100 - target * c.total) / target));
      } else {
        needToAttend = Math.max(0, Math.ceil((target * c.total - c.attended * 100) / (100 - target)));
      }
    }
    out[sid] = {
      attended: c.attended,
      total: c.total,
      absent: c.absent,
      od: c.od,
      percent: pct,
      canSkip,
      needToAttend,
    };
  }
  return out;
}

export function getAttendanceKey(dateIso: string, sessionId: string): string {
  return `${dateIso}__${sessionId}`;
}

export function cycleAttendanceStatus(cur: AttendanceStatus | undefined): AttendanceStatus | undefined {
  if (!cur) return 'P';
  if (cur === 'P') return 'A';
  if (cur === 'A') return 'OD';
  return undefined;
}

export function computeSyllabusStats(subject: Subject, completed: Record<string, boolean>, scopeFilter?: 'CT1' | 'CT2' | 'Model') {
  let done = 0;
  let total = 0;
  for (const unit of subject.units) {
    if (scopeFilter && !unit.examScope.includes(scopeFilter)) continue;
    for (const topic of unit.topics) {
      total += 1;
      if (completed[topic.id]) done += 1;
    }
  }
  return { done, total, percent: total > 0 ? Math.round((done / total) * 100) : 0 };
}

export function getDayOrderRoman(dayOrder: DayOrder): string {
  return ['I', 'II', 'III', 'IV', 'V'][dayOrder - 1];
}
