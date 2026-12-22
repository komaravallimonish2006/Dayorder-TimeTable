import type { CalendarEvent, DayOrder } from '../types';

export interface AcademicDayEntry {
  semester: 'Odd' | 'Even';
  workingDay?: number;
  dayOrder?: DayOrder;
  isHoliday?: boolean;
  holidayName?: string;
}

/**
 * Exact SRMIST FSH Academic Calendar 2026–2027 (Kattankulathur)
 * First Year PG (I MCA Gen AI-D) — Odd Sem (Jul–Nov 2026) & Even Sem (Nov 30, 2026 – May 2027)
 */

const EVEN_DAYS: Record<string, AcademicDayEntry> = {};

function addRange(
  start: string,
  end: string,
  builder: (iso: string, dow: number) => AcademicDayEntry | null
) {
  const cur = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);
  while (cur <= last) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const entry = builder(iso, cur.getDay());
    if (entry) EVEN_DAYS[iso] = entry;
    cur.setDate(cur.getDate() + 1);
  }
}

// Even Sem named holidays (from pages 16–28 of scanned PDF)
const EVEN_HOLIDAYS: Record<string, string> = {
  '2026-12-23': 'Winter Holiday',
  '2026-12-24': 'Winter Holiday',
  '2026-12-25': 'Christmas',
  '2026-12-26': 'Winter Holiday',
  '2026-12-28': 'Winter Holiday',
  '2026-12-29': 'Winter Holiday',
  '2026-12-30': 'Winter Holiday',
  '2026-12-31': 'Winter Holiday',
  '2027-01-01': 'New Year',
  '2027-01-14': 'Bogi',
  '2027-01-15': 'Pongal / Thiruvalluvar Day',
  '2027-01-16': 'Uzhavar Thirunal',
  '2027-01-23': 'Thai Pusam',
  '2027-01-26': 'Republic Day',
  '2027-03-10': 'Ramzan',
  '2027-03-22': 'Holi Festival',
  '2027-03-26': 'Good Friday',
  '2027-04-08': 'Telugu New Year',
  '2027-04-14': 'Ambedkar Jayanti / Tamil New Year',
  '2027-04-19': 'Mahaveer Jayanthi',
  '2027-05-01': 'May Day',
  '2027-05-17': 'Bakrid',
};

// Odd Sem named holidays (from pages 6–15)
const ODD_HOLIDAYS: Record<string, string> = {
  '2026-06-26': 'Moharam',
  '2026-08-15': 'Independence Day',
  '2026-08-26': 'Miladi Nabi',
  '2026-09-05': "Teachers' Day",
  '2026-09-14': 'Vinayagar Chathurthi',
  '2026-10-02': 'Gandhi Jayanthi',
  '2026-10-19': 'Saraswathi Pooja',
  '2026-10-20': 'Vijayadasami',
  '2026-11-08': 'Deepawali',
};

// Build Even Semester working days: 2026-11-30 (WD 1, DO 1) through 2027-04-01 (WD 75, DO 5)
// Verified against pages 16–25 of the official SRMIST calendar PDF!
let evenWd = 0;
addRange('2026-11-30', '2027-04-01', (iso, dow) => {
  if (EVEN_HOLIDAYS[iso]) {
    return { semester: 'Even', isHoliday: true, holidayName: EVEN_HOLIDAYS[iso] };
  }
  if (dow === 0 || dow === 6) {
    return { semester: 'Even', isHoliday: true, holidayName: 'Weekend Holiday' };
  }
  evenWd += 1;
  const dayOrder = (((evenWd - 1) % 5) + 1) as DayOrder;
  return { semester: 'Even', workingDay: evenWd, dayOrder };
});

// Post-last-working-day Even Sem period (exam/valuation/holidays: Apr 2 – May 31, 2027)
addRange('2027-04-02', '2027-05-31', (iso, dow) => {
  if (EVEN_HOLIDAYS[iso]) {
    return { semester: 'Even', isHoliday: true, holidayName: EVEN_HOLIDAYS[iso] };
  }
  if (dow === 0) {
    return { semester: 'Even', isHoliday: true, holidayName: 'Sunday Holiday' };
  }
  // Weekends in late April/May after practicals/exams
  if (dow === 6 && iso >= '2027-05-22') {
    return { semester: 'Even', isHoliday: true, holidayName: 'Weekend Holiday' };
  }
  if (iso === '2027-04-03') {
    return { semester: 'Even', isHoliday: true, holidayName: 'Weekend Holiday' };
  }
  return { semester: 'Even' };
});

