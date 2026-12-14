import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { MONTHS } from "../utils/format";

export default function MonthSwitcher({ period, onChange }) {
  const shift = (delta) => {
    const d = new Date(period.year, period.month - 1 + delta, 1);
    onChange({ month: d.getMonth() + 1, year: d.getFullYear() });
  };

  return (
    <View style={styles.row}>
      <TouchableOpacity onPress={() => shift(-1)} style={styles.arrow}>
        <Text style={styles.arrowText}>‹</Text>
      </TouchableOpacity>
      <Text style={styles.label}>{MONTHS[period.month - 1]} {period.year}</Text>
      <TouchableOpacity onPress={() => shift(1)} style={styles.arrow}>
        <Text style={styles.arrowText}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: 12, backgroundColor: "#fff" },
  label: { fontSize: 17, fontWeight: "600", width: 180, textAlign: "center" },
  arrow: { paddingHorizontal: 16 },
  arrowText: { fontSize: 28, color: "#4f46e5" },
});