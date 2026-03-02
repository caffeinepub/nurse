import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";
import type { LocalAccount } from "../hooks/useAppAuth";
import { useGetAllPatientsAdmin } from "../hooks/useQueries";

// ─── Helpers ───────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatJoinedDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-cyan-500",
  "bg-fuchsia-500",
  "bg-lime-600",
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem("nurse_accounts");
    if (!raw) return [];
    return JSON.parse(raw) as LocalAccount[];
  } catch {
    return [];
  }
}

// ─── Account Card ──────────────────────────────────────────

function AccountCard({
  account,
  index,
}: {
  account: LocalAccount;
  index: number;
}) {
  const initials = getInitials(account.displayName || account.username);
  const avatarBg = getAvatarColor(account.username);
  const isAdmin = account.role === "admin";

  return (
    <Card
      className="border border-border bg-card hover:shadow-sm transition-shadow"
      data-ocid={`accounts.item.${index + 1}`}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <Avatar className="w-11 h-11 shrink-0">
            <AvatarFallback
              className={`${avatarBg} text-white text-sm font-bold`}
            >
              {initials}
            </AvatarFallback>
          </Avatar>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-foreground truncate">
                {account.displayName || account.username}
              </span>
              <Badge
                variant="secondary"
                className={
                  isAdmin
                    ? "text-[10px] px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-200 font-bold"
                    : "text-[10px] px-1.5 py-0 bg-blue-50 text-blue-700 border-blue-200 font-semibold"
                }
              >
                {isAdmin ? "Admin" : "User"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              @{account.username}
            </p>
            {account.email && (
              <p className="text-xs text-muted-foreground truncate">
                {account.email}
              </p>
            )}
          </div>

          {/* Joined date */}
          <div className="text-right shrink-0">
            <p className="text-[10px] text-muted-foreground leading-none">
              Joined
            </p>
            <p className="text-[11px] font-medium text-foreground mt-0.5">
              {formatJoinedDate(account.createdAt)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Component ────────────────────────────────────────

export function AdminAccountsDashboard() {
  const accounts = getAccounts();
  const { data: allPatients = [], isLoading: patientsLoading } =
    useGetAllPatientsAdmin();

  const adminCount = accounts.filter((a) => a.role === "admin").length;
  const userCount = accounts.filter((a) => a.role === "user").length;

  return (
    <div className="flex flex-col pb-20" data-ocid="accounts.panel">
      {/* Header */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="font-display font-bold text-lg">User Accounts</h2>
          </div>
          <span className="text-xs font-semibold bg-primary/10 text-primary px-2.5 py-1 rounded-full">
            {accounts.length} total
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          All registered accounts on this device
        </p>
      </div>

      {/* Summary cards */}
      <div className="px-4 pb-3">
        <div className="grid grid-cols-3 gap-2">
          {/* Total patients */}
          <div className="bg-card border border-border rounded-xl px-3 py-2.5 text-center">
            {patientsLoading ? (
              <Skeleton className="h-6 w-8 mx-auto mb-1" />
            ) : (
              <p className="text-xl font-bold text-foreground leading-none">
                {allPatients.length}
              </p>
            )}
            <p className="text-[10px] text-muted-foreground mt-1">Patients</p>
          </div>

          {/* Regular users */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5 text-center">
            <p className="text-xl font-bold text-blue-700 leading-none">
              {userCount}
            </p>
            <p className="text-[10px] text-blue-600 mt-1">Users</p>
          </div>

          {/* Admins */}
          <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5 text-center">
            <p className="text-xl font-bold text-amber-700 leading-none">
              {adminCount}
            </p>
            <p className="text-[10px] text-amber-600 mt-1">Admins</p>
          </div>
        </div>
      </div>

      {/* Accounts list */}
      <div className="px-4 space-y-2">
        {accounts.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 text-center"
            data-ocid="accounts.empty_state"
          >
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-3">
              <Users className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No accounts found
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Accounts will appear here once users register
            </p>
          </div>
        ) : (
          accounts.map((account, index) => (
            <AccountCard
              key={account.username}
              account={account}
              index={index}
            />
          ))
        )}
      </div>
    </div>
  );
}
