export type TransactionType =
  | "expense"
  | "income"
  | "reimbursement"
  | "internal_transfer"
  | "card_payment"
  | "adjustment"
  | "shared_expense";

export type PaymentState = "paid" | "pending" | "void";

export type Transaction = {
  id: string;
  occurredOn: string;
  description: string;
  amountClp: number;
  type: TransactionType;
  paymentState: PaymentState;
  category: string;
  account: string | null;
  note?: string;
};

export type DashboardData = {
  monthLabel: string;
  availableBalance: number;
  income: number;
  ownExpense: number;
  receivable: number;
  upcomingBills: Array<{
    id: string;
    dueDate: string;
    provider: string;
    amountClp: number;
    state: "pending" | "overdue";
  }>;
  categoryTotals: Array<{ category: string; amountClp: number; color: string }>;
  transactions: Transaction[];
  source: "demo" | "supabase";
};
