# Datos locales de migración

Los datos financieros reales no se versionan. Para crear una vista previa desde el
Excel ejecuta el importador con un archivo local:

```bash
python scripts/import_excel.py --input "/ruta/CUENTAS 2026.xlsx" --output data/import-preview.json
```

`import-preview.json` queda excluido de Git. La aplicación permite revisar el
archivo en el navegador antes de confirmar una migración autenticada.
