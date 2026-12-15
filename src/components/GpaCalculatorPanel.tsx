import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  GraduationCap,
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

const UAJK_GRADE_SCALE: GradeRule[] = [
  { letter: 'A', points: 4.0, minMarks: 85, rangeLabel: '85 – 100%' },
  { letter: 'A-', points: 3.67, minMarks: 80, rangeLabel: '80 – 84%' },
  { letter: 'B+', points: 3.33, minMarks: 75, rangeLabel: '75 – 79%' },
  { letter: 'B', points: 3.0, minMarks: 71, rangeLabel: '71 – 74%' },
  { letter: 'B-', points: 2.67, minMarks: 68, rangeLabel: '68 – 70%' },
  { letter: 'C+', points: 2.33, minMarks: 64, rangeLabel: '64 – 67%' },
  { letter: 'C', points: 2.0, minMarks: 61, rangeLabel: '61 – 63%' },
  { letter: 'C-', points: 1.67, minMarks: 58, rangeLabel: '58 – 60%' },
  { letter: 'D+', points: 1.33, minMarks: 54, rangeLabel: '54 – 57%' },
  { letter: 'D', points: 1.0, minMarks: 50, rangeLabel: '50 – 53%' },
  { letter: 'F', points: 0.0, minMarks: 0, rangeLabel: 'Below 50%' },
];

interface CourseRow {
  id: string;
  name: string;
  credits: number;
  grade: string;
  marks: string;
}

const EE_SAMPLE_COURSES: CourseRow[] = [
  { id: 'ee-1', name: 'Linear Circuit Analysis', credits: 3, grade: 'A', marks: '88' },
  { id: 'ee-2', name: 'Linear Circuit Analysis Lab', credits: 1, grade: 'A', marks: '91' },
  { id: 'ee-3', name: 'Digital Logic Design', credits: 3, grade: 'B+', marks: '78' },
  { id: 'ee-4', name: 'Digital Logic Design Lab', credits: 1, grade: 'A-', marks: '83' },
  { id: 'ee-5', name: 'Multivariable Calculus', credits: 3, grade: 'B', marks: '73' },
  { id: 'ee-6', name: 'Signals & Systems', credits: 3, grade: 'A-', marks: '82' },
];

const BMET_SAMPLE_COURSES: CourseRow[] = [
  { id: 'bm-1', name: 'Biomedical Instrumentation', credits: 3, grade: 'A', marks: '87' },
  { id: 'bm-2', name: 'Biomedical Instrumentation Lab', credits: 1, grade: 'A', marks: '92' },
  { id: 'bm-3', name: 'Human Anatomy & Physiology', credits: 3, grade: 'A-', marks: '82' },
  { id: 'bm-4', name: 'Medical Imaging Systems', credits: 3, grade: 'B+', marks: '77' },
  { id: 'bm-5', name: 'Bio-Signal Processing', credits: 3, grade: 'B', marks: '72' },
];

function gradeToPoints(letter: string): number {
  return UAJK_GRADE_SCALE.find((g) => g.letter === letter)?.points ?? 0;
}

