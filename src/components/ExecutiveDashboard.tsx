import React from 'react';
import { AlertTriangle, CheckCircle2, FileWarning, ArrowUpRight, Layers } from 'lucide-react';
import { FrameworkDefinition, ScoringSummary } from '../types/framework';
import { getWeightLabel } from '../utils/scoringEngine';

interface ExecutiveDashboardProps {
  framework: FrameworkDefinition;
  summary: ScoringSummary;
  onJumpToControl: (controlId: string) => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  framework, summary, onJumpToControl,
}) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (summary.overallScore / 100) * circumference;

  const scoreColor =
    summary.overallScore >= 80
      ? 'text-emerald-600 stroke-emerald-600'
      : summary.overallScore >= 60
      ? 'text-indigo-600 stroke-indigo-600'
      : summary.overallScore >= 40
      ? 'text-amber-500 stroke-amber-500'
      : 'text-rose-600 stroke-rose-600';

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Overall Posture Score
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                Grade {summary.grade}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{framework.name}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{framework.description}</p>
          </div>

          <div className="my-6 flex items-center justify-center">
            <div className="relative flex items-center justify-center">
              <svg className="h-36 w-36 -rotate-90 transform">
                <circle cx="72" cy="72" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-100" />
                <circle
                  cx="72" cy="72" r={radius} stroke="currentColor" strokeWidth="12"
                  strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round" fill="transparent"
                  className={`transition-all duration-500 ${scoreColor}`}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className={`text-3xl font-extrabold ${scoreColor.split(' ')[0]}`}>
                  {summary.overallScore}%
                </span>
                <span className="text-[11px] font-medium text-slate-500">Weighted</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 px-3 py-2 text-center">
            <span className="text-xs font-semibold text-slate-800">Maturity: {summary.maturityLabel}</span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Domain Maturity Breakdown</h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">Weighted compliance across framework categories</p>

            <div className="mt-4 max-h-56 space-y-3 overflow-y-auto pr-1">
              {summary.domainScores.map((domain) => (
                <div key={domain.domainId}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="max-w-[190px] truncate font-medium text-slate-700">{domain.domainName}</span>
                    <span className="font-bold text-slate-900">
                      {domain.score}%{' '}
                      <span className="font-normal text-slate-400">
                        ({domain.completedCount}/{domain.applicableCount})
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        domain.score >= 80 ? 'bg-emerald-500' : domain.score >= 50 ? 'bg-indigo-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${domain.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-xs font-medium text-slate-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Assessed
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {summary.assessedControls}/{summary.totalControls}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-xs font-medium text-slate-500">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                High/Crit Gaps
              </div>
              <div className="mt-0.5 text-sm font-bold text-rose-600">{summary.criticalGapsCount}</div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-xs font-medium text-slate-500">
                <FileWarning className="h-3.5 w-3.5 text-amber-600" />
                N/A Missing Note
              </div>
              <div className="mt-0.5 text-sm font-bold text-amber-600">{summary.missingNaJustifications}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Top Priority Remediations</h3>
              <span className="rounded bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                Highest Risk First
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">Click any item to jump directly to its evidence card</p>

            {summary.topRemediations.length === 0 ? (
              <div className="mt-8 rounded-lg border border-dashed border-emerald-200 bg-emerald-50/50 p-6 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
                <p className="mt-2 text-xs font-semibold text-emerald-900">Zero Open Remediation Gaps!</p>
                <p className="mt-0.5 text-[11px] text-emerald-700">All applicable controls are fully implemented.</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {summary.topRemediations.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToControl(item.id)}
                      className="group flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-indigo-700">{item.id}</span>
                          <span
                            className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase ${
                              item.weight === 5
                                ? 'bg-rose-100 text-rose-700'
                                : item.weight === 4
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {getWeightLabel(item.weight)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-slate-800 group-hover:text-indigo-900">
                          {item.title}
                        </p>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-600" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
