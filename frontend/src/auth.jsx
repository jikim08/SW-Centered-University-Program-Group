import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
const Auth = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const logout = () => {
    sessionStorage.removeItem("token");
    setUser(null);
  };
  const login = (result) => {
    sessionStorage.setItem("token", result.token);
    setUser(result.user);
  };
  useEffect(() => {
    window.addEventListener("session-expired", logout);
    if (sessionStorage.getItem("token"))
      api("/auth/me")
        .then(setUser)
        .catch(logout)
        .finally(() => setReady(true));
    else setReady(true);
    return () => window.removeEventListener("session-expired", logout);
  }, []);
  return (
    <Auth.Provider value={{ user, ready, login, logout }}>
      {children}
    </Auth.Provider>
  );
}
export const useAuth = () => useContext(Auth);
