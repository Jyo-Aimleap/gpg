/**
 * Normalizes a phone number to E.164 format (defaulting 10-digit Indian numbers to +91).
 * Returns "" for empty input, or null if invalid.
 */
export function normalizePhone(raw?: string | null): string | null {
  const trimmed = (raw ?? "").trim()
  if (!trimmed) return ""

  const stripped = trimmed.replace(/[\s\-().]/g, "")
  if (/^\d{10}$/.test(stripped)) {
    return `+91${stripped}`
  }
  if (/^0\d{10}$/.test(stripped)) {
    return `+91${stripped.slice(1)}`
  }
  if (/^\+[1-9]\d{6,14}$/.test(stripped)) {
    return stripped
  }
  if (/^[1-9]\d{10,14}$/.test(stripped)) {
    return `+${stripped}`
  }
  return null
}
