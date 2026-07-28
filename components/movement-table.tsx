import { ArrowDownLeft, ArrowUpRight, ChevronRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { formatClp, formatShortDate } from "@/lib/formatters";
import type { Transaction } from "@/lib/types";

const typeInfo = {
  income: { label: "Ingreso", icon: ArrowDownLeft, className: "movement-icon-positive" },
  reimbursement: { label: "Reembolso", icon: RotateCcw, className: "movement-icon-positive" },
  expense: { label: "Gasto", icon: ArrowUpRight, className: "movement-icon-negative" },
  shared_expense: { label: "Compartido", icon: ArrowUpRight, className: "movement-icon-negative" },
  card_payment: { label: "Pago tarjeta", icon: ArrowUpRight, className: "movement-icon-negative" },
  internal_transfer: { label: "Transferencia", icon: RotateCcw, className: "movement-icon-neutral" },
  adjustment: { label: "Ajuste", icon: RotateCcw, className: "movement-icon-neutral" },
};

export function MovementTable({ transactions, compact = false }: { transactions: Transaction[]; compact?: boolean }) {
  if (transactions.length === 0) {
    return <div className="empty-state">Aún no hay movimientos en este período.</div>;
  }
  return (
    <div className="movement-list">
      {transactions.slice(0, compact ? 5 : undefined).map((transaction) => {
        const info = typeInfo[transaction.type];
        const Icon = info.icon;
        const isPositive = ["income", "reimbursement"].includes(transaction.type);
        return (
          <Link href={`/movimientos/${transaction.id}`} className="movement-row" key={transaction.id}>
            <span className={`movement-icon ${info.className}`}><Icon size={18} /></span>
            <span className="movement-main">
              <strong>{transaction.description}</strong>
              <small>{formatShortDate(transaction.occurredOn)} · {transaction.category}</small>
            </span>
            <span className={`movement-amount ${isPositive ? "amount-positive" : ""}`}>
              {isPositive ? "+" : "−"}{formatClp(transaction.amountClp).replace("$", "$")}
            </span>
            <ChevronRight size={17} className="movement-chevron" />
          </Link>
        );
      })}
    </div>
  );
}
