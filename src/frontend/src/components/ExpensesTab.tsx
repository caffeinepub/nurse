import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pencil, Plus, Receipt, Trash2, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Expense } from "../backend";
import { ExpenseCategory } from "../backend";
import {
  useDeleteExpense,
  useGetExpenses,
  useGetSettings,
} from "../hooks/useQueries";
import { formatDate } from "../utils/helpers";
import { ExpenseForm } from "./ExpenseForm";

interface ExpensesTabProps {
  patientId: bigint;
}

const CATEGORY_LABELS: Record<string, string> = {
  medication: "Medication",
  consultation: "Consultation",
  tests: "Tests / Lab",
  hospitalization: "Hospitalization",
  other: "Other",
};

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Cash",
  insurance: "Insurance",
  card: "Card",
};

function getCategoryStyle(cat: string): string {
  switch (cat) {
    case "medication":
      return "nurse-badge-info";
    case "consultation":
      return "nurse-badge-success";
    case "tests":
      return "nurse-badge-warning";
    case "hospitalization":
      return "nurse-badge-critical";
    default:
      return "nurse-badge-muted";
  }
}

export function ExpensesTab({ patientId }: ExpensesTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const { data: expenses = [], isLoading } = useGetExpenses(patientId);
  const { data: settings } = useGetSettings();
  const deleteExpense = useDeleteExpense();

  const currency = settings?.currencySymbol ?? "$";

  const totals = useMemo(() => {
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const todayMs = todayDate.getTime();

    const startOfWeek = new Date(todayDate);
    startOfWeek.setDate(todayDate.getDate() - todayDate.getDay());
    const weekMs = startOfWeek.getTime();

    const startOfMonth = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth(),
      1,
    );
    const monthMs = startOfMonth.getTime();

    let todayTotal = 0;
    let weekTotal = 0;
    let monthTotal = 0;
    let allTotal = 0;
    for (const e of expenses) {
      const ts = Number(e.date);
      allTotal += e.amount;
      if (ts >= monthMs) monthTotal += e.amount;
      if (ts >= weekMs) weekTotal += e.amount;
      if (ts >= todayMs) todayTotal += e.amount;
    }
    return { todayTotal, weekTotal, monthTotal, allTotal };
  }, [expenses]);

  const filtered = useMemo(() => {
    return expenses
      .filter((e) => {
        const ts = Number(e.date);
        if (filterCategory !== "all" && e.category !== filterCategory)
          return false;
        if (filterFrom) {
          const from = new Date(filterFrom).getTime();
          if (ts < from) return false;
        }
        if (filterTo) {
          const to = new Date(filterTo).getTime() + 86400000;
          if (ts > to) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.date) - Number(a.date));
  }, [expenses, filterCategory, filterFrom, filterTo]);

  const handleDelete = async (e: Expense) => {
    if (!confirm("Delete this expense?")) return;
    try {
      await deleteExpense.mutateAsync({ id: e.id, patientId });
      toast.success("Expense deleted");
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {["today", "week", "month", "all"].map((k) => (
            <Skeleton key={k} className="h-16 w-full" />
          ))}
        </div>
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const fmt = (n: number) => `${currency}${n.toFixed(2)}`;

  const summaryCards = [
    { label: "Today", value: totals.todayTotal, icon: "📅" },
    { label: "This Week", value: totals.weekTotal, icon: "📆" },
    { label: "This Month", value: totals.monthTotal, icon: "🗓️" },
    { label: "All Time", value: totals.allTotal, icon: "📊" },
  ];

  return (
    <div className="space-y-4 pb-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summaryCards.map((s) => (
          <div
            key={s.label}
            className="bg-card border border-border rounded-xl p-3 shadow-xs"
          >
            <div className="text-xs text-muted-foreground mb-1">
              {s.icon} {s.label}
            </div>
            <div className="font-display font-bold text-lg">{fmt(s.value)}</div>
          </div>
        ))}
      </div>

      {/* Filters + Add */}
      <div className="flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-[120px]">
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Input
          type="date"
          value={filterFrom}
          onChange={(e) => setFilterFrom(e.target.value)}
          className="h-9 text-xs w-36"
          placeholder="From"
        />
        <Input
          type="date"
          value={filterTo}
          onChange={(e) => setFilterTo(e.target.value)}
          className="h-9 text-xs w-36"
          placeholder="To"
        />
        <Button
          onClick={() => {
            setEditExpense(null);
            setShowForm(true);
          }}
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Expense
        </Button>
      </div>

      {/* Table */}
      {expenses.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Receipt className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No expenses recorded.</p>
          <p className="text-xs mt-1">Start tracking medical expenses here.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No expenses match your filters.
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">Category</TableHead>
                <TableHead className="text-xs">Description</TableHead>
                <TableHead className="text-xs">Amount</TableHead>
                <TableHead className="text-xs">Payment</TableHead>
                <TableHead className="text-xs w-20">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((e) => (
                <TableRow
                  key={String(e.id)}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <TableCell className="text-xs py-3">
                    {formatDate(e.date)}
                  </TableCell>
                  <TableCell className="py-3">
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getCategoryStyle(e.category)}`}
                    >
                      {CATEGORY_LABELS[e.category] ?? e.category}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs py-3 max-w-[140px] truncate text-muted-foreground">
                    {e.description || "—"}
                  </TableCell>
                  <TableCell className="text-xs py-3 font-semibold font-display">
                    {fmt(e.amount)}
                  </TableCell>
                  <TableCell className="text-xs py-3 text-muted-foreground capitalize">
                    {PAYMENT_LABELS[e.paymentMethod] ?? e.paymentMethod}
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditExpense(e);
                          setShowForm(true);
                        }}
                        className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        aria-label="Edit expense"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(e)}
                        className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {showForm && (
        <ExpenseForm
          open={showForm}
          onClose={() => {
            setShowForm(false);
            setEditExpense(null);
          }}
          patientId={patientId}
          expense={editExpense}
          currencySymbol={currency}
        />
      )}
    </div>
  );
}
