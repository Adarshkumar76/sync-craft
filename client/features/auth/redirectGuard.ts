/**
 * Validate and sanitize a post-auth redirect target so external URLs and
 * protocol-relative open redirects (`//evil.com`) are strictly rejected.
 */
export function sanitizeRedirectPath(rawNext: string | null | undefined, fallback = '/dashboard'): string {
  if (!rawNext || typeof rawNext !== 'string') {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }

  if (trimmed.includes('\0') || trimmed.includes('\r') || trimmed.includes('\n')) {
    return fallback;
  }

  return trimmed;
}
