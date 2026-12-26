import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'An unexpected error occurred while syncing society data.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        friendly = parsed.error.includes('Quota exceeded')
          ? 'Daily cloud database quota reached. Cached offline data remains available until reset.'
          : `Database access notice (${parsed.operationType || 'sync'}): ${parsed.error}`;
      }
    } catch {
      if (error.message) friendly = error.message;
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC] dark:bg-[#050B18] text-[#050B18] dark:text-white">
          <div className="w-full max-w-md rounded-2xl p-6 glass-panel shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-[#E11D48] dark:text-[#FB7185]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="font-display text-lg font-bold">Application Recovery</h2>
            </div>
            <p className="text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Gateway
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
