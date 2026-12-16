import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // By default `next dev` writes an AGENTS.md file into the project on every start.
  // CLAUDE.md is our single source of project rules, so both of its writers are off.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
