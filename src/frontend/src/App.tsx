import { Toaster } from "@/components/ui/sonner";
import { Home, Plus, Settings as SettingsIcon } from "lucide-react";
import { useState } from "react";
import { Dashboard } from "./components/Dashboard";
import { PatientForm } from "./components/PatientForm";
import { PatientProfile } from "./components/PatientProfile";
import { SettingsPage } from "./components/SettingsPage";

type NavTab = "dashboard" | "settings";

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [selectedPatientId, setSelectedPatientId] = useState<bigint | null>(
    null,
  );
  const [showAddPatient, setShowAddPatient] = useState(false);

  const handleSelectPatient = (id: bigint) => {
    setSelectedPatientId(id);
  };

  const handleBackToDashboard = () => {
    setSelectedPatientId(null);
    setActiveTab("dashboard");
  };

  const renderContent = () => {
    if (selectedPatientId !== null) {
      return (
        <PatientProfile
          patientId={selectedPatientId}
          onBack={handleBackToDashboard}
        />
      );
    }
    switch (activeTab) {
      case "dashboard":
        return <Dashboard onSelectPatient={handleSelectPatient} />;
      case "settings":
        return <SettingsPage />;
      default:
        return <Dashboard onSelectPatient={handleSelectPatient} />;
    }
  };

  const isInPatientView = selectedPatientId !== null;

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-[480px] mx-auto relative">
      <div className="flex-1 flex flex-col overflow-hidden">
        {renderContent()}
      </div>

      {!isInPatientView && (
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 bg-card/95 backdrop-blur-md border-t border-border">
          <div className="grid grid-cols-3 h-16">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                activeTab === "dashboard"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label="Dashboard"
            >
              <Home
                className={`w-5 h-5 ${activeTab === "dashboard" ? "fill-primary/20" : ""}`}
              />
              <span className="text-[10px] font-medium">Home</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddPatient(true)}
              className="flex flex-col items-center justify-center gap-1 relative"
              aria-label="Add patient"
            >
              <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg -mt-4">
                <Plus className="w-6 h-6" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                activeTab === "settings"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label="Settings"
            >
              <SettingsIcon
                className={`w-5 h-5 ${activeTab === "settings" ? "fill-primary/20" : ""}`}
              />
              <span className="text-[10px] font-medium">Settings</span>
            </button>
          </div>
        </nav>
      )}

      {showAddPatient && (
        <PatientForm
          open={showAddPatient}
          onClose={() => setShowAddPatient(false)}
        />
      )}

      <Toaster richColors position="top-center" />

      {!isInPatientView && (
        <div className="pb-16 bg-background">
          <p className="text-center text-[10px] text-muted-foreground py-2">
            © {new Date().getFullYear()}.{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              Built with ♥ using caffeine.ai
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
