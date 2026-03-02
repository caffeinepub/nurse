import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { Medication } from "../backend";
import { useCreateMedication, useUpdateMedication } from "../hooks/useQueries";
import { bigintToDateInput } from "../utils/helpers";

interface MedicationFormProps {
  open: boolean;
  onClose: () => void;
  patientId: bigint;
  medication?: Medication | null;
}

const TIMINGS = ["Morning", "Afternoon", "Evening", "Night"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FREQUENCIES = [
  "Once daily",
  "Twice daily",
  "Three times daily",
  "Four times daily",
];

export function MedicationForm({
  open,
  onClose,
  patientId,
  medication,
}: MedicationFormProps) {
  const isEdit = !!medication;
  const createMed = useCreateMedication();
  const updateMed = useUpdateMedication();

  const today = new Date().toISOString().split("T")[0];

  const [form, setForm] = useState({
    medicineName: medication?.medicineName ?? "",
    dosage: medication?.dosage ?? "",
    frequency: medication?.frequency ?? "Once daily",
    timing: medication?.timing ?? ([] as string[]),
    startDate: medication ? bigintToDateInput(medication.startDate) : today,
    endDate: medication?.endDate ? bigintToDateInput(medication.endDate) : "",
    daysOfWeek: medication?.daysOfWeek ?? ([] as string[]),
    notes: medication?.notes ?? "",
  });

  const set = (key: string, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const toggleTiming = (t: string) => {
    setForm((p) => ({
      ...p,
      timing: p.timing.includes(t)
        ? p.timing.filter((x) => x !== t)
        : [...p.timing, t],
    }));
  };

  const toggleDay = (d: string) => {
    setForm((p) => ({
      ...p,
      daysOfWeek: p.daysOfWeek.includes(d)
        ? p.daysOfWeek.filter((x) => x !== d)
        : [...p.daysOfWeek, d],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.medicineName.trim()) {
      toast.error("Medicine name is required");
      return;
    }
    if (form.timing.length === 0) {
      toast.error("Please select at least one timing");
      return;
    }
    if (form.daysOfWeek.length === 0) {
      toast.error("Please select at least one day of week");
      return;
    }

    const payload = {
      patientId,
      medicineName: form.medicineName.trim(),
      dosage: form.dosage.trim(),
      frequency: form.frequency,
      timing: form.timing,
      startDate: BigInt(new Date(form.startDate).getTime()),
      endDate: form.endDate ? BigInt(new Date(form.endDate).getTime()) : null,
      daysOfWeek: form.daysOfWeek,
      notes: form.notes.trim(),
    };

    try {
      if (isEdit && medication) {
        await updateMed.mutateAsync({ id: medication.id, ...payload });
        toast.success("Medication updated");
      } else {
        await createMed.mutateAsync(payload);
        toast.success("Medication added");
      }
      onClose();
    } catch {
      toast.error("Failed to save medication");
    }
  };

  const isPending = createMed.isPending || updateMed.isPending;

  const timingColors: Record<string, string> = {
    Morning: "bg-yellow-100 text-yellow-800 border-yellow-200",
    Afternoon: "bg-orange-100 text-orange-800 border-orange-200",
    Evening: "bg-purple-100 text-purple-800 border-purple-200",
    Night: "bg-blue-100 text-blue-800 border-blue-200",
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEdit ? "Edit Medication" : "Add Medication"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="med-name">Medicine Name *</Label>
              <Input
                id="med-name"
                placeholder="e.g. Metformin"
                value={form.medicineName}
                onChange={(e) => set("medicineName", e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="med-dosage">Dosage</Label>
              <Input
                id="med-dosage"
                placeholder="e.g. 500mg"
                value={form.dosage}
                onChange={(e) => set("dosage", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Frequency</Label>
              <Select
                value={form.frequency}
                onValueChange={(v) => set("frequency", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FREQUENCIES.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Timing */}
          <div className="space-y-2">
            <Label>Timing *</Label>
            <div className="flex gap-2 flex-wrap">
              {TIMINGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTiming(t)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all touch-target flex items-center ${
                    form.timing.includes(t)
                      ? `${timingColors[t]} border`
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Days of Week */}
          <div className="space-y-2">
            <Label>Days of Week *</Label>
            <div className="flex gap-1.5 flex-wrap">
              {DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`w-10 h-10 rounded-full text-xs font-semibold border transition-all ${
                    form.daysOfWeek.includes(d)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted text-muted-foreground border-border hover:bg-accent"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="med-start">Start Date</Label>
              <Input
                id="med-start"
                type="date"
                value={form.startDate}
                onChange={(e) => set("startDate", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="med-end">End Date (opt)</Label>
              <Input
                id="med-end"
                type="date"
                value={form.endDate}
                onChange={(e) => set("endDate", e.target.value)}
                min={form.startDate}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="med-notes">Instructions / Notes</Label>
            <Textarea
              id="med-notes"
              placeholder="Take with food, avoid alcohol, etc."
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={2}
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
