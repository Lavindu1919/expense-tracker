import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { money, MONTHS } from "../utils/format";
import { Card, Avatar, ThemeToggle, ErrorText } from "../components/ui";

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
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

  if (loading) return <ActivityIndicator style={{ flex: 1, backgroundColor: theme.bg }} size="large" color={theme.primary} />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 16, paddingTop: 54 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={theme.primary}
        onRefresh={() => { setRefreshing(true); load(); }} />}>

      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View>
          <Text style={{ color: theme.sub }}>Hello 👋</Text>
          <Text style={{ fontSize: 22, fontWeight: "800", color: theme.text }}>{user?.name}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <ThemeToggle />
          <TouchableOpacity onPress={logout} hitSlop={10}>
            <Ionicons name="log-out-outline" size={24} color={theme.expense} />
          </TouchableOpacity>
        </View>
      </View>

      <ErrorText>{error}</ErrorText>

      {/* Balance hero */}
      {report && (
        <View style={{ backgroundColor: theme.hero, borderRadius: 24, padding: 22, marginTop: 20 }}>
          <Text style={{ color: "#C7D2FE" }}>{MONTHS[period.month - 1]} balance</Text>
          <Text style={{ color: "#fff", fontSize: 34, fontWeight: "800", marginVertical: 8 }}>{money(report.balance)}</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
            <View style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 14, padding: 12 }}>
              <Text style={{ color: "#BBF7D0", fontSize: 12 }}>↑ Income</Text>
              <Text style={{ color: "#fff", fontWeight: "700", marginTop: 2 }}>{money(report.totalIncome)}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 14, padding: 12 }}>
              <Text style={{ color: "#FECACA", fontSize: 12 }}>↓ Expenses</Text>
              <Text style={{ color: "#fff", fontWeight: "700", marginTop: 2 }}>{money(report.totalExpense)}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Quick add */}
      <TouchableOpacity onPress={() => navigation.navigate("Transactions", { screen: "TransactionForm" })}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: theme.card,
          borderRadius: 16, padding: 14, marginTop: 16, borderWidth: 1, borderColor: theme.border }}>
        <Ionicons name="add-circle" size={22} color={theme.primary} />
        <Text style={{ color: theme.primary, fontWeight: "700", marginLeft: 8 }}>Add transaction</Text>
      </TouchableOpacity>

      {/* Budget alerts */}
      {alerts.length > 0 && (
        <Card style={{ marginTop: 16, borderColor: theme.warn }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="warning" size={18} color={theme.warn} />
            <Text style={{ fontWeight: "700", color: theme.text, marginLeft: 8 }}>Budget alerts</Text>
          </View>
          {alerts.map((a) => (
            <Text key={a._id} style={{ color: a.status === "exceeded" ? theme.expense : theme.warn, marginTop: 6 }}>
              {a.category.name}: {a.percentUsed}% used ({money(a.spent)} of {money(a.limitAmount)})
            </Text>
          ))}
        </Card>
      )}

      {/* Recent */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 24, marginBottom: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color: theme.text }}>Recent</Text>
        <TouchableOpacity onPress={() => navigation.navigate("Transactions")}>
          <Text style={{ color: theme.primary, fontWeight: "700" }}>See all</Text>
        </TouchableOpacity>
      </View>

      {recent.length === 0 && <Text style={{ color: theme.sub }}>No transactions yet.</Text>}
      {recent.map((t) => (
        <Card key={t._id} style={{ flexDirection: "row", alignItems: "center", marginBottom: 10, padding: 12 }}>
          <Avatar name={t.category?.name} color={t.category?.color} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "700", color: theme.text }}>{t.category?.name}</Text>
            <Text style={{ color: theme.sub, fontSize: 12 }}>{new Date(t.date).toLocaleDateString()}</Text>
          </View>
          <Text style={{ fontWeight: "800", color: t.type === "income" ? theme.income : theme.expense }}>
            {t.type === "income" ? "+" : "-"}{t.amount.toLocaleString()}
          </Text>
        </Card>
      ))}
    </ScrollView>
  );
}