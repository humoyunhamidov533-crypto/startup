import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type UserRole = "admin" | "waiter" | "customer";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  joinDate: string;
  bonusPoints: number;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const SYSTEM_ACCOUNTS = [
  {
    email: "admin@gmail.com",
    password: "admin123",
    user: {
      id: "admin",
      name: "Administrator",
      email: "admin@gmail.com",
      phone: "+998 90 000 00 00",
      address: "Toshkent, O'zbekiston",
      joinDate: "2024-01-01",
      bonusPoints: 9999,
      role: "admin" as const,
    },
  },
  {
    email: "waiter@gmail.com",
    password: "waiter123",
    user: {
      id: "waiter",
      name: "Ofitsant",
      email: "waiter@gmail.com",
      phone: "+998 91 000 00 00",
      address: "",
      joinDate: "2024-01-01",
      bonusPoints: 0,
      role: "waiter" as const,
    },
  },
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("kk_user");
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch {}
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    const sysAccount = SYSTEM_ACCOUNTS.find(a => a.email === email && a.password === password);
    if (sysAccount) {
      setUser(sysAccount.user);
      localStorage.setItem("kk_user", JSON.stringify(sysAccount.user));
      return true;
    }
    const stored = localStorage.getItem("kk_users");
    const users: (User & { password: string })[] = stored ? JSON.parse(stored) : [];
    const found = users.find(u => u.email === email && u.password === password);
    if (found) {
      const { password: _p, ...userData } = found;
      setUser(userData);
      localStorage.setItem("kk_user", JSON.stringify(userData));
      return true;
    }
    return false;
  };

  const register = async (name: string, email: string, password: string, phone?: string): Promise<boolean> => {
    if (SYSTEM_ACCOUNTS.find(a => a.email === email)) return false;
    const stored = localStorage.getItem("kk_users");
    const users: (User & { password: string })[] = stored ? JSON.parse(stored) : [];
    if (users.find(u => u.email === email)) return false;
    const newUser: User & { password: string } = {
      id: Math.random().toString(36).substring(2),
      name, email, phone, address: "",
      joinDate: new Date().toISOString().split("T")[0],
      bonusPoints: 0,
      role: "customer",
      password,
    };
    users.push(newUser);
    localStorage.setItem("kk_users", JSON.stringify(users));
    const { password: _p, ...userData } = newUser;
    setUser(userData);
    localStorage.setItem("kk_user", JSON.stringify(userData));
    return true;
  };

  const updateUser = (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    localStorage.setItem("kk_user", JSON.stringify(updated));
    const stored = localStorage.getItem("kk_users");
    if (stored) {
      const users: (User & { password?: string })[] = JSON.parse(stored);
      const idx = users.findIndex(u => u.id === user.id);
      if (idx >= 0) { users[idx] = { ...users[idx], ...data }; localStorage.setItem("kk_users", JSON.stringify(users)); }
    }
  };

  const logout = () => { setUser(null); localStorage.removeItem("kk_user"); };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
