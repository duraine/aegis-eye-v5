/**
 * parseFlexibleServerJson — safely parses data that may come from
 * PowerShell, execSync, or AI-generated JSON with minor quirks.
 *
 * Handles:
 *  - Double-escaped JSON strings
 *  - Trailing commas (before ] or })
 *  - Unquoted property names (partial fix via regex)
 *  - Embedded PowerShell output noise
 */

export function parseFlexibleServerJson(raw: string): any {
  if (!raw || typeof raw !== 'string') return null;

  let cleaned = raw.trim();

  // Strip PowerShell/CLI preamble (e.g., warnings, copyright banners)
  const bracketIdx = Math.min(
    cleaned.indexOf('{') === -1 ? Infinity : cleaned.indexOf('{'),
    cleaned.indexOf('[') === -1 ? Infinity : cleaned.indexOf('['),
  );
  if (bracketIdx > 0 && bracketIdx < Infinity) {
    cleaned = cleaned.substring(bracketIdx);
  }

  // Remove trailing text after the last structural close
  const lastClose = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
  if (lastClose > 0 && lastClose < cleaned.length - 1) {
    const trail = cleaned.substring(lastClose + 1).trim();
    if (trail.length > 0 && !trail.startsWith(',') && !trail.startsWith(']') && !trail.startsWith('}')) {
      cleaned = cleaned.substring(0, lastClose + 1);
    }
  }

  // Remove trailing commas
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');

  // Fix unquoted keys in JSON (common PowerShell output)
  cleaned = cleaned.replace(/([{,]\s*)(\w+)(\s*:)/g, '$1"$2"$3');

  // Unescape double-encoded strings
  if (cleaned.includes('\\"')) {
    try {
      const singlePass = JSON.parse(cleaned);
      if (typeof singlePass === 'string') {
        return parseFlexibleServerJson(singlePass);
      }
      return singlePass;
    } catch {
      // Continue to next attempt
    }
  }

  try {
    return JSON.parse(cleaned);
  } catch (e) {
    // Last resort: try with a more aggressive clean
    try {
      cleaned = cleaned
        .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // remove control chars
        .replace(/,\s*$/, ''); // trailing comma at end
      return JSON.parse(cleaned);
    } catch {
      console.warn('[jsonParser] Failed to parse:', cleaned.substring(0, 200));
      return null;
    }
  }
}
