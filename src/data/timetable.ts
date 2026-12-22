import type { ElectiveBatch, ElectiveBatchId, TimetableMap, TimetableSession } from '../types';

export const CLASS_INFO = {
  department: 'Department of Computer Applications',
  institution: 'SRMIST, Kattankulathur',
  program: 'MCA — Generative AI',
  section: 'I MCA Gen AI - D',
  semester: 'Semester II (Even 2026–27)',
  defaultRoom: '906',
  regulations: 'Regulations 2025',
};

export const TIMETABLE_SESSIONS: TimetableSession[] = [
  { id: 'S1', label: 'Session I', start: '08:15', end: '09:05', displayTime: '8:15 – 9:05' },
  { id: 'S2', label: 'Session II', start: '09:05', end: '09:55', displayTime: '9:05 – 9:55' },
  { id: 'S3', label: 'Session III', start: '09:55', end: '10:45', displayTime: '9:55 – 10:45' },
  { id: 'S4', label: 'Session IV', start: '11:00', end: '11:45', displayTime: '11:00 – 11:45' },
  { id: 'S5', label: 'Session V', start: '11:45', end: '12:30', displayTime: '11:45 – 12:30' },
  { id: 'S6', label: 'Online Hr', start: '12:30', end: '13:25', displayTime: 'Online (60m)', isOnline: true },
  { id: 'S7', label: 'Session VII', start: '13:25', end: '14:15', displayTime: '1:25 – 2:15' },
  { id: 'S8', label: 'Session VIII', start: '14:15', end: '15:05', displayTime: '2:15 – 3:05' },
];

export const TIMETABLE_BREAKS = {
  morningBreak: { afterSessionId: 'S3', label: 'Short Break', displayTime: '10:45 – 11:00' },
  lunchBreak: { afterSessionId: 'S5', label: 'Lunch Break', displayTime: '12:30 – 1:25' },
};

export const ELECTIVE_BATCHES: ElectiveBatch[] = [
  {
    id: 'ARVR-AA',
    label: 'ARVR — AA (PGI25D04J)',
    shortLabel: 'ARVR · AA',
    subjectId: 'PGI25D04J',
    faculty: 'AA',
    labRoom: '708',
    theoryRoom: '901',
  },
  {
    id: 'LLM1-PC',
    label: 'LLM 1 — PC (PGI25D05J)',
    shortLabel: 'LLM 1 · PC',
    subjectId: 'PGI25D05J',
    faculty: 'PC',
    labRoom: '908',
    theoryRoom: '902',
  },
  {
    id: 'LLM2-RK',
    label: 'LLM 2 — RK (PGI25D05J)',
    shortLabel: 'LLM 2 · RK',
    subjectId: 'PGI25D05J',
    faculty: 'RK',
    labRoom: 'POLY 1',
    theoryRoom: '903',
  },
  {
    id: 'LLM3-LN',
    label: 'LLM 3 — LN (PGI25D05J)',
    shortLabel: 'LLM 3 · LN',
    subjectId: 'PGI25D05J',
    faculty: 'LN',
    labRoom: 'POLY 2',
    theoryRoom: '906',
  },
  {
    id: 'LLM4-AT',
    label: 'LLM 4 — AT (PGI25D05J)',
    shortLabel: 'LLM 4 · AT',
    subjectId: 'PGI25D05J',
    faculty: 'AT',
    labRoom: 'POLY 5',
    theoryRoom: '907',
  },
  {
    id: 'IOT1-RS',
    label: 'IoT 1 — RS (PGI25D06J)',
    shortLabel: 'IoT 1 · RS',
    subjectId: 'PGI25D06J',
    faculty: 'RS',
    labRoom: '402',
    theoryRoom: '806',
  },
  {
    id: 'IOT2-SB',
    label: 'IoT 2 — SB (PGI25D06J)',
    shortLabel: 'IoT 2 · SB',
    subjectId: 'PGI25D06J',
    faculty: 'SB',
    labRoom: '403',
    theoryRoom: '807',
  },
];

