import React from 'react';
import { Cpu, HardDrive, Zap, ChevronDown, ChevronUp, AlertTriangle, CheckCircle, DollarSign } from 'lucide-react';
import ReportViewer from './ReportViewer';
import type { ResourceProvisionResponse } from '../types';

interface Props {
  resourceData: ResourceProvisionResponse | null;
  isLoading: boolean;
  onRefresh: () => void;
  isAiActive: boolean;
}

const ResourceAnalyzer: React.FC<Props> = ({ resourceData, isLoading, onRefresh }) => {
  const [expanded, setExpanded] = React.useState(true);
  const r = resourceData?.resources;

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden" id="resource-audit">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-950/60">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-2 text-left group"
        >
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
          )}
          <Cpu className="w-4 h-4 text-amber-400" />
          <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-sans">
            Resource Provisioning Audit
          </h2>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            PILLAR 6
          </span>
        </button>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/30 hover:bg-amber-600/30 text-amber-400 text-[10px] font-semibold transition-all disabled:opacity-40"
        >
          {isLoading ? (
            <div className="w-3 h-3 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
          ) : (
            <Zap className="w-3 h-3" />
          )}
          {isLoading ? 'Scanning...' : 'Scan Resources'}
        </button>
      </div>

      {expanded && (
        <div className="p-5 space-y-4">
          {/* Status banner */}
          {r && (
            <div
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-mono ${
                r.overProvisioned
                  ? 'bg-red-950/20 border-red-900/30 text-red-400'
                  : 'bg-emerald-950/20 border-emerald-900/30 text-emerald-400'
              }`}
            >
              {r.overProvisioned ? (
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              ) : (
                <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
              )}
              <span>
                {r.overProvisioned
                  ? `⚠️ ${r.overallWastePercent}% of resources over-provisioned — ~$${r.estimatedMonthlySavings}/mo reclaimable`
                  : `✅ All resources optimally provisioned — no waste detected`}
              </span>
              <span className="ml-auto text-slate-600">{resourceData.hostname}</span>
            </div>
          )}

          {/* No data placeholder */}
          {!r && !isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <Cpu className="w-10 h-10 text-slate-700" />
              <p className="text-sm text-slate-500 font-mono">
                Run a resource scan to detect over-provisioned CPU, memory, and storage.
              </p>
              <p className="text-xs text-slate-600 font-mono max-w-md">
                Identifies servers with excess capacity — right-sizing recommendations with estimated monthly savings.
              </p>
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="flex items-center justify-center gap-3 py-10">
              <div className="w-6 h-6 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
              <span className="text-sm text-slate-400 font-mono">
                Collecting CPU, memory, and disk provisioning data...
              </span>
            </div>
          )}

          {/* Resource cards */}
          {r && !isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* CPU Card */}
              <ResourceCard
                icon={<Cpu className="w-4 h-4" />}
                label="CPU"
                subtitle={`${r.cpu.logicalCores} logical cores · ${r.cpu.sockets} socket(s)`}
                usagePercent={r.cpu.peakUsagePercent}
                isOver={r.cpu.isOverProvisioned}
                wastePercent={r.cpu.wastePercent}
                recommended={`${r.cpu.recommendedCores} cores`}
                reason={r.cpu.reason}
                savings={r.cpu.isOverProvisioned ? (r.cpu.logicalCores - r.cpu.recommendedCores) * 50 : 0}
              />

              {/* Memory Card */}
              <ResourceCard
                icon={<Zap className="w-4 h-4" />}
                label="Memory"
                subtitle={`${r.memory.totalGb} GB total · ${r.memory.usedGb} GB used`}
                usagePercent={r.memory.usagePercent}
                isOver={r.memory.isOverProvisioned}
                wastePercent={r.memory.wastePercent}
                recommended={`${r.memory.recommendedGb} GB`}
                reason={r.memory.reason}
                savings={r.memory.isOverProvisioned ? (r.memory.totalGb - r.memory.recommendedGb) * 10 : 0}
              />

              {/* Disk Card */}
              <ResourceCard
                icon={<HardDrive className="w-4 h-4" />}
                label="Storage"
                subtitle={`${r.disks.length} volume(s)`}
                usagePercent={Math.round(
                  r.disks.reduce((s, d) => s + d.usagePercent, 0) / Math.max(1, r.disks.length)
                )}
                isOver={r.disks.some((d) => d.isOverProvisioned)}
                wastePercent={Math.round(
                  r.disks.filter((d) => d.isOverProvisioned).reduce((s, d) => s + d.wastePercent, 0) /
                    Math.max(1, r.disks.filter((d) => d.isOverProvisioned).length)
                )}
                recommended={r.disks.length > 0 ? `${r.disks[0].recommendedGb} GB` : 'N/A'}
                reason={r.disks.map((d) => `${d.drive}: ${d.reason}`).join('\n')}
                savings={r.disks
                  .filter((d) => d.isOverProvisioned)
                  .reduce((s, d) => s + (d.totalGb - d.recommendedGb) * 0.05, 0)}
              />
            </div>
          )}

          {/* Disk detail breakdown */}
          {r && r.disks.length > 0 && !isLoading && (
            <div className="mt-3">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-sans">
                Volume Breakdown
              </h3>
              <div className="space-y-1.5">
                {r.disks.map((disk) => (
                  <div
                    key={disk.drive}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-950/50 border border-slate-800 text-xs"
                  >
                    <HardDrive className="w-3 h-3 text-slate-500 flex-shrink-0" />
                    <span className="font-mono text-slate-300 w-8">{disk.drive}</span>
                    {disk.label && (
                      <span className="text-slate-600 truncate max-w-[120px]">{disk.label}</span>
                    )}
                    <div className="flex-1 mx-2">
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            disk.isOverProvisioned ? 'bg-red-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(disk.usagePercent, 100)}%` }}
                        />
                      </div>
                    </div>
                    <span className="font-mono text-slate-400 tabular-nums w-10 text-right">
                      {disk.usagePercent}%
                    </span>
                    <span className="font-mono text-slate-500 w-20 text-right">
                      {disk.usedGb}/{disk.totalGb}GB
                    </span>
                    {disk.isOverProvisioned && (
                      <span className="text-[10px] text-red-400 font-semibold whitespace-nowrap">
                        ⚠️ -{disk.wastePercent}% waste
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Markdown report (collapsible) */}
          {resourceData?.rawMarkdownReport && !isLoading && (
            <div className="mt-2">
              <ReportViewer
                markdownContent={resourceData.rawMarkdownReport}
                title="Resource Provisioning Report"
                aiEnriched={resourceData.aiEnriched}
                aiError={resourceData.aiError}
                onRegenerate={onRefresh}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
};

// ─── Resource Card Subcomponent ───
const ResourceCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  subtitle: string;
  usagePercent: number;
  isOver: boolean;
  wastePercent: number;
  recommended: string;
  reason: string;
  savings: number;
}> = ({ icon, label, subtitle, usagePercent, isOver, wastePercent, recommended, reason, savings }) => {
  const barColor = isOver ? 'bg-red-500' : usagePercent > 80 ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <div
      className={`p-4 rounded-lg border transition-all ${
        isOver
          ? 'bg-red-950/10 border-red-900/40'
          : 'bg-slate-950/50 border-slate-800'
      }`}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={isOver ? 'text-red-400' : 'text-amber-400'}>{icon}</span>
          <span className="text-xs font-bold text-slate-300 font-sans">{label}</span>
        </div>
        {isOver ? (
          <span className="text-[9px] font-bold text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20 font-mono">
            OVER
          </span>
        ) : (
          <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 font-mono">
            OPTIMAL
          </span>
        )}
      </div>

      {/* Subtitle */}
      <p className="text-[10px] text-slate-500 font-mono mb-2">{subtitle}</p>

      {/* Usage bar */}
      <div className="mb-2">
        <div className="flex justify-between text-[10px] font-mono mb-1">
          <span className="text-slate-500">Usage</span>
          <span className={isOver ? 'text-red-400' : 'text-slate-400'}>{usagePercent}%</span>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${Math.min(usagePercent, 100)}%` }}
          />
        </div>
      </div>

      {/* Recommendation */}
      <div className="text-[10px] font-mono space-y-0.5">
        <div className="flex justify-between">
          <span className="text-slate-600">Recommend:</span>
          <span className={isOver ? 'text-red-300' : 'text-slate-400'}>{recommended}</span>
        </div>
        {isOver && (
          <>
            <div className="flex justify-between">
              <span className="text-slate-600">Waste:</span>
              <span className="text-red-400">~{wastePercent}% idle</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Savings:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-0.5">
                <DollarSign className="w-2.5 h-2.5" />
                {savings}/mo
              </span>
            </div>
          </>
        )}
        <p className="text-slate-600 mt-1 leading-relaxed">{reason}</p>
      </div>
    </div>
  );
};

export default ResourceAnalyzer;
