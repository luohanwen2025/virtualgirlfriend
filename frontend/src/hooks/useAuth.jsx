import { useState, useEffect, useCallback, createContext, useContext } from "react";
import { authClient } from "../lib/auth-client";

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"}/api`;

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/auth/me`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (loginId, password) => {
    const isEmail = loginId.includes("@");
    const result = isEmail
      ? await authClient.signIn.email({ email: loginId, password })
      : await authClient.signIn.username({ username: loginId, password });

    if (result.error) throw new Error(result.error.message || "登录失败");
    const res = await fetch(`${API_BASE}/auth/me`, { credentials: "include" });
    const data = await res.json();
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (username, email, password, turnstileToken) => {
    const result = await authClient.signUp.email({
      email,
      password,
      name: username,
      username,
    }, {
      headers: {
        "x-captcha-response": turnstileToken,
      },
    });
    if (result.error) throw new Error(result.error.message || "注册失败");
    const res = await fetch(`${API_BASE}/auth/me`, { credentials: "include" });
    const data = await res.json();
    setUser(data.user);
    return data.user;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const res = await fetch(`${API_BASE}/auth/sign-in/social`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        provider: "google",
        callbackURL: "http://localhost:5174/select",
      }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  }, []);

  const logout = useCallback(async () => {
    await authClient.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, loginWithGoogle }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
