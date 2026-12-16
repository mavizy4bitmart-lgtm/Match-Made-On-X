import { isIP } from "node:net";

/** Shared by every request we can't identify, so they are limited together, not let through. */
const UNKNOWN = "unknown";

/**
 * The address to count attempts against.
 *
 * Uses the last `x-forwarded-for` entry: the nearest proxy adds it, while a
 * visitor can write anything in the earlier ones. This assumes exactly one
 * trusted proxy, so check it again when we choose a host.
 */
export function clientIp(headers: Headers): string {
  const last = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  const mappedIpv4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(last)?.[1];
  const ip = mappedIpv4 ?? last;

  switch (isIP(ip)) {
    case 4:
      return ip;
    case 6:
      return ipv6Network(ip);
    default:
      return UNKNOWN;
  }
}

/** One home usually controls a whole /64, so counting single addresses would be no limit at all. */
function ipv6Network(ip: string): string {
  const withoutZone = ip.split("%")[0];
  // The URL parser gives every address one standard spelling.
  const standard = new URL(`http://[${withoutZone}]`).hostname.slice(1, -1);
  const [start, end] = standard.split("::");
  const startGroups = start ? start.split(":") : [];
  const endGroups = end ? end.split(":") : [];
  const zeros = Array<string>(
    Math.max(0, 8 - startGroups.length - endGroups.length),
  ).fill("0");

  return [...startGroups, ...zeros, ...endGroups].slice(0, 4).join(":");
}
