import React, { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  FileText,
  Sparkles,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import type { ReportViewerProps } from '../types';

const ReportViewer: React.FC<ReportViewerProps> = ({
  markdownContent,
  title,
  aiEnriched,
  aiError,
  isLoading,
  onRegenerate,
}) => {
  const fallbackMessage = useMemo(() => {
    if (!aiError) return null;
    switch (aiError) {
      case 'QUOTA_EXCEEDED':
        return 'Gemini API quota exceeded. Showing raw report data.';
      case 'SERVICE_UNAVAILABLE':
        return 'Gemini service temporarily unavailable. Using raw data.';
      case 'API_ERROR':
        return 'Gemini API error. Showing deterministic report.';
      case 'NO_API_KEY':
        return 'No Gemini API key configured. Showing raw detection data.';
      case 'NO_ISSUES':
        return 'No issues found — deterministic scan only.';
      default:
        return 'AI enrichment unavailable. Showing raw results.';
    }
  }, [aiError]);

  if (isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center gap-4 min-h-[400px]">
        <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
        <p className="text-slate-400 text-sm mono">Processing scan...</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-900/80">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-blue-400" />
          <h2 className="text-sm font-semibold text-slate-200 tracking-wide uppercase">
            {title}
          </h2>
          {aiEnriched && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/30">
              <Sparkles className="w-3 h-3" />
              GEMINI ENRICHED
            </span>
          )}
        </div>
        {onRegenerate && (
          <button
            onClick={onRegenerate}
            className="px-3 py-1 text-xs rounded-md bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
          >
            Re-run
          </button>
        )}
      </div>

      {/* AI Fallback Banner */}
      {!aiEnriched && aiError && (
        <div className="mx-5 mt-4 flex items-start gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400/90 text-xs">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{fallbackMessage}</span>
        </div>
      )}

      {/* Markdown Content */}
      <div className="p-5 prose prose-invert prose-sm max-w-none">
        <ReactMarkdown
          components={{
            h1: ({ children }) => (
              <h1 className="text-xl font-bold text-slate-100 mb-4 pb-2 border-b border-slate-800">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="text-base font-semibold text-blue-400 mt-6 mb-3">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-sm font-semibold text-slate-200 mt-4 mb-2">
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p className="text-sm text-slate-300 leading-relaxed mb-3">{children}</p>
            ),
            ul: ({ children }) => (
              <ul className="list-disc list-inside space-y-1 mb-3 text-sm text-slate-300">
                {children}
              </ul>
            ),
            li: ({ children }) => (
              <li className="text-sm text-slate-300 marker:text-slate-500">{children}</li>
            ),
            strong: ({ children }) => (
              <strong className="text-slate-100 font-semibold">{children}</strong>
            ),
            code: ({ children }) => (
              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 text-xs mono">
                {children}
              </code>
            ),
            pre: ({ children }) => (
              <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs mono text-slate-300 overflow-x-auto mb-3">
                {children}
              </pre>
            ),
            hr: () => <hr className="border-slate-800 my-4" />,
            table: ({ children }) => (
              <div className="overflow-x-auto mb-3">
                <table className="w-full text-xs text-slate-300 border-collapse">
                  {children}
                </table>
              </div>
            ),
            th: ({ children }) => (
              <th className="px-3 py-2 text-left font-semibold text-slate-200 bg-slate-800/50 border-b border-slate-700">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="px-3 py-2 border-b border-slate-800/50">{children}</td>
            ),
          }}
        >
          {markdownContent || '*No report data available.*'}
        </ReactMarkdown>
      </div>
    </div>
  );
};

export default ReportViewer;
