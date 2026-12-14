import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";

export function ThemeToggle() {
  const { theme, isDark, toggle } = useTheme();
  return (
    <TouchableOpacity onPress={toggle} hitSlop={10} style={{ marginHorizontal: 14 }}
      accessibilityLabel="Switch between light and dark mode">
      <Ionicons name={isDark ? "sunny" : "moon"} size={22} color={theme.text} />
    </TouchableOpacity>
  );
}

export function Card({ style, children, ...rest }) {
  const { theme } = useTheme();
  return (
    <View {...rest} style={[{ backgroundColor: theme.card, borderRadius: 18, padding: 16,
      borderWidth: 1, borderColor: theme.border }, style]}>
      {children}
    </View>
  );
}

export function Button({ title, onPress, loading, variant = "primary", style, icon }) {
  const { theme } = useTheme();
  const bg = variant === "danger" ? theme.expense : variant === "ghost" ? "transparent" : theme.primary;
  const color = variant === "ghost" ? theme.primary : variant === "danger" ? "#fff" : theme.onPrimary;
  return (
    <TouchableOpacity onPress={onPress} disabled={loading} activeOpacity={0.85}
      style={[{ backgroundColor: bg, paddingVertical: 15, borderRadius: 14, alignItems: "center",
        flexDirection: "row", justifyContent: "center", opacity: loading ? 0.7 : 1 }, style]}>
      {loading ? <ActivityIndicator color={color} /> : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={color} style={{ marginRight: 8 }} /> : null}
          <Text style={{ color, fontWeight: "700", fontSize: 16 }}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function Field({ label, error, secureTextEntry, style, ...props }) {
  const { theme } = useTheme();
  const [hidden, setHidden] = useState(!!secureTextEntry);
  return (
    <View style={{ marginTop: 14 }}>
      {label ? <Text style={{ color: theme.sub, fontSize: 13, fontWeight: "600", marginBottom: 6 }}>{label}</Text> : null}
      <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: theme.input,
        borderRadius: 12, borderWidth: 1, borderColor: error ? theme.expense : theme.border, paddingHorizontal: 14 }}>
        <TextInput {...props} secureTextEntry={hidden} placeholderTextColor={theme.sub}
          style={[{ flex: 1, paddingVertical: 13, color: theme.text, fontSize: 16 }, style]} />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} hitSlop={10}>
            <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={20} color={theme.sub} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={{ color: theme.expense, fontSize: 12, marginTop: 4 }}>{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, active, onPress, color }) {
  const { theme } = useTheme();
  const bg = active ? color || theme.primary : theme.input;
  return (
    <TouchableOpacity onPress={onPress} style={{ paddingVertical: 8, paddingHorizontal: 16,
      borderRadius: 20, backgroundColor: bg, borderWidth: 1, borderColor: active ? bg : theme.border }}>
      <Text style={{ color: active ? "#fff" : theme.text, fontWeight: "600", textTransform: "capitalize" }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function ProgressBar({ pct, color }) {
  const { theme } = useTheme();
  return (
    <View style={{ height: 10, backgroundColor: theme.input, borderRadius: 5, overflow: "hidden" }}>
      <View style={{ height: 10, borderRadius: 5, width: `${Math.max(0, Math.min(pct, 100))}%`, backgroundColor: color }} />
    </View>
  );
}

export function Avatar({ name = "?", color, size = 42 }) {
  const { theme } = useTheme();
  const c = color || theme.primary;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c + "26",
      alignItems: "center", justifyContent: "center", marginRight: 12 }}>
      <Text style={{ color: c, fontWeight: "800", fontSize: size * 0.42 }}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export function ErrorText({ children }) {
  const { theme } = useTheme();
  if (!children) return null;
  return <Text style={{ color: theme.expense, marginTop: 8, textAlign: "center" }}>{children}</Text>;
}