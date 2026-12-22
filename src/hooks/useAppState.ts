import { useCallback, useEffect, useState } from 'react';
import type {
  AppSettings,
  AppState,
  AssessmentSchemeItem,
  AttendanceStatus,
  CalendarEvent,
  DayOrder,
} from '../types';

const STORAGE_KEY = 'srm-dayorder-state-v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  electiveBatch: 'LLM1-PC',
  showAttendance: true,
  attendanceTarget: 75,
  targetOverallPercent: 80,
  manualDayOrderOverride: null,
  studentName: '',
  registerNo: '',
  program: 'MCA — Generative AI',
  section: 'I MCA Gen AI - D',
  semester: 'Semester II (Even 2026–27)',
  room: '906',
  email: '',
  facultyAdvisor: '',
};

const DEFAULT_STATE: AppState = {
  settings: DEFAULT_SETTINGS,
  completedTopics: {},
  marks: {},
  customAssessments: {},
  attendance: {},
  attendanceBaseline: {},
  customEvents: [],
};

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      completedTopics: parsed.completedTopics ?? {},
      marks: parsed.marks ?? {},
      customAssessments: parsed.customAssessments ?? {},
      attendance: parsed.attendance ?? {},
      attendanceBaseline: parsed.attendanceBaseline ?? {},
      customEvents: parsed.customEvents ?? [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota or private mode
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', state.settings.theme === 'dark' ? '#0B0F17' : '#EEF2F6');
    }
  }, [state.settings.theme]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' },
    }));
  }, []);

  const setDayOrderOverride = useCallback((date: string, dayOrder: DayOrder | null) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        manualDayOrderOverride: dayOrder ? { date, dayOrder } : null,
      },
    }));
  }, []);

  const toggleTopic = useCallback((topicId: string) => {
    setState((prev) => {
      const next = { ...prev.completedTopics };
      if (next[topicId]) delete next[topicId];
      else next[topicId] = true;
      return { ...prev, completedTopics: next };
    });
  }, []);

  const setUnitCompletion = useCallback((topicIds: string[], done: boolean) => {
    setState((prev) => {
      const next = { ...prev.completedTopics };
      for (const id of topicIds) {
        if (done) next[id] = true;
        else delete next[id];
      }
      return { ...prev, completedTopics: next };
    });
  }, []);

  const setMark = useCallback(
    (subjectId: string, assessmentId: string, scored: number | null, max: number, weight?: number) => {
      setState((prev) => ({
        ...prev,
        marks: {
          ...prev.marks,
          [subjectId]: {
            ...(prev.marks[subjectId] ?? {}),
            [assessmentId]: { scored, max, ...(weight !== undefined ? { weight } : {}) },
          },
        },
      }));
    },
    []
  );

  const addCustomAssessment = useCallback((subjectId: string, item: AssessmentSchemeItem) => {
    setState((prev) => ({
      ...prev,
      customAssessments: {
        ...prev.customAssessments,
        [subjectId]: [...(prev.customAssessments[subjectId] ?? []), item],
      },
    }));
  }, []);

  const removeCustomAssessment = useCallback((subjectId: string, assessmentId: string) => {
    setState((prev) => {
      const nextMarks = { ...(prev.marks[subjectId] ?? {}) };
      delete nextMarks[assessmentId];
      return {
        ...prev,
        customAssessments: {
          ...prev.customAssessments,
          [subjectId]: (prev.customAssessments[subjectId] ?? []).filter((a) => a.id !== assessmentId),
        },
        marks: {
          ...prev.marks,
          [subjectId]: nextMarks,
        },
      };
    });
  }, []);

  const setAttendance = useCallback((dateIso: string, sessionId: string, status: AttendanceStatus | undefined) => {
    const key = `${dateIso}__${sessionId}`;
    setState((prev) => {
      const next = { ...prev.attendance };
      if (!status) delete next[key];
      else next[key] = status;
      return { ...prev, attendance: next };
    });
  }, []);

  const setAttendanceBaseline = useCallback((subjectId: string, attended: number, total: number) => {
    setState((prev) => ({
      ...prev,
      attendanceBaseline: {
        ...prev.attendanceBaseline,
        [subjectId]: { attended: Math.max(0, attended), total: Math.max(0, attended, total) },
      },
    }));
  }, []);

  const addCustomEvent = useCallback((event: Omit<CalendarEvent, 'id' | 'isCustom'>) => {
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setState((prev) => ({
      ...prev,
      customEvents: [...prev.customEvents, { ...event, id, isCustom: true }],
    }));
  }, []);

  const toggleEventDone = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      customEvents: prev.customEvents.map((e) => (e.id === eventId ? { ...e, done: !e.done } : e)),
    }));
  }, []);

  const deleteCustomEvent = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      customEvents: prev.customEvents.filter((e) => e.id !== eventId),
    }));
  }, []);

  const importState = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<AppState>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Invalid backup file format.' };
      }
      setState({
        ...DEFAULT_STATE,
        ...parsed,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        completedTopics: parsed.completedTopics ?? {},
        marks: parsed.marks ?? {},
        customAssessments: parsed.customAssessments ?? {},
        attendance: parsed.attendance ?? {},
        attendanceBaseline: parsed.attendanceBaseline ?? {},
        customEvents: parsed.customEvents ?? [],
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  }, []);

  const resetAllData = useCallback(() => {
    setState({ ...DEFAULT_STATE, settings: { ...DEFAULT_SETTINGS, theme: state.settings.theme } });
  }, [state.settings.theme]);

  return {
    state,
    updateSettings,
    toggleTheme,
    setDayOrderOverride,
    toggleTopic,
    setUnitCompletion,
    setMark,
    addCustomAssessment,
    removeCustomAssessment,
    setAttendance,
    setAttendanceBaseline,
    addCustomEvent,
    toggleEventDone,
    deleteCustomEvent,
    importState,
    resetAllData,
  };
}
