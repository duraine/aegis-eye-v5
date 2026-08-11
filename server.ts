// ============================================================
// Aegis Eye v5 — Express + Gemini Backend Server
// Pillars: 1) Network Discovery  2) System Analysis
//          3) AI Chat            4) Fleet Intelligence
//          5) Patch Security Audit
// ============================================================

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import type {
  PatchAuditResponse,
  PatchSummary,
  PatchGap,
  KevAlert,
} from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// --- Middleware ---
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(join(__dirname, 'dist')));

// --- Gemini Client ---
let geminiClient: any = null;

function getGeminiClient() {
  if (geminiClient) return geminiClient;
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (!apiKey) {
    console.log('[AegisEye] No Gemini API key — AI enrichment disabled');
    return null;
  }
  try {
    // Dynamic import for ESM compatibility
    import('@google/genai').then((mod) => {
      geminiClient = new mod.GoogleGenAI({ apiKey });
      console.log('[AegisEye] Gemini client initialized');
    }).catch((e) => {
      console.log('[AegisEye] Gemini import failed:', e.message);
    });
    return null; // async init — will be available next call
  } catch (e: any) {
    console.log('[AegisEye] Gemini init error:', e.message);
    return null;
  }
}

// Pre-init Gemini
getGeminiClient();

// ============================================================
// PWA — Manifest & Service Worker
// ============================================================
app.get('/manifest.json', (_req, res) => {
  res.json({
    name: 'Aegis Eye v5',
    short_name: 'AegisEye',
    description: 'Infrastructure Audit & Security Intelligence',
    start_url: '/',
    display: 'standalone',
    background_color: '#020617',
    theme_color: '#0f172a',
    icons: [
      {
        src: '/vite.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
      },
    ],
  });
});

app.get('/sw.js', (_req, res) => {
  res.type('application/javascript');
  res.send(`
const CACHE_NAME = 'aegis-eye-v5-cache';
const urlsToCache = ['/', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => response || fetch(event.request))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
});
  `.trim());
});

// ============================================================
// Presets Endpoint
// ============================================================
app.get('/api/presets', (_req, res) => {
  // Dynamic import to avoid circular dependency with the same file
  try {
    const presetsPath = join(__dirname, 'src', 'presetsData.ts');
    // Return a simple static response with preset metadata
    res.json({
      presets: [
        { id: 'network-scan', label: 'Network Discovery', endpoint: '/api/scan', method: 'POST' },
        { id: 'system-analyze', label: 'System Analysis', endpoint: '/api/analyze', method: 'POST' },
        { id: 'patch-audit', label: 'Patch Audit', endpoint: '/api/patches', method: 'POST' },
        { id: 'dns-lookup', label: 'DNS Lookup', endpoint: '/api/dns', method: 'POST' },
        { id: 'port-audit', label: 'Port Audit', endpoint: '/api/ports', method: 'POST' },
        { id: 'firewall-review', label: 'Firewall Review', endpoint: '/api/firewall', method: 'POST' },
      ],
    });
  } catch (e) {
    res.json({ presets: [] });
  }
});

// ============================================================
// Health Check
// ============================================================
app.get('/api/health', (_req, res) => {
  const ai = getGeminiClient();
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    hostname: os.hostname(),
    aiConnected: !!ai,
    version: '5.0.0',
  });
});

// ============================================================
// Pillar 1: Network Discovery
// ============================================================
app.post('/api/scan', async (req, res) => {
  try {
    const { subnet } = req.body || {};
    const targetSubnet = subnet || '192.168.1.0/24';
    const { execSync } = await import('child_process');

    console.log(`[AegisEye Scan] Scanning ${targetSubnet}...`);

    // Run arp -a as initial host discovery
    let rawReport = `# AegisEye Network Discovery Report\n**Subnet:** ${targetSubnet}\n**Timestamp:** ${new Date().toISOString()}\n\n`;
    const hosts: any[] = [];
    let aliveCount = 0;

    try {
      const arpOutput = execSync('arp -a', {
        timeout: 15000,
        encoding: 'utf-8',
      });
      const lines = arpOutput.split('\n').filter(Boolean);
      for (const line of lines) {
        const match = line.match(
          /(\d+\.\d+\.\d+\.\d+)\s+([0-9a-fA-F-]+)\s+(static|dynamic)/i,
        );
        if (match) {
          hosts.push({
            ip: match[1],
            mac: match[2].replace(/-/g, ':'),
            vendor: '',
            status: 'alive' as const,
            latency: 0,
            openPorts: [],
            osGuess: '',
            httpTitle: '',
          });
          aliveCount++;
        }
      }
    } catch (e) {
      console.log('[AegisEye Scan] ARP failed, using hostname fallback');
    }

    rawReport += `## Summary\n- Hosts Discovered: ${hosts.length}\n- Alive: ${aliveCount}\n\n`;
    if (hosts.length > 0) {
      rawReport += `## Hosts\n| IP | MAC | Status |\n|---|---|---|\n`;
      for (const h of hosts) {
        rawReport += `| ${h.ip} | ${h.mac} | ${h.status} |\n`;
      }
    }

    const result: any = {
      success: true,
      scanned: hosts.length,
      alive: aliveCount,
      dead: 0,
      unknown: 0,
      hosts,
      rawMarkdownReport: rawReport,
    };

    // Gemini enrichment
    const ai = getGeminiClient();
    if (ai && hosts.length > 0) {
      try {
        const prompt = `You are AegisEye Network Analyst. Summarize this network discovery scan concisely.

Hosts found: ${hosts.length} (all alive on ARP table)
Subnet: ${targetSubnet}

Provide a brief Markdown security assessment of the hosts found. Include IP, MAC, and any security concerns.`;
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        if (response?.text) {
          result.rawMarkdownReport = response.text;
          result.aiEnriched = true;
        }
      } catch (e: any) {
        result.aiEnriched = false;
        result.aiError =
          String(e?.message || '').includes('429') ||
          String(e?.message || '').includes('quota')
            ? 'QUOTA_EXCEEDED'
            : 'API_ERROR';
      }
    }

    res.json(result);
  } catch (error: any) {
    console.error('[AegisEye Scan] Fatal:', error);
    res.status(500).json({ success: false, error: 'Network scan failed.' });
  }
});

