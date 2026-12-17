import React, { useState, useMemo } from 'react';
import { X, Calculator, TrendingDown, PoundSterling, DollarSign, Copy, Check } from 'lucide-react';
import { ScoringSummary } from '../types/framework';

interface RiskRoiModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: ScoringSummary;
  frameworkName: string;
  organizationName: string;
}

type CompanySize = 'micro' | 'sme' | 'mid' | 'enterprise';
type IndustrySector = 'tech' | 'finance' | 'healthcare' | 'retail' | 'general';

const BASE_IMPACT: Record<CompanySize, { label: string; baselineLoss: number; remediationCost: number }> = {
  micro: { label: 'Micro / Startup (< 25 staff)', baselineLoss: 85000, remediationCost: 6500 },
  sme: { label: 'SME (25 – 250 staff)', baselineLoss: 320000, remediationCost: 22000 },
  mid: { label: 'Mid-Market (250 – 2,000 staff)', baselineLoss: 1150000, remediationCost: 68000 },
  enterprise: { label: 'Enterprise (2,000+ staff)', baselineLoss: 3800000, remediationCost: 195000 },
};

const SECTOR_MULTIPLIER: Record<IndustrySector, { label: string; mult: number }> = {
  finance: { label: 'Financial Services / Fintech', mult: 1.45 },
  healthcare: { label: 'Healthcare / Life Sciences', mult: 1.55 },
  tech: { label: 'SaaS / Technology / Cloud', mult: 1.25 },
  retail: { label: 'Retail / E-Commerce', mult: 1.15 },
  general: { label: 'General Commercial / Professional Services', mult: 1.0 },
};

export const RiskRoiModal: React.FC<RiskRoiModalProps> = ({
  isOpen, onClose, summary, frameworkName, organizationName,
}) => {
  const [size, setSize] = useState<CompanySize>('sme');
  const [sector, setSector] = useState<IndustrySector>('tech');
  const [currency, setCurrency] = useState<'GBP' | 'USD'>('GBP');
  const [copied, setCopied] = useState(false);

  const metrics = useMemo(() => {
    const fx = currency === 'USD' ? 1.27 : 1.0;
    const sizeCfg = BASE_IMPACT[size];
    const sectorCfg = SECTOR_MULTIPLIER[sector];

    const gapRatio = Math.max(0.08, (100 - summary.overallScore) / 100);
    const criticalFactor = 1 + Math.min(0.5, summary.criticalGapsCount * 0.07);

    const currentExposure = Math.round(sizeCfg.baselineLoss * sectorCfg.mult * gapRatio * criticalFactor * fx);
    const remediableShare = summary.topRemediations.length > 0 ? 0.62 : 0.15;
    const projectedSavings = Math.round(currentExposure * remediableShare);
    const estCost = Math.round(sizeCfg.remediationCost * Math.max(0.25, gapRatio) * fx);
    const netRoiPercent = estCost > 0 ? Math.round(((projectedSavings - estCost) / estCost) * 100) : 0;

    return { currentExposure, projectedSavings, estCost, netRoiPercent };
  }, [size, sector, currency, summary]);

  if (!isOpen) return null;

  const sym = currency === 'GBP' ? '£' : '$';
  const fmt = (n: number) => sym + n.toLocaleString('en-GB');

  const handleCopyBoardBrief = async () => {
    const brief =
      'Executive Security ROI Brief — ' + organizationName + '\n' +
      'Standard Assessed: ' + frameworkName + ' (Current Score: ' + summary.overallScore + '% / Grade ' + summary.grade + ')\n' +
      'Estimated Annualized Breach Exposure: ' + fmt(metrics.currentExposure) + '\n' +
      'Projected Risk Reduction (Top ' + summary.topRemediations.length + ' Fixes): ' + fmt(metrics.projectedSavings) + '/yr\n' +
      'Estimated Remediation Investment: ' + fmt(metrics.estCost) + ' (Net Risk-Reduction ROI: ' + metrics.netRoiPercent + '%)';
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Breach Cost &amp; Security ROI Estimator</h3>
              <p className="text-xs text-slate-500">
                Models financial risk exposure from your live {summary.overallScore}% ({summary.grade}) posture score
              </p>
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

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="roi-size" className="block text-xs font-semibold text-slate-700">
              Organization Size
            </label>
            <select
              id="roi-size"
              value={size}
              onChange={(e) => setSize(e.target.value as CompanySize)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:outline-none"
            >
              {Object.entries(BASE_IMPACT).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <label htmlFor="roi-sector" className="block text-xs font-semibold text-slate-700">
              Industry Sector
            </label>
            <select
              id="roi-sector"
              value={sector}
              onChange={(e) => setSector(e.target.value as IndustrySector)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:outline-none"
            >
              {Object.entries(SECTOR_MULTIPLIER).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <span className="block text-xs font-semibold text-slate-700">Currency</span>
            <div className="mt-1 flex rounded-lg border border-slate-300 p-0.5">
              <button
                type="button"
                onClick={() => setCurrency('GBP')}
                className={`flex flex-1 items-center justify-center rounded py-1 text-xs font-bold ${
                  currency === 'GBP' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                <PoundSterling className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`flex flex-1 items-center justify-center rounded py-1 text-xs font-bold ${
                  currency === 'USD' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                <DollarSign className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
            <div className="text-[11px] font-semibold text-rose-800">Annual Risk Exposure</div>
            <div className="mt-1 text-base font-extrabold text-rose-700">{fmt(metrics.currentExposure)}</div>
            <div className="mt-0.5 text-[10px] text-rose-600">{summary.criticalGapsCount} High/Crit Gaps</div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
              <TrendingDown className="h-3 w-3" />
              Risk Reduction
            </div>
            <div className="mt-1 text-base font-extrabold text-emerald-700">{fmt(metrics.projectedSavings)}</div>
            <div className="mt-0.5 text-[10px] text-emerald-600">Fixing Top {summary.topRemediations.length} Gaps</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold text-slate-600">Est. Fix Investment</div>
            <div className="mt-1 text-base font-extrabold text-slate-900">{fmt(metrics.estCost)}</div>
            <div className="mt-0.5 text-[10px] text-slate-500">Tooling &amp; Eng Effort</div>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
            <div className="text-[11px] font-semibold text-indigo-800">Net Risk ROI</div>
            <div className="mt-1 text-base font-extrabold text-indigo-700">{metrics.netRoiPercent}%</div>
            <div className="mt-0.5 text-[10px] text-indigo-600">12-Month Payback</div>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          * Indicative actuarial model combining your unmitigated control weight ratio with industry breach severity benchmarks for executive budget discussions.
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleCopyBoardBrief}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-indigo-600" />}
            {copied ? 'Copied Board Brief!' : 'Copy Executive Budget Brief'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};