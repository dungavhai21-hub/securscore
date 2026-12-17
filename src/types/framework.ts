export type FrameworkId = 'owasp-asvs' | 'cis-controls' | 'iso-27001' | 'nist-csf' | 'uk-cyber-essentials' | 'soc2' | 'pci-dss' | 'gdpr' | 'nis2' | 'hipaa' | 'nhs-dspt' | 'ncsc-caf' | 'ico-accountability';

export type ControlStatus =
  | 'unanswered'
  | 'implemented'
  | 'partial'
  | 'not_implemented'
  | 'not_applicable';

export type ControlWeight = 5 | 4 | 3 | 2;

export interface ControlItem {
  id: string;
  domainId: string;
  domainName: string;
  tier: string;
  title: string;
  question: string;
  guidance: string;
  weight: ControlWeight;
  crossMappings: string[];
}

export interface FrameworkDefinition {
  id: FrameworkId;
  name: string;
  shortName: string;
  version: string;
  description: string;
  tiers: string[];
  controls: ControlItem[];
}

export interface ControlAssessment {
  status: ControlStatus;
  notes: string;
  owner: string;
  dueDate: string;
  updatedAt: string;
}

export interface AuditMetadata {
  organizationName: string;
  systemName: string;
  assessorName: string;
  targetDate: string;
}

export interface DomainScore {
  domainId: string;
  domainName: string;
  score: number;
  applicableCount: number;
  completedCount: number;
  criticalGaps: number;
}

export interface ScoringSummary {
  overallScore: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | 'N/A';
  maturityLabel: string;
  totalControls: number;
  applicableControls: number;
  assessedControls: number;
  implementedCount: number;
  partialCount: number;
  notImplementedCount: number;
  notApplicableCount: number;
  missingNaJustifications: number;
  criticalGapsCount: number;
  domainScores: DomainScore[];
  topRemediations: ControlItem[];
}

