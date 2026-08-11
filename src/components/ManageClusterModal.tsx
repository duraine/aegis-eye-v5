import React, { useState } from 'react';
import { X, Plus, Server, HardDrive, Cpu, LayoutGrid, Shield, Check } from 'lucide-react';
import type { ClusterInfo } from '../types';

interface ManageClusterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateCluster: (cluster: ClusterInfo) => void;
  existingCluster?: ClusterInfo | null;
}

const DEFAULT_REGIONS = ['us-east', 'us-west', 'eu-west', 'ap-southeast', 'us-central'];

const ManageClusterModal: React.FC<ManageClusterModalProps> = ({
  isOpen,
  onClose,
  onCreateCluster,
  existingCluster,
}) => {
  const [name, setName] = useState(existingCluster?.name || '');
  const [region, setRegion] = useState(existingCluster?.region || 'us-east');
  const [datacenter, setDatacenter] = useState(existingCluster?.datacenter || '');
  const [hostCount, setHostCount] = useState(existingCluster?.hostCount || 4);
  const [totalCpuGHz, setTotalCpuGHz] = useState(existingCluster?.totalCpuGHz || 128);
  const [totalRamGb, setTotalRamGb] = useState(existingCluster?.totalRamGb || 1024);
  const [totalStorageTb, setTotalStorageTb] = useState(existingCluster?.totalStorageTb || 24);
  const [haEnabled, setHaEnabled] = useState(existingCluster?.haEnabled ?? true);
  const [drsEnabled, setDrsEnabled] = useState(existingCluster?.drsEnabled ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !datacenter.trim()) return;

    const cluster: ClusterInfo = {
      id: existingCluster?.id || `cl-${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString(36)}`,
      name: name.trim(),
      region,
      datacenter: datacenter.trim(),
      vCenterVersion: '8.0.2',
      hostCount,
      totalCpuGHz,
      totalRamGb,
      totalStorageTb,
      usedCpuPercent: 0,
      usedRamPercent: 0,
      usedStoragePercent: 0,
      vmCount: 0,
      runningVmCount: 0,
      status: 'Healthy',
      vms: existingCluster?.vms || [],
      haEnabled,
      drsEnabled,
      lastDRSync: new Date().toISOString(),
    };

    onCreateCluster(cluster);
    onClose();
    // Reset form
    setName('');
    setDatacenter('');
    setHostCount(4);
    setTotalCpuGHz(128);
    setTotalRamGb(1024);
    setTotalStorageTb(24);
    setHaEnabled(true);
    setDrsEnabled(true);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl shadow-black/60 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
              <Server className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 font-sans">
                {existingCluster ? 'Edit Cluster' : 'Create Cluster'}
              </h2>
              <p className="text-[10px] text-slate-500 font-mono">
                {existingCluster ? 'Modify cluster configuration' : 'Register a new vSphere cluster'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Name */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-sans">
              Cluster Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. NYC-Financial-Prod"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 placeholder:text-slate-600 font-mono focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20"
              required
            />
          </div>

          {/* Region + Datacenter */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-sans">
                Region
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 font-mono focus:outline-none focus:border-violet-500/50 appearance-none cursor-pointer"
              >
                {DEFAULT_REGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-sans">
                Datacenter
              </label>
              <input
                type="text"
                value={datacenter}
                onChange={(e) => setDatacenter(e.target.value)}
                placeholder="e.g. NYC-DC1"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 placeholder:text-slate-600 font-mono focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20"
                required
              />
            </div>
          </div>

          {/* Resources */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-sans">
              Resources
            </label>
            <div className="grid grid-cols-3 gap-2">
              <div className="relative">
                <Cpu className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                <input
                  type="number"
                  value={totalCpuGHz}
                  onChange={(e) => setTotalCpuGHz(Number(e.target.value))}
                  min={1}
                  className="w-full pl-7 pr-2 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 font-mono focus:outline-none focus:border-violet-500/50"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] text-slate-600 font-mono">GHz</span>
              </div>
              <div className="relative">
                <HardDrive className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                <input
                  type="number"
                  value={totalRamGb}
                  onChange={(e) => setTotalRamGb(Number(e.target.value))}
                  min={1}
                  className="w-full pl-7 pr-2 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 font-mono focus:outline-none focus:border-violet-500/50"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] text-slate-600 font-mono">GB</span>
              </div>
              <div className="relative">
                <LayoutGrid className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                <input
                  type="number"
                  value={totalStorageTb}
                  onChange={(e) => setTotalStorageTb(Number(e.target.value))}
                  min={1}
                  className="w-full pl-7 pr-2 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 font-mono focus:outline-none focus:border-violet-500/50"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] text-slate-600 font-mono">TB</span>
              </div>
            </div>
          </div>

          {/* Host Count */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-sans">
              ESXi Host Count
            </label>
            <input
              type="number"
              value={hostCount}
              onChange={(e) => setHostCount(Number(e.target.value))}
              min={1}
              max={64}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 font-mono focus:outline-none focus:border-violet-500/50"
            />
          </div>

          {/* Features */}
          <div className="space-y-2.5">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-sans">
              vSphere Features
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <div
                className={`w-9 h-5 rounded-full relative transition-all ${haEnabled ? 'bg-emerald-600' : 'bg-slate-700'}`}
                onClick={() => setHaEnabled(!haEnabled)}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${haEnabled ? 'left-4.5' : 'left-0.5'}`} style={{ left: haEnabled ? 'calc(100% - 1.125rem)' : '0.125rem' }} />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-300 group-hover:text-slate-200 font-sans">
                  High Availability (HA)
                </div>
                <div className="text-[9px] text-slate-600 font-mono">Automatic VM restart on host failure</div>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <div
                className={`w-9 h-5 rounded-full relative transition-all ${drsEnabled ? 'bg-emerald-600' : 'bg-slate-700'}`}
                onClick={() => setDrsEnabled(!drsEnabled)}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all`} style={{ left: drsEnabled ? 'calc(100% - 1.125rem)' : '0.125rem' }} />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-300 group-hover:text-slate-200 font-sans">
                  Distributed Resource Scheduler (DRS)
                </div>
                <div className="text-[9px] text-slate-600 font-mono">Automatic VM load balancing</div>
              </div>
            </label>
          </div>

          {/* Status Preview */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
              <Cpu className="w-3 h-3 text-slate-600" /> {totalCpuGHz} GHz
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
              <HardDrive className="w-3 h-3 text-slate-600" /> {totalRamGb} GB RAM
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
              <LayoutGrid className="w-3 h-3 text-slate-600" /> {totalStorageTb} TB
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
              <Shield className="w-3 h-3 text-slate-600" /> {hostCount} hosts
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!name.trim() || !datacenter.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-violet-600/20 font-sans"
          >
            {existingCluster ? (
              <>
                <Check className="w-4 h-4" />
                Update Cluster
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                Create Cluster
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="border-t border-slate-800 px-5 py-2.5 text-[10px] font-mono text-slate-600">
          Aegis Eye v5 — Cluster Management
        </div>
      </div>
    </div>
  );
};

export default ManageClusterModal;
