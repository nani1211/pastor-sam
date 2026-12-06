import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  'kubernetes.default',
  'kubernetes.default.svc',
]);

function allowedHosts(): Set<string> | null {
  const raw = process.env.WEBHOOK_ALLOWED_HOSTS?.trim();
  if (!raw) return null;
  const hosts = raw
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return hosts.length ? new Set(hosts) : null;
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  return false;
}

/** IPv4/IPv6 addresses that must never be webhook targets (SSRF). */
export function isBlockedIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // loopback
    if (a === 169 && b === 254) return true; // link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16/12
    if (a === 192 && b === 168) return true; // 192.168/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (v === 6) {
    const normalized = ip.toLowerCase();
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return true; // link-local fe80::/10
    }
    const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isBlockedIp(mapped[1]);
    const mappedHex = normalized.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (mappedHex) {
      const hi = parseInt(mappedHex[1], 16);
      const lo = parseInt(mappedHex[2], 16);
      const a = (hi >> 8) & 255;
      const b = hi & 255;
      const c = (lo >> 8) & 255;
      const d = lo & 255;
      return isBlockedIp(`${a}.${b}.${c}.${d}`);
    }
    return false;
  }
  return true;
}

/**
 * Validate an outbound webhook URL against SSRF rules.
 * Requires HTTPS, public DNS targets, optional WEBHOOK_ALLOWED_HOSTS allowlist.
 */
export async function assertSafeWebhookUrl(
  raw: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { ok: false, error: 'invalid_url' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'https_required' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'credentials_forbidden' };
  }
  if (parsed.port && parsed.port !== '443') {
    return { ok: false, error: 'port_forbidden' };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!hostname) return { ok: false, error: 'invalid_host' };
  if (isBlockedHostname(hostname)) {
    return { ok: false, error: 'host_blocked' };
  }

  const allow = allowedHosts();
  if (allow && !allow.has(hostname.toLowerCase())) {
    return { ok: false, error: 'host_not_allowlisted' };
  }

  if (isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      return { ok: false, error: 'private_ip_blocked' };
    }
  } else {
    let addresses: { address: string; family: number }[];
    try {
      addresses = await lookup(hostname, { all: true, verbatim: true });
    } catch {
      return { ok: false, error: 'dns_failed' };
    }
    if (!addresses.length) return { ok: false, error: 'dns_failed' };
    for (const { address } of addresses) {
      if (isBlockedIp(address)) {
        return { ok: false, error: 'private_ip_blocked' };
      }
    }
  }

  return { ok: true, url: parsed.toString() };
}
