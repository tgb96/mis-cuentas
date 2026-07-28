import { ArrowUpRight, BellRing, CalendarClock, CircleDollarSign, HandCoins, WalletCards } from "lucide-react";
import Link from "next/link";
import { MovementTable } from "@/components/movement-table";
import { StatCard } from "@/components/stat-card";
import { getDashboardData } from "@/lib/data";
import { formatClp, formatShortDate } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getDashboardData();
  const maxCategory = Math.max(...data.categoryTotals.map((item) => item.amountClp), 1);

  return (
    <div className="space-y-7">
      <section className="hero">
        <div>
          <p className="eyebrow">Resumen de {data.monthLabel}</p>
          <h1>Tu dinero, claro y bajo control.</h1>
          <p className="hero-copy">Flujo real, próximos vencimientos y movimientos en un solo lugar.</p>
        </div>
        <Link href="/importar" className="primary-button">Importar Excel</Link>
      </section>

      <section className="balance-card" aria-label="Saldo disponible estimado">
        <div className="balance-heading"><WalletCards size={20} /><span>Saldo disponible estimado</span></div>
        <strong>{formatClp(data.availableBalance)}</strong>
        <p>Ingresos menos gastos propios y reembolsos registrados.</p>
      </section>

      <section className="stat-grid" aria-label="Resumen financiero">
        <StatCard label="Ingresos" amount={data.income} icon={CircleDollarSign} tone="positive" />
        <StatCard label="Gasto propio" amount={data.ownExpense} icon={ArrowUpRight} />
        <StatCard label="Por cobrar" amount={data.receivable} icon={HandCoins} tone="warning" />
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div><p className="eyebrow">Vencimientos</p><h2>Próximos pagos</h2></div>
          <BellRing size={20} className="text-indigo-600" />
        </div>
        {data.upcomingBills.length ? (
          <div className="bill-list">
            {data.upcomingBills.map((bill) => (
              <div className="bill-row" key={bill.id}>
                <span className="bill-icon"><CalendarClock size={18} /></span>
                <span><strong>{bill.provider}</strong><small>Vence {formatShortDate(bill.dueDate)}</small></span>
                <span className={bill.state === "overdue" ? "overdue-amount" : ""}>{formatClp(bill.amountClp)}</span>
              </div>
            ))}
          </div>
        ) : <div className="empty-state">No tienes obligaciones pendientes registradas.</div>}
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div><p className="eyebrow">Distribución</p><h2>Gasto por categoría</h2></div>
        </div>
        {data.categoryTotals.length ? (
          <div className="category-list">
            {data.categoryTotals.map((item) => (
              <div className="category-row" key={item.category}>
                <div className="category-label"><span>{item.category}</span><strong>{formatClp(item.amountClp)}</strong></div>
                <div className="bar-track"><span className={`bar-fill ${item.color}`} style={{ width: `${Math.max((item.amountClp / maxCategory) * 100, 5)}%` }} /></div>
              </div>
            ))}
          </div>
        ) : <div className="empty-state">Categoriza tus movimientos para ver esta distribución.</div>}
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div><p className="eyebrow">Historial</p><h2>Últimos movimientos</h2></div>
          <Link href="/movimientos" className="quiet-link">Ver todos</Link>
        </div>
        <MovementTable transactions={data.transactions} compact />
      </section>
    </div>
  );
}
