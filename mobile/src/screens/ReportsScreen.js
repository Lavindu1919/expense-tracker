import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useTheme } from "../context/ThemeContext";
import MonthSwitcher from "../components/MonthSwitcher";
import { money } from "../utils/format";
import { Card, ProgressBar, ErrorText } from "../components/ui";

export default function ReportsScreen() {
  const { theme } = useTheme();
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(useCallback(() => {
    (async () => {
      try {
        setLoading(true); setError("");
        const { data } = await client.get("/reports/monthly", { params: period });
        setReport(data);
      } catch (err) { setError(getErrorMessage(err)); }
      finally { setLoading(false); }
    })();
  }, [period]));

  const maxDaily = report ? Math.max(1, ...report.daily.map((d) => d.expense)) : 1;
  const change = report?.comparison.expenseChangePercent;
  const section = { fontSize: 17, fontWeight: "800", color: theme.text, marginTop: 24, marginBottom: 12 };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <MonthSwitcher period={period} onChange={setPeriod} />
      <ErrorText>{error}</ErrorText>

      {loading || !report ? <ActivityIndicator style={{ marginTop: 40 }} size="large" color={theme.primary} /> : (
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Card style={{ flex: 1, borderTopWidth: 4, borderTopColor: theme.income }}>
              <Text style={{ color: theme.sub, fontSize: 13 }}>Income</Text>
              <Text style={{ fontSize: 19, fontWeight: "800", color: theme.income, marginTop: 4 }}>{money(report.totalIncome)}</Text>
            </Card>
            <Card style={{ flex: 1, borderTopWidth: 4, borderTopColor: theme.expense }}>
              <Text style={{ color: theme.sub, fontSize: 13 }}>Expenses</Text>
              <Text style={{ fontSize: 19, fontWeight: "800", color: theme.expense, marginTop: 4 }}>{money(report.totalExpense)}</Text>
            </Card>
          </View>
          <Card style={{ marginTop: 10, borderTopWidth: 4, borderTopColor: theme.primary }}>
            <Text style={{ color: theme.sub, fontSize: 13 }}>Balance</Text>
            <Text style={{ fontSize: 24, fontWeight: "800", marginTop: 4, color: report.balance >= 0 ? theme.primary : theme.expense }}>
              {money(report.balance)}
            </Text>
            <Text style={{ color: theme.sub, fontSize: 12, marginTop: 2 }}>{report.transactionCount} transactions</Text>
          </Card>

          {change !== null && (
            <Text style={{ marginTop: 16, fontWeight: "700", textAlign: "center", color: change > 0 ? theme.expense : theme.income }}>
              {change > 0 ? "▲" : "▼"} Spending is {Math.abs(change)}% {change > 0 ? "higher" : "lower"} than last month
            </Text>
          )}

          <Text style={section}>Spending by category</Text>
          {report.expenseByCategory.length === 0 && <Text style={{ color: theme.sub }}>No expenses this month.</Text>}
          {report.expenseByCategory.map((c) => (
            <Card key={c.categoryId} style={{ marginBottom: 10, padding: 14 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
                <Text style={{ fontWeight: "700", color: theme.text }}>{c.name}</Text>
                <Text style={{ color: theme.sub, fontSize: 13 }}>{money(c.total)} · {c.percent}%</Text>
              </View>
              <ProgressBar pct={c.percent} color={c.color || theme.primary} />
            </Card>
          ))}

          <Text style={section}>Daily spending</Text>
          {report.daily.length === 0 ? <Text style={{ color: theme.sub }}>No activity this month.</Text> : (
            <Card>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: "row", alignItems: "flex-end", height: 150 }}>
                  {report.daily.map((d) => (
                    <View key={d.day} style={{ alignItems: "center", width: 30 }}>
                      <View style={{ width: 16, borderRadius: 5, backgroundColor: theme.primary,
                        height: Math.max(4, (d.expense / maxDaily) * 120) }} />
                      <Text style={{ fontSize: 11, color: theme.sub, marginTop: 4 }}>{d.day}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </Card>
          )}
        </ScrollView>
      )}
    </View>
  );
}