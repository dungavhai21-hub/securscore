import React, { useState, useMemo } from 'react';
import {
  Search, ChevronDown, ChevronUp, AlertCircle, GitCompareArrows,
  Info, User, Calendar,
} from 'lucide-react';
import {
  ControlAssessment, ControlItem, ControlStatus, FrameworkDefinition,
} from '../types/framework';
import { getWeightLabel } from '../utils/scoringEngine';
import { SYMMETRIC_CROSS_MAPPINGS } from '../store/useAuditStore';

interface ControlMatrixProps {
  framework: FrameworkDefinition;
  selectedTier: string;
  onSelectTier: (tier: string) => void;
  assessments: Record<string, ControlAssessment>;
  onUpdateControl: (
    controlId: string,
    updates: Partial<Omit<ControlAssessment, 'updatedAt'>>
  ) => void;
  highlightedControlId: string | null;
}

const STATUS_OPTIONS: { value: ControlStatus; label: string; activeClass: string }[] = [
  { value: 'implemented', label: 'Implemented', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'partial', label: 'Partial (50%)', activeClass: 'bg-indigo-600 text-white border-indigo-600' },
  { value: 'not_implemented', label: 'Not Implemented', activeClass: 'bg-rose-600 text-white border-rose-600' },
  { value: 'not_applicable', label: 'N/A', activeClass: 'bg-slate-700 text-white border-slate-700' },
];

export const ControlMatrix: React.FC<ControlMatrixProps> = ({
  framework, selectedTier, onSelectTier, assessments, onUpdateControl, highlightedControlId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  React.useEffect(() => {
    if (highlightedControlId) {
      setExpandedIds((prev) => ({ ...prev, [highlightedControlId]: true }));
    }
  }, [highlightedControlId]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredControls = useMemo(() => {
    return framework.controls.filter((ctrl) => {
      const status: ControlStatus = assessments[ctrl.id]?.status ?? 'unanswered';
      if (selectedTier !== 'All' && ctrl.tier !== selectedTier) return false;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (severityFilter !== 'all' && String(ctrl.weight) !== severityFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          ctrl.id.toLowerCase().includes(q) ||
          ctrl.title.toLowerCase().includes(q) ||
          ctrl.question.toLowerCase().includes(q) ||
          ctrl.domainName.toLowerCase().includes(q) ||
          ctrl.guidance.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [framework.controls, assessments, selectedTier, statusFilter, severityFilter, searchQuery]);

  return (
    <section className="no-print space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tier / Scope:
            </span>
            {framework.tiers.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => onSelectTier(tier)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedTier === tier
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, control, guidance..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="unanswered">Unanswered</option>
              <option value="not_implemented">Not Implemented</option>
              <option value="partial">Partial</option>
              <option value="implemented">Implemented</option>
              <option value="not_applicable">N/A</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              aria-label="Filter by Severity"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
            >
              <option value="all">All Severities</option>
              <option value="5">Critical (5)</option>
              <option value="4">High (4)</option>
              <option value="3">Medium (3)</option>
              <option value="2">Low (2)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {filteredControls.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">No controls match your active filters.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectTier('All');
                setStatusFilter('all');
                setSeverityFilter('all');
              }}
              className="mt-2 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          filteredControls.map((ctrl: ControlItem) => {
            const assessment = assessments[ctrl.id];
            const currentStatus: ControlStatus = assessment?.status ?? 'unanswered';
            const isExpanded = !!expandedIds[ctrl.id];
            const missingNaJustification =
              currentStatus === 'not_applicable' &&
              (!assessment?.notes || assessment.notes.trim().length < 5);
            const isHighlighted = highlightedControlId === ctrl.id;
            const mappedList = SYMMETRIC_CROSS_MAPPINGS[ctrl.id] || ctrl.crossMappings;

            return (
              <div
                key={ctrl.id}
                id={`control-${ctrl.id}`}
                className={`rounded-xl border bg-white transition ${
                  isHighlighted
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                    : missingNaJustification
                    ? 'border-amber-300'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {ctrl.id}
                        </span>
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {ctrl.domainName}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {ctrl.tier}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                            ctrl.weight === 5
                              ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20'
                              : ctrl.weight === 4
                              ? 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {getWeightLabel(ctrl.weight)} (Weight {ctrl.weight})
                        </span>

                        {missingNaJustification && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                            <AlertCircle className="h-3 w-3" />
                            N/A Justification Required
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-slate-900">{ctrl.title}</h4>
                      <p className="text-xs leading-relaxed text-slate-600">{ctrl.question}</p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {STATUS_OPTIONS.map((opt) => {
                        const active = currentStatus === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              onUpdateControl(ctrl.id, { status: opt.value });
                              if (opt.value === 'not_applicable') {
                                setExpandedIds((prev) => ({ ...prev, [ctrl.id]: true }));
                              }
                            }}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                              active
                                ? opt.activeClass
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => toggleExpand(ctrl.id)}
                        className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Details
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                      <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                        <div>
                          <span className="font-semibold text-slate-900">Implementation & Audit Guidance: </span>
                          {ctrl.guidance}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                        <div className="md:col-span-6">
                          <label htmlFor={`notes-${ctrl.id}`} className="block text-xs font-semibold text-slate-700">
                            Evidence / Remediation / N/A Justification Notes
                          </label>
                          <textarea
                            id={`notes-${ctrl.id}`}
                            rows={2}
                            value={assessment?.notes ?? ''}
                            onChange={(e) => onUpdateControl(ctrl.id, { notes: e.target.value })}
                            placeholder={
                              currentStatus === 'not_applicable'
                                ? 'Required: Explain why this control does not apply...'
                                : 'Document control evidence, ticket links, or remediation plan...'
                            }
                            className={`mt-1 w-full rounded-lg border p-2 text-xs text-slate-900 focus:outline-none ${
                              missingNaJustification
                                ? 'border-amber-400 bg-amber-50/40 focus:border-amber-600'
                                : 'border-slate-300 bg-white focus:border-indigo-600'
                            }`}
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label htmlFor={`owner-${ctrl.id}`} className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            Control Owner
                          </label>
                          <input
                            id={`owner-${ctrl.id}`}
                            type="text"
                            value={assessment?.owner ?? ''}
                            onChange={(e) => onUpdateControl(ctrl.id, { owner: e.target.value })}
                            placeholder="e.g., AppSec / Cloud Ops"
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label htmlFor={`due-${ctrl.id}`} className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            Target Remediation Date
                          </label>
                          <input
                            id={`due-${ctrl.id}`}
                            type="date"
                            value={assessment?.dueDate ?? ''}
                            onChange={(e) => onUpdateControl(ctrl.id, { dueDate: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      {mappedList.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                            <GitCompareArrows className="h-3.5 w-3.5 text-indigo-500" />
                            Equivalent Cross-Walk Controls:
                          </span>
                          {mappedList.map((mappedId) => (
                            <span
                              key={mappedId}
                              className="rounded border border-indigo-200 bg-indigo-50/70 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-800"
                            >
                              {mappedId}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
