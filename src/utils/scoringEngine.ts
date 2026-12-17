import {
  ControlAssessment,
  ControlItem,
  ControlStatus,
  DomainScore,
  ScoringSummary,
} from '../types/framework';

const STATUS_MULTIPLIER: Record<ControlStatus, number | null> = {
  implemented: 1.0,
  partial: 0.5,
  not_implemented: 0.0,
  unanswered: 0.0,
  not_applicable: null,
};

export function getWeightLabel(weight: number): string {
  switch (weight) {
    case 5: return 'Critical';
    case 4: return 'High';
    case 3: return 'Medium';
    default: return 'Low';
  }
}

export function formatStatusLabel(status: ControlStatus): string {
  switch (status) {
    case 'implemented': return 'Implemented';
    case 'partial': return 'Partial (50%)';
    case 'not_implemented': return 'Not Implemented';
    case 'not_applicable': return 'Not Applicable';
    default: return 'Unanswered';
  }
}

export function calculateFrameworkScore(
  controls: ControlItem[],
  assessments: Record<string, ControlAssessment>
): ScoringSummary {
  let earnedWeight = 0;
  let totalApplicableWeight = 0;
  let applicableControls = 0;
  let assessedControls = 0;
  let implementedCount = 0;
  let partialCount = 0;
  let notImplementedCount = 0;
  let notApplicableCount = 0;
  let missingNaJustifications = 0;
  let criticalGapsCount = 0;

  const domainMap = new Map<string, {
    domainId: string; domainName: string; earned: number; total: number;
    applicableCount: number; completedCount: number; criticalGaps: number;
  }>();

  const remediationCandidates: ControlItem[] = [];

  for (const control of controls) {
    const record = assessments[control.id];
    const status: ControlStatus = record?.status ?? 'unanswered';
    const multiplier = STATUS_MULTIPLIER[status];

    if (!domainMap.has(control.domainId)) {
      domainMap.set(control.domainId, {
        domainId: control.domainId, domainName: control.domainName,
        earned: 0, total: 0, applicableCount: 0, completedCount: 0, criticalGaps: 0,
      });
    }
    const domainEntry = domainMap.get(control.domainId)!;

    if (status !== 'unanswered') assessedControls++;

    if (status === 'not_applicable') {
      notApplicableCount++;
      if (!record?.notes || record.notes.trim().length < 5) missingNaJustifications++;
      continue;
    }

    applicableControls++;
    domainEntry.applicableCount++;
    totalApplicableWeight += control.weight;
    domainEntry.total += control.weight;

    if (multiplier !== null) {
      earnedWeight += control.weight * multiplier;
      domainEntry.earned += control.weight * multiplier;
    }

    if (status === 'implemented') {
      implementedCount++;
      domainEntry.completedCount++;
    } else if (status === 'partial') {
      partialCount++;
      remediationCandidates.push(control);
    } else {
      notImplementedCount++;
      remediationCandidates.push(control);
      if (control.weight >= 4) {
        criticalGapsCount++;
        domainEntry.criticalGaps++;
      }
    }
  }

  const hasApplicableScope = totalApplicableWeight > 0;
  const overallScore = hasApplicableScope ? Math.round((earnedWeight / totalApplicableWeight) * 100) : 0;
  const { grade, maturityLabel } = getGradeAndMaturity(overallScore, hasApplicableScope);

  const domainScores: DomainScore[] = Array.from(domainMap.values()).map((d) => ({
    domainId: d.domainId,
    domainName: d.domainName,
    score: d.total > 0 ? Math.round((d.earned / d.total) * 100) : 0,
    applicableCount: d.applicableCount,
    completedCount: d.completedCount,
    criticalGaps: d.criticalGaps,
  }));

  const topRemediations = remediationCandidates
    .sort((a, b) => {
      const statusA = assessments[a.id]?.status ?? 'unanswered';
      const statusB = assessments[b.id]?.status ?? 'unanswered';
      const priorityA = statusA === 'partial' ? 1 : 2;
      const priorityB = statusB === 'partial' ? 1 : 2;
      if (priorityB !== priorityA) return priorityB - priorityA;
      return b.weight - a.weight;
    })
    .slice(0, 5);

  return {
    overallScore, grade, maturityLabel, totalControls: controls.length,
    applicableControls, assessedControls, implementedCount, partialCount,
    notImplementedCount, notApplicableCount, missingNaJustifications,
    criticalGapsCount, domainScores, topRemediations,
  };
}

function getGradeAndMaturity(score: number, hasApplicableScope: boolean): {
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | 'N/A'; maturityLabel: string;
} {
  if (!hasApplicableScope) return { grade: 'N/A', maturityLabel: 'No Applicable Controls in Scope' };
  if (score >= 90) return { grade: 'A', maturityLabel: 'Optimized & Resilient' };
  if (score >= 75) return { grade: 'B', maturityLabel: 'Managed & Strong' };
  if (score >= 60) return { grade: 'C', maturityLabel: 'Defined Baseline' };
  if (score >= 40) return { grade: 'D', maturityLabel: 'Developing / Exposed' };
  return { grade: 'F', maturityLabel: 'Critical Risk Posture' };
}
