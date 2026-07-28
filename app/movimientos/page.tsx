import { ListFilter } from "lucide-react";
import { MovementTable } from "@/components/movement-table";
import { getDashboardData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function MovementsPage() {
  const data = await getDashboardData();
  return (
    <div className="space-y-7">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Historial</p>
          <h1>Movimientos</h1>
          <p>Vista mensual de registros confirmados. Los filtros y reglas llegan en la siguiente etapa.</p>
        </div>
        <span className="heading-icon"><ListFilter size={21} /></span>
      </section>
      <section className="section-card">
        <div className="list-meta"><span>{data.monthLabel}</span><span>{data.transactions.length} movimientos</span></div>
        <MovementTable transactions={data.transactions} />
      </section>
    </div>
  );
}
