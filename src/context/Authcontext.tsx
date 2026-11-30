
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";
import type { ReactNode } from "react";
import { loginAdmin, signupAdmin } from "../service/auth.service";

interface User {
  _id: string;
  name: string;
  email: string;
  role: "admin";
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    phone: string,
    password: string
  ) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAdminAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }

  return context;
};

interface Props {
  children: ReactNode;
}

export const AdminAuthProvider: React.FC<Props> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem("adminToken");
      const storedUser = localStorage.getItem("adminUser");

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Load auth error:", error);
      logout();
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);

      const res = await loginAdmin(email, password);

      const user = res?.user;
      const accessToken = res?.accessToken;
      const refreshToken = res?.refreshToken;

      if (!user || !accessToken || !refreshToken) {
        throw new Error("Invalid login response");
      }

      localStorage.setItem("adminToken", accessToken);
      localStorage.setItem("adminRefreshToken", refreshToken);
      localStorage.setItem("adminUser", JSON.stringify(user));
      localStorage.setItem("adminRole", user.role);

      setUser(user);
      setToken(accessToken);

    } catch (error) {
      console.error("Login error:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    name: string,
    email: string,
    phone: string,
    password: string
  ) => {
    try {
      setIsLoading(true);

      const res = await signupAdmin({
        name,
        email,
        phone,
        password,
        role: "admin",
      });

      const user = res?.user;
      const accessToken = res?.accessToken;
      const refreshToken = res?.refreshToken;

      if (!user || !accessToken || !refreshToken) {
        throw new Error("Invalid signup response");
      }

      localStorage.setItem("adminToken", accessToken);
      localStorage.setItem("adminRefreshToken", refreshToken);
      localStorage.setItem("adminUser", JSON.stringify(user));
      localStorage.setItem("adminRole", user.role);

      setUser(user);
      setToken(accessToken);

    } catch (error) {
      console.error("Signup error:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminRefreshToken");
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminRole");

    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
