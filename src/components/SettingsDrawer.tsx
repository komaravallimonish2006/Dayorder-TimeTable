import { useRef, useState } from 'react';
import { Copy, Check, Download, Moon, RotateCcw, Sun, Upload, User } from 'lucide-react';
import { CLASS_INFO, ELECTIVE_BATCHES } from '../data/timetable';
import type { AppSettings, AppState, ElectiveBatchId } from '../types';
import { Badge, SheetDrawer } from './ui/Primitives';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImport: (rawJson: string) => { ok: boolean; error?: string };
  onReset: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function SettingsDrawer({
  open,
  onClose,
  state,
  onUpdateSettings,
  onImport,
  onReset,
}: SettingsDrawerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedReg, setCopiedReg] = useState(false);

  const initials = getInitials(state.settings.studentName);
  const batch = ELECTIVE_BATCHES.find((b) => b.id === state.settings.electiveBatch);

  function handleCopyReg() {
    if (!state.settings.registerNo.trim()) return;
    navigator.clipboard?.writeText(state.settings.registerNo.trim()).then(() => {
      setCopiedReg(true);
      setTimeout(() => setCopiedReg(false), 1600);
    }).catch(() => {});
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dayorder-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup exported.');
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImport(String(reader.result ?? ''));
      setStatusMsg(res.ok ? 'Backup restored successfully.' : res.error ?? 'Import failed.');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <SheetDrawer
      open={open}
      onClose={() => {
        setStatusMsg(null);
        setConfirmReset(false);
        onClose();
      }}
      title="Profile & Settings"
      subtitle={`${state.settings.section || CLASS_INFO.section} · ${state.settings.semester || CLASS_INFO.semester}`}
    >
      <div className="space-y-5">
        {/* Compact Student ID Card Preview */}
        <div
          className="rounded-2xl border p-4"
          style={{
            background: 'var(--accent-soft)',
            borderColor: 'var(--accent-border)',
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold tracking-tight"
              style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {initials || <User className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display truncate text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                {state.settings.studentName.trim() || 'Add your name below'}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                {state.settings.registerNo.trim() ? (
                  <button
                    type="button"
                    onClick={handleCopyReg}
                    className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ color: 'var(--accent)' }}
                    title="Copy register number"
                  >
                    {state.settings.registerNo.trim()}
                    {copiedReg ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </button>
                ) : (
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Register No. not set
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="neutral">{state.settings.section || CLASS_INFO.section}</Badge>
                {state.settings.room && <Badge tone="neutral">Room {state.settings.room}</Badge>}
                {batch && <Badge tone="accent">{batch.shortLabel}</Badge>}
              </div>
            </div>
          </div>
          {(state.settings.email.trim() || state.settings.facultyAdvisor.trim()) && (
            <div
              className="mt-3 flex flex-col gap-0.5 border-t pt-2.5 text-[11px]"
              style={{ borderColor: 'var(--accent-border)', color: 'var(--text-secondary)' }}
            >
              {state.settings.email.trim() && <div className="truncate">{state.settings.email.trim()}</div>}
              {state.settings.facultyAdvisor.trim() && (
                <div>Faculty Advisor: {state.settings.facultyAdvisor.trim()}</div>
              )}
            </div>
          )}
        </div>

        {/* Editable Personal Details */}
        <div className="space-y-3">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Personal Details
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Full Name
              </label>
              <input
                type="text"
                value={state.settings.studentName}
                onChange={(e) => onUpdateSettings({ studentName: e.target.value })}
                placeholder="e.g., Arjun Kumar"
                className="glass-input min-h-[42px] w-full rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Register No.
              </label>
              <input
                type="text"
                value={state.settings.registerNo}
                onChange={(e) => onUpdateSettings({ registerNo: e.target.value.toUpperCase() })}
                placeholder="e.g., RA2632001010001"
                className="glass-input min-h-[42px] w-full rounded-xl px-3 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Section
              </label>
              <input
                type="text"
                value={state.settings.section}
                onChange={(e) => onUpdateSettings({ section: e.target.value })}
                placeholder="I MCA Gen AI - D"
                className="glass-input min-h-[42px] w-full rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Class Room
              </label>
              <input
                type="text"
                value={state.settings.room}
                onChange={(e) => onUpdateSettings({ room: e.target.value })}
                placeholder="906"
                className="glass-input min-h-[42px] w-full rounded-xl px-3 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Program
            </label>
            <input
              type="text"
              value={state.settings.program}
              onChange={(e) => onUpdateSettings({ program: e.target.value })}
              placeholder="MCA — Generative AI"
              className="glass-input min-h-[42px] w-full rounded-xl px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Semester
            </label>
            <input
              type="text"
              value={state.settings.semester}
              onChange={(e) => onUpdateSettings({ semester: e.target.value })}
              placeholder="Semester II (Even 2026–27)"
              className="glass-input min-h-[42px] w-full rounded-xl px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                College Email (optional)
              </label>
              <input
                type="email"
                value={state.settings.email}
                onChange={(e) => onUpdateSettings({ email: e.target.value })}
                placeholder="name@srmist.edu.in"
                className="glass-input min-h-[42px] w-full rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Faculty Advisor (optional)
              </label>
              <input
                type="text"
                value={state.settings.facultyAdvisor}
                onChange={(e) => onUpdateSettings({ facultyAdvisor: e.target.value })}
                placeholder="e.g., Dr. ..."
                className="glass-input min-h-[42px] w-full rounded-xl px-3 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Elective Batch Selector */}
        <div className="border-t pt-4" style={{ borderColor: 'var(--divider)' }}>
          <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Discipline Elective Batch
          </label>
          <p className="mb-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            Updates rooms, faculty, syllabus, and marks for your elective slot.
          </p>
          <select
            value={state.settings.electiveBatch}
            onChange={(e) => onUpdateSettings({ electiveBatch: e.target.value as ElectiveBatchId })}
            className="glass-input min-h-[44px] w-full rounded-xl px-3 text-sm font-medium"
          >
            {ELECTIVE_BATCHES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label} — Lab {b.labRoom} / Th {b.theoryRoom}
              </option>
            ))}
          </select>
        </div>

        {/* Theme */}
        <div>
          <label className="mb-2 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Appearance
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors"
              style={{
                background: state.settings.theme === 'light' ? 'var(--accent)' : 'var(--glass-surface-subtle)',
                borderColor: state.settings.theme === 'light' ? 'var(--accent)' : 'var(--glass-border)',
                color: state.settings.theme === 'light' ? 'var(--on-accent)' : 'var(--text-secondary)',
              }}
            >
              <Sun className="h-4 w-4" />
              Light Glass
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors"
              style={{
                background: state.settings.theme === 'dark' ? 'var(--accent)' : 'var(--glass-surface-subtle)',
                borderColor: state.settings.theme === 'dark' ? 'var(--accent)' : 'var(--glass-border)',
                color: state.settings.theme === 'dark' ? 'var(--on-accent)' : 'var(--text-secondary)',
              }}
            >
              <Moon className="h-4 w-4" />
              Dark Glass
            </button>
          </div>
        </div>

        {/* Attendance Toggle & Threshold */}
        <div className="glass-subtle space-y-3 rounded-2xl p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Attendance Tracker
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Show P / A / OD pills in Timetable & % in Subjects
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.showAttendance}
              onClick={() => onUpdateSettings({ showAttendance: !state.settings.showAttendance })}
              className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors"
              style={{ background: state.settings.showAttendance ? 'var(--accent)' : 'var(--glass-border-strong)' }}
            >
              <span
                className="inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform"
                style={{ transform: state.settings.showAttendance ? 'translateX(24px)' : 'translateX(4px)' }}
              />
            </button>
          </div>

          {state.settings.showAttendance && (
            <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--divider)' }}>
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Minimum target (%)
              </label>
              <input
                type="number"
                min={50}
                max={95}
                value={state.settings.attendanceTarget}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) onUpdateSettings({ attendanceTarget: Math.max(50, Math.min(95, v)) });
                }}
                className="glass-input min-h-[38px] w-16 rounded-lg px-2 text-center text-xs font-semibold tabular-nums"
              />
            </div>
          )}
        </div>

        {/* Backup Export / Import */}
        <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--divider)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Data Backup (JSON)
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Your profile, marks, syllabus progress, attendance & deadlines stay privately in your browser. Export a backup anytime.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleExport}
              className="glass-subtle flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              <Download className="h-4 w-4" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="glass-subtle flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              <Upload className="h-4 w-4" />
              Import JSON
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
          </div>
          {statusMsg && (
            <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
              {statusMsg}
            </p>
          )}
        </div>

        {/* Reset */}
        <div className="border-t pt-4" style={{ borderColor: 'var(--divider)' }}>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
              style={{ color: 'var(--status-bad)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset all entered marks & progress
            </button>
          ) : (
            <div className="glass-subtle flex items-center justify-between gap-2 rounded-xl p-3">
              <span className="text-xs" style={{ color: 'var(--status-bad)' }}>
                Clear all saved data?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[34px] cursor-pointer rounded-lg px-2.5 text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReset();
                    setConfirmReset(false);
                    setStatusMsg('Local data cleared.');
                  }}
                  className="min-h-[34px] cursor-pointer rounded-lg px-3 text-xs font-semibold text-white"
                  style={{ background: 'var(--status-bad)' }}
                >
                  Confirm
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </SheetDrawer>
  );
}
