import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ClipboardList, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { MedicalHistory } from "../backend";
import {
  useDeleteMedicalHistory,
  useGetMedicalHistory,
} from "../hooks/useQueries";
import { formatDate } from "../utils/helpers";
import { MedicalHistoryForm } from "./MedicalHistoryForm";

interface MedicalHistoryTabProps {
  patientId: bigint;
}

function getStatusStyle(status: string): string {
  switch (status) {
    case "Active":
      return "nurse-badge-critical";
    case "Controlled":
      return "nurse-badge-warning";
    case "Resolved":
      return "nurse-badge-success";
    default:
      return "nurse-badge-muted";
  }
}

function getSeverityStyle(severity: string): string {
  switch (severity) {
    case "Severe":
      return "nurse-badge-critical";
    case "Moderate":
      return "nurse-badge-warning";
    case "Mild":
      return "nurse-badge-info";
    default:
      return "nurse-badge-muted";
  }
}

export function MedicalHistoryTab({ patientId }: MedicalHistoryTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [editHistory, setEditHistory] = useState<MedicalHistory | null>(null);
  const { data: history = [], isLoading } = useGetMedicalHistory(patientId);
  const deleteHistory = useDeleteMedicalHistory();

  const handleDelete = async (h: MedicalHistory) => {
    if (!confirm(`Remove ${h.conditionName} from history?`)) return;
    try {
      await deleteHistory.mutateAsync({ id: h.id, patientId });
      toast.success("Condition removed");
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-4">
      <div className="flex justify-between items-center">
        <h3 className="font-display font-semibold text-sm text-muted-foreground">
          {history.length} condition{history.length !== 1 ? "s" : ""} recorded
        </h3>
        <Button
          onClick={() => {
            setEditHistory(null);
            setShowForm(true);
          }}
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Condition
        </Button>
      </div>

      {history.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No medical history recorded.</p>
          <p className="text-xs mt-1">
            Add conditions to track patient health history.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((h) => (
            <div
              key={String(h.id)}
              className="bg-card border border-border rounded-xl p-4 shadow-xs hover:shadow-card transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <h4 className="font-display font-semibold text-sm">
                      {h.conditionName}
                    </h4>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusStyle(h.status)}`}
                    >
                      {h.status}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getSeverityStyle(h.severity)}`}
                    >
                      {h.severity}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Diagnosed: {formatDate(h.diagnosisDate)}
                  </p>
                  {h.notes && (
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                      {h.notes}
                    </p>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditHistory(h);
                      setShowForm(true);
                    }}
                    className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Edit condition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(h)}
                    className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                    aria-label="Delete condition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <MedicalHistoryForm
          open={showForm}
          onClose={() => {
            setShowForm(false);
            setEditHistory(null);
          }}
          patientId={patientId}
          history={editHistory}
        />
      )}
    </div>
  );
}
