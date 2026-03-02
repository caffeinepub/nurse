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
export interface UserProfile {
    name: string;
    role: string;
    email: string;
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
export interface AppData {
    vitalSigns: Array<VitalSign>;
    nextVitalSignId: bigint;
    statusPosts: Array<StatusPost>;
    expenses: Array<Expense>;
    nextPatientId: bigint;
    nextExpenseId: bigint;
    nextStatusPostId: bigint;
    nextMedicationId: bigint;
    medications: Array<Medication>;
    settings: Settings;
    medicalHistories: Array<MedicalHistory>;
    nextMedicalHistoryId: bigint;
    patients: Array<Patient>;
}
export interface Patient {
    id: bigint;
    weight: number;
    height: number;
    owner?: Principal;
    dateOfBirth: bigint;
    name: string;
    emergencyContact: string;
    photoUrl: ExternalBlob;
    bloodGroup: string;
    address: string;
    gender: Gender;
    contactNumber: string;
}
export interface StatusPost {
    id: bigint;
    postedAt: bigint;
    content: string;
    patientId: bigint;
    postedByUsername: string;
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
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createExpense(patientId: bigint, date: bigint, category: ExpenseCategory, description: string, amount: number, paymentMethod: PaymentMethod): Promise<bigint>;
    createMedicalHistory(patientId: bigint, conditionName: string, diagnosisDate: bigint, status: string, severity: string, notes: string): Promise<bigint>;
    createMedication(patientId: bigint, medicineName: string, dosage: string, frequency: string, timing: Array<string>, startDate: bigint, endDate: bigint | null, daysOfWeek: Array<string>, notes: string): Promise<bigint>;
    createPatient(name: string, dateOfBirth: bigint, gender: Gender, height: number, weight: number, bloodGroup: string, contactNumber: string, address: string, emergencyContact: string, photoUrl: ExternalBlob): Promise<bigint>;
    createStatusPost(patientId: bigint, content: string, postedByUsername: string): Promise<bigint>;
    createVitalSign(patientId: bigint, dateTime: bigint, bpSystolic: bigint, bpDiastolic: bigint, bloodSugar: number, bloodSugarUnit: BloodSugarUnit, notes: string | null): Promise<bigint>;
    deleteExpense(id: bigint): Promise<void>;
    deleteMedicalHistory(id: bigint): Promise<void>;
    deleteMedication(id: bigint): Promise<void>;
    deletePatient(id: bigint): Promise<void>;
    deleteStatusPost(id: bigint): Promise<void>;
    deleteVitalSign(id: bigint): Promise<void>;
    exportData(): Promise<AppData>;
    getAllPatientsAdmin(): Promise<Array<PatientResponse>>;
    getAllUserPrincipals(): Promise<Array<Principal>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getExpense(id: bigint): Promise<Expense>;
    getExpensesByPatient(patientId: bigint): Promise<Array<Expense>>;
    getExpensesByPatientAndDateRange(patientId: bigint, startDate: bigint, endDate: bigint): Promise<Array<Expense>>;
    getMedicalHistoriesByPatient(patientId: bigint): Promise<Array<MedicalHistory>>;
    getMedicalHistory(id: bigint): Promise<MedicalHistory>;
    getMedication(id: bigint): Promise<Medication>;
    getMedicationsByPatient(patientId: bigint): Promise<Array<Medication>>;
    getMyPatients(): Promise<Array<PatientResponse>>;
    getPatient(id: bigint): Promise<PatientResponse>;
    getSettings(): Promise<Settings>;
    getStatusPostsByPatient(patientId: bigint): Promise<Array<StatusPost>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getVitalSign(id: bigint): Promise<VitalSign>;
    getVitalSignsByPatient(patientId: bigint): Promise<Array<VitalSign>>;
    getVitalSignsByPatientAndDateRange(patientId: bigint, startDate: bigint, endDate: bigint): Promise<Array<VitalSign>>;
    importData(data: AppData): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateExpense(id: bigint, patientId: bigint, date: bigint, category: ExpenseCategory, description: string, amount: number, paymentMethod: PaymentMethod): Promise<void>;
    updateMedicalHistory(id: bigint, patientId: bigint, conditionName: string, diagnosisDate: bigint, status: string, severity: string, notes: string): Promise<void>;
    updateMedication(id: bigint, patientId: bigint, medicineName: string, dosage: string, frequency: string, timing: Array<string>, startDate: bigint, endDate: bigint | null, daysOfWeek: Array<string>, notes: string): Promise<void>;
    updatePatient(id: bigint, name: string, dateOfBirth: bigint, gender: Gender, height: number, weight: number, bloodGroup: string, contactNumber: string, address: string, emergencyContact: string, photoUrl: ExternalBlob): Promise<void>;
    updateSettings(unitsSystem: string, dateFormat: string, currencySymbol: string): Promise<void>;
    updateVitalSign(id: bigint, patientId: bigint, dateTime: bigint, bpSystolic: bigint, bpDiastolic: bigint, bloodSugar: number, bloodSugarUnit: BloodSugarUnit, notes: string | null): Promise<void>;
}
