import { describe, it, expect } from 'vitest';
import { calculateFrameworkScore, formatStatusLabel } from './scoringEngine';
import { SYMMETRIC_CROSS_MAPPINGS, sanitizeCsvCell } from '../store/useAuditStore';
import { FRAMEWORKS } from '../data/frameworks';
import { ControlAssessment } from '../types/framework';

describe('SecurScore Strict Audit & Verification Suite', () => {
  const sampleControls = FRAMEWORKS['owasp-asvs'].controls.slice(0, 3);

  it('1. Calculates 0% and Grade F when no controls are answered', () => {
    const result = calculateFrameworkScore(sampleControls, {});
    expect(result.overallScore).toBe(0);
    expect(result.grade).toBe('F');
    expect(result.applicableControls).toBe(3);
  });

  it('2. Computes weighted score accurately across implemented, partial, and gaps', () => {
    const assessments: Record<string, ControlAssessment> = {
      'ASVS-V2.1.1': { status: 'implemented', notes: 'Enforced', owner: 'IAM', dueDate: '', updatedAt: '' },
      'ASVS-V2.8.1': { status: 'partial', notes: 'Rolling out', owner: 'IAM', dueDate: '', updatedAt: '' },
      'ASVS-V3.2.1': { status: 'not_implemented', notes: '', owner: '', dueDate: '', updatedAt: '' },
    };
    const result = calculateFrameworkScore(sampleControls, assessments);
    expect(result.overallScore).toBe(54);
    expect(result.grade).toBe('D');
    expect(result.topRemediations[0].id).toBe('ASVS-V3.2.1');
  });

  it('3. Returns Grade N/A when all controls are marked N/A', () => {
    const assessments: Record<string, ControlAssessment> = {
      'ASVS-V2.1.1': { status: 'not_applicable', notes: 'Reason 1', owner: '', dueDate: '', updatedAt: '' },
      'ASVS-V2.8.1': { status: 'not_applicable', notes: 'Reason 2', owner: '', dueDate: '', updatedAt: '' },
      'ASVS-V3.2.1': { status: 'not_applicable', notes: 'Reason 3', owner: '', dueDate: '', updatedAt: '' },
    };
    const result = calculateFrameworkScore(sampleControls, assessments);
    expect(result.overallScore).toBe(0);
    expect(result.grade).toBe('N/A');
  });

  it('4. Guarantees 100% bidirectional Cross-Walk symmetry across all 4 standards', () => {
    const allIds = new Set(Object.values(FRAMEWORKS).flatMap((fw) => fw.controls.map((c) => c.id)));
    for (const [sourceId, targets] of Object.entries(SYMMETRIC_CROSS_MAPPINGS)) {
      expect(allIds.has(sourceId)).toBe(true);
      for (const targetId of targets) {
        expect(allIds.has(targetId)).toBe(true);
        expect(SYMMETRIC_CROSS_MAPPINGS[targetId]).toContain(sourceId);
      }
    }
  });

  it('5. Neutralizes CSV formula injection payloads', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('Normal note')).toBe('"Normal note"');
  });

  it('6. Formats human-readable status labels for executive PDF reports', () => {
    expect(formatStatusLabel('not_implemented')).toBe('Not Implemented');
    expect(formatStatusLabel('not_applicable')).toBe('Not Applicable');
  });
});
