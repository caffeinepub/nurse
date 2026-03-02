import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Activity,
  ChevronRight,
  Droplets,
  Plus,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import type { PatientResponse } from "../backend";
import { BloodSugarUnit } from "../backend";
import {
  useGetAllPatientsAdmin,
  useGetMyPatients,
  useGetVitalSigns,
} from "../hooks/useQueries";
import {
  getAvatarColor,
  getBPClass,
  getBSClass,
  getInitials,
} from "../utils/helpers";
import { PatientForm } from "./PatientForm";

interface DashboardProps {
  onSelectPatient: (id: bigint) => void;
  isAdmin: boolean;
}

function PatientCard({
  patient,
  onSelect,
  showOwner,
}: {
  patient: PatientResponse & { ownerLabel?: string };
  onSelect: (id: bigint) => void;
  showOwner?: boolean;
}) {
  const { data: vitals = [] } = useGetVitalSigns(patient.id);
  const latestVital =
    vitals.length > 0
      ? vitals.reduce((a, b) =>
          Number(a.dateTime) > Number(b.dateTime) ? a : b,
        )
      : null;

  const photoUrl = patient.photoUrl.getDirectURL();
  const initials = getInitials(patient.name);
  const avatarBg = getAvatarColor(patient.name);
  const genderLabel =
    patient.gender === "male" ? "M" : patient.gender === "female" ? "F" : "O";

  const bpClass = latestVital
    ? getBPClass(
        Number(latestVital.bpSystolic),
        Number(latestVital.bpDiastolic),
      )
    : null;
  const bsClass = latestVital
    ? getBSClass(latestVital.bloodSugar, latestVital.bloodSugarUnit)
    : null;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      onClick={() => onSelect(patient.id)}
      className="w-full bg-card border border-border rounded-xl p-4 shadow-xs hover:shadow-card-hover cursor-pointer transition-all hover:-translate-y-0.5 active:translate-y-0 select-none text-left"
      aria-label={`Open ${patient.name}'s profile`}
    >
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <Avatar className="w-12 h-12 border border-border shrink-0">
          {photoUrl ? (
            <AvatarImage
              src={photoUrl}
              alt={patient.name}
              className="object-cover"
            />
          ) : null}
          <AvatarFallback
            className={`${avatarBg} text-white font-display font-bold`}
          >
            {initials}
          </AvatarFallback>
        </Avatar>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-sm truncate">
              {patient.name}
            </h3>
            <span className="text-[10px] text-muted-foreground font-medium shrink-0">
              {Number(patient.age)}y · {genderLabel}
            </span>
          </div>

          {/* Admin owner attribution */}
          {showOwner && patient.ownerLabel && (
            <span className="inline-block text-[10px] text-primary/70 font-medium bg-primary/8 rounded px-1.5 py-0.5 mt-1">
              {patient.ownerLabel}
            </span>
          )}

          {/* Vitals row */}
          {latestVital ? (
            <div className="flex items-center gap-3 mt-1.5">
              <div className="flex items-center gap-1">
                <Activity className="w-3 h-3 text-red-400 shrink-0" />
                <span
                  className="text-[11px] font-semibold font-display"
                  style={{ color: bpClass?.color }}
                >
                  {Number(latestVital.bpSystolic)}/
                  {Number(latestVital.bpDiastolic)}
                </span>
                <span className="text-[10px] text-muted-foreground">mmHg</span>
              </div>
              <div className="flex items-center gap-1">
                <Droplets className="w-3 h-3 text-blue-400 shrink-0" />
                <span
                  className="text-[11px] font-semibold font-display"
                  style={{ color: bsClass?.color }}
                >
                  {latestVital.bloodSugar}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {latestVital.bloodSugarUnit === BloodSugarUnit.mg_dL
                    ? "mg/dL"
                    : "mmol/L"}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground mt-1">
              No readings yet
            </p>
          )}
        </div>

        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </div>
    </motion.button>
  );
}

function PatientCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="w-12 h-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    </div>
  );
}

