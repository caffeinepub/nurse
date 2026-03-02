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
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { MedicalHistory } from "../backend";
import {
  useCreateMedicalHistory,
  useUpdateMedicalHistory,
} from "../hooks/useQueries";
import { bigintToDateInput } from "../utils/helpers";

interface MedicalHistoryFormProps {
  open: boolean;
  onClose: () => void;
  patientId: bigint;
  history?: MedicalHistory | null;
}

const COMMON_CONDITIONS = [
  "Hypertension",
  "Diabetes Type 1",
  "Diabetes Type 2",
  "Asthma",
  "Heart Disease",
  "Kidney Disease",
  "COPD",
  "Arthritis",
  "Depression",
  "Anxiety",
  "Other",
];

export function MedicalHistoryForm({
  open,
  onClose,
  patientId,
  history,
}: MedicalHistoryFormProps) {
  const isEdit = !!history;
  const createHistory = useCreateMedicalHistory();
  const updateHistory = useUpdateMedicalHistory();

  const today = new Date().toISOString().split("T")[0];
  const [customCondition, setCustomCondition] = useState(
    history && !COMMON_CONDITIONS.includes(history.conditionName)
      ? history.conditionName
      : "",
  );
  const [selectedCondition, setSelectedCondition] = useState(
    history
      ? COMMON_CONDITIONS.includes(history.conditionName)
        ? history.conditionName
        : "Other"
      : "",
  );

  const [form, setForm] = useState({
    diagnosisDate: history ? bigintToDateInput(history.diagnosisDate) : today,
    status: history?.status ?? "Active",
    severity: history?.severity ?? "Mild",
    notes: history?.notes ?? "",
  });

  const set = (key: string, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const conditionName =
    selectedCondition === "Other" ? customCondition : selectedCondition;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conditionName.trim()) {
      toast.error("Condition name is required");
      return;
    }

    const payload = {
      patientId,
      conditionName: conditionName.trim(),
      diagnosisDate: BigInt(new Date(form.diagnosisDate).getTime()),
      status: form.status,
      severity: form.severity,
      notes: form.notes.trim(),
    };

    try {
      if (isEdit && history) {
        await updateHistory.mutateAsync({ id: history.id, ...payload });
        toast.success("Medical history updated");
      } else {
        await createHistory.mutateAsync(payload);
        toast.success("Condition added");
      }
      onClose();
    } catch {
      toast.error("Failed to save condition");
    }
  };

  const isPending = createHistory.isPending || updateHistory.isPending;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEdit ? "Edit Condition" : "Add Medical Condition"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Condition */}
          <div className="space-y-1.5">
            <Label>Condition *</Label>
            <Select
              value={selectedCondition}
              onValueChange={setSelectedCondition}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select condition" />
              </SelectTrigger>
              <SelectContent>
                {COMMON_CONDITIONS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedCondition === "Other" && (
            <div className="space-y-1.5">
              <Label htmlFor="custom-condition">Specify Condition *</Label>
              <Input
                id="custom-condition"
                placeholder="Enter condition name"
                value={customCondition}
                onChange={(e) => setCustomCondition(e.target.value)}
                required
              />
            </div>
          )}

          {/* Diagnosis Date */}
          <div className="space-y-1.5">
            <Label htmlFor="diag-date">Diagnosis Date</Label>
            <Input
              id="diag-date"
              type="date"
              value={form.diagnosisDate}
              onChange={(e) => set("diagnosisDate", e.target.value)}
            />
          </div>

          {/* Status & Severity */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => set("status", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Controlled">Controlled</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select
                value={form.severity}
                onValueChange={(v) => set("severity", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mild">Mild</SelectItem>
                  <SelectItem value="Moderate">Moderate</SelectItem>
                  <SelectItem value="Severe">Severe</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="hist-notes">Notes</Label>
            <Textarea
              id="hist-notes"
              placeholder="Treatment notes, medications, observations..."
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={3}
            />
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
