import readXlsxFile, { type SheetData } from "read-excel-file/node";
import { z } from "zod";
import type { TransactionType } from "@/lib/types";

const MONTHS: Record<string, number> = {
  ENERO: 1,
  FEBRERO: 2,
  MARZO: 3,
  ABRIL: 4,
  MAYO: 5,
  JUNIO: 6,
  JULIO: 7,
  AGOSTO: 8,
  SEPTIEMBRE: 9,
  OCTUBRE: 10,
  NOVIEMBRE: 11,
  DICIEMBRE: 12,
};

const CATEGORY_MAP: Record<string, { category: string; type: TransactionType }> = {
  SERVICIOS: { category: "Vivienda y servicios", type: "expense" },
  AUTOPISTAS: { category: "Transporte y autopistas", type: "expense" },
  STREAMING: { category: "Streaming", type: "expense" },
  BENCINA: { category: "Bencina", type: "expense" },
  OTROS: { category: "Otros", type: "expense" },
  ABONOS: { category: "Reembolsos", type: "reimbursement" },
};

export const migrationPreviewSchema = z.object({
  sourceFileName: z.string().min(1),
  generatedAt: z.string(),
  transactions: z.array(
    z.object({
      sourceId: z.string(),
      occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      description: z.string().min(1),
      amountClp: z.number().int().positive(),
      type: z.enum(["expense", "income", "reimbursement", "internal_transfer", "card_payment", "adjustment", "shared_expense"]),
      category: z.string().min(1),
      note: z.string().optional(),
      sourceSheet: z.string(),
      sourceRow: z.number().int().positive(),
    }),
  ),
  budgets: z.array(
    z.object({
      name: z.string(),
      incomeClp: z.number().int().nonnegative(),
      lines: z.array(z.object({ name: z.string(), amountClp: z.number().int().nonnegative() })),
    }),
  ),
  utilityReadings: z.array(
    z.object({
      sourceId: z.string(),
      provider: z.enum(["electricity", "water"]),
      periodDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      consumption: z.number().positive(),
      unit: z.enum(["kWh", "m3"]),
      amountClp: z.number().int().positive(),
    }),
  ),
  maintenanceRecords: z.array(
    z.object({
      occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      workshop: z.string().min(1),
      odometerKm: z.number().int().nonnegative(),
      services: z.string().min(1),
      amountClp: z.number().int().positive(),
      note: z.string().optional(),
    }),
  ),
  warnings: z.array(z.string()),
});

export type MigrationPreview = z.infer<typeof migrationPreviewSchema>;

function cell(row: SheetData[number] | undefined, column: number): unknown {
  return row?.[column - 1];
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : value === null || value === undefined ? "" : String(value).trim();
}

function amount(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value);
  if (typeof value === "string") {
    const numeric = Number(value.replace(/[^\d,-]/g, "").replace(",", "."));
    return Number.isFinite(numeric) ? Math.round(numeric) : null;
  }
  return null;
}

function isoDate(value: unknown) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null;
  return value.toISOString().slice(0, 10);
}

function normalizeHeading(value: string) {
  return value.trim().toLocaleUpperCase("es-CL");
}

