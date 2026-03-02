import { Toaster } from "@/components/ui/sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  Home,
  LogOut,
  Plus,
  Settings as SettingsIcon,
  User,
  Users,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { AdminAccountsDashboard } from "./components/AdminAccountsDashboard";
import { Dashboard } from "./components/Dashboard";
import { LoginScreen } from "./components/LoginScreen";
import { PatientForm } from "./components/PatientForm";
import { PatientProfile } from "./components/PatientProfile";
import { SettingsPage } from "./components/SettingsPage";
import { useAppAuth } from "./hooks/useAppAuth";
import type { AppSession } from "./hooks/useAppAuth";
import { useInternetIdentity } from "./hooks/useInternetIdentity";

type NavTab = "dashboard" | "settings" | "accounts";

// ─── User Header ───────────────────────────────────────────

function UserHeader({
  currentUser,
  onLogout,
}: {
  currentUser: AppSession;
  onLogout: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  const initials = currentUser.displayName
    ? currentUser.displayName
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : currentUser.username.slice(0, 2).toUpperCase();

  const isAdmin = currentUser.role === "admin";

  return (
    <div className="relative flex items-center gap-2">
      {/* Direct logout button — always visible */}
      <button
        type="button"
        onClick={onLogout}
        className="flex items-center gap-1.5 h-9 px-3 rounded-full border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/5 transition-colors text-xs font-medium"
        aria-label="Log out"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Log Out</span>
      </button>

      {/* User avatar / info */}
      <button
        type="button"
        onClick={() => setShowMenu((v) => !v)}
        className="flex items-center gap-2 h-9 pl-1 pr-3 rounded-full bg-card border border-border hover:bg-accent transition-colors"
        aria-label="User menu"
        aria-expanded={showMenu}
      >
        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
          <span className="text-[10px] font-bold text-primary-foreground">
            {initials}
          </span>
        </div>
        <span className="text-xs font-semibold max-w-[80px] truncate">
          {currentUser.displayName || currentUser.username}
        </span>
        {isAdmin && (
          <span className="text-[9px] font-bold bg-amber-500 text-white px-1.5 py-0.5 rounded-full leading-none">
            ADMIN
          </span>
        )}
      </button>

      <AnimatePresence>
        {showMenu && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 cursor-default"
              onClick={() => setShowMenu(false)}
              onKeyDown={(e) => e.key === "Escape" && setShowMenu(false)}
              aria-label="Close menu"
              tabIndex={-1}
            />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-11 z-50 w-52 bg-popover border border-border rounded-xl shadow-lg overflow-hidden"
            >
              {/* Profile info */}
              <div className="px-4 py-3 border-b border-border bg-muted/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                    <span className="text-[11px] font-bold text-primary-foreground">
                      {initials}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {currentUser.displayName || currentUser.username}
                    </p>
                    {isAdmin && (
                      <p className="text-[10px] text-amber-600 font-medium">
                        Administrator
                      </p>
                    )}
                    {currentUser.email && (
                      <p className="text-[10px] text-muted-foreground truncate">
                        {currentUser.email}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Menu items */}
              <div className="p-1">
                <div className="px-3 py-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">@{currentUser.username}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-destructive hover:bg-destructive/8 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span className="font-medium">Log out</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Connecting Screen ─────────────────────────────────────

function ConnectingScreen({ onTriggerII }: { onTriggerII: () => void }) {
  useEffect(() => {
    // Trigger II login automatically
    onTriggerII();
  }, [onTriggerII]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center max-w-[480px] mx-auto">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center gap-4 px-8 text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground mb-1">
            Setting up secure connection…
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            A small popup may appear to complete the setup.
            <br />
            This only happens once.
          </p>
        </div>
      </motion.div>
    </div>
  );
}

// ─── App Shell ─────────────────────────────────────────────

function AppShell() {
  const queryClient = useQueryClient();
  const {
    identity,
    login: iiLogin,
    isInitializing,
    clear: iiClear,
  } = useInternetIdentity();
  const appAuth = useAppAuth();

  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [selectedPatientId, setSelectedPatientId] = useState<bigint | null>(
    null,
  );
  const [showAddPatient, setShowAddPatient] = useState(false);

  const handleLogout = () => {
    appAuth.logout();
    iiClear();
    queryClient.clear();
  };

  const handleSelectPatient = (id: bigint) => {
    setSelectedPatientId(id);
  };

  const handleBackToDashboard = () => {
    setSelectedPatientId(null);
    setActiveTab("dashboard");
  };

  // While initializing auth subsystems
  if (isInitializing || !appAuth.isReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center max-w-[480px] mx-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
          </div>
          <p className="text-sm text-muted-foreground font-medium">
            Loading NURSE…
          </p>
        </motion.div>
      </div>
    );
  }

  // Not app-logged-in → show username/password login screen
  if (!appAuth.isLoggedIn) {
    return <LoginScreen auth={appAuth} />;
  }

  // Admin needs II identity to call privileged backend functions.
  // Regular users bypass II entirely and use an anonymous actor.
  if (appAuth.isAdmin && !identity) {
    return <ConnectingScreen onTriggerII={iiLogin} />;
  }

  const isAdmin = appAuth.isAdmin;
  const isInPatientView = selectedPatientId !== null;

  const renderContent = () => {
    if (isInPatientView) {
      return (
        <PatientProfile
          patientId={selectedPatientId}
          onBack={handleBackToDashboard}
          isAdmin={isAdmin}
          currentUsername={appAuth.currentUser?.username ?? ""}
        />
      );
    }
    switch (activeTab) {
      case "dashboard":
        return (
          <Dashboard onSelectPatient={handleSelectPatient} isAdmin={isAdmin} />
        );
      case "settings":
        return <SettingsPage />;
      case "accounts":
        return isAdmin ? (
          <AdminAccountsDashboard />
        ) : (
          <Dashboard onSelectPatient={handleSelectPatient} isAdmin={isAdmin} />
        );
      default:
        return (
          <Dashboard onSelectPatient={handleSelectPatient} isAdmin={isAdmin} />
        );
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-[480px] mx-auto relative">
      {/* Top user bar */}
      {!isInPatientView && (
        <div className="sticky top-0 z-20 flex items-center justify-end px-4 py-2 bg-background/95 backdrop-blur-sm border-b border-border/50">
          <UserHeader
            currentUser={appAuth.currentUser!}
            onLogout={handleLogout}
          />
        </div>
      )}

      {/* Admin banner */}
      {isAdmin && !isInPatientView && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center gap-2">
          <span className="text-[10px] font-bold bg-amber-500 text-white px-1.5 py-0.5 rounded-full leading-none">
            ADMIN
          </span>
          <span className="text-xs text-amber-700 font-medium">
            Admin View — seeing all patients across all accounts
          </span>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        {renderContent()}
      </div>

      {!isInPatientView && (
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 bg-card/95 backdrop-blur-md border-t border-border">
          {isAdmin ? (
            /* Admin: 4-column grid with Home | Add | Settings | Accounts */
            <div className="grid grid-cols-4 h-16">
              <button
                type="button"
                onClick={() => setActiveTab("dashboard")}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === "dashboard"
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label="Dashboard"
                data-ocid="nav.dashboard.tab"
              >
                <Home
                  className={`w-5 h-5 ${activeTab === "dashboard" ? "fill-primary/20" : ""}`}
                />
                <span className="text-[10px] font-medium">Home</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddPatient(true)}
                className="flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Add patient"
                data-ocid="nav.add_patient.button"
              >
                <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md">
                  <Plus className="w-5 h-5" />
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
                data-ocid="nav.settings.tab"
              >
                <SettingsIcon
                  className={`w-5 h-5 ${activeTab === "settings" ? "fill-primary/20" : ""}`}
                />
                <span className="text-[10px] font-medium">Settings</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("accounts")}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === "accounts"
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label="Accounts"
                data-ocid="nav.accounts.tab"
              >
                <Users
                  className={`w-5 h-5 ${activeTab === "accounts" ? "fill-primary/20" : ""}`}
                />
                <span className="text-[10px] font-medium">Accounts</span>
              </button>
            </div>
          ) : (
            /* Regular user: 3-column grid with elevated FAB */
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
                data-ocid="nav.dashboard.tab"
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
                data-ocid="nav.add_patient.button"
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
                data-ocid="nav.settings.tab"
              >
                <SettingsIcon
                  className={`w-5 h-5 ${activeTab === "settings" ? "fill-primary/20" : ""}`}
                />
                <span className="text-[10px] font-medium">Settings</span>
              </button>
            </div>
          )}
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

export default function App() {
  return <AppShell />;
}