// Fill Nov 1–29, 2026 holidays/weekends
addRange('2026-11-01', '2026-11-29', (iso, dow) => {
  if (ODD_HOLIDAYS[iso]) {
    return { semester: 'Odd', isHoliday: true, holidayName: ODD_HOLIDAYS[iso] };
  }
  if (dow === 0 || (dow === 6 && (iso === '2026-11-07' || iso === '2026-11-28'))) {
    return { semester: 'Odd', isHoliday: true, holidayName: 'Holiday' };
  }
  return { semester: 'Odd' };
});

// Odd Sem First Year PG Working Days (pages 7–13):
// Jul 8–11 (WD 1–4, DO 5,1,2,1 — note Sat Jul 11, Jul 18, Aug 1, Aug 22, Sep 12, Sep 19 are working for First Years in official PDF)
// Store explicit working day entries from scanned Odd Sem pages for key accuracy
const ODD_EXPLICIT_WDS: Record<string, { wd: number; do?: DayOrder }> = {
  '2026-07-08': { wd: 1, do: 5 },
  '2026-07-09': { wd: 2, do: 1 },
  '2026-07-10': { wd: 3, do: 2 },
  '2026-07-11': { wd: 4, do: 1 },
  '2026-07-13': { wd: 5, do: 3 },
  '2026-07-14': { wd: 6, do: 4 },
  '2026-07-15': { wd: 7, do: 5 },
  '2026-07-16': { wd: 8, do: 1 },
  '2026-07-17': { wd: 9, do: 2 },
  '2026-07-18': { wd: 10, do: 2 },
  '2026-07-20': { wd: 11, do: 3 },
  '2026-07-21': { wd: 12, do: 4 },
  '2026-07-22': { wd: 13, do: 5 },
  '2026-07-23': { wd: 14, do: 1 },
  '2026-07-24': { wd: 15, do: 2 },
  '2026-07-27': { wd: 16, do: 3 },
  '2026-07-28': { wd: 17, do: 4 },
  '2026-07-29': { wd: 18, do: 5 },
  '2026-07-30': { wd: 19, do: 1 },
  '2026-07-31': { wd: 20, do: 2 },
  '2026-08-01': { wd: 21, do: 3 },
  '2026-08-03': { wd: 22, do: 3 },
  '2026-08-04': { wd: 23, do: 4 },
  '2026-08-05': { wd: 24, do: 5 },
  '2026-08-06': { wd: 25, do: 1 },
  '2026-08-07': { wd: 26, do: 2 },
  '2026-08-10': { wd: 27, do: 3 },
  '2026-08-11': { wd: 28, do: 4 },
  '2026-08-12': { wd: 29, do: 5 },
  '2026-08-13': { wd: 30, do: 1 },
  '2026-08-14': { wd: 31, do: 2 },
  '2026-08-17': { wd: 32, do: 3 },
  '2026-08-18': { wd: 33, do: 4 },
  '2026-08-19': { wd: 34, do: 5 },
  '2026-08-20': { wd: 35, do: 1 },
  '2026-08-21': { wd: 36, do: 2 },
  '2026-08-22': { wd: 37, do: 4 },
  '2026-08-24': { wd: 38, do: 3 },
  '2026-08-25': { wd: 39, do: 4 },
  '2026-08-27': { wd: 40, do: 5 },
  '2026-08-28': { wd: 41, do: 1 },
  '2026-08-31': { wd: 42, do: 2 },
  '2026-09-01': { wd: 43, do: 3 },
  '2026-09-02': { wd: 44, do: 4 },
  '2026-09-03': { wd: 45, do: 5 },
  '2026-09-04': { wd: 46, do: 1 },
  '2026-09-07': { wd: 47, do: 2 },
  '2026-09-08': { wd: 48, do: 3 },
  '2026-09-09': { wd: 49, do: 4 },
  '2026-09-10': { wd: 50, do: 5 },
  '2026-09-11': { wd: 51, do: 1 },
  '2026-09-12': { wd: 52, do: 5 },
  '2026-09-15': { wd: 53, do: 2 },
  '2026-09-16': { wd: 54, do: 3 },
  '2026-09-17': { wd: 55, do: 4 },
  '2026-09-18': { wd: 56, do: 5 },
  '2026-09-19': { wd: 57, do: 1 },
  '2026-09-21': { wd: 58, do: 1 },
  '2026-09-22': { wd: 59, do: 2 },
  '2026-09-23': { wd: 60, do: 3 },
  '2026-09-24': { wd: 61, do: 4 },
  '2026-09-25': { wd: 62, do: 5 },
  '2026-09-28': { wd: 63, do: 1 },
  '2026-09-29': { wd: 64, do: 2 },
  '2026-09-30': { wd: 65, do: 3 },
  '2026-10-01': { wd: 66, do: 4 },
  '2026-10-05': { wd: 67, do: 5 },
  '2026-10-06': { wd: 68, do: 1 },
  '2026-10-07': { wd: 69, do: 2 },
  '2026-10-08': { wd: 70, do: 3 },
  '2026-10-09': { wd: 71, do: 4 },
  '2026-10-12': { wd: 72, do: 5 },
  '2026-10-13': { wd: 73 },
  '2026-10-14': { wd: 74 },
  '2026-10-15': { wd: 75 },
};

