import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BloodSugarUnit,
  ExpenseCategory,
  ExternalBlob,
  Gender,
  PaymentMethod,
  UserProfile,
} from "../backend";
import { useActor } from "./useActor";

// ─── Auth / User Role ──────────────────────────────────────

export function useGetCallerUserRole() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["callerUserRole"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserRole();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

export function useIsCallerAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["isCallerAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

export function useGetCallerUserProfile() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["callerUserProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
    staleTime: 60_000,
  });
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["callerUserProfile"] });
      qc.invalidateQueries({ queryKey: ["callerUserRole"] });
      qc.invalidateQueries({ queryKey: ["isCallerAdmin"] });
    },
  });
}

// ─── Patients ──────────────────────────────────────────────

export function useGetAllPatients() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      if (!actor) return [];
      // Falls back to my patients for non-admin callers
      return actor.getMyPatients();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetMyPatients() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["myPatients"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMyPatients();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllPatientsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allPatientsAdmin"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllPatientsAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetPatient(id: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["patient", id?.toString()],
    queryFn: async () => {
      if (!actor || id === null) return null;
      return actor.getPatient(id);
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useCreatePatient() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      name: string;
      dateOfBirth: bigint;
      gender: Gender;
      height: number;
      weight: number;
      bloodGroup: string;
      contactNumber: string;
      address: string;
      emergencyContact: string;
      photoUrl: ExternalBlob;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.createPatient(
        data.name,
        data.dateOfBirth,
        data.gender,
        data.height,
        data.weight,
        data.bloodGroup,
        data.contactNumber,
        data.address,
        data.emergencyContact,
        data.photoUrl,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patients"] });
    },
  });
}

export function useUpdatePatient() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: bigint;
      name: string;
      dateOfBirth: bigint;
      gender: Gender;
      height: number;
      weight: number;
      bloodGroup: string;
      contactNumber: string;
      address: string;
      emergencyContact: string;
      photoUrl: ExternalBlob;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updatePatient(
        data.id,
        data.name,
        data.dateOfBirth,
        data.gender,
        data.height,
        data.weight,
        data.bloodGroup,
        data.contactNumber,
        data.address,
        data.emergencyContact,
        data.photoUrl,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["patients"] });
      qc.invalidateQueries({ queryKey: ["patient", vars.id.toString()] });
    },
  });
}

export function useDeletePatient() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deletePatient(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patients"] });
    },
  });
}

// ─── Vital Signs ───────────────────────────────────────────

export function useGetVitalSigns(patientId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["vitalSigns", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === null) return [];
      return actor.getVitalSignsByPatient(patientId);
    },
    enabled: !!actor && !isFetching && patientId !== null,
  });
}

export function useCreateVitalSign() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      patientId: bigint;
      dateTime: bigint;
      bpSystolic: bigint;
      bpDiastolic: bigint;
      bloodSugar: number;
      bloodSugarUnit: BloodSugarUnit;
      notes: string | null;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.createVitalSign(
        data.patientId,
        data.dateTime,
        data.bpSystolic,
        data.bpDiastolic,
        data.bloodSugar,
        data.bloodSugarUnit,
        data.notes,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["vitalSigns", vars.patientId.toString()],
      });
    },
  });
}

export function useUpdateVitalSign() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: bigint;
      patientId: bigint;
      dateTime: bigint;
      bpSystolic: bigint;
      bpDiastolic: bigint;
      bloodSugar: number;
      bloodSugarUnit: BloodSugarUnit;
      notes: string | null;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updateVitalSign(
        data.id,
        data.patientId,
        data.dateTime,
        data.bpSystolic,
        data.bpDiastolic,
        data.bloodSugar,
        data.bloodSugarUnit,
        data.notes,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["vitalSigns", vars.patientId.toString()],
      });
    },
  });
}

export function useDeleteVitalSign() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: bigint; patientId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deleteVitalSign(data.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["vitalSigns", vars.patientId.toString()],
      });
    },
  });
}

// ─── Medications ───────────────────────────────────────────

export function useGetMedications(patientId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["medications", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === null) return [];
      return actor.getMedicationsByPatient(patientId);
    },
    enabled: !!actor && !isFetching && patientId !== null,
  });
}

export function useCreateMedication() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      patientId: bigint;
      medicineName: string;
      dosage: string;
      frequency: string;
      timing: string[];
      startDate: bigint;
      endDate: bigint | null;
      daysOfWeek: string[];
      notes: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.createMedication(
        data.patientId,
        data.medicineName,
        data.dosage,
        data.frequency,
        data.timing,
        data.startDate,
        data.endDate,
        data.daysOfWeek,
        data.notes,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["medications", vars.patientId.toString()],
      });
    },
  });
}