// ============================================================
// Pillar 2: System Analysis
// ============================================================
app.post('/api/analyze', async (req, res) => {
  try {
    const { vms, clusters } = req.body || {};
    const { execSync } = await import('child_process');

    // If VM/cluster data is passed, do fleet intelligence analysis
    if (vms && clusters && Array.isArray(vms) && Array.isArray(clusters)) {
      return runFleetAnalysis(req, res);
    }

    // Collect system info via PowerShell
    let systemInfo = '';
    try {
      systemInfo = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ComputerInfo | Select-Object CsName,OsName,OsBuildNumber,CsProcessors,CsTotalPhysicalMemory,OsLastBootUpTime | ConvertTo-Json -Compress"',
        { timeout: 15000, encoding: 'utf-8' },
      );
    } catch (e) {
      console.log('[AegisEye Analyze] ComputerInfo fallback failed');
      systemInfo = JSON.stringify({
        CsName: os.hostname(),
        OsName: 'Windows',
        OsBuildNumber: '',
        OsLastBootUpTime: new Date().toISOString(),
      });
    }

    // Get services
    let services: any[] = [];
    try {
      const svcOutput = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Service | Where-Object { $_.Status -eq \'Running\' } | Select-Object -First 20 Name,DisplayName,Status,StartType | ConvertTo-Json -Compress"',
        { timeout: 10000, encoding: 'utf-8' },
      );
      if (svcOutput && svcOutput.trim()) {
        const parsed = JSON.parse(svcOutput);
        services = Array.isArray(parsed) ? parsed : [parsed];
      }
    } catch (e) {
      console.log('[AegisEye Analyze] Service list failed');
    }

    // Build markdown report
    let rawReport = `# AegisEye System Analysis Report\n**Host:** ${os.hostname()}\n**Timestamp:** ${new Date().toISOString()}\n\n`;
    rawReport += `## System Info\n\`\`\`json\n${systemInfo}\n\`\`\`\n\n`;
    rawReport += `## Running Services (Top 20)\n`;
    if (services.length > 0) {
      for (const svc of services) {
        rawReport += `- **${svc.Name}** — ${svc.DisplayName} (${svc.Status}, ${svc.StartType})\n`;
      }
    } else {
      rawReport += `No service data available.\n`;
    }

    const result: any = {
      success: true,
      hostname: os.hostname(),
      system: {},
      services: services.map((s: any) => ({
        name: s.Name || '',
        displayName: s.DisplayName || '',
        status: s.Status || '',
        startType: s.StartType || '',
        account: '',
        path: '',
      })),
      vulnerabilities: [],
      rawMarkdownReport: rawReport,
    };

    // Gemini enrichment
    const ai = getGeminiClient();
    if (ai) {
      try {
        const prompt = `You are AegisEye System Analyst. Review this Windows system configuration.

Host: ${os.hostname()}
Running services: ${services.map((s: any) => s.Name).join(', ')}
System info: ${systemInfo}

Provide a concise security assessment of this host. Note any risky configurations observed.`;
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        if (response?.text) {
          result.rawMarkdownReport = response.text;
          result.aiEnriched = true;
        }
      } catch (e: any) {
        result.aiEnriched = false;
        result.aiError =
          String(e?.message || '').includes('429') ||
          String(e?.message || '').includes('quota')
            ? 'QUOTA_EXCEEDED'
            : 'API_ERROR';
      }
    }

    res.json(result);
  } catch (error: any) {
    console.error('[AegisEye Analyze] Fatal:', error);
    res.status(500).json({ success: false, error: 'System analysis failed.' });
  }
});

