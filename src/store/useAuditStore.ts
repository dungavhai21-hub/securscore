import { useState, useEffect, useCallback } from 'react';
import {
  AuditMetadata,
  ControlAssessment,
  ControlStatus,
  FrameworkId,
} from '../types/framework';
import { FRAMEWORKS } from '../data/frameworks';

const LEGACY_STORAGE_KEY = 'securscore_audit_state_v1';
const MULTI_STORAGE_KEY = 'securscore_workspaces_v2';

const VALID_STATUSES: Set<ControlStatus> = new Set([
  'unanswered',
  'implemented',
  'partial',
  'not_implemented',
  'not_applicable',
]);

export interface PersistedAuditState {
  selectedFramework: FrameworkId;
  crossWalkEnabled: boolean;
  metadata: AuditMetadata;
  assessments: Record<string, ControlAssessment>;
}

export interface WorkspaceRecord {
  id: string;
  label: string;
  updatedAt: string;
  data: PersistedAuditState;
}

interface MultiWorkspaceStore {
  activeId: string;
  workspaces: WorkspaceRecord[];
}

const createDefaultMetadata = (orgName = 'Your Organization'): AuditMetadata => ({
  organizationName: orgName,
  systemName: 'Core Customer Platform & APIs',
  assessorName: 'Security Architecture Team',
  targetDate: new Date().toISOString().split('T')[0],
});

const createDefaultAuditState = (orgName = 'Your Organization'): PersistedAuditState => ({
  selectedFramework: 'nist-csf',
  crossWalkEnabled: true,
  metadata: createDefaultMetadata(orgName),
  assessments: {},
});

export const SYMMETRIC_CROSS_MAPPINGS: Record<string, string[]> = (() => {
  const graph = new Map<string, Set<string>>();
  const allControls = Object.values(FRAMEWORKS).flatMap((f) => f.controls);

  for (const ctrl of allControls) {
    if (!graph.has(ctrl.id)) graph.set(ctrl.id, new Set());
    for (const targetId of ctrl.crossMappings) {
      if (!allControls.some((c) => c.id === targetId)) continue;
      if (!graph.has(targetId)) graph.set(targetId, new Set());
      graph.get(ctrl.id)!.add(targetId);
      graph.get(targetId)!.add(ctrl.id);
    }
  }

  const result: Record<string, string[]> = {};
  for (const [id, set] of graph.entries()) {
    result[id] = Array.from(set);
  }
  return result;
})();

