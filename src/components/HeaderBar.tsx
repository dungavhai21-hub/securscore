import React, { useRef } from 'react';
import {
  ShieldCheck, GitCompareArrows, Download, Upload, FileSpreadsheet,
  Printer, Building2, Sparkles, RotateCcw, HelpCircle, Share2, Heart,
  FolderPlus, Copy, Trash2, Globe, Calculator,
} from 'lucide-react';
import { FRAMEWORK_LIST } from '../data/frameworks';
import { AuditMetadata, FrameworkId } from '../types/framework';
import { WorkspaceRecord } from '../store/useAuditStore';

interface HeaderBarProps {
  selectedFramework: FrameworkId;
  onSelectFramework: (id: FrameworkId) => void;
  crossWalkEnabled: boolean;
  onToggleCrossWalk: (val: boolean) => void;
  metadata: AuditMetadata;
  workspaces: WorkspaceRecord[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onCreateWorkspace: (clone: boolean) => void;
  onDeleteWorkspace: () => void;
  onOpenMetadata: () => void;
  onOpenGuide: () => void;
  onOpenScanner: () => void;
  onOpenRoi: () => void;
  onCopySummary: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportCsv: () => void;
  onLoadDemo: () => void;
  onReset: () => void;
}

const KOFI_URL = 'https://github.com/dungavhai21-hub/securscore';

export const HeaderBar: React.FC<HeaderBarProps> = ({
  selectedFramework, onSelectFramework, crossWalkEnabled, onToggleCrossWalk,
  metadata, workspaces, activeWorkspaceId, onSelectWorkspace, onCreateWorkspace,
  onDeleteWorkspace, onOpenMetadata, onOpenGuide, onOpenScanner, onOpenRoi,
  onCopySummary, onExportJson, onImportJson, onExportCsv, onLoadDemo, onReset,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">SecurScore</span>
              <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                Local-First
              </span>
            </div>
          </div>

          <div className="hidden h-6 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-2">
            <label htmlFor="framework-select" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Standard:
            </label>
            <select
              id="framework-select"
              value={selectedFramework}
              onChange={(e) => onSelectFramework(e.target.value as FrameworkId)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900 shadow-xs transition hover:border-indigo-400 focus:border-indigo-600 focus:bg-white focus:outline-none sm:text-sm"
            >
              {FRAMEWORK_LIST.map((fw) => (
                <option key={fw.id} value={fw.id}>
                  {fw.name} ({fw.controls.length} Controls)
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onToggleCrossWalk(!crossWalkEnabled)}
            title="Automatically sync overlapping controls across all 10 standards"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              crossWalkEnabled
                ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Cross-Walk: {crossWalkEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <select
              aria-label="Active Workspace"
              value={activeWorkspaceId}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              className="max-w-[145px] truncate bg-transparent px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onCreateWorkspace(false)}
              title="Create new blank client/system workspace"
              className="rounded p-1 text-slate-600 hover:bg-white hover:text-indigo-600"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCreateWorkspace(true)}
              title="Clone current workspace"
              className="rounded p-1 text-slate-600 hover:bg-white hover:text-indigo-600"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            {workspaces.length > 1 && (
              <button
                type="button"
                onClick={onDeleteWorkspace}
                title="Delete active workspace"
                className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenMetadata}
            title="Edit Organization & System Report Metadata"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Building2 className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden md:inline max-w-[110px] truncate">{metadata.organizationName}</span>
          </button>

          <button
            type="button"
            onClick={onOpenScanner}
            title="Run live DNS, SPF, DMARC & CAA posture scan on any domain"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-600" />
            Domain Scan
          </button>

          <button
            type="button"
            onClick={onOpenRoi}
            title="Estimate financial breach exposure and security remediation ROI"
            className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50/80 px-2.5 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100"
          >
            <Calculator className="h-3.5 w-3.5 text-purple-600" />
            Risk ROI
          </button>

          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Support free, privacy-first security tools"
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Heart className="h-3.5 w-3.5 text-rose-600" />
            Support
          </a>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Guide
          </button>

          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Demo
          </button>

          <button
            type="button"
            onClick={onCopySummary}
            title="Copy formatted posture summary to share in Slack, Teams, or email"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Share2 className="h-3.5 w-3.5 text-indigo-600" />
            Share
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleFileChange} className="hidden" />

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            PDF
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            title="Clear responses in active workspace"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};