// ============================================================
// Pillar 4: Fleet Intelligence (embedded in /api/analyze)
// ============================================================
async function runFleetAnalysis(req: express.Request, res: express.Response) {
  try {
    const { vms, clusters } = req.body;

    const totalVms = vms.length;
    const runningVms = vms.filter((v: any) => v.powerState === 'Running').length;
    const zombies = vms.filter((v: any) => v.isZombie);
    const zombieCount = zombies.length;
    const zombieCost = zombies.reduce((s: number, v: any) => s + (v.costPerMonth || 0), 0);
    const totalMonthlyCost = vms.reduce((s: number, v: any) => s + (v.costPerMonth || 0), 0);

    // Capacity prediction: project storage growth
    const totalStorageTb = clusters.reduce((s: number, c: any) => s + (c.totalStorageTb || 0), 0);
    const avgStoragePct = clusters.reduce((s: number, c: any) => s + (c.usedStoragePercent || 0), 0) / Math.max(1, clusters.length);
    const monthsTo90 = avgStoragePct < 90 ? ((90 - avgStoragePct) / 3).toFixed(1) : '0';

    // Lifecycle breakdown
    const phaseMap: Record<string, number> = {};
    for (const v of vms) {
      phaseMap[v.lifecyclePhase] = (phaseMap[v.lifecyclePhase] || 0) + 1;
    }
    const lifecycleStr = Object.entries(phaseMap)
      .map(([phase, count]) => `- **${phase}**: ${count} VMs`)
      .join('\n');

    const executiveSummary = `Aegis Eye fleet intelligence covers ${clusters.length} cluster(s) with ${totalVms} VMs across ${Object.keys(phaseMap).length} lifecycle phases. Monthly spend: $${totalMonthlyCost.toLocaleString()}. ${zombieCount} zombie VMs identified wasting $${zombieCost.toLocaleString()}/mo.`;

    const zombieSummary = zombieCount === 0
      ? 'No zombie VMs detected. All VMs show normal utilization patterns.'
      : `${zombieCount} zombie VMs detected draining $${zombieCost.toLocaleString()}/mo:\n${zombies.map((z: any) => `- **${z.name}** — ${z.zombieReason} ($${z.costPerMonth}/mo)`).join('\n')}`;

    const capacityPrediction = `At current growth rate (~3%/mo), storage will reach 90% capacity in approximately ${monthsTo90} months. Total fleet storage: ${totalStorageTb} TB. Clusters at warning: ${clusters.filter((c: any) => c.usedStoragePercent > 70).length}.`;

    const lifecycleReport = `VM Lifecycle Distribution:\n${lifecycleStr}\n\nDecommissioning candidates: ${vms.filter((v: any) => v.lifecyclePhase === 'Decommissioning').length} VMs.`;

    const rawMarkdownReport = `# AegisEye Fleet Intelligence Report
**Generated:** ${new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC
**Fleet:** ${clusters.length} cluster(s) · ${totalVms} VMs · $${totalMonthlyCost.toLocaleString()}/mo

---

## Executive Summary
${executiveSummary}

---

## Zombie VM Detection
${zombieSummary}

---

## Capacity Prediction
${capacityPrediction}

---

## Lifecycle Report
${lifecycleReport}

---

## Recommended Actions
1. ${zombieCount > 0 ? `DECOMMISSION ${zombieCount} zombie VMs to recover $${zombieCost.toLocaleString()}/mo` : 'No immediate zombie action needed'}
2. ${clusters.filter((c: any) => c.usedStoragePercent > 70).length > 0 ? `Plan storage expansion for ${clusters.filter((c: any) => c.usedStoragePercent > 70).length} cluster(s) within ${monthsTo90} months` : 'Storage capacity adequate'}
3. Review lifecycle phases quarterly — ${vms.filter((v: any) => v.lifecyclePhase === 'Decommissioning').length} VMs pending decommission
`;

    const result: any = {
      success: true,
      executiveSummary,
      zombieSummary,
      capacityPrediction,
      lifecycleReport,
      rawMarkdownReport,
    };

    // Gemini enrichment
    const ai = getGeminiClient();
    if (ai) {
      try {
        const prompt = `You are AegisEye Fleet Intelligence Analyst. Review this VMware fleet data.

Fleet: ${clusters.length} clusters, ${totalVms} VMs
Monthly Cost: $${totalMonthlyCost.toLocaleString()}
Zombies: ${zombieCount} wasting $${zombieCost.toLocaleString()}/mo
Storage: ${totalStorageTb} TB total, ${avgStoragePct.toFixed(1)}% used

Zombie VMs:
${zombies.slice(0, 5).map((z: any) => `${z.name}: ${z.zombieReason} ($${z.costPerMonth}/mo)`).join('\n')}

Provide a concise, executive-level Markdown report covering:
1. Executive Summary (2 sentences)
2. Top 3 cost-saving recommendations
3. Capacity risk assessment
4. Lifecycle optimization suggestions

Be direct, technical, and actionable.`;
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        if (response?.text) {
          result.rawMarkdownReport = response.text;
          result.aiEnriched = true;
        }
      } catch (e: any) {
        result.aiEnriched = false;
        result.aiError =
          String(e?.message || '').includes('429') ||
          String(e?.message || '').includes('quota')
            ? 'QUOTA_EXCEEDED'
            : 'API_ERROR';
      }
    }

    res.json(result);
  } catch (error: any) {
    console.error('[AegisEye Fleet] Error:', error);
    res.status(500).json({ success: false, error: 'Fleet analysis failed.' });
  }
}

// ============================================================
// Pillar 3: AI Chat
// ============================================================
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body || {};
    if (!messages || !Array.isArray(messages)) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing messages array' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        success: false,
        error: 'Gemini API not configured. Set GEMINI_API_KEY.',
      });
    }

    const history = messages.map(
      (m: { role: string; content: string }) => ({
        role: m.role === 'assistant' ? 'model' : m.role,
        parts: [{ text: m.content }],
      }),
    );

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: history,
      config: {
        systemInstruction: {
          parts: [
            {
              text: 'You are AegisEye Security Analyst, an expert in Windows infrastructure security, patch management, vulnerability assessment, and network defense. You also advise on VMware virtualization, zombie VM detection, capacity planning, and cost optimization for enterprise datacenters. Provide concise, technical, actionable advice. Use Markdown formatting.',
            },
          ],
        },
      },
    });

    res.json({
      success: true,
      message: response.text || 'No response generated.',
    });
  } catch (error: any) {
    console.error('[AegisEye Chat] Error:', error);
    res
      .status(500)
      .json({ success: false, error: 'Chat request failed.' });
  }
});

