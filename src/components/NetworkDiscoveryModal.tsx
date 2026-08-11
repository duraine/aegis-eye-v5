import React, { useState } from 'react';
import {
  X,
  Network,
  Globe,
  Wifi,
  WifiOff,
  Clock,
  Search,
  Loader2,
  Server,
} from 'lucide-react';
import type { ScanResult, HostInfo } from '../types';

interface NetworkDiscoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (subnet: string) => Promise<ScanResult | null>;
}

const NetworkDiscoveryModal: React.FC<NetworkDiscoveryModalProps> = ({ isOpen, onClose, onScan }) => {
  const [subnet, setSubnet] = useState('192.168.1.0/24');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');

  const handleScan = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await onScan(subnet);
      if (data) setResult(data);
      else setError('Scan returned no data.');
    } catch (e: any) {
      setError(e?.message || 'Network scan failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl shadow-black/60 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <Globe className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 font-sans">Network Discovery</h2>
              <p className="text-[10px] text-slate-500 font-mono">ARP scan — live hosts, MAC vendors, open ports</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* Input Row */}
          <div className="flex items-center gap-2">
            <div className="flex-1 relative">
              <Network className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
              <input
                type="text"
                value={subnet}
                onChange={(e) => setSubnet(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                placeholder="e.g. 192.168.1.0/24, 10.0.0.0/8"
                className="w-full pl-9 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder:text-slate-600 font-mono focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
              />
            </div>
            <button
              onClick={handleScan}
              disabled={loading || !subnet.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-blue-600/20"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              {loading ? 'Scanning...' : 'Scan'}
            </button>
          </div>

          {/* Quick Subnets */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[9px] text-slate-600 font-mono mr-1">Quick:</span>
            {['192.168.1.0/24', '192.168.0.0/24', '10.0.0.0/24', '172.16.0.0/24'].map((s) => (
              <button
                key={s}
                onClick={() => setSubnet(s)}
                className={`px-2 py-0.5 rounded text-[9px] font-mono transition-all ${
                  subnet === s
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                    : 'bg-slate-800 text-slate-500 hover:text-slate-300 border border-slate-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-950/30 border border-red-900/40 rounded-lg p-3 text-xs text-red-400 font-mono">
              {error}
            </div>
          )}

          {/* Results */}
          {result && (
            <div className="space-y-3">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-slate-100 font-mono">{result.alive}</div>
                  <div className="text-[9px] text-slate-500 uppercase mt-0.5">
                    <Wifi className="w-3 h-3 inline text-emerald-400 mr-0.5" />
                    Alive
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-slate-100 font-mono">{result.dead}</div>
                  <div className="text-[9px] text-slate-500 uppercase mt-0.5">
                    <WifiOff className="w-3 h-3 inline text-red-400 mr-0.5" />
                    Dead
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-slate-100 font-mono">{result.scanned}</div>
                  <div className="text-[9px] text-slate-500 uppercase mt-0.5">
                    <Server className="w-3 h-3 inline text-slate-400 mr-0.5" />
                    Scanned
                  </div>
                </div>
              </div>

              {/* Host Table */}
              {result.hosts.length > 0 && (
                <div className="overflow-x-auto border border-slate-800 rounded-lg">
                  <table className="w-full text-left font-mono text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-500 border-b border-slate-800">
                        <th className="py-2 px-3">IP</th>
                        <th className="py-2 px-3">MAC</th>
                        <th className="py-2 px-3">Vendor</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3">Latency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {result.hosts.map((host, i) => (
                        <tr key={i} className="hover:bg-slate-800/30">
                          <td className="py-2 px-3 text-slate-300 font-semibold">{host.ip}</td>
                          <td className="py-2 px-3 text-slate-400">{host.mac || '—'}</td>
                          <td className="py-2 px-3 text-slate-500">{host.vendor || 'Unknown'}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                                host.status === 'alive'
                                  ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800'
                                  : host.status === 'dead'
                                  ? 'bg-red-950/40 text-red-400 border-red-800'
                                  : 'bg-slate-800 text-slate-400 border-slate-700'
                              }`}
                            >
                              {host.status === 'alive' ? (
                                <Wifi className="w-2.5 h-2.5" />
                              ) : host.status === 'dead' ? (
                                <WifiOff className="w-2.5 h-2.5" />
                              ) : (
                                <Clock className="w-2.5 h-2.5" />
                              )}
                              {host.status}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-400">
                            {host.latency > 0 ? `${host.latency}ms` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* AI Enrichment Badge */}
              {result.aiEnriched && (
                <div className="text-[10px] text-emerald-400 font-mono bg-emerald-950/20 border border-emerald-800/30 rounded px-2 py-1 inline-block">
                  Gemini AI Enriched
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 px-5 py-2.5 flex items-center justify-between text-[10px] font-mono">
          <span className="text-slate-600">Aegis Eye v5 — Pillar 1: Network Discovery</span>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default NetworkDiscoveryModal;
