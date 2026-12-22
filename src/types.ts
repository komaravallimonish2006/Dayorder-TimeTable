export type DayOrder = 1 | 2 | 3 | 4 | 5;

export type ElectiveBatchId =
  | 'ARVR-AA'
  | 'LLM1-PC'
  | 'LLM2-RK'
  | 'LLM3-LN'
  | 'LLM4-AT'
  | 'IOT1-RS'
  | 'IOT2-SB';

export type CourseCategory = 'Core' | 'Skill' | 'Elective' | 'Ability';

export type AssessmentId = string;

export interface AssessmentSchemeItem {
  id: AssessmentId;
  label: string;
  shortLabel: string;
  defaultMax: number;
  weight: number; // percentage out of 100
  group: 'CLA' | 'Final';
  isCustom?: boolean;
}

export interface SyllabusTopic {
  id: string;
  so: string;
  title: string;
  isPractice?: boolean;
}

export interface SyllabusUnit {
  unitNumber: number;
  title: string;
  hours: number;
  examScope: ('CT1' | 'CT2' | 'Model')[];
  topics: SyllabusTopic[];
}

export interface Subject {
  id: string; // e.g. 'OS', 'PYTHON', 'AIML', 'MATHS', 'PE', 'CDC', 'PGI25D04J', ...
  code: string;
  title: string;
  shortTitle: string;
  category: CourseCategory;
  ltpc: string;
  credits: number;
  faculty?: string;
  department: string;
  defaultRoom?: string;
  hasLab: boolean;
  assessments: AssessmentSchemeItem[];
  resources: string[];
  units: SyllabusUnit[];
  isElectiveOption?: boolean;
}

export interface ElectiveBatch {
  id: ElectiveBatchId;
  label: string;
  shortLabel: string;
  subjectId: string;
  faculty: string;
  labRoom: string;
  theoryRoom: string;
}

export interface TimetableSession {
  id: string;
  label: string; // 'Session I', 'Session II', etc.
  start: string; // '08:15'
  end: string;   // '09:05'
  displayTime: string;
  isOnline?: boolean;
}

export interface PeriodSlot {
  sessionId: string;
  subjectId: string | 'ELECTIVE'; // 'ELECTIVE' resolves via user's selected batch
  kind: 'Theory' | 'Lab' | 'Online';
  room?: string;
  faculty?: string;
  note?: string;
}

export type TimetableMap = Record<DayOrder, PeriodSlot[]>;

export type CalendarEventType = 'exam' | 'holiday' | 'deadline' | 'milestone' | 'event';

export interface CalendarDayInfo {
  date: string; // YYYY-MM-DD
  semester: 'Odd' | 'Even';
  workingDay?: number; // for First Year PG
  dayOrder?: DayOrder;
  isHoliday?: boolean;
  holidayName?: string;
  events: CalendarEvent[];
}

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  type: CalendarEventType;
  subjectId?: string;
  isCustom?: boolean;
  done?: boolean;
  notes?: string;
}

export interface MarkEntry {
  scored: number | null;
  max: number;
  weight?: number;
}

export type MarksStore = Record<string, Record<string, MarkEntry>>;
// marks[subjectId][assessmentId]

export type AttendanceStatus = 'P' | 'A' | 'OD';

export interface AttendanceRecord {
  // keyed by `${date}__${sessionId}`
  [key: string]: AttendanceStatus;
}

export interface AttendanceBaseline {
  // optional manual initial counts per subject
  [subjectId: string]: { attended: number; total: number };
}

export interface AppSettings {
  theme: 'light' | 'dark';
  electiveBatch: ElectiveBatchId;
  showAttendance: boolean;
  attendanceTarget: number; // default 75
  targetOverallPercent: number; // default 80
  manualDayOrderOverride: { date: string; dayOrder: DayOrder } | null;
  studentName: string;
  registerNo: string;
  program: string;
  section: string;
  semester: string;
  room: string;
  email: string;
  facultyAdvisor: string;
}

export interface AppState {
  settings: AppSettings;
  completedTopics: Record<string, boolean>; // topicId -> true
  marks: MarksStore;
  customAssessments: Record<string, AssessmentSchemeItem[]>; // per subject extra columns
  attendance: AttendanceRecord;
  attendanceBaseline: AttendanceBaseline;
  customEvents: CalendarEvent[];
}

export type TabId = 'timetable' | 'calendar' | 'subjects' | 'syllabus' | 'marks';