export function sanitizeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function useAuditStore() {
  const [store, setStore] = useState<MultiWorkspaceStore>(() => {
    try {
      const savedMulti = localStorage.getItem(MULTI_STORAGE_KEY);
      if (savedMulti) {
        const parsed = JSON.parse(savedMulti) as MultiWorkspaceStore;
        if (parsed && Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
          return parsed;
        }
      }

      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        const migratedData: PersistedAuditState = {
          ...createDefaultAuditState(),
          ...legacy,
          metadata: { ...createDefaultMetadata(), ...(legacy.metadata || {}) },
        };
        return {
          activeId: 'ws-default',
          workspaces: [
            {
              id: 'ws-default',
              label: migratedData.metadata.organizationName || 'Primary Workspace',
              updatedAt: new Date().toISOString(),
              data: migratedData,
            },
          ],
        };
      }
    } catch (err) {
      console.error('Failed to load workspaces from localStorage:', err);
    }

    return {
      activeId: 'ws-default',
      workspaces: [
        {
          id: 'ws-default',
          label: 'Primary Workspace',
          updatedAt: new Date().toISOString(),
          data: createDefaultAuditState('Your Organization'),
        },
      ],
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(MULTI_STORAGE_KEY, JSON.stringify(store));
    } catch (err) {
      console.error('Failed to persist workspaces:', err);
    }
  }, [store]);

  const activeWorkspace =
    store.workspaces.find((w) => w.id === store.activeId) || store.workspaces[0];
  const state = activeWorkspace.data;

  const updateActiveWorkspace = useCallback(
    (updater: (prev: PersistedAuditState) => PersistedAuditState) => {
      setStore((prevStore) => {
        const now = new Date().toISOString();
        return {
          ...prevStore,
          workspaces: prevStore.workspaces.map((ws) => {
            if (ws.id !== prevStore.activeId) return ws;
            const nextData = updater(ws.data);
            return {
              ...ws,
              label: nextData.metadata.organizationName.trim() || ws.label,
              updatedAt: now,
              data: nextData,
            };
          }),
        };
      });
    },
    []
  );

  const selectWorkspace = useCallback((workspaceId: string) => {
    setStore((prev) => ({ ...prev, activeId: workspaceId }));
  }, []);

  const createWorkspace = useCallback((name: string, cloneCurrent = false) => {
    const cleanName = name.trim() || `Client Audit ${Date.now().toString().slice(-4)}`;
    const newId = `ws-${Date.now()}`;
    const now = new Date().toISOString();

    setStore((prev) => {
      const current = prev.workspaces.find((w) => w.id === prev.activeId) || prev.workspaces[0];
      const baseData: PersistedAuditState = cloneCurrent
        ? {
            ...current.data,
            metadata: {
              ...current.data.metadata,
              organizationName: cleanName,
              targetDate: now.split('T')[0],
            },
            assessments: JSON.parse(JSON.stringify(current.data.assessments)),
          }
        : createDefaultAuditState(cleanName);

      return {
        activeId: newId,
        workspaces: [
          ...prev.workspaces,
          {
            id: newId,
            label: cleanName,
            updatedAt: now,
            data: baseData,
          },
        ],
      };
    });
  }, []);

  const deleteWorkspace = useCallback((workspaceId: string) => {
    setStore((prev) => {
      if (prev.workspaces.length <= 1) return prev;
      const remaining = prev.workspaces.filter((w) => w.id !== workspaceId);
      const nextActiveId =
        prev.activeId === workspaceId ? remaining[0].id : prev.activeId;
      return {
        activeId: nextActiveId,
        workspaces: remaining,
      };
    });
  }, []);

  const setSelectedFramework = useCallback(
    (frameworkId: FrameworkId) => {
      updateActiveWorkspace((prev) => ({ ...prev, selectedFramework: frameworkId }));
    },
    [updateActiveWorkspace]
  );

  const setCrossWalkEnabled = useCallback(
    (enabled: boolean) => {
      updateActiveWorkspace((prev) => ({ ...prev, crossWalkEnabled: enabled }));
    },
    [updateActiveWorkspace]
  );

  const updateMetadata = useCallback(
    (partial: Partial<AuditMetadata>) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        metadata: { ...prev.metadata, ...partial },
      }));
    },
    [updateActiveWorkspace]
  );

  const updateControl = useCallback(
    (
      controlId: string,
      updates: Partial<Omit<ControlAssessment, 'updatedAt'>>
    ) => {
      updateActiveWorkspace((prev) => {
        const now = new Date().toISOString();
        const existing: ControlAssessment = prev.assessments[controlId] || {
          status: 'unanswered',
          notes: '',
          owner: '',
          dueDate: '',
          updatedAt: now,
        };

        const updatedRecord: ControlAssessment = {
          ...existing,
          ...updates,
          updatedAt: now,
        };

        const nextAssessments: Record<string, ControlAssessment> = {
          ...prev.assessments,
          [controlId]: updatedRecord,
        };

        if (
          prev.crossWalkEnabled &&
          updates.status &&
          updates.status !== 'not_applicable' &&
          updates.status !== 'unanswered'
        ) {
          const mappedIds = SYMMETRIC_CROSS_MAPPINGS[controlId] || [];
          for (const mappedId of mappedIds) {
            const mappedExisting = prev.assessments[mappedId];
            if (mappedExisting?.status === 'not_applicable') continue;

            nextAssessments[mappedId] = {
              status: updates.status,
              notes:
                mappedExisting?.notes ||
                `Synced via Cross-Walk from ${controlId}`,
              owner: mappedExisting?.owner || updatedRecord.owner,
              dueDate: mappedExisting?.dueDate || updatedRecord.dueDate,
              updatedAt: now,
            };
          }
        }

        return {
          ...prev,
          assessments: nextAssessments,
        };
      });
    },
    [updateActiveWorkspace]
  );

  const loadSampleDemo = useCallback(() => {
    const now = new Date().toISOString();
    const demoEntries: Record<string, ControlAssessment> = {
      'NIST-GV.PO-01': {
        status: 'implemented',
        notes: 'Approved ISMS policy v3.2 signed by CISO and CEO.',
        owner: 'GRC Lead',
        dueDate: '',
        updatedAt: now,
      },
      'NIST-ID.AM-01': {
        status: 'implemented',
        notes: 'AWS Config & CrowdStrike Falcon asset discovery synced daily.',
        owner: 'Cloud Ops',
        dueDate: '',
        updatedAt: now,
      },
      'NIST-ID.RA-01': {
        status: 'partial',
        notes: 'Weekly Tenable scans active; container image scanning rolling out to staging.',
        owner: 'AppSec Team',
        dueDate: '2026-06-30',
        updatedAt: now,
      },
      'NIST-PR.AA-03': {
        status: 'implemented',
        notes: 'Okta SSO with WebAuthn/FIDO2 enforced for 100% of workforce and AWS.',
        owner: 'IAM Engineering',
        dueDate: '',
        updatedAt: now,
      },
      'NIST-PR.AA-05': {
        status: 'partial',
        notes: 'RBAC enforced; quarterly access certification automated for prod DBs only.',
        owner: 'IAM Engineering',
        dueDate: '2026-07-15',
        updatedAt: now,
      },
      'NIST-PR.DS-01': {
        status: 'implemented',
        notes: 'AES-256 KMS encryption enabled on RDS, S3, and all corporate laptops.',
        owner: 'Platform Eng',
        dueDate: '',
        updatedAt: now,
      },
      'NIST-PR.DS-02': {
        status: 'implemented',
        notes: 'TLS 1.3 enforced at ALB/Cloudflare with HSTS preload.',
        owner: 'Network Sec',
        dueDate: '',
        updatedAt: now,
      },
      'NIST-DE.CM-01': {
        status: 'not_implemented',
        notes: 'Central SIEM alert correlation rules pending deployment.',
        owner: 'SecOps',
        dueDate: '2026-08-01',
        updatedAt: now,
      },
      'NIST-RC.RP-01': {
        status: 'not_implemented',
        notes: 'Automated backups exist, but quarterly restore drill not yet documented.',
        owner: 'SRE Lead',
        dueDate: '2026-07-30',
        updatedAt: now,
      },
    };

    const expanded: Record<string, ControlAssessment> = { ...demoEntries };
    for (const [id, entry] of Object.entries(demoEntries)) {
      const mappedIds = SYMMETRIC_CROSS_MAPPINGS[id] || [];
      for (const mappedId of mappedIds) {
        expanded[mappedId] = {
          ...entry,
          notes: `${entry.notes} (Mapped from ${id})`,
        };
      }
    }

    updateActiveWorkspace((prev) => ({
      ...prev,
      assessments: expanded,
    }));
  }, [updateActiveWorkspace]);

  const resetAudit = useCallback(() => {
    updateActiveWorkspace((prev) => ({
      ...prev,
      assessments: {},
    }));
  }, [updateActiveWorkspace]);

  const exportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      appVersion: '6.0.0',
      ...state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `securscore-${state.selectedFramework}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importJson = useCallback(
    (file: File): Promise<void> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const parsed = JSON.parse(String(e.target?.result || '{}'));
            if (
              !parsed ||
              typeof parsed.assessments !== 'object' ||
              Array.isArray(parsed.assessments)
            ) {
              throw new Error('Invalid SecurScore JSON format.');
            }

            const sanitizedAssessments: Record<string, ControlAssessment> = {};
            for (const [key, val] of Object.entries(parsed.assessments)) {
              if (key === '__proto__' || key === 'constructor') continue;
              const rec = val as Partial<ControlAssessment>;
              if (rec && rec.status && VALID_STATUSES.has(rec.status)) {
                sanitizedAssessments[key] = {
                  status: rec.status,
                  notes: String(rec.notes ?? '').slice(0, 5000),
                  owner: String(rec.owner ?? '').slice(0, 200),
                  dueDate: String(rec.dueDate ?? '').slice(0, 32),
                  updatedAt: String(rec.updatedAt ?? new Date().toISOString()),
                };
              }
            }

            updateActiveWorkspace((prev) => ({
              selectedFramework:
                parsed.selectedFramework &&
                FRAMEWORKS[parsed.selectedFramework as FrameworkId]
                  ? parsed.selectedFramework
                  : prev.selectedFramework,
              crossWalkEnabled:
                typeof parsed.crossWalkEnabled === 'boolean'
                  ? parsed.crossWalkEnabled
                  : prev.crossWalkEnabled,
              metadata: {
                organizationName: String(
                  parsed.metadata?.organizationName ?? prev.metadata.organizationName
                ).slice(0, 200),
                systemName: String(
                  parsed.metadata?.systemName ?? prev.metadata.systemName
                ).slice(0, 200),
                assessorName: String(
                  parsed.metadata?.assessorName ?? prev.metadata.assessorName
                ).slice(0, 200),
                targetDate: String(
                  parsed.metadata?.targetDate ?? prev.metadata.targetDate
                ).slice(0, 32),
              },
              assessments: sanitizedAssessments,
            }));
            resolve();
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsText(file);
      });
    },
    [updateActiveWorkspace]
  );

  const exportCsv = useCallback(() => {
    const fw = FRAMEWORKS[state.selectedFramework];
    const headers = [
      'Framework',
      'Control ID',
      'Domain',
      'Tier',
      'Severity Weight',
      'Title',
      'Status',
      'Owner',
      'Target Due Date',
      'Evidence & Remediation Notes',
      'Cross-Mappings',
    ];

    const rows = fw.controls.map((c) => {
      const a = state.assessments[c.id];
      const status: ControlStatus = a?.status ?? 'unanswered';
      const mapped = SYMMETRIC_CROSS_MAPPINGS[c.id] || c.crossMappings;
      return [
        fw.name,
        c.id,
        c.domainName,
        c.tier,
        c.weight,
        c.title,
        status,
        a?.owner ?? '',
        a?.dueDate ?? '',
        a?.notes ?? '',
        mapped.join('; '),
      ]
        .map(sanitizeCsvCell)
        .join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `securscore-${fw.id}-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  return {
    state,
    workspaces: store.workspaces,
    activeWorkspaceId: activeWorkspace.id,
    selectWorkspace,
    createWorkspace,
    deleteWorkspace,
    setSelectedFramework,
    setCrossWalkEnabled,
    updateMetadata,
    updateControl,
    loadSampleDemo,
    resetAudit,
    exportJson,
    importJson,
    exportCsv,
  };
}