// ============================================================
// Pillar 5: Patch Security Audit
// ============================================================
app.post('/api/patches', async (_req, res) => {
  try {
    // Run deterministic patch scan using PowerShell
    const { execSync } = await import('child_process');

    // Get installed KBs via Get-HotFix
    let installedKbs: string[] = [];
    try {
      const hotfixOutput = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-HotFix | Where-Object { $_.HotFixID -match \'^KB\\d+$\' } | Select-Object -ExpandProperty HotFixID | ConvertTo-Json"',
        { timeout: 15000, encoding: 'utf-8' },
      );
      if (hotfixOutput && hotfixOutput.trim()) {
        const parsed = JSON.parse(hotfixOutput);
        installedKbs = Array.isArray(parsed) ? parsed : [parsed];
      }
    } catch (e) {
      console.log('[AegisEye Patch] Get-HotFix failed, trying DISM fallback');
      try {
        const dismOutput = execSync(
          'dism /online /get-packages /format:table',
          { timeout: 30000, encoding: 'utf-8' },
        );
        const matches = dismOutput.match(/KB\d+/g);
        if (matches) installedKbs = [...new Set(matches)];
      } catch (e2) {
        console.log('[AegisEye Patch] DISM fallback also failed');
      }
    }

    // Get OS info
    let osInfo = { caption: 'Windows Server', version: '', build: '' };
    try {
      const osOutput = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version,BuildNumber | ConvertTo-Json -Compress"',
        { timeout: 10000, encoding: 'utf-8' },
      );
      if (osOutput && osOutput.trim()) {
        const parsed = JSON.parse(osOutput);
        osInfo = {
          caption: parsed.Caption || 'Windows',
          version: parsed.Version || '',
          build: parsed.BuildNumber || '',
        };
      }
    } catch (e) {
      console.log('[AegisEye Patch] OS info fetch failed');
    }

    // Check reboot status
    let rebootPending = false;
    try {
      const rebootCheck = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "if (Test-Path \'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\WindowsUpdate\\Auto Update\\RebootRequired\') { \'true\' } else { \'false\' }"',
        { timeout: 5000, encoding: 'utf-8' },
      );
      rebootPending = rebootCheck.trim() === 'true';
    } catch (e) {
      /* ignore */
    }

    // Get last patch date
    let lastPatchDate = 'Unknown';
    try {
      const dateOutput = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1 -ExpandProperty InstalledOn"',
        { timeout: 10000, encoding: 'utf-8' },
      );
      if (dateOutput && dateOutput.trim()) lastPatchDate = dateOutput.trim();
    } catch (e) {
      /* ignore */
    }

    // Fetch CISA KEV catalog
    let kevData: any[] = [];
    try {
      const kevRes = await fetch(
        'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
      );
      if (kevRes.ok) {
        const kev = await kevRes.json();
        kevData = kev.vulnerabilities || [];
      }
    } catch (e) {
      console.log('[AegisEye Patch] CISA KEV fetch failed');
    }

    // Fetch MSRC updates (last 6 months)
    const cveKbMap: Record<string, any> = {};
    try {
      const msrcUpdatesRes = await fetch(
        'https://api.msrc.microsoft.com/cvrf/v2.0/updates',
      );
      if (msrcUpdatesRes.ok) {
        const updates = await msrcUpdatesRes.json();
        const rollups = (updates.value || []).slice(0, 6); // last 6 months

        for (const rollup of rollups) {
          try {
            const cvrfRes = await fetch(
              `https://api.msrc.microsoft.com/cvrf/v2.0/documents/${rollup.ID}`,
            );
            if (!cvrfRes.ok) continue;
            const cvrf = await cvrfRes.json();

            const vulnerabilities = cvrf.Vulnerability || [];
            for (const vuln of vulnerabilities) {
              const cveId = vuln.CVE;
              const cvssSets = vuln.CVSSScoreSets?.CVSSScoreSet || [];
              let maxCvss = 0;
              for (const s of cvssSets) {
                const score = parseFloat(s.BaseScore);
                if (score > maxCvss) maxCvss = score;
              }

              const titleEl = vuln.Notes?.Note?.find(
                (n: any) => n.Type === 1 && n.Ordinal === 1,
              );
              const title = (
                titleEl?.Value ||
                vuln.Title?.Value ||
                cveId
              ).substring(0, 200);

              const remediations = vuln.Remediations?.Remediation || [];
              for (const rem of remediations) {
                const kbMatch = (
                  rem.Description?.Value || ''
                ).match(/KB\d+/);
                if (kbMatch) {
                  const kb = kbMatch[0];
                  if (!cveKbMap[kb]) {
                    cveKbMap[kb] = {
                      kb,
                      cves: [cveId],
                      cvssMax: maxCvss,
                      title,
                      severity: vuln.Severity || 'Unknown',
                      productNames: [],
                      dateReleased:
                        rem.Date || rollup.InitialReleaseDate || '',
                    };
                  } else {
                    if (!cveKbMap[kb].cves.includes(cveId))
                      cveKbMap[kb].cves.push(cveId);
                    if (maxCvss > cveKbMap[kb].cvssMax)
                      cveKbMap[kb].cvssMax = maxCvss;
                  }
                }
              }

              // Check for KB references in acknowledgment tags
              const ackTags =
                vuln.Acknowledgments?.Acknowledgment || [];
              for (const ack of ackTags) {
                const kbMatch = (ack.Name || '').match(/KB\d+/);
                if (kbMatch) {
                  const kb = kbMatch[0];
                  if (!cveKbMap[kb]) {
                    cveKbMap[kb] = {
                      kb,
                      cves: [cveId],
                      cvssMax: maxCvss,
                      title,
                      severity: vuln.Severity || 'Unknown',
                      productNames: [],
                      dateReleased:
                        rollup.InitialReleaseDate || '',
                    };
                  }
                }
              }
            }
          } catch (e) {
            /* skip failed CVRF fetches */
          }
        }
      }
    } catch (e) {
      console.log('[AegisEye Patch] MSRC fetch failed');
    }

    // Cross-reference: find missing patches
    const installedSet = new Set(installedKbs);
    const skipKbs = new Set(['KB2267602', 'KB890830']); // Defender defs, MSRT
    const missingPatches: PatchGap[] = [];
    const kevAlerts: KevAlert[] = [];
    let criticalMissingCount = 0;
    let totalCvesTracked = 0;

    for (const [kb, info] of Object.entries(cveKbMap)) {
      if (skipKbs.has(kb)) continue;
      totalCvesTracked += info.cves.length;

      if (!installedSet.has(kb)) {
        const gap: PatchGap = {
          kb,
          title: info.title,
          severity: info.severity,
          cvssMax: info.cvssMax,
          cves: info.cves,
          productNames: info.productNames,
          dateReleased: info.dateReleased,
        };
        missingPatches.push(gap);

        if (info.cvssMax >= 9.0) criticalMissingCount++;

        // Check against CISA KEV
        for (const cve of info.cves) {
          const kevMatch = kevData.find((k: any) => k.cveID === cve);
          if (kevMatch) {
            kevAlerts.push({
              cve,
              cvss: info.cvssMax,
              kb,
              title: kevMatch.vulnerabilityName || info.title,
              dateAdded: kevMatch.dateAdded || '',
              vendorProject: kevMatch.vendorProject || '',
              knownRansomware:
                kevMatch.knownRansomwareCampaignUse === 'Known' || false,
            });
          }
        }
      }
    }

    // Build deterministic markdown report
    const missingCritical = missingPatches.filter(
      (p) => p.cvssMax >= 9.0,
    );
    const missingHigh = missingPatches.filter(
      (p) => p.cvssMax >= 7.0 && p.cvssMax < 9.0,
    );

    const rawMarkdownReport = `# AegisEye Patch Security Audit — Pillar 5
**Target Host:** ${osInfo.caption} ${osInfo.version} (Build ${osInfo.build})
**Report Timestamp:** ${new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC

---

## Executive Patch Summary
* **Installed KBs:** ${installedKbs.length}
* **Missing Security Patches:** ${missingPatches.length} (${criticalMissingCount} Critical CVSS >= 9.0)
* **CISA KEV Alerts:** ${kevAlerts.length} actively exploited vulnerabilities detected
* **CVEs Tracked:** ${totalCvesTracked}
* **Last Patch Installed:** ${lastPatchDate}
* **Reboot Pending:** ${rebootPending ? 'YES — Restart required to complete patching' : 'None required'}

---

## CISA KEV — Actively Exploited Vulnerabilities
${
  kevAlerts.length === 0
    ? 'No KEV-confirmed exploits detected. System is not exposed to known active threats.'
    : kevAlerts
        .map(
          (a) =>
            `* **${a.cve}** (CVSS ${a.cvss}) — ${a.title} — Fix: Install ${a.kb}${a.knownRansomware ? ' ⚠️ KNOWN RANSOMWARE CAMPAIGN' : ''}`,
        )
        .join('\n')
}

---

## Critical Missing Patches (CVSS >= 9.0)
${
  missingCritical.length === 0
    ? 'No critical-severity patches missing.'
    : missingCritical
        .map(
          (p) =>
            `* **${p.kb}** (CVSS ${p.cvssMax}) — ${p.title} — CVEs: ${p.cves.join(', ')}`,
        )
        .join('\n')
}

---

## High Severity Missing Patches (CVSS 7.0-8.9)
${
  missingHigh.length === 0
    ? 'No high-severity patches missing.'
    : missingHigh
        .slice(0, 10)
        .map(
          (p) =>
            `* **${p.kb}** (CVSS ${p.cvssMax}) — ${p.title}`,
        )
        .join('\n')
}

---

## Install Priority Matrix
1. **EMERGENCY** — All KEV-confirmed CVEs (${kevAlerts.length} patches) — being actively exploited in the wild
2. **CRITICAL** — All CVSS >= 9.0 patches (${criticalMissingCount} patches) — remote code execution risk
3. **HIGH** — CVSS 7.0-8.9 patches (${missingHigh.length} patches) — privilege escalation / denial of service
`;

    const result: PatchAuditResponse = {
      success: true,
      hostname: os.hostname(),
      osInfo,
      summary: {
        installedCount: installedKbs.length,
        missingCount: missingPatches.length,
        kevCount: kevAlerts.length,
        criticalMissingCount,
        totalCvesTracked,
        lastPatchDate,
        rebootPending,
      } as PatchSummary,
      installedKbs: installedKbs.slice(0, 50), // limit for response size
      missingPatches: missingPatches.slice(0, 100),
      kevAlerts,
      rawMarkdownReport,
    };

    // Gemini AI enrichment
    const ai = getGeminiClient();
    if (ai && missingPatches.length > 0) {
      try {
        const prompt = `You are AegisEye Patch Security Architect. Analyze this Windows patch audit report and provide strategic, high-value recommendations.

Host: ${result.hostname} (${osInfo.caption} ${osInfo.version})
Installed KBs: ${installedKbs.length} | Missing: ${missingPatches.length} | KEV Alerts: ${kevAlerts.length}

Critical Missing Patches:
${JSON.stringify(
  missingPatches
    .filter((p) => p.cvssMax >= 9.0)
    .slice(0, 10)
    .map((p) => ({
      kb: p.kb,
      cvss: p.cvssMax,
      cves: p.cves.slice(0, 3),
    })),
  null,
  2,
)}

KEV Alerts (Actively Exploited):
${JSON.stringify(
  kevAlerts.slice(0, 10).map((a) => ({
    cve: a.cve,
    kb: a.kb,
    ransomware: a.knownRansomware,
  })),
  null,
  2,
)}

Provide a concise Markdown report with:
1. **Immediate Actions** — Which specific KBs to install NOW (KEV + Critical)
2. **Risk Assessment** — What's the worst that could happen with these gaps
3. **Deployment Plan** — Recommended install order and any reboot dependencies
4. **Executive Brief** — 2-sentence summary for management

Be direct and technical. No filler.`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });

        if (response?.text) {
          result.rawMarkdownReport = response.text;
          result.aiEnriched = true;
        }
      } catch (geminiError: any) {
        result.aiEnriched = false;
        const errStr = String(geminiError?.message || '');
        if (errStr.includes('quota') || errStr.includes('429'))
          result.aiError = 'QUOTA_EXCEEDED';
        else if (errStr.includes('503'))
          result.aiError = 'SERVICE_UNAVAILABLE';
        else result.aiError = 'API_ERROR';
      }
    } else {
      result.aiEnriched = false;
      result.aiError = ai ? 'NO_ISSUES' : 'NO_API_KEY';
    }

    res.json(result);
  } catch (error: any) {
    console.error('[AegisEye Patch] Fatal error:', error);
    res
      .status(500)
      .json({ success: false, error: 'Patch audit engine failure.' });
  }
});

