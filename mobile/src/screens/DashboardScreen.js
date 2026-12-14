import React, { useCallback, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { money, MONTHS } from "../utils/format";

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const now = new Date();
  const period = { month: now.getMonth() + 1, year: now.getFullYear() };

  const [report, setReport] = useState(null);
  const [recent, setRecent] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setError("");
      // Three independent requests run in parallel
      const [r, t, b] = await Promise.all([
        client.get("/reports/monthly", { params: period }),
        client.get("/transactions", { params: { limit: 5 } }),
        client.get("/budgets", { params: period }),
      ]);
      setReport(r.data);
      setRecent(t.data.transactions);
      setAlerts(b.data.budgets.filter((x) => x.status !== "ok"));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" />;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>Hello, {user?.name}</Text>
          <Text style={styles.month}>{MONTHS[period.month - 1]} {period.year}</Text>
        </View>
        <TouchableOpacity onPress={logout}><Text style={styles.logout}>Log out</Text></TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {report && (
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>This month's balance</Text>
          <Text style={styles.balance}>{money(report.balance)}</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.inc}>↑ {money(report.totalIncome)}</Text>
            <Text style={styles.exp}>↓ {money(report.totalExpense)}</Text>
          </View>
        </View>
      )}

      {alerts.length > 0 && (
        <View style={styles.alertBox}>
          <Text style={styles.alertTitle}>Budget alerts</Text>
          {alerts.map((a) => (
            <Text key={a._id} style={{ color: a.status === "exceeded" ? "#dc2626" : "#b45309", marginTop: 4 }}>
              {a.status === "exceeded" ? "⚠ " : "• "}
              {a.category.name}: {a.percentUsed}% used ({money(a.spent)} of {money(a.limitAmount)})
            </Text>
          ))}
        </View>
      )}

      <View style={styles.rowBetween}>
        <Text style={styles.section}>Recent transactions</Text>
        <TouchableOpacity onPress={() => navigation.navigate("Transactions")}>
          <Text style={styles.link}>See all</Text>
        </TouchableOpacity>
      </View>

      {recent.length === 0 && <Text style={styles.empty}>No transactions yet.</Text>}
      {recent.map((t) => (
        <View key={t._id} style={styles.txRow}>
          <View style={[styles.dot, { backgroundColor: t.category?.color || "#9ca3af" }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.txName}>{t.category?.name}</Text>
            <Text style={styles.txMeta}>{new Date(t.date).toLocaleDateString()}</Text>
          </View>
          <Text style={{ fontWeight: "700", color: t.type === "income" ? "#16a34a" : "#dc2626" }}>
            {t.type === "income" ? "+" : "-"}{t.amount.toLocaleString()}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb", padding: 16 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 },
  hello: { fontSize: 20, fontWeight: "700" },
  month: { color: "#6b7280" },
  logout: { color: "#dc2626", fontWeight: "600" },
  balanceCard: { backgroundColor: "#4f46e5", borderRadius: 16, padding: 20, marginTop: 16 },
  balanceLabel: { color: "#c7d2fe" },
  balance: { color: "#fff", fontSize: 32, fontWeight: "700", marginVertical: 6 },
  balanceRow: { flexDirection: "row", justifyContent: "space-between" },
  inc: { color: "#bbf7d0", fontWeight: "600" },
  exp: { color: "#fecaca", fontWeight: "600" },
  alertBox: { backgroundColor: "#fffbeb", borderColor: "#fcd34d", borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 16 },
  alertTitle: { fontWeight: "700", color: "#92400e" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 22 },
  section: { fontSize: 17, fontWeight: "700" },
  link: { color: "#4f46e5", fontWeight: "600" },
  txRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 12, borderRadius: 10, marginTop: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  txName: { fontWeight: "600" },
  txMeta: { color: "#6b7280", fontSize: 12 },
  empty: { color: "#6b7280", marginTop: 10 },
  error: { color: "#dc2626", textAlign: "center", marginTop: 10 },
});