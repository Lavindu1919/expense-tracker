import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform, useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";

const KEY = "theme_mode";

const light = {
  bg: "#F4F6FB",
  card: "#FFFFFF",
  cardAlt: "#F8FAFC",
  input: "#F1F4F9",
  text: "#0F172A",
  sub: "#64748B",
  muted: "#94A3B8",
  border: "#E2E8F0",
  primary: "#5B52F0",
  primarySoft: "rgba(91, 82, 240, 0.11)",
  onPrimary: "#FFFFFF",
  income: "#10B981",
  incomeSoft: "rgba(16, 185, 129, 0.12)",
  expense: "#EF4444",
  expenseSoft: "rgba(239, 68, 68, 0.12)",
  warn: "#F59E0B",
  warnSoft: "rgba(245, 158, 11, 0.14)",
  hero: "#4F46E5",
  heroGradient: ["#4338CA", "#5B52F0", "#7C3AED"],
  buttonGradient: ["#4F46E5", "#6D28D9"],
  overlay: "rgba(15, 23, 42, 0.48)",
  shadow: "#0F172A",
  skeleton: "#E2E8F0",
  skeletonHighlight: "#F1F5F9",
};

const dark = {
  bg: "#070B14",
  card: "#111827",
  cardAlt: "#161F33",
  input: "#192338",
  text: "#F8FAFC",
  sub: "#94A3B8",
  muted: "#64748B",
  border: "#1F2A40",
  primary: "#818CF8",
  primarySoft: "rgba(129, 140, 248, 0.16)",
  onPrimary: "#070B14",
  income: "#34D399",
  incomeSoft: "rgba(52, 211, 153, 0.14)",
  expense: "#F87171",
  expenseSoft: "rgba(248, 113, 113, 0.14)",
  warn: "#FBBF24",
  warnSoft: "rgba(251, 191, 36, 0.14)",
  hero: "#3730A3",
  heroGradient: ["#312E81", "#4338CA", "#5B21B6"],
  buttonGradient: ["#6366F1", "#7C3AED"],
  overlay: "rgba(2, 6, 23, 0.72)",
  shadow: "#000000",
  skeleton: "#1E293B",
  skeletonHighlight: "#293548",
};

export function cardShadow(theme, level = "sm") {
  if (theme.isDark) {
    return Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: level === "lg" ? 0.45 : 0.25,
        shadowRadius: level === "lg" ? 16 : 8,
        shadowOffset: { width: 0, height: level === "lg" ? 8 : 4 },
      },
      android: { elevation: level === "lg" ? 8 : 3 },
      default: {},
    });
  }
  return Platform.select({
    ios: {
      shadowColor: theme.shadow,
      shadowOpacity: level === "lg" ? 0.14 : 0.06,
      shadowRadius: level === "lg" ? 18 : 10,
      shadowOffset: { width: 0, height: level === "lg" ? 8 : 4 },
    },
    android: { elevation: level === "lg" ? 8 : 2 },
    default: {},
  });
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [mode, setMode] = useState(null); // null = follow the phone

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((v) => {
        if (v === "light" || v === "dark") setMode(v);
      })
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
