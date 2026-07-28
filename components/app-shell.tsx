import { Landmark } from "lucide-react";
import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { demoModeEnabled, hasSupabaseConfig } from "@/lib/config";

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const isDemo = demoModeEnabled || !hasSupabaseConfig;
  return (
    <div className="min-h-screen bg-[var(--canvas)] pb-24 text-slate-950">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="Ir al inicio">
          <span className="brand-mark"><Landmark size={19} /></span>
          <span>Mis Cuentas</span>
        </Link>
        <Link href="/movimientos" className="topbar-link">Ver historial</Link>
      </header>
      {isDemo && (
        <div className="demo-banner" role="status">
          Vista segura de demostración: los montos que ves son ficticios. Tus datos se importan solo desde tu archivo local.
        </div>
      )}
      <main className="page-shell">{children}</main>
      <BottomNav />
    </div>
  );
}
