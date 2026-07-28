"use client";

import { ChartNoAxesCombined, CircleUserRound, Home, ListFilter, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/movimientos", label: "Movimientos", icon: ListFilter },
  { href: "/importar", label: "Importar", icon: Plus },
  { href: "/plan", label: "Plan", icon: ChartNoAxesCombined },
  { href: "/configuracion", label: "Más", icon: CircleUserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navegación principal" className="mobile-nav">
      {links.map((link) => {
        const Icon = link.icon;
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link key={link.href} href={link.href} className={active ? "nav-link nav-link-active" : "nav-link"}>
            <Icon size={19} strokeWidth={active ? 2.5 : 2} />
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
