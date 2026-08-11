import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Shield, ShieldAlert, RefreshCw, Terminal, Sparkles, AlertOctagon, Check, HardDrive } from 'lucide-react';
import type { PatchAuditResponse } from '../types';

interface PatchAuditProps {
  patchAudit: PatchAuditResponse | null;
  isLoading: boolean;
  onRefresh: () => void;
  isAiActive: boolean;
}

export default function PatchAudit({ patchAudit, isLoading, onRefresh, isAiActive }: PatchAuditProps) {
  const [activeTab, setActiveTab] = useState<'kev' | 'critical' | 'summary' | 'raw'>('kev');

  if (!patchAudit && !isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg mt-6 p-12 text-center">
        <Shield className="h-12 w-12 text-slate-600 mx-auto mb-4" />
        <h3 className="text-slate-400 font-sans font-bold text-lg mb-2">Patch Security Audit — Pillar 5</h3>
        <p className="text-slate-500 text-sm font-mono mb-6">Run a scan to audit installed KBs, missing CVEs, and CISA KEV alerts.</p>
        <button
          onClick={onRefresh}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-medium text-xs rounded-lg transition-all cursor-pointer"
        >
          Run Patch Scan
        </button>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg mt-6" id="patch-security-panel">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-950 px-5 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-2">
          <Shield className="h-5 w-5 text-emerald-400" />
          <h3 className="font-sans font-bold text-slate-100 uppercase tracking-wider text-sm flex items-center gap-1.5">
            Patch Security Audit <Sparkles className="h-4 w-4 text-emerald-400" />
          </h3>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-mono">
          <button
            onClick={() => setActiveTab('kev')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer ${activeTab === 'kev' ? 'bg-red-950/40 text-red-300 border border-red-800 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            KEV Alerts {patchAudit?.summary.kevCount ? `(${patchAudit.summary.kevCount})` : ''}
          </button>
          <button
            onClick={() => setActiveTab('critical')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer ${activeTab === 'critical' ? 'bg-slate-800 text-white font-bold border border-slate-700' : 'text-slate-400 hover:text-white'}`}
          >
            Critical Missing
          </button>
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer ${activeTab === 'summary' ? 'bg-slate-800 text-white font-bold border border-slate-700' : 'text-slate-400 hover:text-white'}`}
          >
            Summary
          </button>
          <button
            onClick={() => setActiveTab('raw')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer ${activeTab === 'raw' ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-800 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Full Report
          </button>
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded cursor-pointer disabled:opacity-50"
          >
            {isLoading ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Terminal className="h-3 w-3" />}
            {isLoading ? 'Scanning...' : 'Scan'}
          </button>
        </div>
      </div>

      {/* AI Fallback Banner */}
      {!isAiActive && patchAudit && (
        <div className="bg-amber-950/25 border-b border-amber-900/30 px-5 py-3.5 flex items-start gap-3.5">
          <div className="p-1.5 bg-amber-500/10 rounded text-amber-500 border border-amber-500/20 flex-shrink-0 mt-0.5 animate-pulse">
            <AlertOctagon className="h-4 w-4" />
          </div>
          <div className="text-xs">
            <span className="font-sans font-bold text-amber-400 block uppercase tracking-wider text-[10px] mb-0.5">
              {patchAudit.aiError === 'QUOTA_EXCEEDED' ? 'GEMINI QUOTA EXCEEDED' : patchAudit.aiError === 'SERVICE_UNAVAILABLE' ? 'GEMINI SERVICE UNAVAILABLE' : 'DETERMINISTIC OFFLINE MODE'}
            </span>
            <span className="text-slate-350 font-sans leading-normal">
              Running offline baseline calculations. Set GEMINI_API_KEY in Settings {'>'} Secrets for AI-enhanced reports.
            </span>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="p-12 flex flex-col items-center justify-center text-slate-500 font-mono text-sm">
          <RefreshCw className="h-8 w-8 text-emerald-400 animate-spin mb-3" />
          <span>Running patch security audit... (enumerating KBs, fetching MSRC/CISA data, cross-referencing CVEs)</span>
        </div>
      ) : patchAudit ? (
        <div className="p-6">
          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-slate-100 font-mono">{patchAudit.summary.installedCount}</div>
              <div className="text-[10px] text-slate-500 uppercase mt-1">KBs Installed</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-amber-400 font-mono">{patchAudit.summary.missingCount}</div>
              <div className="text-[10px] text-slate-500 uppercase mt-1">Missing Patches</div>
            </div>
            <div className="bg-slate-950 border border-red-900/50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-red-400 font-mono">{patchAudit.summary.kevCount}</div>
              <div className="text-[10px] text-slate-500 uppercase mt-1">KEV Alerts</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-red-400 font-mono">{patchAudit.summary.criticalMissingCount}</div>
              <div className="text-[10px] text-slate-500 uppercase mt-1">Critical CVSS 9+</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-slate-100 font-mono">{patchAudit.summary.totalCvesTracked}</div>
              <div className="text-[10px] text-slate-500 uppercase mt-1">CVEs Tracked</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-xs font-bold font-mono text-slate-300 truncate">{patchAudit.summary.lastPatchDate}</div>
              <div className="text-[10px] text-slate-500 uppercase mt-1">Last Patch</div>
            </div>
          </div>

          {/* Host Info & Reboot */}
          <div className="flex items-center justify-between mb-4 text-xs font-mono text-slate-400">
            <span>
              Host: <strong className="text-slate-200">{patchAudit.hostname}</strong> —
              {patchAudit.osInfo.caption} {patchAudit.osInfo.version}
            </span>
            {patchAudit.summary.rebootPending && (
              <span className="bg-amber-950/40 border border-amber-800 text-amber-400 px-2 py-0.5 rounded animate-pulse">
                REBOOT REQUIRED
              </span>
            )}
          </div>

          {/* KEV Alerts Tab */}
          {activeTab === 'kev' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <h4 className="text-slate-100 font-sans font-bold text-sm">CISA KEV — Actively Exploited Vulnerabilities</h4>
                <span className="text-[11px] font-mono bg-red-950 text-red-400 px-2 py-0.5 rounded border border-red-800">
                  {patchAudit.kevAlerts.length} ACTIVE THREATS
                </span>
              </div>
              {patchAudit.kevAlerts.length === 0 ? (
                <div className="bg-emerald-950/20 border border-emerald-800/50 p-4 rounded-lg text-emerald-400 text-xs font-mono flex items-center space-x-2">
                  <Check className="h-5 w-5" />
                  <span>No KEV-confirmed exploits detected. System is not exposed to known active threats.</span>
                </div>
              ) : (
                patchAudit.kevAlerts.map((alert, idx) => (
                  <div key={idx} className="bg-slate-950 p-4 rounded-lg border border-red-900/40 hover:border-red-800/60 font-mono text-xs">
                    <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-red-950 border border-red-800 text-red-400 font-black px-1.5 py-0.5 rounded text-[10px]">KEV</span>
                        <span className="text-slate-200 font-bold">{alert.cve}</span>
                        {alert.knownRansomware && (
                          <span className="bg-red-900/60 text-red-200 text-[9px] px-1 py-0.5 rounded font-bold">RANSOMWARE</span>
                        )}
                      </div>
                      <span className="text-slate-400">
                        CVSS <span className="text-red-400 font-bold">{alert.cvss}</span> — Fix: <span className="text-emerald-400">{alert.kb}</span>
                      </span>
                    </div>
                    <p className="text-slate-400 mb-1">{alert.title}</p>
                    {alert.vendorProject && (
                      <p className="text-slate-500 text-[10px]">Vendor: {alert.vendorProject} | Added to KEV: {alert.dateAdded}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Critical Missing Tab */}
          {activeTab === 'critical' && (
            <div className="space-y-3">
              <h4 className="text-slate-100 font-sans font-bold text-sm pb-2 border-b border-slate-800">
                Critical Missing Patches (CVSS {'>='} 9.0)
              </h4>
              {patchAudit.missingPatches.filter(p => p.cvssMax >= 9.0).length === 0 ? (
                <div className="bg-emerald-950/20 border border-emerald-800/50 p-4 rounded-lg text-emerald-400 text-xs font-mono flex items-center space-x-2">
                  <Check className="h-5 w-5" />
                  <span>No critical-severity patches missing.</span>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-800 rounded-lg">
                  <table className="w-full text-left font-mono text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <th className="py-2 px-3">KB</th>
                        <th className="py-2 px-3">CVSS</th>
                        <th className="py-2 px-3">CVEs</th>
                        <th className="py-2 px-3">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {patchAudit.missingPatches.filter(p => p.cvssMax >= 9.0).map((p, i) => (
                        <tr key={i} className="hover:bg-slate-800/30">
                          <td className="py-2 px-3 text-emerald-400 font-bold">{p.kb}</td>
                          <td className="py-2 px-3"><span className="text-red-400 font-bold">{p.cvssMax}</span></td>
                          <td className="py-2 px-3 text-slate-400">{p.cves.slice(0, 3).join(', ')}{p.cves.length > 3 ? ` +${p.cves.length - 3}` : ''}</td>
                          <td className="py-2 px-3 text-slate-300 max-w-md truncate">{p.title}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Summary Tab */}
          {activeTab === 'summary' && (
            <div className="space-y-4">
              <h4 className="text-slate-100 font-sans font-bold text-sm pb-2 border-b border-slate-800">Install Priority Matrix</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-red-950/20 border border-red-800/50 rounded-lg p-4">
                  <div className="text-red-400 font-bold font-mono text-sm mb-1">EMERGENCY</div>
                  <div className="text-2xl font-bold text-red-300 font-mono">{patchAudit.kevAlerts.length}</div>
                  <div className="text-[10px] text-slate-500 mt-1">KEV-Confirmed (Actively Exploited)</div>
                </div>
                <div className="bg-amber-950/20 border border-amber-800/50 rounded-lg p-4">
                  <div className="text-amber-400 font-bold font-mono text-sm mb-1">CRITICAL</div>
                  <div className="text-2xl font-bold text-amber-300 font-mono">{patchAudit.missingPatches.filter(p => p.cvssMax >= 9.0).length}</div>
                  <div className="text-[10px] text-slate-500 mt-1">CVSS {'>='} 9.0 (RCE Risk)</div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                  <div className="text-slate-400 font-bold font-mono text-sm mb-1">HIGH</div>
                  <div className="text-2xl font-bold text-slate-300 font-mono">{patchAudit.missingPatches.filter(p => p.cvssMax >= 7.0 && p.cvssMax < 9.0).length}</div>
                  <div className="text-[10px] text-slate-500 mt-1">CVSS 7.0-8.9</div>
                </div>
              </div>
            </div>
          )}

          {/* Raw Markdown Report */}
          {activeTab === 'raw' && (
            <div className="prose prose-invert max-w-none text-slate-300 text-xs font-sans leading-relaxed">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  PATCH SECURITY INTELLIGENCE REPORT
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(patchAudit.rawMarkdownReport);
                    alert('Patch audit report copied to clipboard!');
                  }}
                  className="px-2.5 py-1 hover:bg-slate-800 font-mono text-[10px] border border-slate-700 text-slate-300 hover:text-white rounded cursor-pointer"
                >
                  Copy Report
                </button>
              </div>
              <div className="markdown-body p-4 bg-slate-950 rounded-lg border border-slate-800/80 max-h-[500px] overflow-y-auto">
                <ReactMarkdown>{patchAudit.rawMarkdownReport}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
