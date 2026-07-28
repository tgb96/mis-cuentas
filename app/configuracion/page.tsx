import { DatabaseZap, KeyRound, ShieldCheck } from "lucide-react";
import { hasSupabaseConfig } from "@/lib/config";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <section className="page-heading">
        <div><p className="eyebrow">Configuración y seguridad</p><h1>Base segura</h1><p>La app no almacena claves bancarias, MFA ni sesiones de portales de pago.</p></div>
        <span className="heading-icon"><ShieldCheck size={21} /></span>
      </section>
      <section className="section-card setup-list">
        <div><span className="setup-icon"><DatabaseZap size={19} /></span><span><strong>Base de datos</strong><small>{hasSupabaseConfig ? "Supabase configurado en este entorno." : "Pendiente: crea un proyecto Supabase privado."}</small></span></div>
        <div><span className="setup-icon"><KeyRound size={19} /></span><span><strong>Variables de entorno</strong><small>Usa <code>.env.local</code>; nunca incluyas claves reales en Git.</small></span></div>
        <div><span className="setup-icon"><ShieldCheck size={19} /></span><span><strong>Políticas RLS</strong><small>La migración inicial restringe cada tabla a <code>auth.uid()</code>.</small></span></div>
      </section>
      <section className="section-card prose-card">
        <h2>Activación inicial</h2>
        <ol>
          <li>Crea un proyecto Supabase y ejecuta <code>database/migrations/0001_initial_schema.sql</code>.</li>
          <li>Crea el único usuario autorizado en Supabase Auth.</li>
          <li>Copia <code>.env.example</code> como <code>.env.local</code> y completa las dos variables públicas.</li>
          <li>Inicia sesión e importa el Excel desde la pantalla Importar.</li>
        </ol>
      </section>
    </div>
  );
}
