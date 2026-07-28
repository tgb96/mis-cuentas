import { LockKeyhole } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { isSecureRuntime } from "@/lib/config";

export default function LoginPage() {
  if (!isSecureRuntime) {
    return <section className="placeholder-card"><LockKeyhole size={28} /><p className="eyebrow">Acceso protegido</p><h1>Configura primero tu proyecto privado.</h1><p>Agrega las variables de Supabase en <code>.env.local</code> para habilitar el inicio de sesión.</p></section>;
  }
  return (
    <section className="login-card">
      <span className="heading-icon"><LockKeyhole size={22} /></span>
      <p className="eyebrow">Acceso privado</p>
      <h1>Inicia sesión</h1>
      <p>Tu información financiera está protegida por autenticación y reglas de acceso por usuario.</p>
      <LoginForm />
    </section>
  );
}
