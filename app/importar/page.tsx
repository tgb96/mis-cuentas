import { ShieldCheck } from "lucide-react";
import { ImportWorkflow } from "@/components/import-workflow";

export default function ImportPage() {
  return (
    <div className="space-y-7">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Migración inicial</p>
          <h1>Importar y revisar</h1>
          <p>Convierte los hechos del Excel en registros auditables. Las fórmulas originales no se copian.</p>
        </div>
        <span className="heading-icon"><ShieldCheck size={21} /></span>
      </section>
      <ImportWorkflow />
    </div>
  );
}
