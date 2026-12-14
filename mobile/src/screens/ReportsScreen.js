import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import MonthSwitcher from "../components/MonthSwitcher";
import { money } from "../utils/format";

export default function ReportsScreen() {
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          setLoading(true);
          setError("");
          const { data } = await client.get("/reports/monthly", { params: period });
          setReport(data);
        } catch (err) {
          setError(getErrorMessage(err));
        } finally {
          setLoading(false);
        }
      })();
    }, [period])
  );

  const maxDaily = report ? Math.max(1, ...report.daily.map((d) => d.expense)) : 1;
  const change = report?.comparison.expenseChangePercent;

  return (
    <View style={styles.container}>
      <MonthSwitcher period={period} onChange={setPeriod} />
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading || !report ? <ActivityIndicator style={{ marginTop: 40 }} size="large" /> : (
        <ScrollView contentContainerStyle={{ padding: 12 }}>
          {/* Summary cards */}
          <View style={styles.cards}>
            <View style={[styles.card, { borderTopColor: "#16a34a" }]}>
              <Text style={styles.cardLabel}>Income</Text>
              <Text style={[styles.cardValue, { color: "#16a34a" }]}>{money(report.totalIncome)}</Text>
            </View>
            <View style={[styles.card, { borderTopColor: "#dc2626" }]}>
              <Text style={styles.cardLabel}>Expenses</Text>
              <Text style={[styles.cardValue, { color: "#dc2626" }]}>{money(report.totalExpense)}</Text>
            </View>
          </View>
          <View style={[styles.card, { borderTopColor: "#4f46e5", marginTop: 10 }]}>
            <Text style={styles.cardLabel}>Balance</Text>
            <Text style={[styles.cardValue, { color: report.balance >= 0 ? "#4f46e5" : "#dc2626" }]}>
              {money(report.balance)}
            </Text>
            <Text style={styles.meta}>{report.transactionCount} transactions</Text>
          </View>

          {/* Comparison with last month */}
          {change !== null && (
            <Text style={[styles.comparison, { color: change > 0 ? "#dc2626" : "#16a34a" }]}>
              {change > 0 ? "▲" : "▼"} Spending is {Math.abs(change)}% {change > 0 ? "higher" : "lower"} than last month
            </Text>
          )}

          {/* Expense by category */}
          <Text style={styles.section}>Spending by category</Text>
          {report.expenseByCategory.length === 0 && <Text style={styles.meta}>No expenses this month.</Text>}
          {report.expenseByCategory.map((c) => (
            <View key={c.categoryId} style={{ marginBottom: 12 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.catName}>{c.name}</Text>
                <Text style={styles.meta}>{money(c.total)} · {c.percent}%</Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${c.percent}%`, backgroundColor: c.color || "#4f46e5" }]} />
              </View>
            </View>
          ))}

          {/* Daily spending bars */}
          <Text style={styles.section}>Daily spending</Text>
          {report.daily.length === 0 ? (
            <Text style={styles.meta}>No activity this month.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chart}>
                {report.daily.map((d) => (
                  <View key={d.day} style={styles.barCol}>
                    <View style={[styles.dayBar, { height: Math.max(4, (d.expense / maxDaily) * 120) }]} />
                    <Text style={styles.dayLabel}>{d.day}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  cards: { flexDirection: "row", gap: 10 },
  card: { flex: 1, backgroundColor: "#fff", padding: 14, borderRadius: 12, borderTopWidth: 4, elevation: 1 },
  cardLabel: { color: "#6b7280", fontSize: 13 },
  cardValue: { fontSize: 20, fontWeight: "700", marginTop: 4 },
  meta: { color: "#6b7280", fontSize: 13 },
  comparison: { marginTop: 14, fontWeight: "600", textAlign: "center" },
  section: { fontSize: 17, fontWeight: "700", marginTop: 22, marginBottom: 10 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },
  catName: { fontWeight: "600" },
  barBg: { height: 10, backgroundColor: "#e5e7eb", borderRadius: 5, marginTop: 6, overflow: "hidden" },
  barFill: { height: 10, borderRadius: 5 },
  chart: { flexDirection: "row", alignItems: "flex-end", height: 150, paddingBottom: 4 },
  barCol: { alignItems: "center", width: 28 },
  dayBar: { width: 16, backgroundColor: "#4f46e5", borderRadius: 4 },
  dayLabel: { fontSize: 11, color: "#6b7280", marginTop: 4 },
  error: { color: "#dc2626", textAlign: "center", margin: 8 },
});