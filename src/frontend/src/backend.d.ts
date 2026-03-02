import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface PatientResponse {
    id: bigint;
    age: bigint;
    bmi: number;
    weight: number;
    height: number;
    dateOfBirth: bigint;
    name: string;
    emergencyContact: string;
    photoUrl: ExternalBlob;
    bloodGroup: string;
    address: string;
    gender: Gender;
    contactNumber: string;
}
export interface MedicalHistory {
    id: bigint;
    status: string;
    patientId: bigint;
    conditionName: string;
    notes: string;
    severity: string;
    diagnosisDate: bigint;
}
export interface Expense {
    id: bigint;
    paymentMethod: PaymentMethod;
    patientId: bigint;
    date: bigint;
    description: string;
    category: ExpenseCategory;
    amount: number;
}
export interface Settings {
    currencySymbol: string;
    dateFormat: string;
    unitsSystem: string;
}
export interface VitalSign {
    id: bigint;
    bpSystolic: bigint;
    patientId: bigint;
    bloodSugarUnit: BloodSugarUnit;
    bloodSugar: number;
    notes?: string;
    bpDiastolic: bigint;
    dateTime: bigint;
}
export interface Medication {
    id: bigint;
    timing: Array<string>;
    endDate?: bigint;
    dosage: string;
    patientId: bigint;
    daysOfWeek: Array<string>;
    notes: string;
    frequency: string;
    startDate: bigint;
    medicineName: string;
}
export enum BloodSugarUnit {
    mg_dL = "mg_dL",
    mmol_L = "mmol_L"
}
export enum ExpenseCategory {
    tests = "tests",
    hospitalization = "hospitalization",
    other = "other",
    medication = "medication",
    consultation = "consultation"
}
export enum Gender {
    other = "other",
    female = "female",
    male = "male"
}
export enum PaymentMethod {
    card = "card",
    cash = "cash",
    insurance = "insurance"
}
export interface backendInterface {
    createExpense(patientId: bigint, date: bigint, category: ExpenseCategory, description: string, amount: number, paymentMethod: PaymentMethod): Promise<bigint>;
    createMedicalHistory(patientId: bigint, conditionName: string, diagnosisDate: bigint, status: string, severity: string, notes: string): Promise<bigint>;
    createMedication(patientId: bigint, medicineName: string, dosage: string, frequency: string, timing: Array<string>, startDate: bigint, endDate: bigint | null, daysOfWeek: Array<string>, notes: string): Promise<bigint>;
    createPatient(name: string, dateOfBirth: bigint, gender: Gender, height: number, weight: number, bloodGroup: string, contactNumber: string, address: string, emergencyContact: string, photoUrl: ExternalBlob): Promise<bigint>;
    createVitalSign(patientId: bigint, dateTime: bigint, bpSystolic: bigint, bpDiastolic: bigint, bloodSugar: number, bloodSugarUnit: BloodSugarUnit, notes: string | null): Promise<bigint>;
    deleteExpense(id: bigint): Promise<void>;
    deleteMedicalHistory(id: bigint): Promise<void>;
    deleteMedication(id: bigint): Promise<void>;
    deletePatient(id: bigint): Promise<void>;
    deleteVitalSign(id: bigint): Promise<void>;
    getAllPatients(): Promise<Array<PatientResponse>>;
    getExpense(id: bigint): Promise<Expense>;
    getExpensesByPatient(patientId: bigint): Promise<Array<Expense>>;
    getExpensesByPatientAndDateRange(patientId: bigint, startDate: bigint, endDate: bigint): Promise<Array<Expense>>;
    getMedicalHistoriesByPatient(patientId: bigint): Promise<Array<MedicalHistory>>;
    getMedicalHistory(id: bigint): Promise<MedicalHistory>;
    getMedication(id: bigint): Promise<Medication>;
    getMedicationsByPatient(patientId: bigint): Promise<Array<Medication>>;
    getPatient(id: bigint): Promise<PatientResponse>;
    getSettings(): Promise<Settings>;
    getVitalSign(id: bigint): Promise<VitalSign>;
    getVitalSignsByPatient(patientId: bigint): Promise<Array<VitalSign>>;
    getVitalSignsByPatientAndDateRange(patientId: bigint, startDate: bigint, endDate: bigint): Promise<Array<VitalSign>>;
    updateExpense(id: bigint, patientId: bigint, date: bigint, category: ExpenseCategory, description: string, amount: number, paymentMethod: PaymentMethod): Promise<void>;
    updateMedicalHistory(id: bigint, patientId: bigint, conditionName: string, diagnosisDate: bigint, status: string, severity: string, notes: string): Promise<void>;
    updateMedication(id: bigint, patientId: bigint, medicineName: string, dosage: string, frequency: string, timing: Array<string>, startDate: bigint, endDate: bigint | null, daysOfWeek: Array<string>, notes: string): Promise<void>;
    updatePatient(id: bigint, name: string, dateOfBirth: bigint, gender: Gender, height: number, weight: number, bloodGroup: string, contactNumber: string, address: string, emergencyContact: string, photoUrl: ExternalBlob): Promise<void>;
    updateSettings(unitsSystem: string, dateFormat: string, currencySymbol: string): Promise<void>;
    updateVitalSign(id: bigint, patientId: bigint, dateTime: bigint, bpSystolic: bigint, bpDiastolic: bigint, bloodSugar: number, bloodSugarUnit: BloodSugarUnit, notes: string | null): Promise<void>;
}
