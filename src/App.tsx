import { useMemo, useState, useEffect } from 'react';
import { FRAMEWORKS } from './data/frameworks';
import { useAuditStore } from './store/useAuditStore';
import { calculateFrameworkScore } from './utils/scoringEngine';
import { HeaderBar } from './components/HeaderBar';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { ControlMatrix } from './components/ControlMatrix';
import { MetadataModal } from './components/MetadataModal';
import { QuickStartModal } from './components/QuickStartModal';
import { DomainScannerModal } from './components/DomainScannerModal';
import { RiskRoiModal } from './components/RiskRoiModal';
import { DomainScanReport } from './utils/domainScanner';
import { PrintReportView } from './components/PrintReportView';

export function App() {
  const {
    state,
    workspaces,
    activeWorkspaceId,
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
  } = useAuditStore();

  const [selectedTier, setSelectedTier] = useState<string>('All');
  const [isMetadataOpen, setIsMetadataOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false); const [isScannerOpen, setIsScannerOpen] = useState(false); const [isRoiOpen, setIsRoiOpen] = useState(false);
  const [highlightedControlId, setHighlightedControlId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeFramework = FRAMEWORKS[state.selectedFramework];

  useEffect(() => {
    document.title = activeFramework.name + ' Security Posture & Compliance Checklist | SecurScore';
  }, [activeFramework]);

  useEffect(() => {
    setSelectedTier('All');
  }, [state.selectedFramework, activeWorkspaceId]);

  const scopedControls = useMemo(() => {
    if (selectedTier === 'All') return activeFramework.controls;
    return activeFramework.controls.filter((c) => c.tier === selectedTier);
  }, [activeFramework, selectedTier]);

  const scoringSummary = useMemo(
    () => calculateFrameworkScore(scopedControls, state.assessments),
    [scopedControls, state.assessments]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleApplyScanFindings = (report: DomainScanReport) => {
    for (const check of report.checks) {
      const status = check.grade === 'Pass' ? 'implemented' : check.grade === 'Warn' ? 'partial' : 'not_implemented';
      for (const ctrlId of check.mappedControlIds) {
        updateControl(ctrlId, { status, notes: '[Domain Scan: ' + report.domain + '] ' + check.detail });
      }
    }
    showToast('Applied ' + report.domain + ' scan findings across matching controls!');
  };

  const handleCopySummary = async () => {
    const text =
      'SecurScore Posture Report (' + activeFramework.name + ' - ' + selectedTier + ' Scope)\n' +
      'Organization: ' + state.metadata.organizationName + '\n' +
      'Overall Score: ' + scoringSummary.overallScore + '% (Grade ' + scoringSummary.grade + ' - ' + scoringSummary.maturityLabel + ')\n' +
      'Controls Implemented: ' + scoringSummary.implementedCount + '/' + scoringSummary.applicableControls + ' | High/Critical Gaps: ' + scoringSummary.criticalGapsCount + '\n' +
      'Assessed via https://securscore.netlify.app/';
    try {
      await navigator.clipboard.writeText(text);
      showToast('Posture summary copied to clipboard!');
    } catch {
      showToast('Could not copy summary.');
    }
  };

  const handleCreateWorkspace = (clone: boolean) => {
    const label = window.prompt(
      clone ? 'Enter name for cloned client/system workspace:' : 'Enter new client or system workspace name:',
      clone ? state.metadata.organizationName + ' (Copy)' : 'New Client Audit'
    );
    if (label !== null && label.trim()) {
      createWorkspace(label.trim(), clone);
      showToast(clone ? 'Workspace cloned.' : 'Created new workspace: ' + label.trim());
    }
  };

  const handleDeleteWorkspace = () => {
    if (window.confirm('Delete workspace "' + state.metadata.organizationName + '"? This cannot be undone.')) {
      deleteWorkspace(activeWorkspaceId);
      showToast('Workspace deleted.');
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      await importJson(file);
      showToast('Assessment JSON imported into current workspace.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to import JSON file.');
    }
  };

  const handleJumpToControl = (controlId: string) => {
    setHighlightedControlId(controlId);
    const el = document.getElementById('control-' + controlId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setHighlightedControlId(null), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        selectedFramework={state.selectedFramework}
        onSelectFramework={setSelectedFramework}
        crossWalkEnabled={state.crossWalkEnabled}
        onToggleCrossWalk={setCrossWalkEnabled}
        metadata={state.metadata}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        onSelectWorkspace={selectWorkspace}
        onCreateWorkspace={handleCreateWorkspace}
        onDeleteWorkspace={handleDeleteWorkspace}
        onOpenMetadata={() => setIsMetadataOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)} onOpenScanner={() => setIsScannerOpen(true)} onOpenRoi={() => setIsRoiOpen(true)}
        onCopySummary={handleCopySummary}
        onExportJson={exportJson}
        onImportJson={handleImportJson}
        onExportCsv={exportCsv}
        onLoadDemo={() => {
          loadSampleDemo();
          showToast('Loaded sample enterprise posture data across all 10 frameworks.');
        }}
        onReset={() => {
          if (window.confirm('Clear all assessment responses in this workspace?')) {
            resetAudit();
            showToast('Workspace responses cleared.');
          }
        }}
      />

      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toastMessage}
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <ExecutiveDashboard
          framework={activeFramework}
          summary={scoringSummary}
          onJumpToControl={handleJumpToControl}
        />

        <ControlMatrix
          framework={activeFramework}
          selectedTier={selectedTier}
          onSelectTier={setSelectedTier}
          assessments={state.assessments}
          onUpdateControl={updateControl}
          highlightedControlId={highlightedControlId}
        />

        <PrintReportView
          framework={activeFramework}
          selectedTier={selectedTier}
          controls={scopedControls}
          metadata={state.metadata}
          summary={scoringSummary}
          assessments={state.assessments}
        />
      </main>

      <RiskRoiModal isOpen={isRoiOpen} onClose={() => setIsRoiOpen(false)} summary={scoringSummary} frameworkName={activeFramework.name} organizationName={state.metadata.organizationName} /><DomainScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} onApplyFindings={handleApplyScanFindings} /><QuickStartModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <MetadataModal
        isOpen={isMetadataOpen}
        metadata={state.metadata}
        onUpdate={updateMetadata}
        onClose={() => setIsMetadataOpen(false)}
      />
    </div>
  );
}

export default App;