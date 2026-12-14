import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";

const KEY = "theme_mode";

const light = {
  bg: "#F4F5FA", card: "#FFFFFF", input: "#F3F4F8", text: "#111827", sub: "#6B7280",
  border: "#E5E7EB", primary: "#6366F1", onPrimary: "#FFFFFF", income: "#10B981",
  expense: "#EF4444", warn: "#F59E0B", hero: "#4F46E5", overlay: "rgba(0,0,0,0.45)",
};
const dark = {
  bg: "#0B0F1A", card: "#151B2B", input: "#1C2436", text: "#F3F4F6", sub: "#9CA3AF",
  border: "#273044", primary: "#818CF8", onPrimary: "#0B0F1A", income: "#34D399",
  expense: "#F87171", warn: "#FBBF24", hero: "#3730A3", overlay: "rgba(0,0,0,0.65)",
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [mode, setMode] = useState(null); // null = follow the phone

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((v) => { if (v === "light" || v === "dark") setMode(v); })
      .catch(() => {});
  }, []);

  const isDark = (mode || system) === "dark";

  const toggle = () => {
    const next = isDark ? "light" : "dark";
    setMode(next);
    SecureStore.setItemAsync(KEY, next).catch(() => {});
  };

  const theme = useMemo(() => ({ ...(isDark ? dark : light), isDark }), [isDark]);

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);