import { useCallback, useEffect, useState } from "react";
import { hashPassword } from "../utils/crypto";

// ─── Types ─────────────────────────────────────────────────

export interface LocalAccount {
  username: string;
  passwordHash: string;
  displayName: string;
  email: string;
  role: "admin" | "user";
  createdAt: number;
}

export interface AppSession {
  username: string;
  displayName: string;
  role: "admin" | "user";
  email: string;
  loginTime: number;
}

// ─── Storage keys ──────────────────────────────────────────

const ACCOUNTS_KEY = "nurse_accounts";
const SESSION_KEY = "nurse_session";

// ─── Admin seed ────────────────────────────────────────────

const ADMIN_USERNAME = "ridwan";
const ADMIN_PASSWORD = "ridwan1209";

// ─── Helpers ───────────────────────────────────────────────

function getAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LocalAccount[];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: LocalAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function getSession(): AppSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppSession;
  } catch {
    return null;
  }
}

function saveSession(session: AppSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

// ─── Seed admin account if missing ─────────────────────────

async function ensureAdminAccount(): Promise<void> {
  const existing = getAccounts();
  const hasAdmin = existing.some((a) => a.username === ADMIN_USERNAME);
  if (!hasAdmin) {
    const passwordHash = await hashPassword(ADMIN_PASSWORD);
    const admin: LocalAccount = {
      username: ADMIN_USERNAME,
      passwordHash,
      displayName: "Ridwan",
      email: "",
      role: "admin",
      createdAt: Date.now(),
    };
    saveAccounts([...existing, admin]);
  }
}

// ─── Hook ──────────────────────────────────────────────────

export interface AppAuthReturn {
  currentUser: AppSession | null;
  isLoggedIn: boolean;
  isAdmin: boolean;
  isReady: boolean;
  login: (
    username: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  register: (
    username: string,
    password: string,
    displayName: string,
    email: string,
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

export function useAppAuth(): AppAuthReturn {
  const [currentUser, setCurrentUser] = useState<AppSession | null>(null);
  const [isReady, setIsReady] = useState(false);

  // On mount: ensure admin account exists and restore session
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await ensureAdminAccount();
      if (cancelled) return;
      const session = getSession();
      setCurrentUser(session);
      setIsReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (
      username: string,
      password: string,
    ): Promise<{ success: boolean; error?: string }> => {
      const trimUser = username.trim().toLowerCase();
      if (!trimUser || !password) {
        return {
          success: false,
          error: "Please enter your username and password.",
        };
      }

      const accounts = getAccounts();
      const account = accounts.find(
        (a) => a.username.toLowerCase() === trimUser,
      );
      if (!account) {
        return {
          success: false,
          error:
            "Username not found. Check your username or create an account.",
        };
      }

      const hash = await hashPassword(password);
      if (hash !== account.passwordHash) {
        return {
          success: false,
          error: "Incorrect password. Please try again.",
        };
      }

      const session: AppSession = {
        username: account.username,
        displayName: account.displayName,
        role: account.role,
        email: account.email,
        loginTime: Date.now(),
      };
      saveSession(session);
      setCurrentUser(session);
      return { success: true };
    },
    [],
  );

  const register = useCallback(
    async (
      username: string,
      password: string,
      displayName: string,
      email: string,
    ): Promise<{ success: boolean; error?: string }> => {
      const trimUser = username.trim().toLowerCase();
      const trimDisplay = displayName.trim();
      const trimEmail = email.trim();

      if (!trimDisplay) {
        return { success: false, error: "Display name is required." };
      }
      if (!trimUser || trimUser.length < 3) {
        return {
          success: false,
          error: "Username must be at least 3 characters.",
        };
      }
      if (/\s/.test(trimUser)) {
        return { success: false, error: "Username cannot contain spaces." };
      }
      if (!password || password.length < 6) {
        return {
          success: false,
          error: "Password must be at least 6 characters.",
        };
      }

      const accounts = getAccounts();
      const exists = accounts.some(
        (a) => a.username.toLowerCase() === trimUser,
      );
      if (exists) {
        return {
          success: false,
          error: "This username is already taken. Please choose another.",
        };
      }

      const passwordHash = await hashPassword(password);
      const newAccount: LocalAccount = {
        username: trimUser,
        passwordHash,
        displayName: trimDisplay,
        email: trimEmail,
        role: "user",
        createdAt: Date.now(),
      };
      saveAccounts([...accounts, newAccount]);

      const session: AppSession = {
        username: trimUser,
        displayName: trimDisplay,
        role: "user",
        email: trimEmail,
        loginTime: Date.now(),
      };
      saveSession(session);
      setCurrentUser(session);
      return { success: true };
    },
    [],
  );

  const logout = useCallback(() => {
    clearSession();
    setCurrentUser(null);
  }, []);

  return {
    currentUser,
    isLoggedIn: currentUser !== null,
    isAdmin: currentUser?.role === "admin",
    isReady,
    login,
    register,
    logout,
  };
}
