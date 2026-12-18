const DEFAULT_PROTOCOLS = ['http:', 'https:'];

export function safeURL(
  value: unknown,
  protocols: string[] = DEFAULT_PROTOCOLS
): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  if (value.startsWith('#')) return value;
  try {
    const parsed = new URL(value, 'https://raulmenesesdev.com');
    return protocols.includes(parsed.protocol) ? value : null;
  } catch {
    return null;
  }
}

export function escapeHTML(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[char] ?? char;
  });
}

export function allowStrongTags(value: unknown): string {
  return escapeHTML(value)
    .replace(/&lt;strong&gt;/gi, '<strong>')
    .replace(/&lt;\/strong&gt;/gi, '</strong>');
}
