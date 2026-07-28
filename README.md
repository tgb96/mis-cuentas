# Mis Cuentas

PWA personal de finanzas para sustituir el control mensual en Excel por una fuente de verdad basada en movimientos individuales. Esta entrega implementa la **Etapa 0** del PRD: base segura, migración histórica revisable, Inicio, Movimientos y detalle.

## Incluye

- Next.js, TypeScript, Tailwind CSS y diseño adaptable para móvil.
- PWA con caché exclusiva de recursos de interfaz; nunca se cachean datos financieros ni respuestas de API.
- Autenticación Supabase, sesiones protegidas y esquema PostgreSQL con Row Level Security por `auth.uid()`.
- Migración atómica y auditable de movimientos, escenarios de presupuesto, lecturas de luz/agua y mantenciones desde el Excel.
- Vista previa obligatoria antes de guardar; el archivo se procesa en memoria y no se persiste.
- Inicio, listado mensual y detalle de movimiento. Las cuotas, tarjetas y repartos se reservaron para la Etapa 2, evitando doble conteo en esta primera migración.
- CI básico, Dependabot, `.gitignore` y licencia privada.

## Puesta en marcha local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Para revisar solo la interfaz sin conexión a datos, usa `NEXT_PUBLIC_DEMO_MODE=true`. Ese modo utiliza montos ficticios y no permite guardar importaciones.

## Configuración segura de Supabase

1. Crea un proyecto Supabase privado.
2. Ejecuta `database/migrations/0001_initial_schema.sql` en el SQL Editor o mediante la CLI de Supabase.
3. Crea el único usuario autorizado en Supabase Auth.
4. Completa en `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<tu-proyecto>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<tu-clave-publica>
NEXT_PUBLIC_DEMO_MODE=false
```

5. Inicia sesión y entra a **Importar**. Revisa cada grupo detectado y confirma la migración.

La clave de servicio de Supabase, credenciales bancarias, MFA y ClaveÚnica no son necesarias y no deben añadirse a este proyecto.

## Migración local alternativa

Para generar un JSON de revisión sin levantar la app:

```bash
python -m pip install -r scripts/requirements.txt
python scripts/import_excel.py --input "/ruta/CUENTAS 2026.xlsx" --output data/import-preview.json
```

`data/import-preview.json` está excluido de Git. El Excel original y cualquier exportación financiera deben mantenerse fuera del repositorio.

## Comprobaciones

```bash
npm run typecheck
npm run lint
npm run build
```

## Alcance pendiente

Registro rápido, filtros, recurrentes, exportación, tarjetas, cuotas, gastos compartidos, reportes, correo e importación bancaria están planificados en las etapas siguientes del PRD. No hay integración bancaria ni de pagos en esta fase.
