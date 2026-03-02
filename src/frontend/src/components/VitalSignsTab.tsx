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
import { Activity, Droplets, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import type { VitalSign } from "../backend";
import { BloodSugarUnit } from "../backend";
import { useDeleteVitalSign, useGetVitalSigns } from "../hooks/useQueries";
import { formatDateTime, getBPClass, getBSClass } from "../utils/helpers";
import { VitalSignForm } from "./VitalSignForm";

interface VitalSignsTabProps {
  patientId: bigint;
}

type DateRange = 7 | 30 | 90;

export function VitalSignsTab({ patientId }: VitalSignsTabProps) {
  const [dateRange, setDateRange] = useState<DateRange>(30);
  const [showForm, setShowForm] = useState(false);
  const [editVital, setEditVital] = useState<VitalSign | null>(null);
  const { data: vitals = [], isLoading } = useGetVitalSigns(patientId);
  const deleteVital = useDeleteVitalSign();

  const now = Date.now();
  const filtered = useMemo(() => {
    const cutoff = now - dateRange * 24 * 60 * 60 * 1000;
    return vitals
      .filter((v) => Number(v.dateTime) >= cutoff)
      .sort((a, b) => Number(a.dateTime) - Number(b.dateTime));
  }, [vitals, dateRange, now]);

  const bpChartData = filtered.map((v) => {
    const d = new Date(Number(v.dateTime));
    return {
      date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      Systolic: Number(v.bpSystolic),
      Diastolic: Number(v.bpDiastolic),
    };
  });

  const bsChartData = filtered.map((v) => {
    const d = new Date(Number(v.dateTime));
    // Normalize to mg/dL for display
    const bs =
      v.bloodSugarUnit === BloodSugarUnit.mmol_L
        ? v.bloodSugar * 18.018
        : v.bloodSugar;
    return {
      date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      "Blood Sugar": Math.round(bs),
    };
  });

  const handleDelete = async (v: VitalSign) => {
    if (!confirm("Delete this reading?")) return;
    try {
      await deleteVital.mutateAsync({ id: v.id, patientId });
      toast.success("Reading deleted");
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-1">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      {/* Controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
          {([7, 30, 90] as DateRange[]).map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => setDateRange(d)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                dateRange === d
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
        <Button
          onClick={() => {
            setEditVital(null);
            setShowForm(true);
          }}
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Reading
        </Button>
      </div>

      {/* BP Chart */}
      <div className="bg-card rounded-xl border border-border p-4 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-red-500" />
          <h3 className="font-display font-semibold text-sm">
            Blood Pressure (mmHg)
          </h3>
        </div>
        {bpChartData.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">
            No readings in the last {dateRange} days
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart
              data={bpChartData}
              margin={{ top: 5, right: 10, bottom: 5, left: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="oklch(0.9 0.012 220)"
              />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis domain={[40, 200]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine
                y={120}
                stroke="#16a34a"
                strokeDasharray="4 2"
                label={{ value: "Normal Sys", fontSize: 10, fill: "#16a34a" }}
              />
              <ReferenceLine
                y={80}
                stroke="#16a34a"
                strokeDasharray="4 2"
                label={{ value: "Normal Dia", fontSize: 10, fill: "#16a34a" }}
              />
              <ReferenceLine
                y={140}
                stroke="#dc2626"
                strokeDasharray="4 2"
                label={{ value: "High", fontSize: 10, fill: "#dc2626" }}
              />
              <Line
                type="monotone"
                dataKey="Systolic"
                stroke="#dc2626"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="Diastolic"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* BS Chart */}
      <div className="bg-card rounded-xl border border-border p-4 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Droplets className="w-4 h-4 text-blue-500" />
          <h3 className="font-display font-semibold text-sm">
            Blood Sugar (mg/dL)
          </h3>
        </div>
        {bsChartData.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">
            No readings in the last {dateRange} days
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart
              data={bsChartData}
              margin={{ top: 5, right: 10, bottom: 5, left: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="oklch(0.9 0.012 220)"
              />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis domain={[40, 300]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine
                y={70}
                stroke="#2563eb"
                strokeDasharray="4 2"
                label={{ value: "Low", fontSize: 10, fill: "#2563eb" }}
              />
              <ReferenceLine
                y={100}
                stroke="#16a34a"
                strokeDasharray="4 2"
                label={{ value: "Normal", fontSize: 10, fill: "#16a34a" }}
              />
              <ReferenceLine
                y={126}
                stroke="#ca8a04"
                strokeDasharray="4 2"
                label={{ value: "Pre-diabetic", fontSize: 10, fill: "#ca8a04" }}
              />
              <ReferenceLine
                y={200}
                stroke="#dc2626"
                strokeDasharray="4 2"
                label={{ value: "Diabetic", fontSize: 10, fill: "#dc2626" }}
              />
              <Line
                type="monotone"
                dataKey="Blood Sugar"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* History Table */}
      <div>
        <h3 className="font-display font-semibold text-sm mb-3">
          Reading History
        </h3>
        {vitals.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No vital signs recorded yet. Add a reading to get started.
          </div>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-xs">Date & Time</TableHead>
                  <TableHead className="text-xs">BP (Sys/Dia)</TableHead>
                  <TableHead className="text-xs">Blood Sugar</TableHead>
                  <TableHead className="text-xs">Notes</TableHead>
                  <TableHead className="text-xs w-20">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...vitals]
                  .sort((a, b) => Number(b.dateTime) - Number(a.dateTime))
                  .map((v) => {
                    const bpClass = getBPClass(
                      Number(v.bpSystolic),
                      Number(v.bpDiastolic),
                    );
                    const bsClass = getBSClass(v.bloodSugar, v.bloodSugarUnit);
                    return (
                      <TableRow
                        key={String(v.id)}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <TableCell className="text-xs py-3">
                          {formatDateTime(v.dateTime)}
                        </TableCell>
                        <TableCell className="text-xs py-3">
                          <span
                            className="font-semibold font-display"
                            style={{ color: bpClass.color }}
                          >
                            {Number(v.bpSystolic)}/{Number(v.bpDiastolic)}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs py-3">
                          <span
                            className="font-semibold font-display"
                            style={{ color: bsClass.color }}
                          >
                            {v.bloodSugar}{" "}
                            {v.bloodSugarUnit === BloodSugarUnit.mg_dL
                              ? "mg/dL"
                              : "mmol/L"}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs py-3 text-muted-foreground max-w-[120px] truncate">
                          {v.notes || "—"}
                        </TableCell>
                        <TableCell className="py-3">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditVital(v);
                                setShowForm(true);
                              }}
                              className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                              aria-label="Edit reading"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(v)}
                              className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                              aria-label="Delete reading"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {showForm && (
        <VitalSignForm
          open={showForm}
          onClose={() => {
            setShowForm(false);
            setEditVital(null);
          }}
          patientId={patientId}
          vital={editVital}
        />
      )}
    </div>
  );
}
