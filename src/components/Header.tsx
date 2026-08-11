import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  Eye,
  Network,
  Shield,
  Zap,
  Layers,
  Plus,
  Upload,
  Download,
  Monitor,
  Globe,
  Server,
  HardDrive,
  Activity,
  Wifi,
  WifiOff,
  X,
  ChevronDown,
} from 'lucide-react';
import type { ClusterInfo } from '../types';

interface HeaderProps {
  selectedWorkspace: string;
  setSelectedWorkspace: (ws: string) => void;
  clusters: ClusterInfo[];
  isAiActive: boolean;
  onNetworkDiscovery: () => void;
  onNewCluster: () => void;
  onUploadPreset: () => void;
  onInstallDesktop: () => void;
  onRunPatchAudit: () => void;
  onRunScan: () => void;
  onRunAnalyze: () => void;
  patchLoading: boolean;
  scanLoading: boolean;
  analyzeLoading: boolean;
}

const Header: React.FC<HeaderProps> = ({
  selectedWorkspace,
  setSelectedWorkspace,
  clusters,
  isAiActive,
  onNetworkDiscovery,
  onNewCluster,
  onUploadPreset,
  onInstallDesktop,
  onRunPatchAudit,
  onRunScan,
  onRunAnalyze,
  patchLoading,
  scanLoading,
  analyzeLoading,
}) => {
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) {
        setWsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const workspaceLabel = clusters.find((c) => c.id === selectedWorkspace)?.name || 'All Datacenters';

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 border-b border-slate-800 backdrop-blur-xl">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Eye className="w-5 h-5 text-white" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-base font-bold text-slate-100 tracking-tight leading-none">
              Aegis Eye
            </h1>
            <p className="text-[9px] text-slate-500 font-mono tracking-widest uppercase mt-0.5">
              Infrastructure Audit v5
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {/* Workspace Switcher */}
          <div className="relative" ref={wsRef}>
            <button
              onClick={() => setWsMenuOpen(!wsMenuOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-600 text-xs font-medium text-slate-300 transition-all"
            >
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              <span className="max-w-[100px] truncate hidden sm:inline">{workspaceLabel}</span>
              <ChevronDown className={`w-3 h-3 text-slate-500 transition-transform ${wsMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {wsMenuOpen && (
              <div className="absolute top-full right-0 mt-1 w-56 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl shadow-black/50 py-1 z-50">
                <button
                  onClick={() => { setSelectedWorkspace('all'); setWsMenuOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-xs font-mono transition-colors ${selectedWorkspace === 'all' ? 'bg-slate-800 text-blue-400' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
                >
                  🌐 All Datacenters
                </button>
                {clusters.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { setSelectedWorkspace(c.id); setWsMenuOpen(false); }}
                    className={`w-full text-left px-3 py-2 text-xs font-mono transition-colors flex items-center justify-between ${selectedWorkspace === c.id ? 'bg-slate-800 text-blue-400' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
                  >
                    <span>{c.name}</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${c.status === 'Healthy' ? 'bg-emerald-500' : c.status === 'Warning' ? 'bg-amber-500' : 'bg-red-500'}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="w-px h-5 bg-slate-800 hidden sm:block" />

          {/* Quick Action Buttons */}
          <button
            onClick={onRunScan}
            disabled={scanLoading}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-blue-600/50 hover:bg-blue-950/20 text-[10px] font-semibold text-slate-400 hover:text-blue-400 transition-all disabled:opacity-40"
            title="Network Discovery"
          >
            <Globe className="w-3 h-3" />
            <span className="hidden lg:inline">Scan</span>
          </button>

          <button
            onClick={onRunAnalyze}
            disabled={analyzeLoading}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-purple-600/50 hover:bg-purple-950/20 text-[10px] font-semibold text-slate-400 hover:text-purple-400 transition-all disabled:opacity-40"
            title="System Analysis"
          >
            <Activity className="w-3 h-3" />
            <span className="hidden lg:inline">Analyze</span>
          </button>

          <button
            onClick={onRunPatchAudit}
            disabled={patchLoading}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-950/30 border border-emerald-800/50 hover:border-emerald-600 hover:bg-emerald-950/50 text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 transition-all disabled:opacity-40 shadow-lg shadow-emerald-500/5"
            title="Run Patch Security Audit"
          >
            <Shield className="w-3 h-3" />
            <span className="hidden lg:inline">Patch Audit</span>
          </button>

          <button
            onClick={onNetworkDiscovery}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-600 text-[10px] font-semibold text-slate-400 hover:text-slate-200 transition-all"
            title="Open Network Discovery Modal"
          >
            <Network className="w-3 h-3" />
            <span className="hidden lg:inline">Discover</span>
          </button>

          <button
            onClick={onNewCluster}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-blue-600/50 text-[10px] font-semibold text-slate-400 hover:text-blue-400 transition-all"
            title="Create New Cluster"
          >
            <Plus className="w-3 h-3" />
            <span className="hidden lg:inline">Cluster</span>
          </button>

          <div className="w-px h-5 bg-slate-800 hidden sm:block" />

          <button
            onClick={onUploadPreset}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-600 text-[10px] font-semibold text-slate-400 hover:text-slate-200 transition-all"
            title="Upload Telemetry Preset"
          >
            <Upload className="w-3 h-3" />
          </button>

          <button
            onClick={onInstallDesktop}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-600 text-[10px] font-semibold text-slate-400 hover:text-slate-200 transition-all"
            title="Install Desktop App"
          >
            <Monitor className="w-3 h-3" />
          </button>

          {/* AI Status */}
          <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
            {isAiActive ? (
              <>
                <Wifi className="w-3 h-3 text-emerald-400" />
                <span className="text-[9px] font-mono text-emerald-400 hidden sm:inline">AI</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3 h-3 text-slate-600" />
                <span className="text-[9px] font-mono text-slate-600 hidden sm:inline">AI</span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
