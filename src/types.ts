// ============================================================
// Aegis Eye v5 — Type Definitions
// ============================================================

// --- Network Discovery (Pillar 1) ---

export interface ScanResult {
  success: boolean;
  scanned: number;
  alive: number;
  dead: number;
  unknown: number;
  hosts: HostInfo[];
  rawMarkdownReport: string;
  aiEnriched?: boolean;
  aiError?: string;
  scan_id?: string;
}

export interface HostInfo {
  ip: string;
  name: string;
  mac: string;
  vendor: string;
  status: 'alive' | 'dead' | 'unknown';
  latency: number;
  openPorts: number[];
  osGuess: string;
  httpTitle: string;
}

// --- System Analysis (Pillar 2) ---

export interface AnalyzeResult {
  success: boolean;
  hostname: string;
  system: SystemInfo;
  services: ServiceInfo[];
  vulnerabilities: Vulnerability[];
  rawMarkdownReport: string;
  aiEnriched?: boolean;
  aiError?: string;
}

export interface SystemInfo {
  hostname: string;
  os: string;
  build: string;
  uptime: string;
  cpu: string;
  ramTotal: number;
  ramUsed: number;
  diskTotal: number;
  diskUsed: number;
  lastBoot: string;
}

export interface ServiceInfo {
  name: string;
  displayName: string;
  status: string;
  startType: string;
  account: string;
  path: string;
}

export interface Vulnerability {
  type: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  title: string;
  description: string;
  remediation: string;
  cve?: string;
}

// --- AI Chat (Pillar 3) ---

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface ChatResponse {
  success: boolean;
  message: string;
  error?: string;
}

// --- Report Viewer Types ---

export interface ReportViewerProps {
  markdownContent: string;
  title: string;
  aiEnriched?: boolean;
  aiError?: string;
  isLoading?: boolean;
  onRegenerate?: () => void;
}

// --- VM Telemetry & Cluster (Pillar 4) ---

export interface VmTelemetry {
  id: string;
  name: string;
  powerState: 'Running' | 'Stopped' | 'Paused' | 'Unknown';
  osType: string;
  osVersion: string;
  cpuCores: number;
  cpuUsagePercent: number;
  ramGb: number;
  ramUsagePercent: number;
  storageGb: number;
  storageUsagePercent: number;
  provisionedGb: number;
  ipAddress: string;
  clusterId: string;
  clusterName: string;
  hypervisor: string;
  lastBackup: string;
  tags: string[];
  uptimeDays: number;
  costPerMonth: number;
  isZombie: boolean;
  zombieReason?: string;
  lifecycleDays: number;
  lifecyclePhase: 'Provisioning' | 'Operational' | 'Maintenance' | 'Decommissioning' | 'Retired';
  recommendedAction: string;
}

export interface ClusterInfo {
  id: string;
  name: string;
  region: string;
  datacenter: string;
  vCenterVersion: string;
  hostCount: number;
  totalCpuGHz: number;
  totalRamGb: number;
  totalStorageTb: number;
  usedCpuPercent: number;
  usedRamPercent: number;
  usedStoragePercent: number;
  vmCount: number;
  runningVmCount: number;
  status: 'Healthy' | 'Warning' | 'Critical' | 'Offline';
  vms: VmTelemetry[];
  haEnabled: boolean;
  drsEnabled: boolean;
  lastDRSync: string;
}

export interface TelemetryPreset {
  id: string;
  label: string;
  description: string;
  endpoint: string;
  method: string;
  body?: object;
  clusters?: ClusterInfo[];
  vms?: VmTelemetry[];
}

// --- Analysis Response (Pillar 4) ---

export interface AnalysisResponse {
  success: boolean;
  executiveSummary: string;
  zombieSummary: string;
  capacityPrediction: string;
  lifecycleReport: string;
  rawMarkdownReport: string;
  aiEnriched?: boolean;
  aiError?: string;
}

// --- Preset Entry (Quick Action) ---

export interface PresetEntry {
  id: string;
  label: string;
  description: string;
  endpoint: string;
  method: string;
  body?: object;
}

// ============================================================
// Patch Security Audit (Pillar 5) — New interfaces
// ============================================================

export interface PatchAuditResponse {
  success: boolean;
  hostname: string;
  osInfo: { caption: string; version: string; build: string };
  summary: PatchSummary;
  installedKbs: string[];
  missingPatches: PatchGap[];
  kevAlerts: KevAlert[];
  rawMarkdownReport: string;
  aiEnriched?: boolean;
  aiError?: string;
}

export interface PatchSummary {
  installedCount: number;
  missingCount: number;
  kevCount: number;
  criticalMissingCount: number;
  totalCvesTracked: number;
  lastPatchDate: string;
  rebootPending: boolean;
}

export interface PatchGap {
  kb: string;
  title: string;
  severity: string;
  cvssMax: number;
  cves: string[];
  productNames: string[];
  dateReleased: string;
}

export interface KevAlert {
  cve: string;
  cvss: number;
  kb: string;
  title: string;
  dateAdded: string;
  vendorProject: string;
  knownRansomware: boolean;
}

// ============================================================
// Resource Provisioning Audit (Pillar 6)
// ============================================================

export interface ResourceProvision {
  hostname: string;
  scanTime: string;
  cpu: CpuProvision;
  memory: MemoryProvision;
  disks: DiskProvision[];
  overProvisioned: boolean;
  overallWastePercent: number;
  estimatedMonthlySavings: number;
}

export interface CpuProvision {
  model: string;
  logicalCores: number;
  sockets: number;
  cores: number;
  currentUsagePercent: number;
  peakUsagePercent: number;
  isOverProvisioned: boolean;
  wastePercent: number;
  recommendedCores: number;
  reason: string;
}

export interface MemoryProvision {
  totalGb: number;
  usedGb: number;
  freeGb: number;
  usagePercent: number;
  isOverProvisioned: boolean;
  wastePercent: number;
  recommendedGb: number;
  reason: string;
}

export interface DiskProvision {
  drive: string;
  label: string;
  totalGb: number;
  usedGb: number;
  freeGb: number;
  usagePercent: number;
  isOverProvisioned: boolean;
  wastePercent: number;
  recommendedGb: number;
  reason: string;
}

export interface ResourceProvisionResponse {
  success: boolean;
  hostname: string;
  scanTime: string;
  resources: ResourceProvision;
  rawMarkdownReport: string;
  aiEnriched?: boolean;
  aiError?: string;
}
