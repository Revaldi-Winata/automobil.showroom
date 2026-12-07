/**
 * Validate post-login redirect target to prevent Open Redirect vulnerabilities.
 * Accepts only internal paths starting with `/` (not `//`, no scheme `:`).
 */
export function getSafeRedirectTarget(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || typeof raw !== 'string') {
    return fallback;
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes(':')) {
    return fallback;
  }
  return trimmed;
}
