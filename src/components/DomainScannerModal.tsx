import React, { useState } from 'react';
import { X, Globe, Search, CheckCircle2, AlertTriangle, XCircle, Sparkles } from 'lucide-react';
import { DomainScanReport, runLiveDomainScan } from '../utils/domainScanner';

interface DomainScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFindings: (report: DomainScanReport) => void;
}

export const DomainScannerModal: React.FC<DomainScannerModalProps> = ({
  isOpen, onClose, onApplyFindings,
}) => {
  const [domainInput, setDomainInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<DomainScanReport | null>(null);

  if (!isOpen) return null;

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await runLiveDomainScan(domainInput);
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan domain.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Globe className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Live Domain &amp; Email Posture Scanner</h3>
              <p className="text-xs text-slate-500">Checks DNSSEC, CAA, SPF &amp; DMARC via encrypted DNS-over-HTTPS</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleScan} className="mt-4 flex gap-2">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="Enter domain (e.g., example.co.uk or stripe.com)"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !domainInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" />
            {loading ? 'Scanning...' : 'Scan Domain'}
          </button>
        </form>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {report && (
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  External Domain Posture
                </div>
                <div className="text-base font-bold text-slate-900">{report.domain}</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold text-indigo-600">{report.score}%</div>
                <div className="text-[11px] text-slate-500">5 Automated Checks</div>
              </div>
            </div>

            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {report.checks.map((item) => (
                <div key={item.id} className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 text-xs">
                  {item.grade === 'Pass' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : item.grade === 'Warn' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{item.name}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-600">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-[11px] text-slate-500">
                Auto-scores matching controls across all 10 frameworks
              </span>
              <button
                type="button"
                onClick={() => {
                  onApplyFindings(report);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Apply Findings to Checklist
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};