// ============================================================
// Pillar 6: Resource Provisioning Audit
// ============================================================
app.post('/api/resources', async (_req, res) => {
  try {
    const { execSync } = await import('child_process');

    // --- Collect CPU info ---
    let cpuInfo = { model: 'Unknown', logicalCores: 0, sockets: 1, cores: 0, currentUsage: 0, peakUsage: 0 };
    try {
      const cpuJson = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Processor | Select-Object Name,NumberOfLogicalProcessors,NumberOfCores | ConvertTo-Json -Compress"',
        { timeout: 10000, encoding: 'utf-8' },
      );
      if (cpuJson && cpuJson.trim()) {
        const p = JSON.parse(cpuJson);
        const cpus = Array.isArray(p) ? p : [p];
        cpuInfo.model = cpus.map((c: any) => c.Name).join('; ');
        cpuInfo.logicalCores = cpus.reduce((s: number, c: any) => s + (c.NumberOfLogicalProcessors || 0), 0);
        cpuInfo.cores = cpus.reduce((s: number, c: any) => s + (c.NumberOfCores || 0), 0);
        cpuInfo.sockets = cpus.length;
      }
    } catch (e) { /* use defaults */ }

    // Current CPU usage
    try {
      const cpuUsage = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average"',
        { timeout: 5000, encoding: 'utf-8' },
      );
      cpuInfo.currentUsage = parseFloat(cpuUsage) || 0;
    } catch (e) { cpuInfo.currentUsage = 0; }

    // Peak CPU (sample over a few seconds)
    let peakUsage = 0;
    for (let i = 0; i < 3; i++) {
      try {
        const samp = execSync(
          'powershell -NoProfile -ExecutionPolicy Bypass -Command "(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average"',
          { timeout: 5000, encoding: 'utf-8' },
        );
        const v = parseFloat(samp) || 0;
        if (v > peakUsage) peakUsage = v;
        if (i < 2) await new Promise((r) => setTimeout(r, 1000));
      } catch (e) { break; }
    }
    cpuInfo.peakUsage = peakUsage || cpuInfo.currentUsage;

    // --- Collect memory info ---
    let memTotal = 0, memUsed = 0, memFree = 0;
    try {
      const memJson = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_OperatingSystem | Select-Object TotalVisibleMemorySize,FreePhysicalMemory | ConvertTo-Json -Compress"',
        { timeout: 10000, encoding: 'utf-8' },
      );
      if (memJson && memJson.trim()) {
        const m = JSON.parse(memJson);
        memTotal = Math.round((m.TotalVisibleMemorySize || 0) / 1048576); // KB -> GB
        memFree = Math.round((m.FreePhysicalMemory || 0) / 1048576);
        memUsed = memTotal - memFree;
      }
    } catch (e) {
      // fallback: use os module
      memTotal = Math.round(os.totalmem() / 1073741824);
      memFree = Math.round(os.freemem() / 1073741824);
      memUsed = memTotal - memFree;
    }

    // --- Collect disk info ---
    let diskData: any[] = [];
    try {
      const diskJson = execSync(
        'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_LogicalDisk -Filter \'DriveType=3\' | Select-Object DeviceID,VolumeName,Size,FreeSpace | ConvertTo-Json -Compress"',
        { timeout: 10000, encoding: 'utf-8' },
      );
      if (diskJson && diskJson.trim()) {
        const parsed = JSON.parse(diskJson);
        diskData = Array.isArray(parsed) ? parsed : [parsed];
      }
    } catch (e) { /* no disk data */ }

    // --- Over-provisioning analysis ---
    // Heuristic thresholds: >8 logical cores + avg load <15% = over-provisioned CPU
    //                      >16GB RAM + usage <30% = over-provisioned RAM
    //                      >200GB disk + usage <20% = over-provisioned disk

    const cpuUsagePct = cpuInfo.peakUsage;
    const cpuIsOver = cpuInfo.logicalCores > 8 && cpuUsagePct < 15;
    const cpuWaste = cpuIsOver ? Math.round(100 - cpuUsagePct) : 0;
    const cpuRecommended = cpuIsOver
      ? Math.max(4, Math.round(cpuInfo.logicalCores * (cpuUsagePct / 100) * 2)) // 2x headroom
      : cpuInfo.logicalCores;
    const cpuReason = cpuIsOver
      ? `Only ${cpuUsagePct}% CPU utilized with ${cpuInfo.logicalCores} logical cores. Consider ${cpuRecommended} cores.`
      : `CPU utilization at ${cpuUsagePct}% — adequate provisioning.`;

    const memUsagePct = memTotal > 0 ? Math.round((memUsed / memTotal) * 100) : 0;
    const memIsOver = memTotal > 16 && memUsagePct < 30;
    const memWaste = memIsOver ? Math.round(100 - memUsagePct) : 0;
    const memRecommended = memIsOver
      ? Math.max(8, Math.round(memTotal * (memUsagePct / 100) * 1.5))
      : memTotal;
    const memReason = memIsOver
      ? `Only ${memUsagePct}% RAM utilized (${memUsed}GB of ${memTotal}GB). Can scale down to ${memRecommended}GB.`
      : `Memory utilization at ${memUsagePct}% — adequate.`;

    const disks = diskData.map((d: any) => {
      const totalGb = d.Size ? Math.round(d.Size / 1073741824) : 0;
      const freeGb = d.FreeSpace ? Math.round(d.FreeSpace / 1073741824) : 0;
      const usedGb = totalGb - freeGb;
      const usagePct = totalGb > 0 ? Math.round((usedGb / totalGb) * 100) : 0;
      const isOver = totalGb > 200 && usagePct < 20;
      const wastePct = isOver ? Math.round(100 - usagePct) : 0;
      const recommended = isOver
        ? Math.max(50, Math.round(totalGb * (usagePct / 100) * 2))
        : totalGb;
      const reason = isOver
        ? `Only ${usagePct}% used (${usedGb}GB of ${totalGb}GB). Can shrink to ${recommended}GB.`
        : `Disk utilization at ${usagePct}% — adequate.`;

      return {
        drive: d.DeviceID || 'C:',
        label: d.VolumeName || '',
        totalGb,
        usedGb,
        freeGb,
        usagePercent: usagePct,
        isOverProvisioned: isOver,
        wastePercent: wastePct,
        recommendedGb: recommended,
        reason,
      };
    });

    // --- Overall assessment ---
    const overProvisionedComponents = [
      cpuIsOver,
      memIsOver,
      ...disks.map((d) => d.isOverProvisioned),
    ].filter(Boolean);

    const totalWastePct = overProvisionedComponents.length > 0
      ? Math.round(
          ([cpuWaste, memWaste]
            .filter(Boolean)
            .reduce((s, v) => s + v, 0) +
            disks
              .filter((d) => d.isOverProvisioned)
              .reduce((s, d) => s + d.wastePercent, 0)) /
            ([cpuIsOver, memIsOver, ...disks.map((d) => d.isOverProvisioned)].filter(Boolean).length || 1),
        )
      : 0;

    // Rough monthly savings estimate: assume $50/core, $10/GB RAM, $0.05/GB disk
    const cpuSavings = cpuIsOver ? (cpuInfo.logicalCores - cpuRecommended) * 50 : 0;
    const memSavings = memIsOver ? (memTotal - memRecommended) * 10 : 0;
    const diskSavings = disks
      .filter((d) => d.isOverProvisioned)
      .reduce((s, d) => s + (d.totalGb - d.recommendedGb) * 0.05, 0);
    const estimatedSavings = Math.round(cpuSavings + memSavings + diskSavings);

    // --- Build markdown report ---
    const resourceTag = cpuIsOver || memIsOver || disks.some((d) => d.isOverProvisioned)
      ? '⚠️ OVER-PROVISIONED — Resources to reclaim'
      : '✅ Optimally provisioned';

    const rawMarkdownReport = `# AegisEye Resource Provisioning Audit — Pillar 6
**Target Host:** ${os.hostname()}
**Scan Time:** ${new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC
**Status:** ${resourceTag}

---

## CPU Provisioning
- **Model:** ${cpuInfo.model}
- **Logical Cores:** ${cpuInfo.logicalCores} (${cpuInfo.cores} physical, ${cpuInfo.sockets} socket(s))
- **Current Usage:** ${cpuInfo.currentUsage}%  |  **Peak Usage:** ${cpuUsagePct}%
- **Over-Provisioned:** ${cpuIsOver ? '⚠️ YES' : '✅ No'}
${cpuIsOver ? `- **Waste:** ~${cpuWaste}% idle capacity\n- **Recommendation:** Reduce to ${cpuRecommended} logical cores\n- **Estimated Savings:** $${cpuSavings}/mo` : `- **Recommendation:** Keep current allocation`}
- **Analysis:** ${cpuReason}

---

## Memory Provisioning
- **Total RAM:** ${memTotal} GB  |  **Used:** ${memUsed} GB  |  **Free:** ${memFree} GB
- **Usage:** ${memUsagePct}%
- **Over-Provisioned:** ${memIsOver ? '⚠️ YES' : '✅ No'}
${memIsOver ? `- **Waste:** ~${memWaste}% unused capacity\n- **Recommendation:** Reduce to ${memRecommended} GB\n- **Estimated Savings:** $${memSavings}/mo` : `- **Recommendation:** Keep current allocation`}
- **Analysis:** ${memReason}

---

## Disk Provisioning
${disks.length === 0 ? 'No fixed disk data available.' : disks.map((d) => `### ${d.drive} ${d.label ? '(' + d.label + ')' : ''}
- **Size:** ${d.totalGb} GB  |  **Used:** ${d.usedGb} GB  |  **Free:** ${d.freeGb} GB
- **Usage:** ${d.usagePercent}%
- **Over-Provisioned:** ${d.isOverProvisioned ? '⚠️ YES' : '✅ No'}
${d.isOverProvisioned ? `- **Waste:** ~${d.wastePercent}% unused capacity\n- **Recommendation:** Shrink to ${d.recommendedGb} GB\n- **Estimated Savings:** $${Math.round((d.totalGb - d.recommendedGb) * 0.05)}/mo` : `- **Recommendation:** Keep current allocation`}
- **Analysis:** ${d.reason}`).join('\n\n')}

---

## Executive Summary
- **Total Over-Provisioned Components:** ${overProvisionedComponents.length}
- **Average Waste:** ${totalWastePct}%
- **Estimated Monthly Savings:** $${estimatedSavings}/mo
- **Recommended Actions:**
${overProvisionedComponents.length === 0
  ? '  1. No changes needed — all resources optimally provisioned.\n   2. Continue monitoring trends quarterly.'
  : `  1. Right-size over-provisioned resources to save ~$${estimatedSavings}/mo\n   2. Schedule resource review during next maintenance window\n   3. Monitor post-resize performance for 30 days`}
`;

    const resourceData = {
      hostname: os.hostname(),
      scanTime: new Date().toISOString(),
      cpu: {
        model: cpuInfo.model,
        logicalCores: cpuInfo.logicalCores,
        sockets: cpuInfo.sockets,
        cores: cpuInfo.cores,
        currentUsagePercent: cpuInfo.currentUsage,
        peakUsagePercent: cpuUsagePct,
        isOverProvisioned: cpuIsOver,
        wastePercent: cpuWaste,
        recommendedCores: cpuRecommended,
        reason: cpuReason,
      },
      memory: {
        totalGb: memTotal,
        usedGb: memUsed,
        freeGb: memFree,
        usagePercent: memUsagePct,
        isOverProvisioned: memIsOver,
        wastePercent: memWaste,
        recommendedGb: memRecommended,
        reason: memReason,
      },
      disks,
      overProvisioned: overProvisionedComponents.length > 0,
      overallWastePercent: totalWastePct,
      estimatedMonthlySavings: estimatedSavings,
    };

    const result: any = {
      success: true,
      hostname: os.hostname(),
      scanTime: new Date().toISOString(),
      resources: resourceData,
      rawMarkdownReport,
    };

    // Gemini enrichment
    const ai = getGeminiClient();
    if (ai && overProvisionedComponents.length > 0) {
      try {
        const prompt = `You are AegisEye Resource Analyst. Review this server resource provisioning audit.

Host: ${os.hostname()}
CPU: ${cpuInfo.logicalCores} cores, ${cpuUsagePct}% peak usage
RAM: ${memTotal}GB total, ${memUsed}GB used (${memUsagePct}%)
Disks: ${JSON.stringify(disks.map((d: any) => ({ drive: d.drive, totalGb: d.totalGb, usedPercent: d.usagePercent })))}
Over-provisioned components: ${overProvisionedComponents.length}

Provide a concise Markdown action plan:
1. Top 3 cost-saving right-sizing recommendations
2. Migration risk assessment
3. Simple migration plan

Be direct, technical, actionable.`;
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        if (response?.text) {
          result.rawMarkdownReport = response.text;
          result.aiEnriched = true;
        }
      } catch (e: any) {
        result.aiEnriched = false;
        result.aiError =
          String(e?.message || '').includes('429') ||
          String(e?.message || '').includes('quota')
            ? 'QUOTA_EXCEEDED'
            : 'API_ERROR';
      }
    } else {
      result.aiEnriched = false;
      result.aiError = ai ? 'NO_ISSUES' : 'NO_API_KEY';
    }

    res.json(result);
  } catch (error: any) {
    console.error('[AegisEye Resources] Fatal:', error);
    res.status(500).json({ success: false, error: 'Resource audit failed.' });
  }
});

// ============================================================
// SPA Fallback
// ============================================================
app.get('*', (_req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

// ============================================================
// Start Server
// ============================================================
app.listen(PORT, '0.0.0.0', () => {
  // Discover network IPs for the startup banner
  const nets = os.networkInterfaces();
  const urls: string[] = [];
  for (const iface of Object.values(nets)) {
    if (!iface) continue;
    for (const addr of iface) {
      if (addr.family === 'IPv4' && !addr.internal) {
        urls.push(`http://${addr.address}:${PORT}`);
      }
    }
  }

  console.log(`
╔══════════════════════════════════════════════╗
║          AEGIS EYE v5 — Engine Live          ║
║          http://localhost:${PORT}                ║`);
  for (const u of urls) {
    console.log(`║          ${u.padEnd(39)} ║`);
  }
  console.log(`║          Pillars 1–6 Active                   ║
╚══════════════════════════════════════════════╝
  `);
});

export default app;
