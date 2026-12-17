import React from 'react';
import { X, Building2, SlidersHorizontal, CheckSquare, FileDown, Heart } from 'lucide-react';

interface QuickStartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUPPORT_URL = 'https://paypal.me/dungavhai';

export const QuickStartModal: React.FC<QuickStartModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const steps = [
    {
      icon: Building2,
      title: '1. Set Your Organization & System Scope',
      desc: 'Click "Your Organization" in the top toolbar to enter your company name, target system, and assessor details for your report header.',
    },
    {
      icon: SlidersHorizontal,
      title: '2. Select a Framework & Enable Cross-Walk',
      desc: 'Choose from 10 standards (NIST CSF 2.0, CIS Controls v8, ISO 27001, OWASP ASVS, UK Cyber Essentials, SOC 2, PCI-DSS, GDPR, NIS2, or HIPAA). Keep Cross-Walk ON to sync overlapping controls automatically.',
    },
    {
      icon: CheckSquare,
      title: '3. Assess Controls & Log Evidence Notes',
      desc: 'Score each control (Implemented, Partial, Not Implemented, or N/A). Expand "Details" to record evidence, assign owners, and set remediation dates.',
    },
    {
      icon: FileDown,
      title: '4. Export JSON Backup, CSV, or PDF Report',
      desc: 'All data stays 100% locally in your browser (zero server uploads). Download JSON to share with teammates or click PDF for board-ready output.',
    },
  ];

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">How to Use SecurScore</h3>
            <p className="text-xs text-slate-500">100% private, browser-based cybersecurity posture scoring</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{s.title}</h4>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-rose-700"
          >
            <Heart className="h-3.5 w-3.5 text-rose-500" />
            <span>
              Finding SecurScore useful? <strong className="font-semibold text-rose-700 underline decoration-rose-300 underline-offset-2">Support free development</strong>
            </span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Got It, Start Assessment
          </button>
        </div>
      </div>
    </div>
  );
};