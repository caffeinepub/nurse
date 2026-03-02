import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type Expense, ExpenseCategory, PaymentMethod } from "../backend";
import { useCreateExpense, useUpdateExpense } from "../hooks/useQueries";
import { bigintToDateInput } from "../utils/helpers";

interface ExpenseFormProps {
  open: boolean;
  onClose: () => void;
  patientId: bigint;
  expense?: Expense | null;
  currencySymbol?: string;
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

export function ExpenseForm({
  open,
  onClose,
  patientId,
  expense,
  currencySymbol = "$",
}: ExpenseFormProps) {
  const isEdit = !!expense;
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();

  const today = new Date().toISOString().split("T")[0];

  const [form, setForm] = useState({
    date: expense ? bigintToDateInput(expense.date) : today,
    category: (expense?.category ?? ExpenseCategory.medication) as string,
    description: expense?.description ?? "",
    amount: expense ? String(expense.amount) : "",
    paymentMethod: (expense?.paymentMethod ?? PaymentMethod.cash) as string,
  });

  const set = (key: string, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.amount || Number.parseFloat(form.amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    const payload = {
      patientId,
      date: BigInt(new Date(form.date).getTime()),
      category: form.category as ExpenseCategory,
      description: form.description.trim(),
      amount: Number.parseFloat(form.amount),
      paymentMethod: form.paymentMethod as PaymentMethod,
    };

    try {
      if (isEdit && expense) {
        await updateExpense.mutateAsync({ id: expense.id, ...payload });
        toast.success("Expense updated");
      } else {
        await createExpense.mutateAsync(payload);
        toast.success("Expense recorded");
      }
      onClose();
    } catch {
      toast.error("Failed to save expense");
    }
  };

  const isPending = createExpense.isPending || updateExpense.isPending;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEdit ? "Edit Expense" : "Add Expense"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exp-date">Date</Label>
              <Input
                id="exp-date"
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => set("category", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-desc">Description</Label>
            <Input
              id="exp-desc"
              placeholder="e.g. Monthly Metformin prescription"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exp-amount">Amount ({currencySymbol})</Label>
              <Input
                id="exp-amount"
                type="number"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
                min={0}
                step="0.01"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <Select
                value={form.paymentMethod}
                onValueChange={(v) => set("paymentMethod", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isPending ? "Saving..." : isEdit ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
