import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  GraduationCap,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';

interface GradeRule {
  letter: string;
  points: number;
  minMarks: number;
  rangeLabel: string;
}

/**
 * Verifiable UAJK Engineering Grading Scale anchored strictly to:
 *   50% = 2.00 GPA (Pass / C)
 *   80% = 4.00 GPA (Full Marks / A)
 */
const UAJK_GRADE_SCALE: GradeRule[] = [
  { letter: 'A', points: 4.0, minMarks: 80, rangeLabel: '80 – 100%' },
  { letter: 'A-', points: 3.67, minMarks: 75, rangeLabel: '75 – 79%' },
  { letter: 'B+', points: 3.33, minMarks: 70, rangeLabel: '70 – 74%' },
  { letter: 'B', points: 3.0, minMarks: 65, rangeLabel: '65 – 69%' },
  { letter: 'B-', points: 2.67, minMarks: 60, rangeLabel: '60 – 64%' },
  { letter: 'C+', points: 2.33, minMarks: 55, rangeLabel: '55 – 59%' },
  { letter: 'C', points: 2.0, minMarks: 50, rangeLabel: '50 – 54%' },
  { letter: 'F', points: 0.0, minMarks: 0, rangeLabel: 'Below 50%' },
];

interface CourseRow {
  id: string;
  name: string;
  credits: number;
  grade: string;
  marks: string;
}

interface SemesterLedgerRow {
  semester: number;
  gpa: string;
  credits: string;
}

const LEDGER_STORAGE_KEY = 'eblite_gpa_8sem_ledger_v1';

const DEFAULT_SEMESTER_LEDGER: SemesterLedgerRow[] = Array.from({ length: 8 }, (_, idx) => ({
  semester: idx + 1,
  gpa: '',
  credits: '',
}));

const EE_SAMPLE_COURSES: CourseRow[] = [
  { id: 'ee-1', name: 'Linear Circuit Analysis', credits: 3, grade: 'A', marks: '82' },
  { id: 'ee-2', name: 'Linear Circuit Analysis Lab', credits: 1, grade: 'A', marks: '88' },
  { id: 'ee-3', name: 'Digital Logic Design', credits: 3, grade: 'B+', marks: '72' },
  { id: 'ee-4', name: 'Digital Logic Design Lab', credits: 1, grade: 'A-', marks: '78' },
  { id: 'ee-5', name: 'Multivariable Calculus', credits: 3, grade: 'B', marks: '65' },
  { id: 'ee-6', name: 'Signals & Systems', credits: 3, grade: 'C', marks: '50' },
];

const BMET_SAMPLE_COURSES: CourseRow[] = [
  { id: 'bm-1', name: 'Biomedical Instrumentation', credits: 3, grade: 'A', marks: '80' },
  { id: 'bm-2', name: 'Biomedical Instrumentation Lab', credits: 1, grade: 'A', marks: '86' },
  { id: 'bm-3', name: 'Human Anatomy & Physiology', credits: 3, grade: 'A-', marks: '75' },
  { id: 'bm-4', name: 'Medical Imaging Systems', credits: 3, grade: 'B+', marks: '70' },
  { id: 'bm-5', name: 'Bio-Signal Processing', credits: 3, grade: 'B', marks: '65' },
];

function gradeToPoints(letter: string): number {
  return UAJK_GRADE_SCALE.find((g) => g.letter === letter)?.points ?? 0;
}

function marksToGradeLetter(marks: number): string {
  const clamped = Math.max(0, Math.min(100, marks));
  for (const rule of UAJK_GRADE_SCALE) {
    if (clamped >= rule.minMarks) return rule.letter;
  }
  return 'F';
}

/**
 * Converts percentage marks (0–100) to GPA (0.00–4.00) strictly honoring:
 *   < 50%  -> 0.00 (F)
 *   50%    -> 2.00 (C)
 *   80–100% -> 4.00 (A)
 * Linear mode smoothly interpolates 50%–80% as 2.00 + ((m - 50) / 30) * 2.00.
 * Bracket mode uses UAJK_GRADE_SCALE discrete bands where 50–54% = 2.00 and 80–100% = 4.00.
 */
