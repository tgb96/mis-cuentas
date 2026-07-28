import type { Metadata, Viewport } from "next";
import "@/app/globals.css";
import { AppShell } from "@/components/app-shell";
import { PwaRegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "Mis Cuentas",
  description: "Control financiero personal, privado y auditable.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Mis Cuentas", statusBarStyle: "default" },
  icons: { icon: "/icons/app-icon.svg", apple: "/icons/app-icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#f7f7f5",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <PwaRegister />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
