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
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BloodSugarUnit, type VitalSign } from "../backend";
import { useCreateVitalSign, useUpdateVitalSign } from "../hooks/useQueries";
import { bigintToDateTimeInput } from "../utils/helpers";

interface VitalSignFormProps {
  open: boolean;
  onClose: () => void;
  patientId: bigint;
  vital?: VitalSign | null;
}

export function VitalSignForm({
  open,
  onClose,
  patientId,
  vital,
}: VitalSignFormProps) {
  const isEdit = !!vital;
  const createVital = useCreateVitalSign();
  const updateVital = useUpdateVitalSign();

  const now = new Date();
  const nowStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const [form, setForm] = useState({
    dateTime: vital ? bigintToDateTimeInput(vital.dateTime) : nowStr,
    systolic: vital ? String(Number(vital.bpSystolic)) : "",
    diastolic: vital ? String(Number(vital.bpDiastolic)) : "",
    bloodSugar: vital ? String(vital.bloodSugar) : "",
    bsUnit: (vital?.bloodSugarUnit ?? BloodSugarUnit.mg_dL) as BloodSugarUnit,
    notes: vital?.notes ?? "",
  });

  const set = (key: string, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.systolic || !form.diastolic || !form.bloodSugar) {
      toast.error("Please fill in all required fields");
      return;
    }

    const payload = {
      patientId,
      dateTime: BigInt(new Date(form.dateTime).getTime()),
      bpSystolic: BigInt(Number.parseInt(form.systolic)),
      bpDiastolic: BigInt(Number.parseInt(form.diastolic)),
      bloodSugar: Number.parseFloat(form.bloodSugar),
      bloodSugarUnit: form.bsUnit,
      notes: form.notes.trim() || null,
    };

    try {
      if (isEdit && vital) {
        await updateVital.mutateAsync({ id: vital.id, ...payload });
        toast.success("Vital signs updated");
      } else {
        await createVital.mutateAsync(payload);
        toast.success("Vital signs recorded");
      }
      onClose();
    } catch {
      toast.error("Failed to save vital signs");
    }
  };

  const isPending = createVital.isPending || updateVital.isPending;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEdit ? "Edit Vital Signs" : "Add Vital Signs"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="vs-datetime">Date & Time</Label>
            <Input
              id="vs-datetime"
              type="datetime-local"
              value={form.dateTime}
              onChange={(e) => set("dateTime", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">
              Blood Pressure (mmHg)
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label
                  htmlFor="systolic"
                  className="text-xs text-muted-foreground"
                >
                  Systolic
                </Label>
                <Input
                  id="systolic"
                  type="number"
                  placeholder="120"
                  value={form.systolic}
                  onChange={(e) => set("systolic", e.target.value)}
                  min={60}
                  max={250}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label
                  htmlFor="diastolic"
                  className="text-xs text-muted-foreground"
                >
                  Diastolic
                </Label>
                <Input
                  id="diastolic"
                  type="number"
                  placeholder="80"
                  value={form.diastolic}
                  onChange={(e) => set("diastolic", e.target.value)}
                  min={40}
                  max={150}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Blood Sugar</Label>
              <div className="flex rounded-md overflow-hidden border border-border text-xs font-medium">
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, bsUnit: BloodSugarUnit.mg_dL }))
                  }
                  className={`px-3 py-1 transition-colors ${form.bsUnit === BloodSugarUnit.mg_dL ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  mg/dL
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, bsUnit: BloodSugarUnit.mmol_L }))
                  }
                  className={`px-3 py-1 transition-colors ${form.bsUnit === BloodSugarUnit.mmol_L ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  mmol/L
                </button>
              </div>
            </div>
            <Input
              type="number"
              placeholder={form.bsUnit === BloodSugarUnit.mg_dL ? "90" : "5.0"}
              value={form.bloodSugar}
              onChange={(e) => set("bloodSugar", e.target.value)}
              min={0}
              step="0.1"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vs-notes">Notes (optional)</Label>
            <Textarea
              id="vs-notes"
              placeholder="Fasting, after meal, etc."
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