function monthLastDay(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

function parseMonthlySheet(sheetName: string, sheet: SheetData, warnings: string[]): MigrationPreview["transactions"] {
  const month = MONTHS[normalizeHeading(sheetName)];
  if (!month) return [];
  const transactions: MigrationPreview["transactions"] = [];
  let currentCategory: keyof typeof CATEGORY_MAP | "ignore" | null = null;

  for (let index = 0; index < sheet.length; index += 1) {
    const row = sheet[index];
    const rowNumber = index + 1;
    const section = normalizeHeading(text(cell(row, 3)));
    const description = text(cell(row, 4));
    const rawDate = isoDate(cell(row, 5));
    const rawAmount = amount(cell(row, 6));
    const note = text(cell(row, 7));

    if (section in CATEGORY_MAP) currentCategory = section as keyof typeof CATEGORY_MAP;
    if (
      section.includes("TARJETA") ||
      section.includes("CUOTAS") ||
      section.includes("PRODUCTOS") ||
      section.includes("MONTO FACTURADO")
    ) {
      currentCategory = "ignore";
      continue;
    }
    if (!currentCategory || currentCategory === "ignore") continue;
    if (!description || ["TOTAL", "SUBTOTAL", "TOTAL DEL MES", "FECHA", "MONTO"].includes(normalizeHeading(description))) continue;
    if (!rawAmount || rawAmount <= 0) continue;

    const parsedDate = rawDate ?? monthLastDay(2026, month);
    if (!rawDate) warnings.push(`${sheetName}, fila ${rowNumber}: se usó el último día del mes porque no había fecha.`);
    const mapping = CATEGORY_MAP[currentCategory];
    const isSalary = currentCategory === "ABONOS" && /SUELDO|REMUNERACI[ÓO]N/i.test(description);
    transactions.push({
      sourceId: `${sheetName}-${rowNumber}`,
      occurredOn: parsedDate,
      description,
      amountClp: rawAmount,
      type: isSalary ? "income" : mapping.type,
      category: isSalary ? "Ingresos" : mapping.category,
      note: note || undefined,
      sourceSheet: sheetName,
      sourceRow: rowNumber,
    });
  }
  return transactions;
}

function parseBudgets(sheet: SheetData | undefined): MigrationPreview["budgets"] {
  if (!sheet) return [];
  const lineNames = ["Departamento", "Cuota auto", "Supermercado", "Bencina", "Streaming", "Autopistas"];
  const budgets: MigrationPreview["budgets"] = [];
  for (let index = 0; index < sheet.length; index += 1) {
    const row = sheet[index];
    const name = text(cell(row, 1));
    if (!/^Grado\s+(12|14|17)$/i.test(name)) continue;
    const incomeClp = amount(cell(row, 2)) ?? 0;
    const lines = lineNames.map((lineName, index) => ({
      name: lineName,
      amountClp: amount(cell(row, index + 3)) ?? 0,
    }));
    budgets.push({ name, incomeClp, lines });
  }
  return budgets;
}

function parseConsumption(value: unknown) {
  const raw = text(value);
  const match = raw.match(/([\d.,]+)\s*(kWh|m3)/i);
  if (!match) return null;
  return { amount: Number(match[1].replace(",", ".")), unit: match[2] === "kWh" ? "kWh" as const : "m3" as const };
}

function parseUtilities(sheet: SheetData | undefined): MigrationPreview["utilityReadings"] {
  if (!sheet) return [];
  const readings: MigrationPreview["utilityReadings"] = [];
  let year: number | null = null;
  for (let index = 0; index < sheet.length; index += 1) {
    const row = sheet[index];
    const possibleYear = amount(cell(row, 2));
    if (possibleYear && possibleYear >= 2020 && possibleYear <= 2100) {
      year = possibleYear;
      continue;
    }
    if (!year) continue;
    const monthName = normalizeHeading(text(cell(row, 2)));
    const month = MONTHS[monthName];
    if (!month) continue;
    const periodDate = `${year}-${String(month).padStart(2, "0")}-01`;
    const electricity = parseConsumption(cell(row, 3));
    const electricityAmount = amount(cell(row, 4));
    const water = parseConsumption(cell(row, 6));
    const waterAmount = amount(cell(row, 7));
    if (electricity && electricityAmount && electricityAmount > 0) {
      readings.push({ sourceId: `electricity-${year}-${month}`, provider: "electricity", periodDate, consumption: electricity.amount, unit: electricity.unit, amountClp: electricityAmount });
    }
    if (water && waterAmount && waterAmount > 0) {
      readings.push({ sourceId: `water-${year}-${month}`, provider: "water", periodDate, consumption: water.amount, unit: water.unit, amountClp: waterAmount });
    }
  }
  return readings;
}

function parseMaintenance(sheet: SheetData | undefined): MigrationPreview["maintenanceRecords"] {
  if (!sheet) return [];
  const records: MigrationPreview["maintenanceRecords"] = [];
  for (let index = 0; index < sheet.length; index += 1) {
    const row = sheet[index];
    const occurredOn = isoDate(cell(row, 2));
    const workshop = text(cell(row, 3));
    const odometerKm = amount(cell(row, 4));
    const services = text(cell(row, 5));
    const amountClp = amount(cell(row, 6));
    const note = text(cell(row, 7));
    if (!occurredOn || !workshop || odometerKm === null || !services || !amountClp || amountClp <= 0) continue;
    records.push({ occurredOn, workshop, odometerKm, services, amountClp, note: note || undefined });
  }
  return records;
}

export async function createMigrationPreview(file: ArrayBuffer, sourceFileName: string): Promise<MigrationPreview> {
  const workbook = await readXlsxFile(Buffer.from(file));
  const sheets = new Map(workbook.map(({ sheet, data }) => [sheet, data]));
  const warnings: string[] = [];
  const transactions = Object.keys(MONTHS).flatMap((month) => {
    const sheet = sheets.get(month);
    return sheet ? parseMonthlySheet(month, sheet, warnings) : [];
  });
  const preview = {
    sourceFileName,
    generatedAt: new Date().toISOString(),
    transactions,
    budgets: parseBudgets(sheets.get("Presupesto")),
    utilityReadings: parseUtilities(sheets.get("LUZ  AGUA")),
    maintenanceRecords: parseMaintenance(sheets.get("AUTO")),
    warnings,
  };
  return migrationPreviewSchema.parse(preview);
}
