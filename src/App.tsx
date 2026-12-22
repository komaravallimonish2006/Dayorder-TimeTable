import { useMemo, useState } from 'react';
import {
  Award,
  BookMarked,
  CalendarDays,
  CheckSquare,
  Clock,
  Moon,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { CLASS_INFO } from './data/timetable';
import { useAppState } from './hooks/useAppState';
import type { DayOrder, TabId } from './types';
import { findNextWorkingDate, getResolvedDayOrder, toIsoDate } from './utils/academic';
import { TimetableView } from './components/TimetableView';
import { CalendarView } from './components/CalendarView';
import { SubjectsView } from './components/SubjectsView';
import { SyllabusView } from './components/SyllabusView';
import { MarksView } from './components/MarksView';
import { SubjectDrawer } from './components/SubjectDrawer';
import { SettingsDrawer } from './components/SettingsDrawer';

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'timetable', label: 'Timetable', shortLabel: 'Schedule', icon: Clock },
  { id: 'calendar', label: 'Academic Calendar', shortLabel: 'Calendar', icon: CalendarDays },
  { id: 'subjects', label: 'Subjects', shortLabel: 'Subjects', icon: BookMarked },
  { id: 'syllabus', label: 'Syllabus', shortLabel: 'Syllabus', icon: CheckSquare },
  { id: 'marks', label: 'Marks', shortLabel: 'Marks', icon: Award },
];

