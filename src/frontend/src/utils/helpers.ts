/**
 * Calculate age from DOB stored as bigint milliseconds
 */
export function calcAge(dob: bigint): number {
  return Math.floor((Date.now() - Number(dob)) / (365.25 * 24 * 3600 * 1000));
}

/**
 * Calculate BMI from height (cm) and weight (kg)
 */
export function calcBMI(heightCm: number, weightKg: number): number {
  if (!heightCm || !weightKg) return 0;
  const h = heightCm / 100;
  return Number((weightKg / (h * h)).toFixed(1));
}

/**
 * BMI category label and color
 */
export function getBMICategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: "Underweight", color: "text-blue-600" };
  if (bmi < 25) return { label: "Normal", color: "text-green-600" };
  if (bmi < 30) return { label: "Overweight", color: "text-yellow-600" };
  return { label: "Obese", color: "text-red-600" };
}

/**
 * Format date from bigint milliseconds
 */
export function formatDate(ms: bigint | number, format = "MM/DD/YYYY"): string {
  const d = new Date(typeof ms === "bigint" ? Number(ms) : ms);
  if (Number.isNaN(d.getTime())) return "—";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  switch (format) {
    case "DD/MM/YYYY":
      return `${dd}/${mm}/${yyyy}`;
    case "YYYY-MM-DD":
      return `${yyyy}-${mm}-${dd}`;
    default:
      return `${mm}/${dd}/${yyyy}`;
  }
}

/**
 * Format datetime from bigint milliseconds
 */
export function formatDateTime(ms: bigint | number): string {
  const d = new Date(typeof ms === "bigint" ? Number(ms) : ms);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Parse date string to bigint milliseconds
 */
export function parseDateToBigInt(dateStr: string): bigint {
  const d = new Date(dateStr);
  return BigInt(d.getTime());
}

/**
 * Convert bigint ms to HTML date input value (YYYY-MM-DD)
 */
export function bigintToDateInput(ms: bigint): string {
  const d = new Date(Number(ms));
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Convert bigint ms to HTML datetime-local input value
 */
export function bigintToDateTimeInput(ms: bigint): string {
  const d = new Date(Number(ms));
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

/**
 * Convert feet+inches to cm
 */
export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 30.48 + inches * 2.54) * 10) / 10;
}

/**
 * Convert cm to feet+inches
 */
export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet, inches };
}

/**
 * Convert lbs to kg
 */
export function lbsToKg(lbs: number): number {
  return Math.round(lbs * 0.453592 * 10) / 10;
}

/**
 * Convert kg to lbs
 */
export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10;
}

/**
 * BP classification
 */
export function getBPClass(
  systolic: number,
  diastolic: number,
): {
  label: string;
  color: string;
  badgeClass: string;
} {
  if (systolic >= 180 || diastolic >= 120)
    return {
      label: "Crisis",
      color: "#dc2626",
      badgeClass: "nurse-badge-critical",
    };
  if (systolic >= 140 || diastolic >= 90)
    return {
      label: "High",
      color: "#dc2626",
      badgeClass: "nurse-badge-critical",
    };
  if (systolic >= 130 || diastolic >= 80)
    return {
      label: "Elevated",
      color: "#ca8a04",
      badgeClass: "nurse-badge-warning",
    };
  if (systolic >= 120)
    return {
      label: "Elevated",
      color: "#ca8a04",
      badgeClass: "nurse-badge-warning",
    };
  return {
    label: "Normal",
    color: "#16a34a",
    badgeClass: "nurse-badge-success",
  };
}

/**
 * Blood sugar classification (mg/dL)
 */
export function getBSClass(
  bs: number,
  unit: string,
): {
  label: string;
  color: string;
  badgeClass: string;
} {
  // Convert to mg/dL if needed
  const mgdl = unit === "mmol_L" ? bs * 18.018 : bs;
  if (mgdl < 70)
    return { label: "Low", color: "#2563eb", badgeClass: "nurse-badge-info" };
  if (mgdl <= 100)
    return {
      label: "Normal",
      color: "#16a34a",
      badgeClass: "nurse-badge-success",
    };
  if (mgdl <= 125)
    return {
      label: "Pre-diabetic",
      color: "#ca8a04",
      badgeClass: "nurse-badge-warning",
    };
  return {
    label: "High",
    color: "#dc2626",
    badgeClass: "nurse-badge-critical",
  };
}

/**
 * Get initials from name
 */
export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * Get color for avatar fallback based on name
 */
export function getAvatarColor(name: string): string {
  const colors = [
    "bg-teal-500",
    "bg-blue-500",
    "bg-indigo-500",
    "bg-violet-500",
    "bg-emerald-500",
    "bg-cyan-500",
    "bg-sky-500",
  ];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}
