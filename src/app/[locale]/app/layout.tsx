import type { ReactNode } from "react";
import { MainNav } from "@/components/main-nav";
import { UnreadProvider } from "@/components/unread";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <UnreadProvider>
      <MainNav />
      {children}
    </UnreadProvider>
  );
}