export function getElectiveBatch(id: ElectiveBatchId): ElectiveBatch {
  return ELECTIVE_BATCHES.find((b) => b.id === id) ?? ELECTIVE_BATCHES[1];
}

export const TIMETABLE: TimetableMap = {
  1: [
    { sessionId: 'S1', subjectId: 'OS', kind: 'Lab', room: '403', faculty: 'GY' },
    { sessionId: 'S2', subjectId: 'OS', kind: 'Lab', room: '403', faculty: 'GY' },
    { sessionId: 'S3', subjectId: 'PE', kind: 'Theory', room: '906', faculty: 'JK' },
    { sessionId: 'S4', subjectId: 'ELECTIVE', kind: 'Lab' },
    { sessionId: 'S5', subjectId: 'ELECTIVE', kind: 'Lab' },
    { sessionId: 'S7', subjectId: 'AIML', kind: 'Theory', room: '906', faculty: 'AG' },
  ],
  2: [
    { sessionId: 'S1', subjectId: 'AIML', kind: 'Lab', room: '908', faculty: 'AG' },
    { sessionId: 'S2', subjectId: 'AIML', kind: 'Lab', room: '908', faculty: 'AG' },
    { sessionId: 'S3', subjectId: 'MATHS', kind: 'Theory', room: '906' },
    { sessionId: 'S4', subjectId: 'PYTHON', kind: 'Lab', room: '402', faculty: 'AR' },
    { sessionId: 'S5', subjectId: 'PYTHON', kind: 'Lab', room: '403', faculty: 'AR', note: 'L2' },
    { sessionId: 'S7', subjectId: 'ELECTIVE', kind: 'Theory' },
  ],
  3: [
    { sessionId: 'S1', subjectId: 'OS', kind: 'Theory', room: '906', faculty: 'GY' },
    { sessionId: 'S2', subjectId: 'PYTHON', kind: 'Theory', room: '906', faculty: 'AR' },
    { sessionId: 'S3', subjectId: 'PE', kind: 'Lab', room: '403', faculty: 'JK' },
    { sessionId: 'S4', subjectId: 'ELECTIVE', kind: 'Theory' },
    { sessionId: 'S5', subjectId: 'MATHS', kind: 'Theory', room: '906' },
    { sessionId: 'S7', subjectId: 'PE', kind: 'Theory', room: '906', faculty: 'JK' },
  ],
  4: [
    { sessionId: 'S1', subjectId: 'AIML', kind: 'Theory', room: '906', faculty: 'AG' },
    { sessionId: 'S2', subjectId: 'OS', kind: 'Theory', room: '906', faculty: 'GY' },
    { sessionId: 'S3', subjectId: 'ELECTIVE', kind: 'Theory' },
    { sessionId: 'S4', subjectId: 'MATHS', kind: 'Theory', room: '906' },
    { sessionId: 'S7', subjectId: 'PE', kind: 'Lab', room: '402', faculty: 'JK' },
    { sessionId: 'S8', subjectId: 'PE', kind: 'Lab', room: '402', faculty: 'JK' },
  ],
  5: [
    { sessionId: 'S1', subjectId: 'PYTHON', kind: 'Theory', room: '906', faculty: 'AR' },
    { sessionId: 'S2', subjectId: 'CDC', kind: 'Theory', room: '906' },
    { sessionId: 'S3', subjectId: 'OS', kind: 'Theory', room: '906', faculty: 'GY' },
    { sessionId: 'S4', subjectId: 'MATHS', kind: 'Theory', room: '906' },
    { sessionId: 'S5', subjectId: 'AIML', kind: 'Theory', room: '906', faculty: 'AG' },
    { sessionId: 'S6', subjectId: 'CDC', kind: 'Online', room: 'Online', note: 'Online Hour (60 min)' },
    { sessionId: 'S7', subjectId: 'PYTHON', kind: 'Theory', room: '906', faculty: 'AR' },
  ],
};
