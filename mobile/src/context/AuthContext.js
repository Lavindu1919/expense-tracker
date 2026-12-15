import React, { createContext, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import client, { TOKEN_KEY } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while checking a saved token

  // On app start: if a token is saved, ask the server who it belongs to
  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) {
          const { data } = await client.get("/auth/me");
          setUser(data.user);
        }
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY); // expired or invalid
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveSession = async (data) => {
    await SecureStore.setItemAsync(TOKEN_KEY, data.token);
    setUser(data.user);
  };

  const login = async (email, password) => {
    const { data } = await client.post("/auth/login", { email, password });
    await saveSession(data);
  };

  const register = async (name, email, password) => {
    const { data } = await client.post("/auth/register", { name, email, password });
    await saveSession(data);
  };

  const updateProfile = async (payload) => {
    const { data } = await client.put("/auth/me", payload);
    setUser(data.user);
    return data.user;
  };

  const changePassword = async (currentPassword, newPassword) => {
    const { data } = await client.put("/auth/password", {
      currentPassword,
      newPassword,
    });
    return data;
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
