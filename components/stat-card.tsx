import type { LucideIcon } from "lucide-react";
import { formatClp } from "@/lib/formatters";

export function StatCard({
  label,
  amount,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  amount: number;
  icon: LucideIcon;
  tone?: "default" | "positive" | "warning";
}) {
  return (
    <article className={`stat-card stat-card-${tone}`}>
      <div className="stat-icon"><Icon size={19} /></div>
      <p>{label}</p>
      <strong>{formatClp(amount)}</strong>
    </article>
  );
}
