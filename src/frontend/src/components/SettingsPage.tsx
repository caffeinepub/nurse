import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Loader2, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useGetSettings, useUpdateSettings } from "../hooks/useQueries";

export function SettingsPage() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();

  const [form, setForm] = useState({
    unitsSystem: "metric",
    dateFormat: "MM/DD/YYYY",
    currencySymbol: "$",
  });

  useEffect(() => {
    if (settings) {
      setForm({
        unitsSystem: settings.unitsSystem || "metric",
        dateFormat: settings.dateFormat || "MM/DD/YYYY",
        currencySymbol: settings.currencySymbol || "$",
      });
    }
  }, [settings]);

  const set = (key: string, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync(form);
      toast.success("Settings saved");
    } catch {
      toast.error("Failed to save settings");
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      {/* Header */}
      <div className="px-4 py-5 border-b border-border bg-card">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Settings className="w-4.5 h-4.5 text-primary" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg">Settings</h2>
            <p className="text-xs text-muted-foreground">
              Configure app preferences
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6 pb-24">
        {/* Units */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-4">
          <h3 className="font-display font-semibold text-sm">
            Measurement Units
          </h3>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => set("unitsSystem", "metric")}
              className={`flex-1 py-3 px-4 rounded-lg border-2 text-sm font-medium transition-all ${
                form.unitsSystem === "metric"
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/50"
              }`}
            >
              <div className="font-display font-semibold">Metric</div>
              <div className="text-xs mt-0.5 opacity-70">kg, cm, mg/dL</div>
            </button>
            <button
              type="button"
              onClick={() => set("unitsSystem", "imperial")}
              className={`flex-1 py-3 px-4 rounded-lg border-2 text-sm font-medium transition-all ${
                form.unitsSystem === "imperial"
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/50"
              }`}
            >
              <div className="font-display font-semibold">Imperial</div>
              <div className="text-xs mt-0.5 opacity-70">lbs, ft/in, mg/dL</div>
            </button>
          </div>
        </div>

        {/* Date Format */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h3 className="font-display font-semibold text-sm">Date Format</h3>
          <Select
            value={form.dateFormat}
            onValueChange={(v) => set("dateFormat", v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (US)</SelectItem>
              <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (EU)</SelectItem>
              <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (ISO)</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Preview:{" "}
            {form.dateFormat === "MM/DD/YYYY"
              ? "03/15/2025"
              : form.dateFormat === "DD/MM/YYYY"
                ? "15/03/2025"
                : "2025-03-15"}
          </p>
        </div>

        {/* Currency */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h3 className="font-display font-semibold text-sm">
            Currency Symbol
          </h3>
          <div className="space-y-1.5">
            <Label htmlFor="currency">Symbol</Label>
            <Input
              id="currency"
              value={form.currencySymbol}
              onChange={(e) => set("currencySymbol", e.target.value)}
              placeholder="$"
              maxLength={5}
              className="max-w-[120px]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {["$", "€", "£", "¥", "₹", "₩"].map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => set("currencySymbol", s)}
                className={`w-10 h-10 rounded-lg border text-base font-medium transition-all ${
                  form.currencySymbol === s
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/50"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* About */}
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="font-display font-semibold text-sm mb-3">
            About NURSE
          </h3>
          <div className="space-y-1.5 text-xs text-muted-foreground">
            <p>Version 1.0.0</p>
            <p>Patient data management for healthcare professionals.</p>
            <p className="text-[10px] pt-1">
              Data is stored securely on the Internet Computer blockchain.
            </p>
          </div>
        </div>

        {/* Save */}
        <Button
          onClick={handleSave}
          disabled={updateSettings.isPending}
          className="w-full h-12"
        >
          {updateSettings.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Check className="mr-2 h-4 w-4" />
          )}
          {updateSettings.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </div>
  );
}
