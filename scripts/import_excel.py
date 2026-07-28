#!/usr/bin/env python3
"""Create an offline, reviewable JSON preview from the legacy Mis Cuentas workbook.

The preview is intentionally ignored by Git. This script does not alter the source
workbook or connect to a database.
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import date, datetime
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

MONTHS = {
    "ENERO": 1, "FEBRERO": 2, "MARZO": 3, "ABRIL": 4,
    "MAYO": 5, "JUNIO": 6, "JULIO": 7, "AGOSTO": 8,
    "SEPTIEMBRE": 9, "OCTUBRE": 10, "NOVIEMBRE": 11, "DICIEMBRE": 12,
}
CATEGORY_MAP = {
    "SERVICIOS": ("Vivienda y servicios", "expense"),
    "AUTOPISTAS": ("Transporte y autopistas", "expense"),
    "STREAMING": ("Streaming", "expense"),
    "BENCINA": ("Bencina", "expense"),
    "OTROS": ("Otros", "expense"),
    "ABONOS": ("Reembolsos", "reimbursement"),
}


def normalize(value: Any) -> str:
    return str(value or "").strip().upper()


def money(value: Any) -> int | None:
    if isinstance(value, (int, float)):
        return round(value)
    if isinstance(value, str):
        cleaned = re.sub(r"[^\d,-]", "", value).replace(",", ".")
        try:
            return round(float(cleaned))
        except ValueError:
            return None
    return None


def iso_date(value: Any) -> str | None:
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return None


def last_day(year: int, month: int) -> str:
    if month == 12:
        return date(year + 1, 1, 1).fromordinal(date(year + 1, 1, 1).toordinal() - 1).isoformat()
    return date(year, month + 1, 1).fromordinal(date(year, month + 1, 1).toordinal() - 1).isoformat()


def parse_monthly_sheet(sheet: Any, warnings: list[str]) -> list[dict[str, Any]]:
    month = MONTHS.get(normalize(sheet.title))
    if not month:
        return []
    current_section: str | None = None
    records: list[dict[str, Any]] = []
    for row_number in range(1, sheet.max_row + 1):
        section = normalize(sheet.cell(row_number, 3).value)
        description = str(sheet.cell(row_number, 4).value or "").strip()
        raw_date = iso_date(sheet.cell(row_number, 5).value)
        amount_clp = money(sheet.cell(row_number, 6).value)
        note = str(sheet.cell(row_number, 7).value or "").strip()

        if section in CATEGORY_MAP:
            current_section = section
        if any(term in section for term in ("TARJETA", "CUOTAS", "PRODUCTOS", "MONTO FACTURADO")):
            current_section = "IGNORE"
            continue
        if current_section not in CATEGORY_MAP or not description:
            continue
        if normalize(description) in {"TOTAL", "SUBTOTAL", "TOTAL DEL MES", "FECHA", "MONTO"}:
            continue
        if not amount_clp or amount_clp <= 0:
            continue

        category, transaction_type = CATEGORY_MAP[current_section]
        if current_section == "ABONOS" and re.search(r"SUELDO|REMUNERACI[ÓO]N", description, re.IGNORECASE):
            category, transaction_type = "Ingresos", "income"
        occurred_on = raw_date or last_day(2026, month)
        if not raw_date:
            warnings.append(f"{sheet.title}, fila {row_number}: se asignó el último día del mes por falta de fecha.")
        record = {
            "sourceId": f"{sheet.title}-{row_number}",
            "occurredOn": occurred_on,
            "description": description,
            "amountClp": amount_clp,
            "type": transaction_type,
            "category": category,
            "sourceSheet": sheet.title,
            "sourceRow": row_number,
        }
        if note:
            record["note"] = note
        records.append(record)
    return records


def parse_budgets(sheet: Any) -> list[dict[str, Any]]:
    if not sheet:
        return []
    line_names = ["Departamento", "Cuota auto", "Supermercado", "Bencina", "Streaming", "Autopistas"]
    budgets = []
    for row_number in range(1, sheet.max_row + 1):
        name = str(sheet.cell(row_number, 1).value or "").strip()
        if not re.fullmatch(r"Grado\s+(12|14|17)", name, re.IGNORECASE):
            continue
        budgets.append({
            "name": name,
            "incomeClp": money(sheet.cell(row_number, 2).value) or 0,
            "lines": [
                {"name": label, "amountClp": money(sheet.cell(row_number, column).value) or 0}
                for column, label in enumerate(line_names, start=3)
            ],
        })
    return budgets


def consumption(value: Any) -> tuple[float, str] | None:
    match = re.search(r"([\d.,]+)\s*(kWh|m3)", str(value or ""), re.IGNORECASE)
    if not match:
        return None
    return float(match.group(1).replace(",", ".")), "kWh" if match.group(2) == "kWh" else "m3"


def parse_utilities(sheet: Any) -> list[dict[str, Any]]:
    if not sheet:
        return []
    readings, year = [], None
    for row_number in range(1, sheet.max_row + 1):
        possible_year = money(sheet.cell(row_number, 2).value)
        if possible_year and 2020 <= possible_year <= 2100:
            year = possible_year
            continue
        month = MONTHS.get(normalize(sheet.cell(row_number, 2).value))
        if not year or not month:
            continue
        period_date = f"{year}-{month:02d}-01"
        for provider, consumption_column, amount_column in (("electricity", 3, 4), ("water", 6, 7)):
            usage = consumption(sheet.cell(row_number, consumption_column).value)
            amount_clp = money(sheet.cell(row_number, amount_column).value)
            if usage and amount_clp and amount_clp > 0:
                quantity, unit = usage
                readings.append({
                    "sourceId": f"{provider}-{year}-{month}", "provider": provider,
                    "periodDate": period_date, "consumption": quantity,
                    "unit": unit, "amountClp": amount_clp,
                })
    return readings


def parse_maintenance(sheet: Any) -> list[dict[str, Any]]:
    if not sheet:
        return []
    records = []
    for row_number in range(1, sheet.max_row + 1):
        occurred_on = iso_date(sheet.cell(row_number, 2).value)
        workshop = str(sheet.cell(row_number, 3).value or "").strip()
        odometer = money(sheet.cell(row_number, 4).value)
        services = str(sheet.cell(row_number, 5).value or "").strip()
        amount_clp = money(sheet.cell(row_number, 6).value)
        note = str(sheet.cell(row_number, 7).value or "").strip()
        if not (occurred_on and workshop and odometer is not None and services and amount_clp and amount_clp > 0):
            continue
        record = {"occurredOn": occurred_on, "workshop": workshop, "odometerKm": odometer, "services": services, "amountClp": amount_clp}
        if note:
            record["note"] = note
        records.append(record)
    return records


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path, help="Ruta al archivo CUENTAS 2026.xlsx")
    parser.add_argument("--output", required=True, type=Path, help="Ruta del JSON de vista previa")
    args = parser.parse_args()
    if args.input.suffix.lower() != ".xlsx":
        parser.error("El archivo de entrada debe ser .xlsx")

    # The legacy workbook contains preformatted empty rows; normal mode keeps
    # worksheet dimensions reliable while still reading cached formula values.
    workbook = load_workbook(args.input, data_only=True, read_only=False)
    warnings: list[str] = []
    transactions = [
        record for sheet_name in MONTHS
        if (sheet := workbook[sheet_name] if sheet_name in workbook.sheetnames else None)
        for record in parse_monthly_sheet(sheet, warnings)
    ]
    preview = {
        "sourceFileName": args.input.name,
        "generatedAt": datetime.now().astimezone().isoformat(),
        "transactions": transactions,
        "budgets": parse_budgets(workbook["Presupesto"] if "Presupesto" in workbook.sheetnames else None),
        "utilityReadings": parse_utilities(workbook["LUZ  AGUA"] if "LUZ  AGUA" in workbook.sheetnames else None),
        "maintenanceRecords": parse_maintenance(workbook["AUTO"] if "AUTO" in workbook.sheetnames else None),
        "warnings": warnings,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(preview, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Vista previa creada: {args.output}")
    print(f"Movimientos: {len(transactions)} | Lecturas: {len(preview['utilityReadings'])} | Mantenciones: {len(preview['maintenanceRecords'])}")


if __name__ == "__main__":
    main()