function marksToGradeRule(marksStr: string): GradeRule | null {
  if (marksStr.trim() === '') return null;
  const val = Number(marksStr);
  if (!Number.isFinite(val)) return null;
  const clamped = Math.max(0, Math.min(100, val));
  for (const rule of UAJK_GRADE_SCALE) {
    if (clamped >= rule.minMarks) return rule;
  }
  return UAJK_GRADE_SCALE[UAJK_GRADE_SCALE.length - 1];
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

export const GpaCalculatorPanel: React.FC = () => {
  const [inputMode, setInputMode] = useState<'grade' | 'marks'>('grade');
  const [courses, setCourses] = useState<CourseRow[]>(() =>
    EE_SAMPLE_COURSES.slice(0, 4).map((c) => ({ ...c }))
  );
  const [prevCgpa, setPrevCgpa] = useState('');
  const [prevCredits, setPrevCredits] = useState('');

  const addCourse = () => {
    setCourses((prev) => [
      ...prev,
      {
        id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        credits: 3,
        grade: 'B+',
        marks: '76',
      },
    ]);
  };

  const removeCourse = (id: string) => {
    setCourses((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
  };

  const updateCourse = (id: string, patch: Partial<CourseRow>) => {
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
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
      setPrevCgpa('');
      setPrevCredits('');
    }
  };

  const summary = useMemo(() => {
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
        const matched = marksToGradeRule(course.marks);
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

    const parsedPrevCgpa = prevCgpa.trim() !== '' ? Number(prevCgpa) : NaN;
    const parsedPrevCredits = prevCredits.trim() !== '' ? Number(prevCredits) : NaN;
    const hasPrevious =
      Number.isFinite(parsedPrevCgpa) &&
      parsedPrevCgpa >= 0 &&
      parsedPrevCgpa <= 4 &&
      Number.isFinite(parsedPrevCredits) &&
      parsedPrevCredits > 0;

    const totalCredits = hasPrevious ? parsedPrevCredits + semesterCredits : semesterCredits;
    const totalQualityPoints = hasPrevious
      ? parsedPrevCgpa * parsedPrevCredits + semesterQualityPoints
      : semesterQualityPoints;
    const cumulativeCgpa = totalCredits > 0 ? totalQualityPoints / totalCredits : 0;

    return {
      evaluatedRows,
      semesterCredits,
      semesterQualityPoints,
      semesterGpa,
      hasPrevious,
      totalCredits,
      totalQualityPoints,
      cumulativeCgpa,
    };
  }, [courses, inputMode, prevCgpa, prevCredits]);

  const standing = getStandingInfo(
    summary.hasPrevious ? summary.cumulativeCgpa : summary.semesterGpa
  );

  return (
    <div className="space-y-6">
      {/* Top Description + Mode & Preset Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#050B18] dark:text-white inline-flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#9A6B16] dark:text-[#E5C67E]" />
            UAJK GPA &amp; CGPA Calculator (EE &amp; BMET)
          </h2>
          <p className="text-sm text-slate-700 dark:text-[#E2E8F0] mt-0.5">
            Compute your live Semester GPA and Cumulative CGPA on the standard 4.00 engineering scale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0F1D3A]/80 border border-slate-200 dark:border-white/15">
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
          </div>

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
            Reset
          </button>
        </div>
      </div>

      {/* Live GPA & CGPA Result Summary Banner */}
      <div className="glass-executive rounded-3xl p-6 grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-[#E5C67E]/35 p-5">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
            Current Semester GPA
          </p>
          <p className="font-mono text-4xl font-bold tabular-nums text-[#050B18] dark:text-[#E5C67E] mt-1">
            {summary.semesterGpa.toFixed(2)}
            <span className="text-sm font-normal text-slate-500 dark:text-[#CBD5E1] ml-1.5">
              / 4.00
            </span>
          </p>
          <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-2 tabular-nums">
            {summary.semesterCredits} Cr Hrs · {summary.semesterQualityPoints.toFixed(2)} Quality Pts
          </p>
        </div>

        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/15 p-5">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
            {summary.hasPrevious ? 'Updated Cumulative CGPA' : 'Projected Cumulative CGPA'}
          </p>
          <p className="font-mono text-4xl font-bold tabular-nums text-[#050B18] dark:text-white mt-1">
            {summary.cumulativeCgpa.toFixed(2)}
            <span className="text-sm font-normal text-slate-500 dark:text-[#CBD5E1] ml-1.5">
              / 4.00
            </span>
          </p>
          <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-2 tabular-nums">
            {summary.totalCredits} Total Cr Hrs ·{' '}
            {summary.hasPrevious ? 'Includes prior semesters' : 'Add prior CGPA below'}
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
          <p className="text-xs text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
            Calculations update instantaneously as you change credit hours, grades, marks, or prior CGPA.
          </p>
        </div>
      </div>

      {/* Main Layout: Subjects Table + Previous CGPA & Scale Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Dynamic Subjects Editor */}
        <div className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#050B18] dark:text-white">
                Current Semester Subjects ({courses.length})
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#E2E8F0]">
                Select Credit Hours (1–4) and {inputMode === 'grade' ? 'Grade' : 'Percentage Marks (0–100)'} for each course or lab.
              </p>
            </div>
            <button
              type="button"
              onClick={addCourse}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-4 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>

          <div className="space-y-3">
            {summary.evaluatedRows.map((row, idx) => (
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

                <div className="sm:col-span-2">
                  <label className="block text-[13px] font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                    Cr. Hrs
                  </label>
                  <select
                    aria-label={`Credit hours for subject ${idx + 1}`}
                    value={row.credits}
                    onChange={(e) => updateCourse(row.id, { credits: Number(e.target.value) })}
                    className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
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
                      className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
                    >
                      {UAJK_GRADE_SCALE.map((g) => (
                        <option key={g.letter} value={g.letter}>
                          {g.letter} ({g.points.toFixed(2)})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="1"
                        value={row.marks}
                        onChange={(e) => updateCourse(row.id, { marks: e.target.value })}
                        placeholder="0–100"
                        className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
                      />
                      <span className="font-mono text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E] min-w-[30px] text-center">
                        {row.resolvedLetter}
                      </span>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                  <div className="text-left sm:text-right">
                    <p className="text-[13px] text-slate-600 dark:text-[#CBD5E1]">Pts</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-[#050B18] dark:text-[#E5C67E]">
                      {row.qp.toFixed(2)}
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
        </div>

        {/* Right: Previous CGPA Inputs + UAJK 4.00 Grade Scale Table */}
        <div className="lg:col-span-4 space-y-5">
          <div className="glass-panel rounded-3xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#050B18] dark:text-white">
                Previous Semesters (Optional)
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#E2E8F0] mt-0.5">
                Enter your existing CGPA &amp; completed credit hours to calculate your new Cumulative CGPA.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                  Previous CGPA (0.00 – 4.00)
                </label>
                <input
                  type="number"
                  min={0}
                  max={4}
                  step="0.01"
                  value={prevCgpa}
                  onChange={(e) => setPrevCgpa(e.target.value)}
                  placeholder="e.g., 3.45"
                  className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                  Completed Credit Hours
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  step="1"
                  value={prevCredits}
                  onChange={(e) => setPrevCredits(e.target.value)}
                  placeholder="e.g., 48"
                  className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#050B18] dark:text-white inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E]" />
              UAJK Standard 4.00 Scale Reference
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
                  <span className="font-mono text-[13px] text-slate-600 dark:text-[#CBD5E1]">
                    {rule.rangeLabel.split(' ')[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