// Regular user dashboard — shows only their patients
function UserDashboard({
  onSelectPatient,
}: { onSelectPatient: (id: bigint) => void }) {
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const { data: patients = [], isLoading } = useGetMyPatients();

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return patients;
    return patients.filter((p) => p.name.toLowerCase().includes(q));
  }, [patients, search]);

  return (
    <main className="flex-1 overflow-y-auto scrollbar-thin">
      {/* Top header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="font-display font-bold text-2xl tracking-tight">
              <span className="text-primary">N</span>URSE
            </h1>
            <p className="text-xs text-muted-foreground">
              {patients.length} patient{patients.length !== 1 ? "s" : ""} under
              care
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <span className="font-display font-bold text-xl text-primary">
              {patients.length}
            </span>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search patients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 bg-card"
          />
        </div>
      </div>

      {/* Patient list */}
      <div className="px-4 py-4 pb-24 space-y-3">
        {isLoading ? (
          <>
            <PatientCardSkeleton />
            <PatientCardSkeleton />
            <PatientCardSkeleton />
          </>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            {patients.length === 0 ? (
              <>
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <UserPlus className="w-9 h-9 text-primary/60" />
                </div>
                <h3 className="font-display font-semibold text-base mb-1">
                  No patients yet
                </h3>
                <p className="text-sm text-muted-foreground max-w-[240px] mb-5">
                  Start by adding your first patient to manage their health
                  data.
                </p>
                <Button onClick={() => setShowAddForm(true)}>
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add First Patient
                </Button>
              </>
            ) : (
              <>
                <Search className="w-10 h-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground">
                  No patients match "{search}"
                </p>
              </>
            )}
          </motion.div>
        ) : (
          filtered.map((patient) => (
            <PatientCard
              key={String(patient.id)}
              patient={patient}
              onSelect={onSelectPatient}
              showOwner={false}
            />
          ))
        )}
      </div>

      {/* FAB */}
      {patients.length > 0 && (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="fixed bottom-20 right-4 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 z-20"
          aria-label="Add new patient"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {showAddForm && (
        <PatientForm open={showAddForm} onClose={() => setShowAddForm(false)} />
      )}
    </main>
  );
}

// Admin dashboard — shows all patients with owner labels
function AdminDashboard({
  onSelectPatient,
}: { onSelectPatient: (id: bigint) => void }) {
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const { data: allPatients = [], isLoading } = useGetAllPatientsAdmin();

  // Annotate patients with a short owner label
  const patientsWithOwner = useMemo(
    () =>
      allPatients.map((p) => {
        // PatientResponse doesn't expose owner principal in frontend, we use
        // "Unassigned" for null owners and show truncated principal when available
        return {
          ...p,
          ownerLabel: "Patient record",
        };
      }),
    [allPatients],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return patientsWithOwner;
    return patientsWithOwner.filter((p) => p.name.toLowerCase().includes(q));
  }, [patientsWithOwner, search]);

  return (
    <main className="flex-1 overflow-y-auto scrollbar-thin">
      {/* Top header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3">
        {/* Admin banner */}
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-3">
          <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center shrink-0">
            <span className="text-[9px] font-bold text-white">A</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-amber-800">
              Admin View — All Patients
            </p>
            <p className="text-[10px] text-amber-700 truncate">
              You can see and manage all patient records
            </p>
          </div>
          <Badge
            variant="outline"
            className="text-[10px] border-amber-300 text-amber-700 bg-amber-50 shrink-0"
          >
            ADMIN
          </Badge>
        </div>

        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="font-display font-bold text-2xl tracking-tight">
              <span className="text-primary">N</span>URSE
            </h1>
            <p className="text-xs text-muted-foreground">
              {allPatients.length} total patient
              {allPatients.length !== 1 ? "s" : ""} in system
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <span className="font-display font-bold text-xl text-primary">
              {allPatients.length}
            </span>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search all patients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 bg-card"
          />
        </div>
      </div>

      {/* Patient list */}
      <div className="px-4 py-4 pb-24 space-y-3">
        {isLoading ? (
          <>
            <PatientCardSkeleton />
            <PatientCardSkeleton />
            <PatientCardSkeleton />
          </>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            {allPatients.length === 0 ? (
              <>
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <UserPlus className="w-9 h-9 text-primary/60" />
                </div>
                <h3 className="font-display font-semibold text-base mb-1">
                  No patients yet
                </h3>
                <p className="text-sm text-muted-foreground max-w-[240px] mb-5">
                  No patients have been added to the system yet.
                </p>
                <Button onClick={() => setShowAddForm(true)}>
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add First Patient
                </Button>
              </>
            ) : (
              <>
                <Search className="w-10 h-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground">
                  No patients match "{search}"
                </p>
              </>
            )}
          </motion.div>
        ) : (
          filtered.map((patient) => (
            <PatientCard
              key={String(patient.id)}
              patient={patient}
              onSelect={onSelectPatient}
              showOwner={true}
            />
          ))
        )}
      </div>

      {/* FAB */}
      {allPatients.length > 0 && (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="fixed bottom-20 right-4 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 z-20"
          aria-label="Add new patient"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {showAddForm && (
        <PatientForm open={showAddForm} onClose={() => setShowAddForm(false)} />
      )}
    </main>
  );
}

export function Dashboard({ onSelectPatient, isAdmin }: DashboardProps) {
  if (isAdmin) {
    return <AdminDashboard onSelectPatient={onSelectPatient} />;
  }
  return <UserDashboard onSelectPatient={onSelectPatient} />;
}
