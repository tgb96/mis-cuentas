import { NextResponse } from "next/server";
import { createMigrationPreview } from "@/lib/importer";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Selecciona un archivo .xlsx." }, { status: 400 });
  if (!file.name.toLowerCase().endsWith(".xlsx")) return NextResponse.json({ error: "Solo se aceptan archivos .xlsx." }, { status: 415 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "El archivo supera el límite de 10 MB." }, { status: 413 });

  try {
    const preview = await createMigrationPreview(await file.arrayBuffer(), file.name);
    return NextResponse.json({ preview });
  } catch {
    return NextResponse.json({ error: "No se pudo leer el archivo. Verifica que sea un Excel válido." }, { status: 422 });
  }
}
