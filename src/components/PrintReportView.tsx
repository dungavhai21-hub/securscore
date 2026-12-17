import React from 'react';
import {
  AuditMetadata, ControlAssessment, ControlItem, FrameworkDefinition, ScoringSummary,
} from '../types/framework';
import { formatStatusLabel, getWeightLabel } from '../utils/scoringEngine';

interface PrintReportViewProps {
  framework: FrameworkDefinition;
  selectedTier: string;
  controls: ControlItem[];
  metadata: AuditMetadata;
  summary: ScoringSummary;
  assessments: Record<string, ControlAssessment>;
}

export const PrintReportView: React.FC<PrintReportViewProps> = ({
  framework, selectedTier, controls, metadata, summary, assessments,
}) => {
  return (
    <div className="print-only hidden space-y-6">
      <div className="border-b-2 border-slate-900 pb-4">
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Cybersecurity Posture Assessment Report</h1>
          <span className="text-sm font-semibold text-slate-600">
            {framework.name} ({selectedTier} Scope)
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-700">
          <div><strong>Organization:</strong> {metadata.organizationName}</div>
          <div><strong>Target System:</strong> {metadata.systemName}</div>
          <div><strong>Assessor:</strong> {metadata.assessorName}</div>
          <div><strong>Assessment Date:</strong> {metadata.targetDate}</div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 rounded-lg border border-slate-300 p-4 text-center">
        <div>
          <div className="text-xs text-slate-500">Weighted Score</div>
          <div className="text-xl font-bold">{summary.overallScore}% ({summary.grade})</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Implemented</div>
          <div className="text-xl font-bold">{summary.implementedCount} / {summary.applicableControls}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Partial (50%)</div>
          <div className="text-xl font-bold">{summary.partialCount}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">High/Critical Gaps</div>
          <div className="text-xl font-bold">{summary.criticalGapsCount}</div>
        </div>
      </div>

      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-400 bg-slate-100">
            <th className="p-2">ID</th>
            <th className="p-2">Control & Domain</th>
            <th className="p-2">Severity</th>
            <th className="p-2">Status</th>
            <th className="p-2">Owner / Due</th>
            <th className="p-2">Evidence & Notes</th>
          </tr>
        </thead>
        <tbody>
          {controls.map((ctrl) => {
            const a = assessments[ctrl.id];
            const status = a?.status ?? 'unanswered';
            return (
              <tr key={ctrl.id} className="border-b border-slate-200">
                <td className="p-2 font-mono font-bold">{ctrl.id}</td>
                <td className="p-2">
                  <div className="font-semibold">{ctrl.title}</div>
                  <div className="text-[10px] text-slate-500">{ctrl.domainName} ({ctrl.tier})</div>
                </td>
                <td className="p-2">{getWeightLabel(ctrl.weight)}</td>
                <td className="p-2 font-semibold">{formatStatusLabel(status)}</td>
                <td className="p-2">{a?.owner || '-'}{a?.dueDate ? ` (${a.dueDate})` : ''}</td>
                <td className="p-2">{a?.notes || '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="border-t border-slate-300 pt-3 text-center text-[11px] text-slate-500">
        Generated with <strong>SecurScore</strong> — Free, Privacy-First Cybersecurity Posture &amp; Compliance Scoring (https://securscore.netlify.app) · Support free development: paypal.me/dungavhai
      </div>
    </div>
  );
};