export function useUpdateMedication() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: bigint;
      patientId: bigint;
      medicineName: string;
      dosage: string;
      frequency: string;
      timing: string[];
      startDate: bigint;
      endDate: bigint | null;
      daysOfWeek: string[];
      notes: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updateMedication(
        data.id,
        data.patientId,
        data.medicineName,
        data.dosage,
        data.frequency,
        data.timing,
        data.startDate,
        data.endDate,
        data.daysOfWeek,
        data.notes,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["medications", vars.patientId.toString()],
      });
    },
  });
}

export function useDeleteMedication() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: bigint; patientId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deleteMedication(data.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["medications", vars.patientId.toString()],
      });
    },
  });
}

// ─── Medical History ───────────────────────────────────────

export function useGetMedicalHistory(patientId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["medicalHistory", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === null) return [];
      return actor.getMedicalHistoriesByPatient(patientId);
    },
    enabled: !!actor && !isFetching && patientId !== null,
  });
}

export function useCreateMedicalHistory() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      patientId: bigint;
      conditionName: string;
      diagnosisDate: bigint;
      status: string;
      severity: string;
      notes: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.createMedicalHistory(
        data.patientId,
        data.conditionName,
        data.diagnosisDate,
        data.status,
        data.severity,
        data.notes,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["medicalHistory", vars.patientId.toString()],
      });
    },
  });
}

export function useUpdateMedicalHistory() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: bigint;
      patientId: bigint;
      conditionName: string;
      diagnosisDate: bigint;
      status: string;
      severity: string;
      notes: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updateMedicalHistory(
        data.id,
        data.patientId,
        data.conditionName,
        data.diagnosisDate,
        data.status,
        data.severity,
        data.notes,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["medicalHistory", vars.patientId.toString()],
      });
    },
  });
}

export function useDeleteMedicalHistory() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: bigint; patientId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deleteMedicalHistory(data.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["medicalHistory", vars.patientId.toString()],
      });
    },
  });
}

// ─── Expenses ──────────────────────────────────────────────

export function useGetExpenses(patientId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["expenses", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === null) return [];
      return actor.getExpensesByPatient(patientId);
    },
    enabled: !!actor && !isFetching && patientId !== null,
  });
}

export function useCreateExpense() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      patientId: bigint;
      date: bigint;
      category: ExpenseCategory;
      description: string;
      amount: number;
      paymentMethod: PaymentMethod;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.createExpense(
        data.patientId,
        data.date,
        data.category,
        data.description,
        data.amount,
        data.paymentMethod,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["expenses", vars.patientId.toString()],
      });
    },
  });
}

export function useUpdateExpense() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: bigint;
      patientId: bigint;
      date: bigint;
      category: ExpenseCategory;
      description: string;
      amount: number;
      paymentMethod: PaymentMethod;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updateExpense(
        data.id,
        data.patientId,
        data.date,
        data.category,
        data.description,
        data.amount,
        data.paymentMethod,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["expenses", vars.patientId.toString()],
      });
    },
  });
}

export function useDeleteExpense() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: bigint; patientId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deleteExpense(data.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["expenses", vars.patientId.toString()],
      });
    },
  });
}

// ─── Status Posts ──────────────────────────────────────────

export function useGetStatusPosts(patientId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["statusPosts", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === null) return [];
      return actor.getStatusPostsByPatient(patientId);
    },
    enabled: !!actor && !isFetching && patientId !== null,
  });
}

export function useCreateStatusPost() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      patientId: bigint;
      content: string;
      postedByUsername: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.createStatusPost(
        data.patientId,
        data.content,
        data.postedByUsername,
      );
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["statusPosts", vars.patientId.toString()],
      });
    },
  });
}

export function useDeleteStatusPost() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: bigint; patientId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deleteStatusPost(data.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["statusPosts", vars.patientId.toString()],
      });
    },
  });
}

// ─── Settings ──────────────────────────────────────────────

export function useGetSettings() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      if (!actor)
        return {
          unitsSystem: "metric",
          dateFormat: "MM/DD/YYYY",
          currencySymbol: "$",
        };
      return actor.getSettings();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUpdateSettings() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      unitsSystem: string;
      dateFormat: string;
      currencySymbol: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updateSettings(
        data.unitsSystem,
        data.dateFormat,
        data.currencySymbol,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
  });
}
