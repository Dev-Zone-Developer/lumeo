import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/AppShell";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const collapsed = jar.get("sidebar")?.value === "collapsed";
  return <AppShell initialCollapsed={collapsed}>{children}</AppShell>;
}