function marksToGpaResult(
  marksStr: string,
  scaleMode: 'linear' | 'bracket'
): { points: number; letter: string } | null {
  if (marksStr.trim() === '') return null;
  const val = Number(marksStr);
  if (!Number.isFinite(val)) return null;
  const clamped = Math.max(0, Math.min(100, val));

  if (clamped < 50) {
    return { points: 0, letter: 'F' };
  }
  if (clamped >= 80) {
    return { points: 4.0, letter: 'A' };
  }

  const letter = marksToGradeLetter(clamped);
  if (scaleMode === 'bracket') {
    const matched = UAJK_GRADE_SCALE.find((g) => clamped >= g.minMarks);
    return { points: matched ? matched.points : 0, letter };
  }

  const linearPoints = 2.0 + ((clamped - 50) / 30) * 2.0;
  return {
    points: Math.round(linearPoints * 100) / 100,
    letter,
  };
}

function getStandingInfo(gpa: number): {
  label: string;
  badgeClass: string;
} {
  if (gpa >= 3.5) {
    return {
      label: "Dean's Honor Roll",
      badgeClass:
        'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
    };
  }
  if (gpa >= 3.0) {
    return {
      label: 'First Division · Distinction Track',
      badgeClass: 'bg-[#E5C67E]/15 border-[#E5C67E]/45 text-[#9A6B16] dark:text-[#E5C67E]',
    };
  }
  if (gpa >= 2.0) {
    return {
      label: 'Good Academic Standing',
      badgeClass: 'bg-blue-500/15 border-blue-500/35 text-blue-700 dark:text-blue-300',
    };
  }
  return {
    label: 'Academic Probation Warning (< 2.00)',
    badgeClass: 'bg-[#E11D48]/15 border-[#E11D48]/40 text-[#E11D48] dark:text-[#FB7185]',
  };
}

function loadSavedLedger(): SemesterLedgerRow[] {
  try {
    const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return DEFAULT_SEMESTER_LEDGER.map((s) => ({ ...s }));
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length !== 8) {
      return DEFAULT_SEMESTER_LEDGER.map((s) => ({ ...s }));
    }
    return parsed.map((item, idx) => {
      const obj = item as Partial<SemesterLedgerRow>;
      return {
        semester: idx + 1,
        gpa: typeof obj.gpa === 'string' ? obj.gpa : '',
        credits: typeof obj.credits === 'string' ? obj.credits : '',
      };
    });
  } catch {
    return DEFAULT_SEMESTER_LEDGER.map((s) => ({ ...s }));
  }
}

