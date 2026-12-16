import { describe, expect, it } from "vitest";
import { clientIp } from "@/lib/client-ip";

const ipFrom = (value?: string) =>
  clientIp(
    new Headers(value === undefined ? {} : { "x-forwarded-for": value }),
  );

describe("clientIp", () => {
  it("uses the entry added by the nearest proxy, not ones a visitor can fake", () => {
    expect(ipFrom("1.1.1.1, 203.0.113.7")).toBe("203.0.113.7");
  });

  it("treats an IPv4 address the same when written as IPv6", () => {
    expect(ipFrom("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });

  it("groups IPv6 addresses by network", () => {
    expect(ipFrom("2001:db8:1:2:aaaa::1")).toBe("2001:db8:1:2");
    expect(ipFrom("2001:0DB8:0001:0002:bbbb:0:0:9")).toBe("2001:db8:1:2");
    expect(ipFrom("2001:db8::1")).toBe("2001:db8:0:0");
    expect(ipFrom("::1")).toBe("0:0:0:0");
  });

  it.each([undefined, "", "not-an-ip", "203.0.113.7, "])(
    "puts unidentifiable requests in one shared group: %j",
    (value) => {
      expect(ipFrom(value)).toBe("unknown");
    },
  );
});
