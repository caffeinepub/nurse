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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Camera, Loader2, User, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalBlob, type Gender, type PatientResponse } from "../backend";
import { useCreatePatient, useUpdatePatient } from "../hooks/useQueries";
import { useUpload } from "../hooks/useUpload";
import {
  calcBMI,
  cmToFeetInches,
  feetInchesToCm,
  getBMICategory,
  kgToLbs,
  lbsToKg,
} from "../utils/helpers";

interface PatientFormProps {
  open: boolean;
  onClose: () => void;
  patient?: PatientResponse | null;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function PatientForm({ open, onClose, patient }: PatientFormProps) {
  const isEdit = !!patient;
  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();
  const { uploadFile, isUploading } = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);

  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">("cm");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">("kg");

  const [photoPreview, setPhotoPreview] = useState<string | null>(
    patient?.photoUrl ? patient.photoUrl.getDirectURL() : null,
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const toDateInput = (ms: bigint) => {
    const d = new Date(Number(ms));
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const [form, setForm] = useState({
    name: patient?.name ?? "",
    dob: patient ? toDateInput(patient.dateOfBirth) : "",
    gender: (patient?.gender ?? "male") as string,
    heightCm: String(patient?.height ?? ""),
    heightFt: patient ? String(cmToFeetInches(patient.height).feet) : "",
    heightIn: patient ? String(cmToFeetInches(patient.height).inches) : "",
    weightKg: String(patient?.weight ?? ""),
    weightLbs: patient ? String(kgToLbs(patient.weight)) : "",
    bloodGroup: patient?.bloodGroup ?? "",
    contactNumber: patient?.contactNumber ?? "",
    address: patient?.address ?? "",
    emergencyContact: patient?.emergencyContact ?? "",
  });

  const set = (key: string, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const heightCm =
    heightUnit === "cm"
      ? Number.parseFloat(form.heightCm) || 0
      : feetInchesToCm(
          Number.parseFloat(form.heightFt) || 0,
          Number.parseFloat(form.heightIn) || 0,
        );

  const weightKg =
    weightUnit === "kg"
      ? Number.parseFloat(form.weightKg) || 0
      : lbsToKg(Number.parseFloat(form.weightLbs) || 0);

  const bmi = calcBMI(heightCm, weightKg);
  const bmiCat = getBMICategory(bmi);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const url = URL.createObjectURL(file);
    setPhotoPreview(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Patient name is required");
      return;
    }
    if (!form.dob) {
      toast.error("Date of birth is required");
      return;
    }

    let photoUrl: ExternalBlob;
    if (photoFile) {
      photoUrl = await uploadFile(photoFile);
    } else if (patient?.photoUrl) {
      photoUrl = patient.photoUrl;
    } else {
      photoUrl = ExternalBlob.fromURL("");
    }

    const dobMs = BigInt(new Date(form.dob).getTime());
    const payload = {
      name: form.name.trim(),
      dateOfBirth: dobMs,
      gender: form.gender as Gender,
      height: heightCm,
      weight: weightKg,
      bloodGroup: form.bloodGroup,
      contactNumber: form.contactNumber,
      address: form.address,
      emergencyContact: form.emergencyContact,
      photoUrl,
    };

    try {
      if (isEdit && patient) {
        await updatePatient.mutateAsync({ id: patient.id, ...payload });
        toast.success("Patient updated successfully");
      } else {
        await createPatient.mutateAsync(payload);
        toast.success("Patient added successfully");
      }
      onClose();
    } catch {
      toast.error("Failed to save patient");
    }
  };

  const isPending =
    createPatient.isPending || updatePatient.isPending || isUploading;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">
            {isEdit ? "Edit Patient" : "Add New Patient"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo */}
          <div className="flex justify-center">
            <div className="relative">
              <button
                type="button"
                className="w-24 h-24 rounded-full bg-muted border-2 border-dashed border-border flex items-center justify-center overflow-hidden cursor-pointer hover:bg-accent transition-colors"
                onClick={() => fileRef.current?.click()}
                aria-label="Upload patient photo"
              >
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Patient"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-10 h-10 text-muted-foreground" />
                )}
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1.5 shadow-md hover:opacity-90 transition-opacity"
                aria-label="Change photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              {photoPreview && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhotoPreview(null);
                    setPhotoFile(null);
                  }}
                  className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-full p-0.5 shadow-md"
                  aria-label="Remove photo"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Patient full name"
              required
            />
          </div>

          {/* DOB & Gender */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dob">Date of Birth *</Label>
              <Input
                id="dob"
                type="date"
                value={form.dob}
                onChange={(e) => set("dob", e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select
                value={form.gender}
                onValueChange={(v) => set("gender", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Height */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Height</Label>
              <div className="flex rounded-md overflow-hidden border border-border text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setHeightUnit("cm")}
                  className={`px-3 py-1 transition-colors ${heightUnit === "cm" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  cm
                </button>
                <button
                  type="button"
                  onClick={() => setHeightUnit("ft")}
                  className={`px-3 py-1 transition-colors ${heightUnit === "ft" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  ft
                </button>
              </div>
            </div>
            {heightUnit === "cm" ? (
              <Input
                type="number"
                placeholder="e.g. 170"
                value={form.heightCm}
                onChange={(e) => set("heightCm", e.target.value)}
                min={50}
                max={250}
              />
            ) : (
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="ft"
                  value={form.heightFt}
                  onChange={(e) => set("heightFt", e.target.value)}
                  min={1}
                  max={8}
                />
                <Input
                  type="number"
                  placeholder="in"
                  value={form.heightIn}
                  onChange={(e) => set("heightIn", e.target.value)}
                  min={0}
                  max={11}
                />
              </div>
            )}
          </div>

          {/* Weight */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Weight</Label>
              <div className="flex rounded-md overflow-hidden border border-border text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setWeightUnit("kg")}
                  className={`px-3 py-1 transition-colors ${weightUnit === "kg" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  kg
                </button>
                <button
                  type="button"
                  onClick={() => setWeightUnit("lbs")}
                  className={`px-3 py-1 transition-colors ${weightUnit === "lbs" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  lbs
                </button>
              </div>
            </div>
            {weightUnit === "kg" ? (
              <Input
                type="number"
                placeholder="e.g. 70"
                value={form.weightKg}
                onChange={(e) => set("weightKg", e.target.value)}
                min={10}
                max={300}
              />
            ) : (
              <Input
                type="number"
                placeholder="e.g. 154"
                value={form.weightLbs}
                onChange={(e) => set("weightLbs", e.target.value)}
                min={22}
                max={661}
              />
            )}
          </div>

          {/* BMI Preview */}
          {bmi > 0 && (
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">
                BMI Preview:
              </span>
              <span className="font-semibold font-display">{bmi}</span>
              <span className={`text-sm font-medium ${bmiCat.color}`}>
                {bmiCat.label}
              </span>
            </div>
          )}

          {/* Blood Group */}
          <div className="space-y-1.5">
            <Label>Blood Group</Label>
            <Select
              value={form.bloodGroup}
              onValueChange={(v) => set("bloodGroup", v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select blood group" />
              </SelectTrigger>
              <SelectContent>
                {BLOOD_GROUPS.map((bg) => (
                  <SelectItem key={bg} value={bg}>
                    {bg}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Contact Number */}
          <div className="space-y-1.5">
            <Label htmlFor="contact">Contact Number</Label>
            <Input
              id="contact"
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={form.contactNumber}
              onChange={(e) => set("contactNumber", e.target.value)}
            />
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              placeholder="Street address, City, State, ZIP"
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              rows={2}
            />
          </div>

          {/* Emergency Contact */}
          <div className="space-y-1.5">
            <Label htmlFor="emergency">Emergency Contact</Label>
            <Input
              id="emergency"
              placeholder="Name and phone number"
              value={form.emergencyContact}
              onChange={(e) => set("emergencyContact", e.target.value)}
            />
          </div>

          <DialogFooter className="pt-2">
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
              {isPending
                ? "Saving..."
                : isEdit
                  ? "Update Patient"
                  : "Add Patient"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