export default function App() {
  const {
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
  } = useAppState();

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const initialDO = useMemo<DayOrder>(() => {
    const resolved = getResolvedDayOrder(todayIso, state.settings);
    if (resolved) return resolved;
    return findNextWorkingDate(todayIso)?.dayOrder ?? 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayIso]);

  const [activeTab, setActiveTab] = useState<TabId>('timetable');
  const [selectedDayOrder, setSelectedDayOrder] = useState<DayOrder>(initialDO);
  const [drawerSubjectId, setDrawerSubjectId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syllabusTargetSubject, setSyllabusTargetSubject] = useState<string | undefined>(undefined);
  const [syllabusScope, setSyllabusScope] = useState<'All' | 'CT1' | 'CT2' | 'Model'>('All');

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab)!;
  const studentInitials = useMemo(() => {
    const parts = state.settings.studentName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'DO';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [state.settings.studentName]);
  const displaySection = state.settings.section.trim() || CLASS_INFO.section;
  const displaySemester = state.settings.semester.trim() || CLASS_INFO.semester;
  const displayRoom = state.settings.room.trim() || CLASS_INFO.defaultRoom;

  function openDayInTimetable(d: DayOrder) {
    setSelectedDayOrder(d);
    setActiveTab('timetable');
  }

  function openSyllabusForSubject(subjectId: string) {
    setSyllabusTargetSubject(subjectId);
    setSyllabusScope('All');
    setActiveTab('syllabus');
  }

  function openSyllabusScope(scope: 'CT1' | 'CT2' | 'Model') {
    setSyllabusScope(scope);
    setActiveTab('syllabus');
  }

  return (
    <div className="min-h-dvh w-full">
      {/* Desktop Glass Rail (distinct tonal surface from main content) */}
      <aside className="glass-rail fixed top-0 left-0 z-30 hidden h-dvh w-64 flex-col border-r px-4 py-6 lg:flex">
        <div className="px-2">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold tracking-tight"
              style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {studentInitials}
            </div>
            <div className="min-w-0">
              <div className="font-display truncate text-base font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
                {state.settings.studentName.trim() || 'DayOrder'}
              </div>
              <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                {state.settings.registerNo.trim() || displaySection}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="glass-subtle mt-4 w-full cursor-pointer rounded-xl px-3 py-2 text-left text-xs transition-opacity hover:opacity-85"
            style={{ color: 'var(--text-secondary)' }}
          >
            <div className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>
              {displaySection}
            </div>
            <div className="mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Room {displayRoom} · {displaySemester}
            </div>
          </button>
        </div>

        <nav className="mt-6 flex-1 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all"
                style={{
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-1.5 border-t pt-4" style={{ borderColor: 'var(--divider)' }}>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex min-h-[42px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-xs font-medium transition-colors hover:bg-[var(--glass-surface-subtle)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {state.settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {state.settings.theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex min-h-[42px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-xs font-medium transition-colors hover:bg-[var(--glass-surface-subtle)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Settings & Backup
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="lg:pl-64">
        {/* Sticky Frosted Header */}
        <header
          className="glass-strong pt-safe sticky top-0 z-20 border-x-0 border-t-0"
        >
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open student profile and settings"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-xs font-bold lg:hidden"
                style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {studentInitials}
              </button>
              <div className="min-w-0">
                <h1 className="font-display truncate text-base font-semibold leading-tight sm:text-lg" style={{ color: 'var(--text-primary)' }}>
                  {activeNav.label}
                </h1>
                <p className="truncate text-xs lg:hidden" style={{ color: 'var(--text-muted)' }}>
                  {state.settings.registerNo.trim()
                    ? `${state.settings.registerNo.trim()} · ${displaySection}`
                    : `${displaySection} · Room ${displayRoom}`}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {state.settings.studentName.trim() ? (
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="hidden cursor-pointer text-right transition-opacity hover:opacity-80 sm:block sm:mr-1"
                >
                  <div className="text-xs font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
                    {state.settings.studentName.trim()}
                  </div>
                  {state.settings.registerNo.trim() && (
                    <div className="font-mono text-xs leading-tight" style={{ color: 'var(--text-muted)' }}>
                      {state.settings.registerNo.trim()}
                    </div>
                  )}
                </button>
              ) : null}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle light or dark mode"
                className="glass-subtle inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-opacity hover:opacity-80 lg:hidden"
                style={{ color: 'var(--text-secondary)' }}
              >
                {state.settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings and backup"
                className="glass-subtle inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-opacity hover:opacity-80"
                style={{ color: 'var(--text-secondary)' }}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Active View */}
        <main className="main-mobile-pad mx-auto max-w-5xl px-3.5 pt-4 sm:px-6 sm:pt-5">
          {activeTab === 'timetable' && (
            <TimetableView
              state={state}
              todayIso={todayIso}
              selectedDayOrder={selectedDayOrder}
              onSelectDayOrder={setSelectedDayOrder}
              onSetOverride={setDayOrderOverride}
              onSetAttendance={setAttendance}
              onOpenSubject={setDrawerSubjectId}
              onJumpToCalendar={() => setActiveTab('calendar')}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              state={state}
              todayIso={todayIso}
              onAddEvent={addCustomEvent}
              onToggleEventDone={toggleEventDone}
              onDeleteEvent={deleteCustomEvent}
              onOpenDayInTimetable={openDayInTimetable}
              onOpenSubject={setDrawerSubjectId}
              onOpenSyllabusScope={openSyllabusScope}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsView
              state={state}
              onOpenSubject={setDrawerSubjectId}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {activeTab === 'syllabus' && (
            <SyllabusView
              state={state}
              initialScope={syllabusScope}
              initialSubjectId={syllabusTargetSubject}
              onToggleTopic={toggleTopic}
              onSetUnitCompletion={setUnitCompletion}
            />
          )}

          {activeTab === 'marks' && (
            <MarksView
              state={state}
              onSetMark={setMark}
              onAddCustomAssessment={addCustomAssessment}
              onRemoveCustomAssessment={removeCustomAssessment}
              onUpdateTarget={(v) => updateSettings({ targetOverallPercent: v })}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (<= 5 items, 44px+ targets, safe-area aware) */}
      <nav
        className="glass-strong pb-safe fixed right-0 bottom-0 left-0 z-30 border-x-0 border-b-0 lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 px-1.5 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex min-h-[50px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-colors"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                  background: active ? 'var(--accent-soft)' : 'transparent',
                }}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-[19px] w-[19px]" />
                <span className="text-[11px] font-semibold leading-tight">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Drawers */}
      <SubjectDrawer
        subjectId={drawerSubjectId}
        state={state}
        onClose={() => setDrawerSubjectId(null)}
        onOpenSyllabus={openSyllabusForSubject}
        onOpenMarks={() => setActiveTab('marks')}
        onSetBaseline={setAttendanceBaseline}
        onToggleEventDone={toggleEventDone}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        onUpdateSettings={updateSettings}
        onImport={importState}
        onReset={resetAllData}
      />
    </div>
  );
}
