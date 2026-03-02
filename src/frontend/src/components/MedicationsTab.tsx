import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pencil, Pill, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Medication } from "../backend";
import { useDeleteMedication, useGetMedications } from "../hooks/useQueries";
import { formatDate } from "../utils/helpers";
import { MedicationForm } from "./MedicationForm";

interface MedicationsTabProps {
  patientId: bigint;
}

const TIMING_STYLES: Record<string, string> = {
  Morning: "bg-yellow-100 text-yellow-800 border border-yellow-200",
  Afternoon: "bg-orange-100 text-orange-800 border border-orange-200",
  Evening: "bg-purple-100 text-purple-800 border border-purple-200",
  Night: "bg-blue-100 text-blue-800 border border-blue-200",
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MedicationsTab({ patientId }: MedicationsTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [editMed, setEditMed] = useState<Medication | null>(null);
  const { data: medications = [], isLoading } = useGetMedications(patientId);
  const deleteMed = useDeleteMedication();

  const handleDelete = async (m: Medication) => {
    if (!confirm(`Delete ${m.medicineName}?`)) return;
    try {
      await deleteMed.mutateAsync({ id: m.id, patientId });
      toast.success("Medication removed");
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-4">
      <div className="flex justify-between items-center">
        <h3 className="font-display font-semibold text-sm text-muted-foreground">
          {medications.length} medication{medications.length !== 1 ? "s" : ""}{" "}
          prescribed
        </h3>
        <Button
          onClick={() => {
            setEditMed(null);
            setShowForm(true);
          }}
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Medication
        </Button>
      </div>

      {medications.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Pill className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No medications recorded.</p>
          <p className="text-xs mt-1">Add a medication to start tracking.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Medicine</TableHead>
                <TableHead className="text-xs">Dosage</TableHead>
                <TableHead className="text-xs">Frequency</TableHead>
                <TableHead className="text-xs">Timing</TableHead>
                <TableHead className="text-xs">Days</TableHead>
                <TableHead className="text-xs">Duration</TableHead>
                <TableHead className="text-xs w-20">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {medications.map((m) => (
                <TableRow
                  key={String(m.id)}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <TableCell className="text-xs py-3 font-medium">
                    {m.medicineName}
                  </TableCell>
                  <TableCell className="text-xs py-3 text-muted-foreground">
                    {m.dosage || "—"}
                  </TableCell>
                  <TableCell className="text-xs py-3 text-muted-foreground">
                    {m.frequency}
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex flex-wrap gap-1">
                      {m.timing.map((t) => (
                        <span
                          key={t}
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${TIMING_STYLES[t] ?? "bg-gray-100 text-gray-700"}`}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex flex-wrap gap-0.5">
                      {DAYS.map((d) => (
                        <span
                          key={d}
                          className={`text-[10px] w-7 text-center py-0.5 rounded ${
                            m.daysOfWeek.includes(d)
                              ? "bg-primary text-primary-foreground font-semibold"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs py-3 text-muted-foreground">
                    {formatDate(m.startDate)}
                    {m.endDate ? ` – ${formatDate(m.endDate)}` : " ongoing"}
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditMed(m);
                          setShowForm(true);
                        }}
                        className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        aria-label="Edit medication"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                        aria-label="Delete medication"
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
        <MedicationForm
          open={showForm}
          onClose={() => {
            setShowForm(false);
            setEditMed(null);
          }}
          patientId={patientId}
          medication={editMed}
        />
      )}
    </div>
  );
}