addRange('2026-06-15', '2026-10-31', (iso, dow) => {
  if (ODD_EXPLICIT_WDS[iso]) {
    const info = ODD_EXPLICIT_WDS[iso];
    return {
      semester: 'Odd',
      workingDay: info.wd,
      dayOrder: info.do,
      isHoliday: dow === 6,
      holidayName: dow === 6 ? 'Saturday (Working for I Yr)' : undefined,
    };
  }
  if (ODD_HOLIDAYS[iso]) {
    return { semester: 'Odd', isHoliday: true, holidayName: ODD_HOLIDAYS[iso] };
  }
  if (dow === 0 || dow === 6) {
    return { semester: 'Odd', isHoliday: true, holidayName: 'Weekend Holiday' };
  }
  return { semester: 'Odd' };
});

export const ACADEMIC_DAYS: Record<string, AcademicDayEntry> = EVEN_DAYS;

export const OFFICIAL_EVENTS: CalendarEvent[] = [
  // Odd Sem 2026–27 (I Year PG)
  { id: 'ev-odd-enrol', date: '2026-06-29', title: 'Course Enrolment (I Yr PG)', type: 'milestone' },
  { id: 'ev-odd-start', date: '2026-07-08', title: 'Odd Semester Classes Begin', type: 'milestone' },
  { id: 'ev-odd-ct1-1', date: '2026-08-11', title: 'Cycle Test – I (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-ct1-2', date: '2026-08-12', title: 'Cycle Test – I (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-ct1-3', date: '2026-08-13', title: 'Cycle Test – I (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-ct1-4', date: '2026-08-14', title: 'Cycle Test – I (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-ct2-1', date: '2026-09-21', title: 'Cycle Test – II (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-ct2-2', date: '2026-09-22', title: 'Cycle Test – II (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-ct2-3', date: '2026-09-23', title: 'Cycle Test – II (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-ct2-4', date: '2026-09-24', title: 'Cycle Test – II (I Yr PG)', type: 'exam' },
  { id: 'ev-odd-mp-start', date: '2026-09-25', title: 'Model Practical Exams Begin (I Yr)', type: 'exam' },
  { id: 'ev-odd-mt-start', date: '2026-10-08', title: 'Model Theory Exams Begin (I Yr)', type: 'exam' },
  { id: 'ev-odd-lwd', date: '2026-10-16', title: 'Last Working Day / Univ Practicals Begin', type: 'milestone' },
  { id: 'ev-odd-detention', date: '2026-10-21', title: 'Detention List Submission', type: 'deadline' },
  { id: 'ev-odd-internal', date: '2026-10-26', title: 'Internal Marks Submission', type: 'deadline' },
  { id: 'ev-odd-univ-start', date: '2026-11-02', title: 'University Theory Exams Begin', type: 'exam' },

  // Even Sem 2026–27 (ACTIVE — Semester II)
  { id: 'ev-even-enrol', date: '2026-11-20', title: 'Course Enrolment (Even Sem)', type: 'milestone' },
  { id: 'ev-even-start', date: '2026-11-30', title: 'Even Semester Classes Begin (WD 1)', type: 'milestone' },

  { id: 'ev-even-ct1-1', date: '2027-01-19', title: 'Cycle Test – I (Day 1)', type: 'exam' },
  { id: 'ev-even-ct1-2', date: '2027-01-20', title: 'Cycle Test – I (Day 2)', type: 'exam' },
  { id: 'ev-even-ct1-3', date: '2027-01-21', title: 'Cycle Test – I (Day 3)', type: 'exam' },
  { id: 'ev-even-ct1-4', date: '2027-01-22', title: 'Cycle Test – I (Day 4)', type: 'exam' },
  { id: 'ev-even-qp', date: '2027-01-29', title: 'QP Setting Last Date (SRMIST Exams)', type: 'milestone' },

  { id: 'ev-even-ct2-1', date: '2027-03-02', title: 'Cycle Test – II (Day 1)', type: 'exam' },
  { id: 'ev-even-ct2-2', date: '2027-03-03', title: 'Cycle Test – II (Day 2)', type: 'exam' },
  { id: 'ev-even-ct2-3', date: '2027-03-04', title: 'Cycle Test – II (Day 3)', type: 'exam' },
  { id: 'ev-even-ct2-4', date: '2027-03-05', title: 'Cycle Test – II (Day 4)', type: 'exam' },

  { id: 'ev-even-mp-start', date: '2027-03-09', title: 'Model Practical Exams Begin', type: 'exam' },
  ...['2027-03-11', '2027-03-12', '2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18', '2027-03-19', '2027-03-23'].map(
    (d, i) => ({ id: `ev-even-mp-${i}`, date: d, title: 'Model Practical Examinations', type: 'exam' as const })
  ),
  { id: 'ev-even-mt-start', date: '2027-03-24', title: 'Model Theory Exam Begins', type: 'exam' },
  ...['2027-03-25', '2027-03-29', '2027-03-30', '2027-03-31', '2027-04-01'].map((d, i) => ({
    id: `ev-even-mt-${i}`,
    date: d,
    title: 'Model Theory Examination',
    type: 'exam' as const,
  })),

  { id: 'ev-even-lwd', date: '2027-04-02', title: 'Last Working Day (Even Sem)', type: 'milestone' },
  { id: 'ev-even-up-start', date: '2027-04-05', title: 'End Sem Practical Exams Begin', type: 'exam' },
  { id: 'ev-even-detention', date: '2027-04-05', title: 'Detention List Submission', type: 'deadline' },
  { id: 'ev-even-internal', date: '2027-04-09', title: 'Internal Mark Submission', type: 'deadline' },
  { id: 'ev-even-ut-start', date: '2027-04-20', title: 'End Sem Theory Exams Begin', type: 'exam' },
  { id: 'ev-even-ut-end', date: '2027-05-04', title: 'End Sem Theory Exams End', type: 'exam' },
  { id: 'ev-even-val', date: '2027-05-05', title: 'Central Valuation Begins', type: 'milestone' },
  { id: 'ev-next-sem', date: '2027-06-23', title: 'Commencement of Next Semester (Sem III)', type: 'milestone' },
];

export const KEY_MILESTONES = [
  { id: 'ms-ct1', label: 'Cycle Test I', date: '2027-01-19', endDate: '2027-01-22', tag: 'CT1' },
  { id: 'ms-ct2', label: 'Cycle Test II', date: '2027-03-02', endDate: '2027-03-05', tag: 'CT2' },
  { id: 'ms-mp', label: 'Model Practicals', date: '2027-03-09', endDate: '2027-03-23', tag: 'Model' },
  { id: 'ms-mt', label: 'Model Theory', date: '2027-03-24', endDate: '2027-04-01', tag: 'Model' },
  { id: 'ms-lwd', label: 'Last Working Day', date: '2027-04-02', tag: 'End' },
  { id: 'ms-up', label: 'Univ Practicals', date: '2027-04-05', endDate: '2027-04-17', tag: 'Final' },
  { id: 'ms-ut', label: 'Univ Theory Exams', date: '2027-04-20', endDate: '2027-05-04', tag: 'Final' },
];
