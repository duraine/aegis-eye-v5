import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Plus,
  Trash2,
  Maximize2,
  ChevronDown,
  Power,
  PowerOff,
  Pause,
  Server,
  MoreVertical,
  X,
} from 'lucide-react';
import type { VmTelemetry } from '../types';

interface VmTableProps {
  vms: VmTelemetry[];
  selectedWorkspace: string;
  onAddVm: () => void;
  onDecommission: (vmId: string) => void;
  onResize: (vmId: string) => void;
  onUpdateVm: (vmId: string, updates: Partial<VmTelemetry>) => void;
}

const VmTable: React.FC<VmTableProps> = ({ vms, selectedWorkspace, onAddVm, onDecommission, onResize, onUpdateVm }) => {
  const [search, setSearch] = useState('');
  const [filterState, setFilterState] = useState<'all' | 'running' | 'stopped' | 'zombie'>('all');
  const [sortKey, setSortKey] = useState<keyof VmTelemetry>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [actionMenu, setActionMenu] = useState<string | null>(null);

  const filteredVms = useMemo(() => {
    let result = selectedWorkspace === 'all' ? vms : vms.filter((v) => v.clusterId === selectedWorkspace);

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          v.ipAddress.includes(q) ||
          v.clusterName.toLowerCase().includes(q) ||
          v.osType.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }

    if (filterState === 'running') result = result.filter((v) => v.powerState === 'Running' && !v.isZombie);
    else if (filterState === 'stopped') result = result.filter((v) => v.powerState !== 'Running');
    else if (filterState === 'zombie') result = result.filter((v) => v.isZombie);

    result = [...result].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      }
      const aStr = String(aVal || '');
      const bStr = String(bVal || '');
      return sortDir === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
    });

    return result;
  }, [vms, selectedWorkspace, search, filterState, sortKey, sortDir]);

  const handleSort = (key: keyof VmTelemetry) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setActionMenu(null);
  };

  const powerStateIcon = (state: string) => {
    switch (state) {
      case 'Running':
        return <Power className="w-3 h-3 text-emerald-400" />;
      case 'Stopped':
        return <PowerOff className="w-3 h-3 text-red-400" />;
      case 'Paused':
        return <Pause className="w-3 h-3 text-amber-400" />;
      default:
        return <Server className="w-3 h-3 text-slate-500" />;
    }
  };

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden" id="vm-table">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-950 px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h3 className="font-sans font-bold text-slate-100 uppercase tracking-wider text-xs flex items-center gap-2">
          <Server className="w-4 h-4 text-blue-400" />
          VM Fleet — {filteredVms.length} Virtual Machines
        </h3>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search VMs..."
              className="pl-7 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500/50 w-44 font-mono"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2">
                <X className="w-3 h-3 text-slate-500 hover:text-slate-300" />
              </button>
            )}
          </div>

          {/* Filters */}
          {[
            { id: 'all' as const, label: 'All' },
            { id: 'running' as const, label: 'Running' },
            { id: 'stopped' as const, label: 'Stopped' },
            { id: 'zombie' as const, label: 'Zombie' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterState(f.id)}
              className={`px-2.5 py-1.5 rounded text-[10px] font-semibold transition-all ${
                filterState === f.id
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'bg-slate-800 text-slate-500 hover:text-slate-300 border border-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}

          {/* Add VM */}
          <button
            onClick={onAddVm}
            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-semibold transition-all shadow-lg shadow-emerald-600/20"
            title="Add Virtual Machine"
          >
            <Plus className="w-3 h-3" />
            Add VM
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead>
            <tr className="bg-slate-950/50 text-slate-500 border-b border-slate-800">
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-1">
                  Name {sortKey === 'name' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('clusterName')}>
                <div className="flex items-center gap-1">
                  Cluster {sortKey === 'clusterName' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('powerState')}>
                <div className="flex items-center gap-1">
                  State {sortKey === 'powerState' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('cpuUsagePercent')}>
                <div className="flex items-center gap-1">
                  CPU {sortKey === 'cpuUsagePercent' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('ramGb')}>
                <div className="flex items-center gap-1">
                  RAM {sortKey === 'ramGb' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('storageGb')}>
                <div className="flex items-center gap-1">
                  Storage {sortKey === 'storageGb' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('costPerMonth')}>
                <div className="flex items-center gap-1">
                  Cost/mo {sortKey === 'costPerMonth' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort('lifecyclePhase')}>
                <div className="flex items-center gap-1">
                  Lifecycle {sortKey === 'lifecyclePhase' && <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />}
                </div>
              </th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {filteredVms.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-600">
                  <Server className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No VMs match the current filters.
                </td>
              </tr>
            ) : (
              filteredVms.map((vm) => (
                <tr
                  key={vm.id}
                  className={`hover:bg-slate-800/30 transition-colors ${
                    vm.isZombie ? 'bg-red-950/10' : ''
                  }`}
                >
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      {powerStateIcon(vm.powerState)}
                      <div>
                        <div className="text-slate-200 font-semibold">{vm.name}</div>
                        <div className="text-[9px] text-slate-600">{vm.ipAddress}</div>
                      </div>
                      {vm.isZombie && (
                        <span className="bg-red-950 text-red-400 text-[8px] px-1 py-0.5 rounded border border-red-800 font-bold">
                          ZOMBIE
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">{vm.clusterName}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        vm.powerState === 'Running'
                          ? 'text-emerald-400'
                          : vm.powerState === 'Stopped'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {powerStateIcon(vm.powerState)}
                      {vm.powerState}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            vm.cpuUsagePercent > 85
                              ? 'bg-red-500'
                              : vm.cpuUsagePercent > 60
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, vm.cpuUsagePercent)}%` }}
                        />
                      </div>
                      <span className="text-slate-400 w-8 text-right">{vm.cpuUsagePercent.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            vm.ramUsagePercent > 85 ? 'bg-red-500' : vm.ramUsagePercent > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, vm.ramUsagePercent)}%` }}
                        />
                      </div>
                      <span className="text-slate-400 w-8 text-right">{vm.ramUsagePercent.toFixed(0)}%</span>
                    </div>
                    <div className="text-[9px] text-slate-600">{vm.ramGb} GB</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            vm.storageUsagePercent > 85 ? 'bg-red-500' : vm.storageUsagePercent > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, vm.storageUsagePercent)}%` }}
                        />
                      </div>
                      <span className="text-slate-400 w-8 text-right">{vm.storageUsagePercent.toFixed(0)}%</span>
                    </div>
                    <div className="text-[9px] text-slate-600">{vm.storageGb} / {vm.provisionedGb} GB</div>
                  </td>
                  <td className={`py-2.5 px-3 font-bold ${vm.isZombie ? 'text-red-400' : 'text-slate-300'}`}>
                    ${vm.costPerMonth}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        vm.lifecyclePhase === 'Decommissioning'
                          ? 'bg-red-950 text-red-400 border border-red-800'
                          : vm.lifecyclePhase === 'Maintenance'
                          ? 'bg-amber-950 text-amber-400 border border-amber-800'
                          : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      }`}
                    >
                      {vm.lifecyclePhase}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right relative">
                    <button
                      onClick={() => setActionMenu(actionMenu === vm.id ? null : vm.id)}
                      className="p-1 hover:bg-slate-700 rounded transition-colors"
                    >
                      <MoreVertical className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                    {actionMenu === vm.id && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl shadow-black/50 py-1 z-40">
                        <button
                          onClick={() => { onResize(vm.id); setActionMenu(null); }}
                          className="w-full text-left px-3 py-1.5 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-slate-200 font-mono flex items-center gap-2"
                        >
                          <Maximize2 className="w-3 h-3" />
                          Resize
                        </button>
                        <button
                          onClick={() => { onDecommission(vm.id); setActionMenu(null); }}
                          className="w-full text-left px-3 py-1.5 text-[10px] text-red-400 hover:bg-red-950/30 hover:text-red-300 font-mono flex items-center gap-2"
                        >
                          <Trash2 className="w-3 h-3" />
                          Decommission
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Summary */}
      <div className="border-t border-slate-800 bg-slate-950 px-4 py-2 flex items-center justify-between text-[10px] font-mono text-slate-600">
        <span>
          {filteredVms.length} of {vms.length} VMs displayed
        </span>
        <span>
          Zombie cost: ${filteredVms.filter((v) => v.isZombie).reduce((s, v) => s + v.costPerMonth, 0).toLocaleString()}/mo
        </span>
      </div>
    </section>
  );
};

export default VmTable;
