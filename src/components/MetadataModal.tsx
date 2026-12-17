import React from 'react';
import { X } from 'lucide-react';
import { AuditMetadata } from '../types/framework';

interface MetadataModalProps {
  isOpen: boolean;
  metadata: AuditMetadata;
  onUpdate: (partial: Partial<AuditMetadata>) => void;
  onClose: () => void;
}

export const MetadataModal: React.FC<MetadataModalProps> = ({
  isOpen, metadata, onUpdate, onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">Assessment Scope & Report Metadata</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="meta-org" className="block text-xs font-semibold text-slate-700">
              Organization / Company Name
            </label>
            <input
              id="meta-org"
              type="text"
              value={metadata.organizationName}
              onChange={(e) => onUpdate({ organizationName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="meta-sys" className="block text-xs font-semibold text-slate-700">
              Target System / Application Scope
            </label>
            <input
              id="meta-sys"
              type="text"
              value={metadata.systemName}
              onChange={(e) => onUpdate({ systemName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="meta-assessor" className="block text-xs font-semibold text-slate-700">
                Lead Assessor
              </label>
              <input
                id="meta-assessor"
                type="text"
                value={metadata.assessorName}
                onChange={(e) => onUpdate({ assessorName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="meta-date" className="block text-xs font-semibold text-slate-700">
                Assessment Date
              </label>
              <input
                id="meta-date"
                type="date"
                value={metadata.targetDate}
                onChange={(e) => onUpdate({ targetDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};
