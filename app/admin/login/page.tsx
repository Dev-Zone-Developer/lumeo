import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";
import { LogoMark } from "@/components/layout/Logo";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <LogoMark className="size-10 rounded-xl" />
          <div>
            <h1 className="text-xl font-semibold leading-tight">Admin sign in</h1>
            <p className="text-sm text-muted-foreground">{SITE_NAME} dashboard</p>
          </div>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
