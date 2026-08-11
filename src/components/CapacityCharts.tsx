import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { HardDrive, Server, TrendingUp, DollarSign, Zap, Skull } from 'lucide-react';
import type { ClusterInfo, VmTelemetry } from '../types';

interface CapacityChartsProps {
  clusters: ClusterInfo[];
  vms: VmTelemetry[];
  selectedWorkspace: string;
}

const CHART_COLORS = {
  emerald: '#10b981',
  blue: '#3b82f6',
  amber: '#f59e0b',
  red: '#ef4444',
  violet: '#8b5cf6',
  slate: '#64748b',
  cyan: '#06b6d4',
};

const CapacityCharts: React.FC<CapacityChartsProps> = ({ clusters, vms, selectedWorkspace }) => {
  const filteredVms = useMemo(() => {
    if (selectedWorkspace === 'all') return vms;
    return vms.filter((v) => v.clusterId === selectedWorkspace);
  }, [vms, selectedWorkspace]);

  const filteredClusters = useMemo(() => {
    if (selectedWorkspace === 'all') return clusters;
    return clusters.filter((c) => c.id === selectedWorkspace);
  }, [clusters, selectedWorkspace]);

  const zombies = useMemo(() => filteredVms.filter((v) => v.isZombie), [filteredVms]);
  const zombieCost = useMemo(() => zombies.reduce((sum, v) => sum + v.costPerMonth, 0), [zombies]);

  // Storage runway: project when storage hits 90%
  const storageData = useMemo(() => {
    return filteredClusters.map((c) => {
      const totalStorageGb = c.vms.reduce((s, v) => s + v.storageGb, 0);
      const usedStorageGb = c.vms.reduce((s, v) => s + (v.storageGb * v.storageUsagePercent) / 100, 0);
      const growthRatePercent = 3; // estimated 3% monthly growth
      const monthsTo90 = ((90 - c.usedStoragePercent) / growthRatePercent).toFixed(1);
      return {
        name: c.name.length > 18 ? c.name.substring(0, 16) + '...' : c.name,
        totalTb: (totalStorageGb / 1024).toFixed(1),
        usedTb: (usedStorageGb / 1024).toFixed(1),
        percent: c.usedStoragePercent,
        monthsTo90: Math.max(0, parseFloat(monthsTo90)),
      };
    });
  }, [filteredClusters]);

  // CPU/RAM utilization per cluster
  const resourceData = useMemo(() => {
    return filteredClusters.map((c) => ({
      name: c.name.length > 16 ? c.name.substring(0, 14) + '..' : c.name,
      cpu: c.usedCpuPercent,
      ram: c.usedRamPercent,
      storage: c.usedStoragePercent,
    }));
  }, [filteredClusters]);

  // VM cost breakdown
  const costData = useMemo(() => {
    const running = filteredVms.filter((v) => v.powerState === 'Running' && !v.isZombie).reduce((s, v) => s + v.costPerMonth, 0);
    const zombieCostTotal = zombies.reduce((s, v) => s + v.costPerMonth, 0);
    const stopped = filteredVms.filter((v) => v.powerState !== 'Running').reduce((s, v) => s + v.costPerMonth * 0.3, 0);
    return [
      { name: 'Active', value: parseFloat(running.toFixed(0)), color: CHART_COLORS.emerald },
      { name: 'Zombie', value: parseFloat(zombieCostTotal.toFixed(0)), color: CHART_COLORS.red },
      { name: 'Stopped', value: parseFloat(stopped.toFixed(0)), color: CHART_COLORS.slate },
    ].filter((d) => d.value > 0);
  }, [filteredVms, zombies]);

  // VM count by lifecycle phase
  const lifecycleData = useMemo(() => {
    const phases: Record<string, number> = {};
    for (const v of filteredVms) {
      phases[v.lifecyclePhase] = (phases[v.lifecyclePhase] || 0) + 1;
    }
    return Object.entries(phases).map(([phase, count]) => ({ name: phase, count }));
  }, [filteredVms]);

  const totalMonthlyCost = useMemo(
    () => filteredVms.reduce((s, v) => s + v.costPerMonth, 0),
    [filteredVms],
  );

  return (
    <section className="space-y-5" id="capacity-charts">
      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {/* Total VMs */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 hover:border-slate-700 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <Server className="w-4 h-4 text-blue-400" />
            <span className="text-[10px] text-slate-500 font-mono uppercase">Total VMs</span>
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{filteredVms.length}</div>
          <div className="text-[10px] text-slate-600 mt-0.5">
            {filteredVms.filter((v) => v.powerState === 'Running').length} running
          </div>
        </div>

        {/* Monthly Cost */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 hover:border-slate-700 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] text-slate-500 font-mono uppercase">Monthly Cost</span>
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">
            ${(totalMonthlyCost / 1000).toFixed(1)}K
          </div>
          <div className="text-[10px] text-slate-600 mt-0.5">
            ${totalMonthlyCost.toLocaleString()}/mo
          </div>
        </div>

        {/* Zombie VMs */}
        <div className={`bg-slate-900 border rounded-xl p-3.5 hover:border-slate-700 transition-all ${zombies.length > 0 ? 'border-red-900/40 glow-red' : 'border-slate-800'}`}>
          <div className="flex items-center gap-2 mb-2">
            <Skull className={`w-4 h-4 ${zombies.length > 0 ? 'text-red-400' : 'text-slate-600'}`} />
            <span className="text-[10px] text-slate-500 font-mono uppercase">Zombies</span>
          </div>
          <div className={`text-2xl font-bold font-mono ${zombies.length > 0 ? 'text-red-400' : 'text-slate-600'}`}>
            {zombies.length}
          </div>
          <div className={`text-[10px] mt-0.5 ${zombies.length > 0 ? 'text-red-500' : 'text-slate-600'}`}>
            ${zombieCost.toLocaleString()}/mo wasted
          </div>
        </div>

        {/* Avg CPU */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 hover:border-slate-700 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span className="text-[10px] text-slate-500 font-mono uppercase">Avg CPU</span>
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">
            {(filteredVms.reduce((s, v) => s + v.cpuUsagePercent, 0) / Math.max(1, filteredVms.length)).toFixed(0)}%
          </div>
          <div className="text-[10px] text-slate-600 mt-0.5">Across fleet</div>
        </div>

        {/* Cluster Count */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 hover:border-slate-700 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-violet-400" />
            <span className="text-[10px] text-slate-500 font-mono uppercase">Clusters</span>
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{filteredClusters.length}</div>
          <div className="text-[10px] text-slate-600 mt-0.5">
            {filteredClusters.filter((c) => c.status === 'Healthy').length} healthy
          </div>
        </div>

        {/* Total Storage */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 hover:border-slate-700 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <HardDrive className="w-4 h-4 text-cyan-400" />
            <span className="text-[10px] text-slate-500 font-mono uppercase">Storage</span>
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">
            {filteredClusters.reduce((s, c) => s + c.totalStorageTb, 0).toFixed(0)} TB
          </div>
          <div className="text-[10px] text-slate-600 mt-0.5">
            {filteredClusters.reduce((s, c) => s + (c.totalStorageTb * c.usedStoragePercent) / 100, 0).toFixed(0)} TB used
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Resource Utilization */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-4 font-sans">
            Cluster Resource Utilization
          </h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={resourceData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} domain={[0, 100]} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Bar dataKey="cpu" name="CPU %" fill={CHART_COLORS.blue} radius={[3, 3, 0, 0]} />
              <Bar dataKey="ram" name="RAM %" fill={CHART_COLORS.violet} radius={[3, 3, 0, 0]} />
              <Bar dataKey="storage" name="Storage %" fill={CHART_COLORS.cyan} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Cost Breakdown Pie */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-4 font-sans">
            Monthly Cost Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={costData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
                dataKey="value"
              >
                {costData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
                formatter={(value: number) => [`$${value.toLocaleString()}/mo`, undefined]}
              />
              <Legend
                wrapperStyle={{ fontSize: '10px' }}
                formatter={(value: string) => <span className="text-slate-400">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Storage Runway */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-4 font-sans flex items-center gap-2">
          <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
          Storage Runway Analysis
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500">
                <th className="py-2 px-3 font-medium">Cluster</th>
                <th className="py-2 px-3 font-medium">Total</th>
                <th className="py-2 px-3 font-medium">Used</th>
                <th className="py-2 px-3 font-medium">Usage %</th>
                <th className="py-2 px-3 font-medium">Months → 90%</th>
                <th className="py-2 px-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {storageData.map((row, i) => (
                <tr key={i} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 text-slate-300">{row.name}</td>
                  <td className="py-2.5 px-3 text-slate-400">{row.totalTb} TB</td>
                  <td className="py-2.5 px-3 text-slate-400">{row.usedTb} TB</td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            row.percent > 85 ? 'bg-red-500' : row.percent > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, row.percent)}%` }}
                        />
                      </div>
                      <span className={row.percent > 85 ? 'text-red-400' : row.percent > 70 ? 'text-amber-400' : 'text-emerald-400'}>
                        {row.percent}%
                      </span>
                    </div>
                  </td>
                  <td className={`py-2.5 px-3 ${row.monthsTo90 < 3 ? 'text-red-400 font-bold' : row.monthsTo90 < 6 ? 'text-amber-400' : 'text-slate-400'}`}>
                    {row.monthsTo90} mo
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        row.percent > 85
                          ? 'bg-red-950 text-red-400 border border-red-800'
                          : row.percent > 70
                          ? 'bg-amber-950 text-amber-400 border border-amber-800'
                          : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      }`}
                    >
                      {row.percent > 85 ? 'CRITICAL' : row.percent > 70 ? 'WARNING' : 'HEALTHY'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zombie Savings Panel */}
      {zombies.length > 0 && (
        <div className="bg-slate-900 border border-red-900/30 rounded-xl p-4 glow-red">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-red-300 uppercase tracking-wider font-sans flex items-center gap-2">
              <Skull className="w-3.5 h-3.5" />
              Zombie VM Savings Opportunity
            </h3>
            <span className="text-xs font-mono text-red-400 bg-red-950/50 border border-red-800/50 px-2 py-0.5 rounded">
              ${zombieCost.toLocaleString()}/mo recoverable
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-red-900/20 text-red-500/70">
                  <th className="py-1.5 px-3 font-medium">VM</th>
                  <th className="py-1.5 px-3 font-medium">Cluster</th>
                  <th className="py-1.5 px-3 font-medium">CPU</th>
                  <th className="py-1.5 px-3 font-medium">RAM</th>
                  <th className="py-1.5 px-3 font-medium">Cost/mo</th>
                  <th className="py-1.5 px-3 font-medium">Reason</th>
                  <th className="py-1.5 px-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-900/10">
                {zombies.map((z) => (
                  <tr key={z.id} className="hover:bg-red-950/10">
                    <td className="py-2 px-3 text-slate-300 font-semibold">{z.name}</td>
                    <td className="py-2 px-3 text-slate-500">{z.clusterName}</td>
                    <td className="py-2 px-3 text-red-400">{z.cpuUsagePercent.toFixed(1)}%</td>
                    <td className="py-2 px-3 text-red-400">{z.ramUsagePercent.toFixed(1)}%</td>
                    <td className="py-2 px-3 text-red-400 font-bold">${z.costPerMonth}</td>
                    <td className="py-2 px-3 text-slate-400 max-w-[200px] truncate">{z.zombieReason}</td>
                    <td className="py-2 px-3">
                      <span className="bg-red-950/60 text-red-300 px-1.5 py-0.5 rounded text-[9px] border border-red-800/50">
                        DECOMMISSION
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export default CapacityCharts;
