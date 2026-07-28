import { demoDashboard } from "@/lib/demo-data";
import { demoModeEnabled } from "@/lib/config";
import { formatDate } from "@/lib/formatters";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DashboardData, Transaction, TransactionType } from "@/lib/types";

type DatabaseTransaction = {
  id: string;
  occurred_on: string;
  description: string;
  amount_clp: number;
  type: TransactionType;
  payment_state: "paid" | "pending" | "void";
  categories: { name: string } | { name: string }[] | null;
  accounts: { name: string } | { name: string }[] | null;
  note: string | null;
};

const relationName = (relation: DatabaseTransaction["categories"] | DatabaseTransaction["accounts"]) =>
  Array.isArray(relation) ? relation[0]?.name ?? null : relation?.name ?? null;

const monthBounds = (date = new Date()) => {
  const from = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const to = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
};

export async function getDashboardData(): Promise<DashboardData> {
  if (demoModeEnabled) return demoDashboard;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return demoDashboard;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return demoDashboard;

  const { from, to } = monthBounds();
  const { data, error } = await supabase
    .from("transactions")
    .select("id, occurred_on, description, amount_clp, type, payment_state, note, categories(name), accounts(name)")
    .eq("user_id", user.id)
    .gte("occurred_on", from)
    .lt("occurred_on", to)
    .neq("payment_state", "void")
    .order("occurred_on", { ascending: false });

  if (error || !data) {
    return { ...demoDashboard, source: "supabase", transactions: [] };
  }

  const transactions: Transaction[] = (data as DatabaseTransaction[]).map((row) => ({
    id: row.id,
    occurredOn: row.occurred_on,
    description: row.description,
    amountClp: Number(row.amount_clp),
    type: row.type,
    paymentState: row.payment_state,
    category: relationName(row.categories) ?? "Sin categoría",
    account: relationName(row.accounts),
    note: row.note ?? undefined,
  }));

  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amountClp, 0);
  const ownExpense = transactions
    .filter((transaction) =>
      ["expense", "shared_expense", "card_payment"].includes(transaction.type),
    )
    .reduce((total, transaction) => total + transaction.amountClp, 0);
  const receivable = transactions
    .filter((transaction) => transaction.type === "reimbursement")
    .reduce((total, transaction) => total + transaction.amountClp, 0);
  const byCategory = new Map<string, number>();
  transactions
    .filter((transaction) => transaction.type !== "income")
    .forEach((transaction) => {
      byCategory.set(
        transaction.category,
        (byCategory.get(transaction.category) ?? 0) + transaction.amountClp,
      );
    });

  const colors = ["bg-indigo-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500", "bg-slate-400"];
  const categoryTotals = [...byCategory.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, amountClp], index) => ({
      category,
      amountClp,
      color: colors[index],
    }));

  const { data: bills } = await supabase
    .from("recurring_bills")
    .select("id, provider, estimated_amount_clp, due_date, status")
    .eq("user_id", user.id)
    .in("status", ["pending", "overdue"])
    .order("due_date", { ascending: true })
    .limit(3);

  const monthLabel = new Intl.DateTimeFormat("es-CL", {
    month: "long",
    year: "numeric",
    timeZone: "America/Santiago",
  }).format(new Date());

  return {
    monthLabel: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
    availableBalance: income - ownExpense + receivable,
    income,
    ownExpense,
    receivable,
    upcomingBills:
      bills?.map((bill) => ({
        id: bill.id,
        provider: bill.provider,
        amountClp: Number(bill.estimated_amount_clp),
        dueDate: bill.due_date,
        state: bill.status as "pending" | "overdue",
      })) ?? [],
    categoryTotals,
    transactions,
    source: "supabase",
  };
}

export async function getTransactionById(id: string) {
  const dashboard = await getDashboardData();
  const transaction = dashboard.transactions.find((item) => item.id === id);
  return transaction
    ? { ...transaction, formattedDate: formatDate(transaction.occurredOn), source: dashboard.source }
    : null;
}
