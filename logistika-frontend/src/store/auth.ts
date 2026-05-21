import { create } from "zustand";
import { auth as authApi } from "@/lib/services";
import { clearSession, getStoredUser, setSession } from "@/lib/api";
import type { TokenResponse, UserPublic } from "@/types/api";

interface AuthState {
  user: UserPublic | null;
  hydrated: boolean;
  hydrate: () => void;
  login: (email: string, password: string) => Promise<TokenResponse>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  hydrated: false,
  hydrate: () => {
    const stored = getStoredUser<UserPublic>();
    set({ user: stored, hydrated: true });
  },
  login: async (email, password) => {
    const tok = await authApi.login(email, password);
    setSession(tok.access_token, { id: tok.user_id, role: tok.role });
    const fullUser = await authApi.me();
    setSession(tok.access_token, fullUser);
    set({ user: fullUser });
    return tok;
  },
  logout: () => {
    clearSession();
    set({ user: null });
  },
  refreshMe: async () => {
    const me = await authApi.me();
    setSession(localStorage.getItem("logistika.token") || "", me);
    set({ user: me });
  },
}));

export function rolePath(role: string): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "dispatcher":
      return "/dispatcher";
    case "courier":
      return "/courier";
    case "customer":
      return "/customer";
    default:
      return "/login";
  }
}
