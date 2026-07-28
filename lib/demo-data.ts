import type { DashboardData, Transaction } from "@/lib/types";

// Datos ficticios. Los movimientos del Excel se migran localmente tras revisión
// y no se incluyen en el repositorio, aunque sea privado.
export const demoTransactions: Transaction[] = [
  {
    id: "demo-1",
    occurredOn: "2026-07-27",
    description: "Servicio eléctrico",
    amountClp: 128400,
    type: "expense",
    paymentState: "paid",
    category: "Vivienda y servicios",
    account: "Cuenta corriente",
  },
  {
    id: "demo-2",
    occurredOn: "2026-07-26",
    description: "Supermercado",
    amountClp: 68490,
    type: "expense",
    paymentState: "paid",
    category: "Supermercado",
    account: "Tarjeta",
  },
  {
    id: "demo-3",
    occurredOn: "2026-07-25",
    description: "Abono compartido recibido",
    amountClp: 42000,
    type: "reimbursement",
    paymentState: "paid",
    category: "Reembolsos",
    account: "Cuenta corriente",
  },
  {
    id: "demo-4",
    occurredOn: "2026-07-24",
    description: "Combustible",
    amountClp: 35000,
    type: "expense",
    paymentState: "paid",
    category: "Transporte",
    account: "Cuenta corriente",
  },
  {
    id: "demo-5",
    occurredOn: "2026-07-21",
    description: "Ingreso mensual",
    amountClp: 1480000,
    type: "income",
    paymentState: "paid",
    category: "Ingresos",
    account: "Cuenta corriente",
  },
];

export const demoDashboard: DashboardData = {
  monthLabel: "Julio 2026",
  availableBalance: 751610,
  income: 1480000,
  ownExpense: 335890,
  receivable: 42000,
  upcomingBills: [
    {
      id: "bill-1",
      dueDate: "2026-07-29",
      provider: "Cuenta de telecomunicaciones",
      amountClp: 8495,
      state: "pending",
    },
    {
      id: "bill-2",
      dueDate: "2026-07-31",
      provider: "Crédito del vehículo",
      amountClp: 142176,
      state: "pending",
    },
  ],
  categoryTotals: [
    { category: "Vivienda y servicios", amountClp: 128400, color: "bg-indigo-500" },
    { category: "Supermercado", amountClp: 68490, color: "bg-emerald-500" },
    { category: "Transporte", amountClp: 35000, color: "bg-amber-500" },
    { category: "Otros", amountClp: 104000, color: "bg-slate-400" },
  ],
  transactions: demoTransactions,
  source: "demo",
};