export const GpaCalculatorPanel: React.FC = () => {
  const [inputMode, setInputMode] = useState<'marks' | 'grade'>('marks');
  const [marksScaleMode, setMarksScaleMode] = useState<'linear' | 'bracket'>('linear');
  const [courses, setCourses] = useState<CourseRow[]>(() =>
    EE_SAMPLE_COURSES.slice(0, 4).map((c) => ({ ...c }))
  );
  const [ledger, setLedger] = useState<SemesterLedgerRow[]>(() => loadSavedLedger());
  const [targetSemester, setTargetSemester] = useState<number>(1);
  const [savedNotice, setSavedNotice] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(ledger));
    } catch {
      // Non-blocking storage fallback
    }
  }, [ledger]);

  const addCourse = () => {
    setCourses((prev) => [
      ...prev,
      {
        id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        credits: 3,
        grade: 'B+',
        marks: '70',
      },
    ]);
  };

  const removeCourse = (id: string) => {
    setCourses((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
  };

  const updateCourse = (id: string, patch: Partial<CourseRow>) => {
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const updateLedgerRow = (semester: number, patch: Partial<Pick<SemesterLedgerRow, 'gpa' | 'credits'>>) => {
    setLedger((prev) =>
      prev.map((row) => (row.semester === semester ? { ...row, ...patch } : row))
    );
  };

  const clearLedger = () => {
    setLedger(DEFAULT_SEMESTER_LEDGER.map((s) => ({ ...s })));
    setSavedNotice('Cleared all 8 semester rows.');
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  const loadPreset = (preset: 'ee' | 'bmet' | 'clear') => {
    if (preset === 'ee') {
      setCourses(EE_SAMPLE_COURSES.map((c) => ({ ...c, id: `${c.id}-${Date.now()}` })));
    } else if (preset === 'bmet') {
      setCourses(BMET_SAMPLE_COURSES.map((c) => ({ ...c, id: `${c.id}-${Date.now()}` })));
    } else {
      setCourses([
        { id: `course-${Date.now()}-1`, name: '', credits: 3, grade: 'A', marks: '' },
        { id: `course-${Date.now()}-2`, name: '', credits: 3, grade: 'B+', marks: '' },
        { id: `course-${Date.now()}-3`, name: '', credits: 1, grade: 'A', marks: '' },
      ]);
    }
  };

  const courseSummary = useMemo(() => {
    let semesterCredits = 0;
    let semesterQualityPoints = 0;

    const evaluatedRows = courses.map((course) => {
      const credits = Math.max(1, Math.min(4, Number(course.credits) || 1));
      let gp = 0;
      let resolvedLetter = course.grade;
      let valid = true;

      if (inputMode === 'grade') {
        gp = gradeToPoints(course.grade);
      } else {
        const matched = marksToGpaResult(course.marks, marksScaleMode);
        if (matched) {
          gp = matched.points;
          resolvedLetter = matched.letter;
        } else {
          valid = false;
          resolvedLetter = '—';
        }
      }

      const qp = valid ? credits * gp : 0;
      if (valid) {
        semesterCredits += credits;
        semesterQualityPoints += qp;
      }

      return {
        ...course,
        resolvedLetter,
        gp,
        qp,
        valid,
      };
    });

    const semesterGpa = semesterCredits > 0 ? semesterQualityPoints / semesterCredits : 0;

    return {
      evaluatedRows,
      semesterCredits,
      semesterQualityPoints,
      semesterGpa,
    };
  }, [courses, inputMode, marksScaleMode]);

  const ledgerSummary = useMemo(() => {
    let totalWeightedPoints = 0;
    let totalCredits = 0;
    let activeSemesters = 0;

    const rows = ledger.map((row) => {
      const g = row.gpa.trim() !== '' ? Number(row.gpa) : NaN;
      const c = row.credits.trim() !== '' ? Number(row.credits) : NaN;
      const valid = Number.isFinite(g) && g >= 0 && g <= 4 && Number.isFinite(c) && c > 0;
      const weightedPoints = valid ? g * c : 0;
      if (valid) {
        totalWeightedPoints += weightedPoints;
        totalCredits += c;
        activeSemesters += 1;
      }
      return {
        ...row,
        valid,
        weightedPoints,
      };
    });

    const cumulativeCgpa = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;

    return {
      rows,
      totalWeightedPoints,
      totalCredits,
      activeSemesters,
      cumulativeCgpa,
    };
  }, [ledger]);

  const applyCurrentToLedger = () => {
    if (courseSummary.semesterCredits <= 0) return;
    updateLedgerRow(targetSemester, {
      gpa: courseSummary.semesterGpa.toFixed(2),
      credits: String(courseSummary.semesterCredits),
    });
    setSavedNotice(
      `Saved ${courseSummary.semesterGpa.toFixed(2)} GPA (${courseSummary.semesterCredits} Cr) to Semester ${targetSemester}.`
    );
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  const displayCgpa =
    ledgerSummary.activeSemesters > 0 ? ledgerSummary.cumulativeCgpa : courseSummary.semesterGpa;
  const standing = getStandingInfo(displayCgpa);

  return (
    <div className="space-y-6">
      {/* Top Description + Mode & Preset Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#050B18] dark:text-white inline-flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#9A6B16] dark:text-[#E5C67E]" />
            UAJK GPA &amp; 8-Semester CGPA Calculator
          </h2>
          <p className="text-sm text-slate-700 dark:text-[#E2E8F0] mt-0.5">
            Calibrated so <span className="font-mono font-bold">50% = 2.00 GPA</span> and{' '}
            <span className="font-mono font-bold">80% = 4.00 GPA</span>, with a full Semester 1–8 cumulative ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0F1D3A]/80 border border-slate-200 dark:border-white/15">
            <button
              type="button"
              onClick={() => setInputMode('marks')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                inputMode === 'marks'
                  ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18]'
                  : 'text-slate-700 dark:text-[#E2E8F0]'
              }`}
            >
              Marks (%)
            </button>
            <button
              type="button"
              onClick={() => setInputMode('grade')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                inputMode === 'grade'
                  ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18]'
                  : 'text-slate-700 dark:text-[#E2E8F0]'
              }`}
            >
              Letter Grades
            </button>
          </div>

          {inputMode === 'marks' && (
            <select
              aria-label="Percentage mapping mode"
              value={marksScaleMode}
              onChange={(e) => setMarksScaleMode(e.target.value as 'linear' | 'bracket')}
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0F1D3A]/80 px-3 text-xs font-semibold text-[#050B18] dark:text-white"
            >
              <option value="linear">Exact Linear (50%=2.00 → 80%=4.00)</option>
              <option value="bracket">Bracket Bands (50–54%=2.00, 80%+=4.00)</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => loadPreset('ee')}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0F1D3A]/70 text-xs font-semibold text-[#050B18] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
          >
            EE Sample
          </button>
          <button
            type="button"
            onClick={() => loadPreset('bmet')}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0F1D3A]/70 text-xs font-semibold text-[#050B18] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
          >
            BMET Sample
          </button>
          <button
            type="button"
            onClick={() => loadPreset('clear')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Courses
          </button>
        </div>
      </div>

      {/* Live GPA & CGPA Result Summary Banner */}
      <div className="glass-executive rounded-3xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-center">
        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-[#E5C67E]/35 p-5">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
            Current Semester GPA
          </p>
          <p className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-[#050B18] dark:text-[#E5C67E] mt-1">
            {courseSummary.semesterGpa.toFixed(2)}
            <span className="text-sm font-normal text-slate-500 dark:text-[#CBD5E1] ml-1.5">
              / 4.00
            </span>
          </p>
          <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-2 tabular-nums">
            {courseSummary.semesterCredits} Cr Hrs · {courseSummary.semesterQualityPoints.toFixed(2)} Quality Pts
          </p>
        </div>

        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/15 p-5">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
            Cumulative CGPA ({ledgerSummary.activeSemesters}/8 Semesters)
          </p>
          <p className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-[#050B18] dark:text-white mt-1">
            {ledgerSummary.cumulativeCgpa.toFixed(2)}
            <span className="text-sm font-normal text-slate-500 dark:text-[#CBD5E1] ml-1.5">
              / 4.00
            </span>
          </p>
          <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-2 tabular-nums">
            {ledgerSummary.totalCredits} Ledger Cr Hrs · {ledgerSummary.totalWeightedPoints.toFixed(2)} Weighted Pts
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
            <GraduationCap className="w-4 h-4" />
            Academic Standing
          </div>
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold ${standing.badgeClass}`}
          >
            <Award className="w-4 h-4 shrink-0" />
            {standing.label}
          </div>
          <p className="text-xs font-mono text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
            Formula: Σ(GPAᵢ × Creditsᵢ) ÷ Σ(Creditsᵢ)
          </p>
        </div>
      </div>

      {/* Main Layout: Subjects Table + 8-Semester Ledger & Scale Reference */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Dynamic Subjects Editor */}
        <div className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#050B18] dark:text-white">
                Current Semester Subjects ({courses.length})
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#E2E8F0]">
                {inputMode === 'marks'
                  ? marksScaleMode === 'linear'
                    ? 'Exact linear mapping: 50% = 2.00, 65% = 3.00, 80% = 4.00, below 50% = 0.00.'
                    : 'Bracket mapping: 50–54% = 2.00 (C), 65–69% = 3.00 (B), 80–100% = 4.00 (A).'
                  : 'Select credit hours (1–4) and letter grade for each course or lab.'}
              </p>
            </div>
            <button
              type="button"
              onClick={addCourse}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-4 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>

          <div className="space-y-3">
            {courseSummary.evaluatedRows.map((row, idx) => (
              <div
                key={row.id}
                className="rounded-2xl bg-slate-50/90 dark:bg-[#050B18]/75 border border-slate-200 dark:border-white/12 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-5">
                  <label className="block text-[13px] font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                    Subject {idx + 1}
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={row.name}
                    onChange={(e) => updateCourse(row.id, { name: e.target.value })}
                    placeholder="e.g., Power Electronics / Bio-Signals"
                    className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
                  />
                </div>

                <div className="grid grid-cols-2 sm:contents gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[13px] font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                      Cr. Hrs
                    </label>
                    <select
                      aria-label={`Credit hours for subject ${idx + 1}`}
                      value={row.credits}
                      onChange={(e) => updateCourse(row.id, { credits: Number(e.target.value) })}
                      className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/15 px-2.5 font-mono text-sm text-[#050B18] dark:text-white"
                    >
                      {[1, 2, 3, 4].map((cr) => (
                        <option key={cr} value={cr}>
                          {cr} Cr
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[13px] font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                      {inputMode === 'grade' ? 'Grade' : 'Marks (0–100)'}
                    </label>
                    {inputMode === 'grade' ? (
                      <select
                        aria-label={`Grade for subject ${idx + 1}`}
                        value={row.grade}
                        onChange={(e) => updateCourse(row.id, { grade: e.target.value })}
                        className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/15 px-2.5 font-mono text-sm text-[#050B18] dark:text-white"
                      >
                        {UAJK_GRADE_SCALE.map((g) => (
                          <option key={g.letter} value={g.letter}>
                            {g.letter} ({g.points.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          value={row.marks}
                          onChange={(e) => updateCourse(row.id, { marks: e.target.value })}
                          placeholder="0–100"
                          className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/15 px-2.5 font-mono text-sm text-[#050B18] dark:text-white"
                        />
                        <span className="font-mono text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E] min-w-[26px] text-center">
                          {row.resolvedLetter}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] font-mono text-slate-600 dark:text-[#CBD5E1]">
                      GP {row.valid ? row.gp.toFixed(2) : '—'}
                    </p>
                    <p className="font-mono text-sm font-bold tabular-nums text-[#050B18] dark:text-[#E5C67E]">
                      {row.qp.toFixed(2)} pts
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={courses.length <= 1}
                    aria-label={`Remove subject ${idx + 1}`}
                    onClick={() => removeCourse(row.id)}
                    className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-white/15 text-slate-600 dark:text-[#E2E8F0] hover:text-[#E11D48] hover:border-[#E11D48]/40 disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Push Current Semester GPA directly into the 8-Semester Ledger */}
          <div className="rounded-2xl bg-[#E5C67E]/10 border border-[#E5C67E]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#050B18] dark:text-[#E2E8F0]">
              <p className="font-bold">Save Current Semester to Ledger</p>
              <p className="opacity-85">
                Copy <span className="font-mono font-bold">{courseSummary.semesterGpa.toFixed(2)}</span> GPA &amp;{' '}
                <span className="font-mono font-bold">{courseSummary.semesterCredits}</span> Cr Hrs into a semester slot.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Target semester slot"
                value={targetSemester}
                onChange={(e) => setTargetSemester(Number(e.target.value))}
                className="min-h-[40px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/20 px-3 font-mono text-xs font-bold text-[#050B18] dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    Sem {n}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={applyCurrentToLedger}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-3.5 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Save to Sem {targetSemester}
              </button>
            </div>
          </div>

          {savedNotice && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {savedNotice}
            </p>
          )}
        </div>

        {/* Right: 1-by-1 Semester 1–8 Ledger + Verifiable Grade Scale */}
        <div className="xl:col-span-5 space-y-5">
          <div className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#050B18] dark:text-white inline-flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E]" />
                  Semester 1–8 CGPA Ledger
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#E2E8F0] mt-0.5">
                  Auto-saved on your device. Leave upcoming semesters blank.
                </p>
              </div>
              <button
                type="button"
                onClick={clearLedger}
                className="min-h-[36px] px-3 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
              >
                Clear Ledger
              </button>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 px-2 text-[11px] font-mono font-semibold text-slate-600 dark:text-[#CBD5E1] uppercase">
                <span className="col-span-4">Semester</span>
                <span className="col-span-4">GPA (0–4)</span>
                <span className="col-span-4">Cr. Hrs</span>
              </div>
              {ledgerSummary.rows.map((row) => (
                <div
                  key={row.semester}
                  className={`grid grid-cols-12 gap-2 items-center rounded-xl border px-2.5 py-2 transition-colors ${
                    row.valid
                      ? 'bg-[#E5C67E]/8 border-[#E5C67E]/35'
                      : 'bg-slate-50/80 dark:bg-[#050B18]/70 border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="col-span-4">
                    <p className="text-xs font-bold text-[#050B18] dark:text-white">
                      Semester {row.semester}
                    </p>
                    {row.valid && (
                      <p className="text-[11px] font-mono text-[#9A6B16] dark:text-[#E5C67E] tabular-nums">
                        {row.weightedPoints.toFixed(1)} pts
                      </p>
                    )}
                  </div>
                  <div className="col-span-4">
                    <input
                      type="number"
                      min={0}
                      max={4}
                      step="0.01"
                      aria-label={`Semester ${row.semester} GPA`}
                      value={row.gpa}
                      onChange={(e) => updateLedgerRow(row.semester, { gpa: e.target.value })}
                      placeholder="e.g. 3.40"
                      className="w-full min-h-[38px] rounded-lg bg-white dark:bg-[#0F1D3A]/85 border border-slate-300 dark:border-white/15 px-2.5 font-mono text-xs text-[#050B18] dark:text-white placeholder:text-slate-400"
                    />
                  </div>
                  <div className="col-span-4">
                    <input
                      type="number"
                      min={1}
                      max={30}
                      step="1"
                      aria-label={`Semester ${row.semester} Credit Hours`}
                      value={row.credits}
                      onChange={(e) => updateLedgerRow(row.semester, { credits: e.target.value })}
                      placeholder="e.g. 16"
                      className="w-full min-h-[38px] rounded-lg bg-white dark:bg-[#0F1D3A]/85 border border-slate-300 dark:border-white/15 px-2.5 font-mono text-xs text-[#050B18] dark:text-white placeholder:text-slate-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#050B18] dark:text-white inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E]" />
              Verified UAJK Scale (50% = 2.00 · 80% = 4.00)
            </h3>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {UAJK_GRADE_SCALE.map((rule) => (
                <div
                  key={rule.letter}
                  className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-[#050B18]/75 border border-slate-200 dark:border-white/10 px-2.5 py-1.5"
                >
                  <span className="font-mono font-bold text-[#050B18] dark:text-white">
                    {rule.letter}
                  </span>
                  <span className="font-mono text-[#9A6B16] dark:text-[#E5C67E] font-semibold">
                    {rule.points.toFixed(2)}
                  </span>
                  <span className="font-mono text-[11px] text-slate-600 dark:text-[#CBD5E1]">
                    {rule.rangeLabel.replace(' – ', '-')}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] font-mono text-slate-600 dark:text-[#CBD5E1]">
              Quick check: 50% → 2.00 · 65% → 3.00 · 80% → 4.00 · &lt;50% → 0.00
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
