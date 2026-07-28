import { ArrowLeft, BadgeCheck, CalendarDays, CircleDollarSign, CreditCard, Tags } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTransactionById } from "@/lib/data";
import { formatClp } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export default async function MovementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const transaction = await getTransactionById(id);
  if (!transaction) notFound();

  const isPositive = ["income", "reimbursement"].includes(transaction.type);
  return (
    <div className="space-y-6">
      <Link href="/movimientos" className="back-link"><ArrowLeft size={18} /> Volver a movimientos</Link>
      <section className="detail-card">
        <p className="eyebrow">Detalle del movimiento</p>
        <h1>{transaction.description}</h1>
        <strong className={isPositive ? "detail-amount amount-positive" : "detail-amount"}>{isPositive ? "+" : "−"}{formatClp(transaction.amountClp)}</strong>
        <span className={`status-pill ${transaction.paymentState === "paid" ? "status-paid" : "status-pending"}`}>
          <BadgeCheck size={15} /> {transaction.paymentState === "paid" ? "Confirmado" : "Pendiente"}
        </span>
      </section>
      <section className="section-card detail-list">
        <div><span className="detail-label"><CalendarDays size={18} /> Fecha</span><strong>{transaction.formattedDate}</strong></div>
        <div><span className="detail-label"><Tags size={18} /> Categoría</span><strong>{transaction.category}</strong></div>
        <div><span className="detail-label"><CreditCard size={18} /> Cuenta u origen</span><strong>{transaction.account ?? "Sin cuenta asociada"}</strong></div>
        <div><span className="detail-label"><CircleDollarSign size={18} /> Tipo</span><strong>{transaction.type === "expense" ? "Gasto" : transaction.type === "income" ? "Ingreso" : "Otro movimiento"}</strong></div>
        {transaction.note && <div><span className="detail-label">Nota</span><strong>{transaction.note}</strong></div>}
      </section>
    </div>
  );
}
