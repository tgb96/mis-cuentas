import { NextResponse } from "next/server";
import { isSecureRuntime } from "@/lib/config";
import { migrationPreviewSchema } from "@/lib/importer";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSecureRuntime) {
    return NextResponse.json({ error: "Configura Supabase antes de guardar una migración." }, { status: 409 });
  }

  const parsed = migrationPreviewSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "La vista previa no es válida." }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Supabase no está disponible." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para confirmar la migración." }, { status: 401 });

  const { data, error } = await supabase.rpc("import_migration", { p_preview: parsed.data });
  if (error) return NextResponse.json({ error: "La importación no pudo completarse. No se guardaron cambios.", detail: error.message }, { status: 422 });
  return NextResponse.json({ result: data });
}
