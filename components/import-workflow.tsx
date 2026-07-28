"use client";

import { AlertTriangle, CheckCircle2, FileSpreadsheet, LoaderCircle, LockKeyhole, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { hasSupabaseConfig } from "@/lib/config";
import { formatClp } from "@/lib/formatters";
import type { MigrationPreview } from "@/lib/importer";

export function ImportWorkflow() {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [preview, setPreview] = useState<MigrationPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  async function requestPreview() {
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setError("Selecciona primero el archivo CUENTAS 2026.xlsx.");
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await fetch("/api/import/preview", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo crear la vista previa.");
      setPreview(result.preview);
    } catch (reason) {
      setPreview(null);
      setError(reason instanceof Error ? reason.message : "No se pudo crear la vista previa.");
    } finally {
      setLoading(false);
    }
  }

  async function commit() {
    if (!preview) return;
    setCommitting(true);
    setError(null);
    try {
      const response = await fetch("/api/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preview),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo confirmar la migración.");
      setSuccess(`Migración confirmada: ${result.result.transactions} movimientos guardados.`);
      window.setTimeout(() => router.push("/"), 900);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo confirmar la migración.");
    } finally {
      setCommitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="section-card upload-card">
        <FileSpreadsheet size={30} className="text-emerald-600" />
        <div>
          <h2>1. Selecciona tu Excel</h2>
          <p>Se procesa en memoria para construir una vista previa. El archivo no queda almacenado en el servidor.</p>
        </div>
        <input ref={inputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Seleccionar archivo Excel" />
        <button type="button" className="primary-button" onClick={requestPreview} disabled={loading}>
          {loading ? <LoaderCircle size={17} className="animate-spin" /> : <Upload size={17} />} {loading ? "Analizando…" : "Crear vista previa"}
        </button>
      </section>

      {error && <p className="form-message form-message-error"><AlertTriangle size={16} /> {error}</p>}
      {success && <p className="form-message form-message-success"><CheckCircle2 size={16} /> {success}</p>}

      {preview && (
        <section className="section-card preview-card">
          <div className="section-heading">
            <div><p className="eyebrow">Revisión antes de guardar</p><h2>2. Confirma lo que se migrará</h2></div>
            <span className="status-pill status-paid"><CheckCircle2 size={15} /> Vista previa lista</span>
          </div>
          <p className="preview-source">Origen: <strong>{preview.sourceFileName}</strong>. Las compras en cuotas, pagos de tarjetas y repartos compartidos se dejan fuera de esta primera migración para no crear dobles conteos.</p>
          <div className="import-summary">
            <div><strong>{preview.transactions.length}</strong><span>movimientos</span></div>
            <div><strong>{preview.budgets.length}</strong><span>escenarios</span></div>
            <div><strong>{preview.utilityReadings.length}</strong><span>lecturas</span></div>
            <div><strong>{preview.maintenanceRecords.length}</strong><span>mantenciones</span></div>
          </div>
          <details open>
            <summary>Movimientos detectados ({preview.transactions.length})</summary>
            <div className="preview-table-wrap">
              <table className="preview-table">
                <thead><tr><th>Fecha</th><th>Descripción</th><th>Categoría</th><th>Monto</th></tr></thead>
                <tbody>
                  {preview.transactions.map((item) => (
                    <tr key={item.sourceId}><td>{item.occurredOn}</td><td>{item.description}</td><td>{item.category}</td><td>{formatClp(item.amountClp)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          {preview.warnings.length > 0 && (
            <details className="warnings">
              <summary><AlertTriangle size={16} /> Advertencias de revisión ({preview.warnings.length})</summary>
              <ul>{preview.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
            </details>
          )}
          <div className="commit-area">
            {hasSupabaseConfig ? (
              <button type="button" className="primary-button" onClick={commit} disabled={committing}>
                {committing ? <LoaderCircle size={17} className="animate-spin" /> : <LockKeyhole size={17} />} {committing ? "Guardando…" : "Confirmar migración"}
              </button>
            ) : (
              <p className="setup-message"><LockKeyhole size={17} /> Configura Supabase e inicia sesión para habilitar el guardado. La vista previa ya te permite revisar el archivo sin exponerlo.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
