import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { MONTHS } from "../utils/format";

export default function MonthSwitcher({ period, onChange }) {
  const { theme } = useTheme();
  const shift = (delta) => {
    const d = new Date(period.year, period.month - 1 + delta, 1);
    onChange({ month: d.getMonth() + 1, year: d.getFullYear() });
  };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between",
      backgroundColor: theme.card, margin: 12, borderRadius: 16, padding: 8, borderWidth: 1, borderColor: theme.border }}>
      <TouchableOpacity onPress={() => shift(-1)} style={{ padding: 8 }}>
        <Ionicons name="chevron-back" size={22} color={theme.primary} />
      </TouchableOpacity>
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme.text }}>{MONTHS[period.month - 1]} {period.year}</Text>
      <TouchableOpacity onPress={() => shift(1)} style={{ padding: 8 }}>
        <Ionicons name="chevron-forward" size={22} color={theme.primary} />
      </TouchableOpacity>
    </View>
  );
}