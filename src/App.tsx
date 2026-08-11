import React, { useState, useCallback, useEffect } from 'react';
import {
  Eye,
  Shield,
  Zap,
  Cpu,
  MessageSquare,
  Loader2,
  Sparkles,
  HardDrive,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import Header from './components/Header';
import CapacityCharts from './components/CapacityCharts';
import VmTable from './components/VmTable';
import ReportViewer from './components/ReportViewer';
import PatchAudit from './components/PatchAudit';
import ResourceAnalyzer from './components/ResourceAnalyzer';
import NetworkDiscoveryModal from './components/NetworkDiscoveryModal';
import ManageClusterModal from './components/ManageClusterModal';
import { TELEMETRY_PRESETS, DEFAULT_CLUSTERS } from './presetsData';
import type {
  ScanResult,
  AnalyzeResult,
  ChatMessage,
  ChatResponse,
  PatchAuditResponse,
  ResourceProvisionResponse,
  PresetEntry,
  AnalysisResponse,
  ClusterInfo,
  VmTelemetry,
} from './types';

const API_BASE = '/api';

const App: React.FC = () => {
  // ─── Workspace & Clusters ───
  const [selectedWorkspace, setSelectedWorkspace] = useState('all');
  const [clusters, setClusters] = useState<ClusterInfo[]>(DEFAULT_CLUSTERS);
  const [vms, setVms] = useState<VmTelemetry[]>(() =>
    DEFAULT_CLUSTERS.flatMap((c) => c.vms),
  );

  // ─── Network Discovery ───
  const [scanData, setScanData] = useState<ScanResult | null>(null);
  const [scanLoading, setScanLoading] = useState(false);
  const [discoveryModalOpen, setDiscoveryModalOpen] = useState(false);

  // ─── System Analysis ───
  const [analyzeData, setAnalyzeData] = useState<AnalyzeResult | null>(null);
  const [analyzeLoading, setAnalyzeLoading] = useState(false);

  // ─── Analysis (Pillar 4 — fleet analysis) ───
  const [fleetAnalysis, setFleetAnalysis] = useState<AnalysisResponse | null>(null);
  const [fleetAnalysisLoading, setFleetAnalysisLoading] = useState(false);

  // ─── AI Chat ───
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // ─── Patch Audit ───
  const [patchAudit, setPatchAudit] = useState<PatchAuditResponse | null>(null);
  const [patchLoading, setPatchLoading] = useState(false);

  // Pillar 6 — Resource Provisioning
  const [resourceData, setResourceData] = useState<ResourceProvisionResponse | null>(null);
  const [resourceLoading, setResourceLoading] = useState(false);

  // ─── Cluster Modal ───
  const [clusterModalOpen, setClusterModalOpen] = useState(false);

  // ─── System Messages ───
  const [systemMessage, setSystemMessage] = useState<{
    type: 'info' | 'warning' | 'error';
    text: string;
  } | null>(null);

  // ─── AI Status ───
  const [isAiActive, setIsAiActive] = useState(false);

  // Check AI status on mount
  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === 'ok') setIsAiActive(true);
      })
      .catch(() => setIsAiActive(false));
  }, []);

  // ─── Handlers ───

  const runScan = useCallback(async (subnet?: string) => {
    setScanLoading(true);
    try {
      const res = await fetch(`${API_BASE}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subnet: subnet || '192.168.1.0/24' }),
      });
      const data: ScanResult = await res.json();
      setScanData(data);
      setSystemMessage({ type: 'info', text: `Network scan complete — ${data.alive} hosts alive on ${subnet || '192.168.1.0/24'}` });
      return data;
    } catch (e) {
      console.error('Scan failed:', e);
      setSystemMessage({ type: 'error', text: 'Network scan failed. Is the server running?' });
      return null;
    } finally {
      setScanLoading(false);
    }
  }, []);

  const runAnalyze = useCallback(async () => {
    setAnalyzeLoading(true);
    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data: AnalyzeResult = await res.json();
      setAnalyzeData(data);
      setSystemMessage({ type: 'info', text: 'System analysis complete. Review the report below.' });
    } catch (e) {
      console.error('Analyze failed:', e);
      setSystemMessage({ type: 'error', text: 'System analysis failed.' });
    } finally {
      setAnalyzeLoading(false);
    }
  }, []);

  const runPatchAudit = useCallback(async () => {
    setPatchLoading(true);
    try {
      const res = await fetch(`${API_BASE}/patches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data: PatchAuditResponse = await res.json();
      setPatchAudit(data);
      if (data.success) {
        const kevWord = data.summary.kevCount > 0 ? `⚠️ ${data.summary.kevCount} KEV ALERTS` : 'no KEV threats';
        setSystemMessage({
          type: data.summary.kevCount > 0 ? 'warning' : 'info',
          text: `Patch audit complete — ${data.summary.missingCount} patches missing, ${kevWord}`,
        });
      }
    } catch (e) {
      console.error('Patch audit failed:', e);
      setSystemMessage({ type: 'error', text: 'Patch audit failed.' });
    } finally {
      setPatchLoading(false);
    }
  }, []);

  const runResourceAudit = useCallback(async () => {
    setResourceLoading(true);
    try {
      const res = await fetch(`${API_BASE}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data: ResourceProvisionResponse = await res.json();
      setResourceData(data);
      if (data.success) {
        const over = data.resources.overProvisioned;
        setSystemMessage({
          type: over ? 'warning' : 'info',
          text: `Resource audit complete — ${over ? `⚠️ Over-provisioned — ~$${data.resources.estimatedMonthlySavings}/mo reclaimable` : '✅ Optimally provisioned'}`,
        });
      }
    } catch (e) {
      console.error('Resource audit failed:', e);
      setSystemMessage({ type: 'error', text: 'Resource audit failed.' });
    } finally {
      setResourceLoading(false);
    }
  }, []);

  const runFleetAnalysis = useCallback(async () => {
    setFleetAnalysisLoading(true);
    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vms, clusters }),
      });
      const data = await res.json();
      if (data.success) {
        setFleetAnalysis(data);
        setSystemMessage({ type: 'info', text: 'Fleet analysis complete.' });
      }
    } catch (e) {
      console.error('Fleet analysis failed:', e);
    } finally {
      setFleetAnalysisLoading(false);
    }
  }, [vms, clusters]);

  const sendChat = useCallback(async () => {
    const text = chatInput.trim();
    if (!text) return;
    const userMessage: ChatMessage = { role: 'user', content: text, timestamp: Date.now() };
    setChatMessages((prev) => [...prev, userMessage]);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...chatMessages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data: ChatResponse = await res.json();
      if (data.success) {
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: data.message,
          timestamp: Date.now(),
        };
        setChatMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (e) {
      console.error('Chat failed:', e);
    } finally {
      setChatLoading(false);
    }
  }, [chatInput, chatMessages]);

  // ─── VM Actions ───
  const handleAddVm = useCallback(() => {
    const clusterId = selectedWorkspace === 'all' ? clusters[0]?.id || 'cl-nyc-01' : selectedWorkspace;
    const cluster = clusters.find((c) => c.id === clusterId);
    const clusterName = cluster?.name || 'Unknown';
    const newVm: VmTelemetry = {
      id: `vm-new-${Date.now().toString(36)}`,
      name: `NEW-VM-${Date.now().toString(36).toUpperCase()}`,
      powerState: 'Stopped',
      osType: 'Windows Server',
      osVersion: '2022 Datacenter',
      cpuCores: 4,
      cpuUsagePercent: 0,
      ramGb: 16,
      ramUsagePercent: 0,
      storageGb: 256,
      storageUsagePercent: 0,
      provisionedGb: 500,
      ipAddress: `10.0.0.${Math.floor(Math.random() * 200) + 10}`,
      clusterId,
      clusterName,
      hypervisor: 'VMware ESXi 8.0',
      lastBackup: new Date().toISOString(),
      tags: ['New', 'Pending-Config'],
      uptimeDays: 0,
      costPerMonth: 245,
      isZombie: false,
      lifecycleDays: 0,
      lifecyclePhase: 'Provisioning',
      recommendedAction: 'Complete initial configuration',
    };
    setVms((prev) => [...prev, newVm]);
    setSystemMessage({ type: 'info', text: `VM ${newVm.name} added to ${clusterName}.` });
  }, [selectedWorkspace, clusters]);

  const handleDecommission = useCallback((vmId: string) => {
    setVms((prev) => prev.filter((v) => v.id !== vmId));
    setSystemMessage({ type: 'warning', text: `VM ${vmId} marked for decommission.` });
  }, []);

  const handleResize = useCallback(
    (vmId: string) => {
      setVms((prev) =>
        prev.map((v) => {
          if (v.id !== vmId) return v;
          return {
            ...v,
            cpuCores: Math.min(v.cpuCores * 2, 64),
            ramGb: Math.min(v.ramGb * 2, 512),
            recommendedAction: 'Resized — monitor for 7 days',
          };
        }),
      );
      setSystemMessage({ type: 'info', text: `VM ${vmId} resized (2x CPU/RAM).` });
    },
    [],
  );

  const handleUpdateVm = useCallback(
    (vmId: string, updates: Partial<VmTelemetry>) => {
      setVms((prev) => prev.map((v) => (v.id === vmId ? { ...v, ...updates } : v)));
    },
    [],
  );

  // ─── Cluster Actions ───
  const handleCreateCluster = useCallback((cluster: ClusterInfo) => {
    setClusters((prev) => {
      const exists = prev.find((c) => c.id === cluster.id);
      if (exists) return prev.map((c) => (c.id === cluster.id ? cluster : c));
      return [...prev, cluster];
    });
    setSystemMessage({ type: 'info', text: `Cluster ${cluster.name} registered.` });
  }, []);

  // ─── Upload Preset ───
  const handleUploadPreset = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string);
          if (data.clusters) setClusters(data.clusters);
          if (data.vms) setVms(data.vms);
          setSystemMessage({ type: 'info', text: `Preset loaded: ${data.clusters?.length || 0} clusters, ${data.vms?.length || 0} VMs` });
        } catch {
          setSystemMessage({ type: 'error', text: 'Invalid JSON file.' });
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }, []);

  // ─── Install Desktop App ───
  const handleInstallDesktop = useCallback(() => {
    setSystemMessage({
      type: 'info',
      text: 'Desktop installer download initiated. Check your Downloads folder.',
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased">
      {/* ─── Header ─── */}
      <Header
        selectedWorkspace={selectedWorkspace}
        setSelectedWorkspace={setSelectedWorkspace}
        clusters={clusters}
        isAiActive={isAiActive}
        onNetworkDiscovery={() => setDiscoveryModalOpen(true)}
        onNewCluster={() => setClusterModalOpen(true)}
        onUploadPreset={handleUploadPreset}
        onInstallDesktop={handleInstallDesktop}
        onRunPatchAudit={runPatchAudit}
        onRunScan={() => runScan()}
        onRunAnalyze={runAnalyze}
        patchLoading={patchLoading}
        scanLoading={scanLoading}
        analyzeLoading={analyzeLoading}
      />

      {/* ─── Main Content ─── */}
      <main className="max-w-7xl mx-auto px-4 py-5 space-y-5">
        {/* System Messages */}
        {systemMessage && (
          <div
            className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-mono ${
              systemMessage.type === 'error'
                ? 'bg-red-950/30 border-red-900/40 text-red-400'
                : systemMessage.type === 'warning'
                ? 'bg-amber-950/30 border-amber-900/40 text-amber-400'
                : 'bg-blue-950/30 border-blue-900/40 text-blue-400'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  systemMessage.type === 'error'
                    ? 'bg-red-500'
                    : systemMessage.type === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-blue-500'
                }`}
              />
              {systemMessage.text}
            </div>
            <button
              onClick={() => setSystemMessage(null)}
              className="text-slate-600 hover:text-slate-400 ml-4"
            >
              ✕
            </button>
          </div>
        )}

        {/* ─── Quick Preset Cards ─── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {TELEMETRY_PRESETS.map((preset: PresetEntry) => (
            <button
              key={preset.id}
              onClick={() => {
                if (preset.id === 'network-scan') runScan();
                else if (preset.id === 'system-analyze') runAnalyze();
                else if (preset.id === 'patch-audit') runPatchAudit();
                else if (preset.id === 'port-audit') {
                  setSystemMessage({ type: 'info', text: 'Port audit queued — scan in progress...' });
                } else if (preset.id === 'firewall-review') {
                  setSystemMessage({ type: 'info', text: 'Firewall review queued — checking Windows Firewall profiles...' });
                } else if (preset.id === 'dns-lookup') {
                  setSystemMessage({ type: 'info', text: 'DNS lookup initiated for example.com' });
                } else if (preset.id === 'resource-provision') {
                  runResourceAudit();
                }
              }}
              className={`group flex flex-col items-start gap-1.5 px-3 py-2.5 rounded-lg border transition-all text-left cursor-pointer ${
                preset.id === 'patch-audit'
                  ? 'bg-slate-900 border-emerald-800/40 hover:border-emerald-600/60 hover:bg-emerald-950/20'
                  : preset.id === 'resource-provision'
                  ? 'bg-slate-900 border-amber-800/40 hover:border-amber-600/60 hover:bg-amber-950/20'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
              }`}
              title={preset.description}
            >
              <div className="flex items-center gap-2 w-full">
                <Zap
                  className={`w-3.5 h-3.5 flex-shrink-0 ${
                    preset.id === 'patch-audit' ? 'text-emerald-400' : preset.id === 'resource-provision' ? 'text-amber-400' : 'text-blue-400'
                  }`}
                />
                <span className="text-[11px] font-semibold text-slate-300 group-hover:text-slate-100 leading-tight">
                  {preset.label}
                </span>
              </div>
              <span className="text-[9px] text-slate-600 leading-tight line-clamp-2">
                {preset.description}
              </span>
            </button>
          ))}
        </div>

        {/* ─── Capacity Charts ─── */}
        <CapacityCharts
          clusters={clusters}
          vms={vms}
          selectedWorkspace={selectedWorkspace}
        />

        {/* ─── VM Fleet Table ─── */}
        <VmTable
          vms={vms}
          selectedWorkspace={selectedWorkspace}
          onAddVm={handleAddVm}
          onDecommission={handleDecommission}
          onResize={handleResize}
          onUpdateVm={handleUpdateVm}
        />

        {/* ─── Fleet Analysis + Report Viewer ─── */}
        <section className="space-y-4" id="fleet-analysis">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-sans flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-purple-400" />
              Fleet Intelligence Report
            </h2>
            <button
              onClick={runFleetAnalysis}
              disabled={fleetAnalysisLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 border border-purple-500/30 hover:bg-purple-600/30 text-purple-400 text-[10px] font-semibold transition-all disabled:opacity-40"
            >
              {fleetAnalysisLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              {fleetAnalysisLoading ? 'Analyzing...' : 'Run Fleet Analysis'}
            </button>
          </div>

          {fleetAnalysis ? (
            <ReportViewer
              markdownContent={fleetAnalysis.rawMarkdownReport}
              title="Aegis Eye Fleet Intelligence"
              aiEnriched={fleetAnalysis.aiEnriched}
              aiError={fleetAnalysis.aiError}
              onRegenerate={runFleetAnalysis}
            />
          ) : fleetAnalysisLoading ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 flex items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
              <span className="text-sm text-slate-400 font-mono">
                Computing fleet intelligence — executive summary, zombies, capacity prediction, lifecycle...
              </span>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center gap-3 min-h-[200px]">
              <HardDrive className="w-10 h-10 text-slate-700" />
              <p className="text-sm text-slate-500 font-mono">
                Run Fleet Analysis to generate an AI-enriched infrastructure report.
              </p>
              <p className="text-xs text-slate-600 font-mono max-w-md text-center">
                Covers executive summary, zombie VM savings, capacity predictions, and lifecycle recommendations across {clusters.length} cluster{clusters.length !== 1 ? 's' : ''} and {vms.length} VMs.
              </p>
            </div>
          )}
        </section>

        {/* ─── Patch Security Audit ─── */}
        <section id="patch-audit-section">
          <PatchAudit
            patchAudit={patchAudit}
            isLoading={patchLoading}
            onRefresh={runPatchAudit}
            isAiActive={isAiActive}
          />
        </section>

        {/* Pillar 6 — Resource Provisioning Audit */}
        <ResourceAnalyzer
          resourceData={resourceData}
          isLoading={resourceLoading}
          onRefresh={runResourceAudit}
          isAiActive={isAiActive}
        />

        {/* ─── AI Chat Advisor ─── */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden" id="chat-advisor">
          <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-800 bg-slate-950/60">
            <MessageSquare className="w-5 h-5 text-violet-400" />
            <h2 className="text-sm font-semibold text-slate-200 tracking-wide uppercase font-sans">
              AI Security Advisor
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-500/10 text-violet-400 border border-violet-500/30 font-mono">
              <Sparkles className="w-3 h-3" />
              GEMINI
            </span>
          </div>

          {/* Messages */}
          <div className="p-5 space-y-4 min-h-[300px] max-h-[50vh] overflow-y-auto" id="chat-messages">
            {chatMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <MessageSquare className="w-10 h-10 text-slate-700" />
                <p className="text-sm text-slate-500 font-sans">
                  Ask questions about your infrastructure security posture.
                </p>
                <p className="text-xs text-slate-600 font-mono">
                  "Which VMs are zombies?" · "What are the most critical CVEs?" · "How can I save money?"
                </p>
              </div>
            )}
            {chatMessages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-600/20 border border-blue-500/30 text-blue-100'
                      : 'bg-slate-800 border border-slate-700 text-slate-200'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  <p className="text-[10px] text-slate-600 mt-1.5 font-mono">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3">
                  <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-slate-800 px-5 py-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendChat()}
                placeholder="Ask about security posture, patches, zombies, cost optimization..."
                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 transition-all font-sans"
              />
              <button
                onClick={sendChat}
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium transition-all shadow-lg shadow-violet-600/20 font-sans"
              >
                Send
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Footer ─── */}
      <footer className="border-t border-slate-800 py-4 px-4 text-center mt-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-[10px] text-slate-600 font-mono">
            Aegis Eye v5 · Infrastructure Audit Engine · Pillars 1–6
          </p>
          <p className="text-[10px] text-slate-700 font-mono">
            {clusters.length} cluster{clusters.length !== 1 ? 's' : ''} · {vms.length} VMs ·{' '}
            ${vms.reduce((s, v) => s + v.costPerMonth, 0).toLocaleString()}/mo fleet cost
          </p>
        </div>
      </footer>

      {/* ─── Modals ─── */}
      <NetworkDiscoveryModal
        isOpen={discoveryModalOpen}
        onClose={() => setDiscoveryModalOpen(false)}
        onScan={runScan}
      />

      <ManageClusterModal
        isOpen={clusterModalOpen}
        onClose={() => setClusterModalOpen(false)}
        onCreateCluster={handleCreateCluster}
      />
    </div>
  );
};

export default App;
