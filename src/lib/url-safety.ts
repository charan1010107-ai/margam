import dns from "node:dns/promises";
import net from "node:net";

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const a = parts[0] ?? 0;
    const b = parts[1] ?? 0;
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // fc00::/7 ULA
    if (lower.startsWith("fe80:")) return true; // fe80::/10 link-local
    if (lower.startsWith("::ffff:")) {
      return isPrivateIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

export function isPublicHttpUrlSyntax(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    if (net.isIP(host) && isPrivateIp(host)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function validatePublicUrlWithDns(
  rawUrl: string
): Promise<{ safe: boolean; reason?: string }> {
  if (!isPublicHttpUrlSyntax(rawUrl)) {
    return { safe: false, reason: "Non-public or invalid URL syntax." };
  }
  const { hostname } = new URL(rawUrl);
  if (net.isIP(hostname)) {
    return isPrivateIp(hostname)
      ? { safe: false, reason: "Private IP rejected." }
      : { safe: true };
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0) {
      return { safe: false, reason: "DNS lookup returned no addresses." };
    }
    for (const r of records) {
      if (isPrivateIp(r.address)) {
        return { safe: false, reason: "Hostname resolves to private IP." };
      }
    }
    return { safe: true };
  } catch {
    return { safe: false, reason: "DNS lookup failed." };
  }
}
