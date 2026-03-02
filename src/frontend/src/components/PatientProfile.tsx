import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ClipboardList,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Pill,
  Receipt,
  Trash2,
  User,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { PatientResponse } from "../backend";
import {
  useDeletePatient,
  useGetPatient,
  useGetVitalSigns,
} from "../hooks/useQueries";
import { getAvatarColor, getBMICategory, getInitials } from "../utils/helpers";
import { ExpensesTab } from "./ExpensesTab";
import { MedicalHistoryTab } from "./MedicalHistoryTab";
import { MedicationsTab } from "./MedicationsTab";
import { PatientForm } from "./PatientForm";
import { PatientWall } from "./PatientWall";
import { VitalSignsTab } from "./VitalSignsTab";

interface PatientProfileProps {
  patientId: bigint;
  onBack: () => void;
  isAdmin?: boolean;
  currentUsername?: string;
}

export function PatientProfile({
  patientId,
  onBack,
  isAdmin = false,
  currentUsername = "",
}: PatientProfileProps) {
  const [showEdit, setShowEdit] = useState(false);
  const { data: patient, isLoading } = useGetPatient(patientId);
  const deletePatient = useDeletePatient();
  const { data: vitals = [] } = useGetVitalSigns(patientId);

  const handleDelete = async () => {
    if (!patient) return;
    if (!confirm(`Delete ${patient.name}? This cannot be undone.`)) return;
    try {
      await deletePatient.mutateAsync(patientId);
      toast.success("Patient removed");
      onBack();
    } catch {
      toast.error("Failed to delete patient");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-card border-b border-border px-4 py-3 flex items-center gap-3">
          <Skeleton className="w-8 h-8 rounded-full" />
          <Skeleton className="h-5 w-40" />
        </header>
        <div className="p-4 space-y-4">
          <div className="flex gap-4">
            <Skeleton className="w-20 h-20 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-40" />
          <p className="text-muted-foreground">Patient not found</p>
          <Button onClick={onBack} variant="outline" className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const latestVital =
    vitals.length > 0
      ? vitals.reduce((a, b) =>
          Number(a.dateTime) > Number(b.dateTime) ? a : b,
        )
      : null;

  const bmiCat = getBMICategory(patient.bmi);
  const photoUrl = patient.photoUrl.getDirectURL();
  const initials = getInitials(patient.name);
  const avatarBg = getAvatarColor(patient.name);

  const genderLabel =
    patient.gender === "male"
      ? "Male"
      : patient.gender === "female"
        ? "Female"
        : "Other";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-full hover:bg-muted transition-colors -ml-1"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-display font-semibold text-base truncate max-w-[180px]">
            {patient.name}
          </span>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowEdit(true)}
            className="h-9 w-9"
            aria-label="Edit patient"
          >
            <Pencil className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
            aria-label="Delete patient"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Patient Info Card */}
      <div className="bg-card border-b border-border px-4 py-5">
        <div className="flex gap-4 items-start">
          {/* Avatar */}
          <Avatar className="w-20 h-20 border-2 border-border shrink-0">
            {photoUrl ? (
              <AvatarImage
                src={photoUrl}
                alt={patient.name}
                className="object-cover"
              />
            ) : null}
            <AvatarFallback
              className={`${avatarBg} text-white text-xl font-display font-bold`}
            >
              {initials}
            </AvatarFallback>
          </Avatar>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-bold text-xl leading-tight truncate">
              {patient.name}
            </h1>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="nurse-badge-info text-[11px] font-semibold px-2.5 py-0.5 rounded-full border">
                {Number(patient.age)} yrs
              </span>
              <span className="nurse-badge-muted text-[11px] font-semibold px-2.5 py-0.5 rounded-full border">
                {genderLabel}
              </span>
              {patient.bloodGroup && (
                <span className="nurse-badge-warning text-[11px] font-semibold px-2.5 py-0.5 rounded-full border">
                  {patient.bloodGroup}
                </span>
              )}
              {patient.bmi > 0 && (
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    bmiCat.label === "Normal"
                      ? "nurse-badge-success"
                      : bmiCat.label === "Overweight"
                        ? "nurse-badge-warning"
                        : bmiCat.label === "Obese"
                          ? "nurse-badge-critical"
                          : "nurse-badge-info"
                  }`}
                >
                  BMI {patient.bmi.toFixed(1)} · {bmiCat.label}
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
              {patient.height > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Height</span>{" "}
                  {patient.height} cm
                </p>
              )}
              {patient.weight > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Weight</span>{" "}
                  {patient.weight} kg
                </p>
              )}
            </div>

            {/* Latest vitals quick view */}
            {latestVital && (
              <div className="mt-3 flex flex-wrap gap-3">
                <div className="flex items-center gap-1.5 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5">
                  <Activity className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-xs font-semibold text-red-700">
                    {Number(latestVital.bpSystolic)}/
                    {Number(latestVital.bpDiastolic)}
                  </span>
                  <span className="text-[10px] text-red-500">mmHg</span>
                </div>
                <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-100 rounded-lg px-2.5 py-1.5">
                  <span className="text-xs font-semibold text-blue-700">
                    {latestVital.bloodSugar}
                  </span>
                  <span className="text-[10px] text-blue-500">
                    {latestVital.bloodSugarUnit === "mg_dL"
                      ? "mg/dL"
                      : "mmol/L"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contact info */}
        {(patient.contactNumber || patient.emergencyContact) && (
          <div className="mt-3 pt-3 border-t border-border flex flex-wrap gap-3">
            {patient.contactNumber && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Phone className="w-3.5 h-3.5" />
                <span>{patient.contactNumber}</span>
              </div>
            )}
            {patient.emergencyContact && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                <span>{patient.emergencyContact}</span>
              </div>
            )}
            {patient.address && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="w-3.5 h-3.5" />
                <span className="truncate max-w-[200px]">
                  {patient.address}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex-1 overflow-hidden">
        <Tabs defaultValue="vitals" className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-5 h-auto rounded-none border-b border-border bg-card px-1 pt-1 shrink-0">
            <TabsTrigger
              value="vitals"
              className="flex items-center gap-1 text-[11px] py-2.5 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary"
              data-ocid="profile.vitals.tab"
            >
              <Activity className="w-3 h-3" />
              Vitals
            </TabsTrigger>
            <TabsTrigger
              value="medications"
              className="flex items-center gap-1 text-[11px] py-2.5 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary"
              data-ocid="profile.medications.tab"
            >
              <Pill className="w-3 h-3" />
              Meds
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="flex items-center gap-1 text-[11px] py-2.5 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary"
              data-ocid="profile.history.tab"
            >
              <ClipboardList className="w-3 h-3" />
              History
            </TabsTrigger>
            <TabsTrigger
              value="expenses"
              className="flex items-center gap-1 text-[11px] py-2.5 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary"
              data-ocid="profile.expenses.tab"
            >
              <Receipt className="w-3 h-3" />
              Expenses
            </TabsTrigger>
            <TabsTrigger
              value="wall"
              className="flex items-center gap-1 text-[11px] py-2.5 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary"
              data-ocid="profile.wall.tab"
            >
              <MessageSquare className="w-3 h-3" />
              Wall
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <TabsContent value="vitals" className="mt-0 p-4">
              <VitalSignsTab patientId={patientId} />
            </TabsContent>
            <TabsContent value="medications" className="mt-0 p-4">
              <MedicationsTab patientId={patientId} />
            </TabsContent>
            <TabsContent value="history" className="mt-0 p-4">
              <MedicalHistoryTab patientId={patientId} />
            </TabsContent>
            <TabsContent value="expenses" className="mt-0 p-4">
              <ExpensesTab patientId={patientId} />
            </TabsContent>
            <TabsContent value="wall" className="mt-0 p-4">
              <PatientWall
                patientId={patientId}
                isAdmin={isAdmin}
                currentUsername={currentUsername}
              />
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {showEdit && (
        <PatientForm
          open={showEdit}
          onClose={() => setShowEdit(false)}
          patient={patient}
        />
      )}
    </div>
  );
}
