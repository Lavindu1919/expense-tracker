import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme, cardShadow } from "../context/ThemeContext";
import { money, MONTHS } from "../utils/format";
import { Card, Avatar, ThemeToggle, ErrorText, ProgressBar, EmptyState } from "../components/ui";
import {
  FadeInView,
  PressableScale,
  AnimatedNumber,
  SkeletonBlock,
  SkeletonList,
} from "../components/animated";

function getGreeting() {
  const hr = new Date().getHours();
  if (hr >= 5 && hr < 12) return "Good morning";
  if (hr >= 12 && hr < 17) return "Good afternoon";
  if (hr >= 17 && hr < 21) return "Good evening";
  return "Good night";
}

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const period = { month: now.getMonth() + 1, year: now.getFullYear() };

  const [report, setReport] = useState(null);
  const [recent, setRecent] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [animKey, setAnimKey] = useState(0);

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

  useFocusEffect(
    useCallback(() => {
      setAnimKey((k) => k + 1);
      load();
    }, [])
  );

  if (loading) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.bg }}
        contentContainerStyle={{ padding: 16, paddingTop: Math.max(insets.top + 14, 52) }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <View style={{ gap: 8 }}>
            <SkeletonBlock width={110} height={14} />
            <SkeletonBlock width={160} height={24} />
          </View>
          <SkeletonBlock width={84} height={38} radius={19} />
        </View>
        <SkeletonBlock width="100%" height={192} radius={24} style={{ marginBottom: 16 }} />
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 22 }}>
          <SkeletonBlock height={78} radius={18} style={{ flex: 1 }} />
          <SkeletonBlock height={78} radius={18} style={{ flex: 1 }} />
          <SkeletonBlock height={78} radius={18} style={{ flex: 1 }} />
        </View>
        <SkeletonList count={4} />
      </ScrollView>
    );
  }

  const savingsRate =
    report && report.totalIncome > 0
      ? Math.round(((report.totalIncome - report.totalExpense) / report.totalIncome) * 100)
      : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{
        padding: 16,
        paddingTop: Math.max(insets.top + 12, 50),
        paddingBottom: 28,
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={theme.primary}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
        />
      }
    >
      {/* Header */}
      <FadeInView delay={20} triggerKey={animKey}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <PressableScale
            onPress={() => navigation.navigate("Profile")}
            scaleTo={0.97}
            containerStyle={{ flex: 1, marginRight: 8 }}
            style={{ flexDirection: "row", alignItems: "center" }}
            accessibilityLabel="Edit profile"
          >
            <View style={{ position: "relative" }}>
              <Avatar name={user?.name || "U"} color={theme.primary} size={46} />
              <View
                style={{
                  position: "absolute",
                  bottom: -2,
                  right: 8,
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: theme.primary,
                  borderWidth: 2,
                  borderColor: theme.bg,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="pencil" size={9} color="#FFFFFF" />
              </View>
            </View>
            <View style={{ flex: 1, justifyContent: "center" }}>
              <Text style={{ color: theme.sub, fontSize: 13, fontWeight: "600" }}>
                {getGreeting()}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 20, fontWeight: "800", color: theme.text, letterSpacing: -0.3, flexShrink: 1 }}
                >
                  {user?.name || "User"}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={theme.muted} />
              </View>
            </View>
          </PressableScale>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <ThemeToggle />
            <PressableScale
              onPress={() => navigation.navigate("Profile")}
              scaleTo={0.9}
              hitSlop={10}
              accessibilityLabel="Profile settings"
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: theme.primarySoft,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 8,
              }}
            >
              <Ionicons name="person-outline" size={18} color={theme.primary} />
            </PressableScale>
            <PressableScale
              onPress={logout}
              scaleTo={0.9}
              hitSlop={10}
              accessibilityLabel="Log out"
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: theme.expenseSoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="log-out-outline" size={19} color={theme.expense} />
            </PressableScale>
          </View>
        </View>
      </FadeInView>

      <ErrorText>{error}</ErrorText>

      {/* Balance Hero Card */}
      {report && (
        <FadeInView delay={80} triggerKey={animKey}>
          <LinearGradient
            colors={theme.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 26,
              padding: 22,
              marginTop: 18,
              overflow: "hidden",
              ...cardShadow(theme, "lg"),
            }}
          >
            {/* Subtle decorative circles */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: -40,
                right: -30,
                width: 140,
                height: 140,
                borderRadius: 70,
                backgroundColor: "rgba(255,255,255,0.09)",
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                bottom: -55,
                left: -25,
                width: 130,
                height: 130,
                borderRadius: 65,
                backgroundColor: "rgba(255,255,255,0.06)",
              }}
            />

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: "#E0E7FF", fontSize: 13.5, fontWeight: "600" }}>
                {MONTHS[period.month - 1]} Net Balance
              </Text>
              {savingsRate !== null && (
                <View
                  style={{
                    backgroundColor: "rgba(255,255,255,0.18)",
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 11.5, fontWeight: "700" }}>
                    {savingsRate >= 0 ? `Saved ${savingsRate}%` : `Over ${Math.abs(savingsRate)}%`}
                  </Text>
                </View>
              )}
            </View>

            <AnimatedNumber
              value={report.balance}
              formatter={(v) => money(v, user?.currency)}
              style={{
                color: "#FFFFFF",
                fontSize: 34,
                fontWeight: "800",
                marginTop: 8,
                marginBottom: 16,
                letterSpacing: -0.5,
              }}
            />

            <View style={{ flexDirection: "row", gap: 10 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: "rgba(255,255,255,0.14)",
                  borderRadius: 16,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.12)",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <Ionicons name="arrow-up-circle" size={16} color="#6EE7B7" />
                  <Text style={{ color: "#D1FAE5", fontSize: 12, fontWeight: "600" }}>Income</Text>
                </View>
                <AnimatedNumber
                  value={report.totalIncome}
                  formatter={(v) => money(v, user?.currency)}
                  style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 15.5, marginTop: 4 }}
                />
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: "rgba(255,255,255,0.14)",
                  borderRadius: 16,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.12)",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <Ionicons name="arrow-down-circle" size={16} color="#FCA5A5" />
                  <Text style={{ color: "#FEE2E2", fontSize: 12, fontWeight: "600" }}>Expenses</Text>
                </View>
                <AnimatedNumber
                  value={report.totalExpense}
                  formatter={(v) => money(v, user?.currency)}
                  style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 15.5, marginTop: 4 }}
                />
              </View>
            </View>
          </LinearGradient>
        </FadeInView>
      )}

      {/* Quick Actions */}
      <FadeInView delay={140} triggerKey={animKey}>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
          <PressableScale
            style={{ flex: 1 }}
            onPress={() =>
              navigation.navigate("Transactions", {
                screen: "TransactionForm",
                params: { initialType: "expense" },
              })
            }
          >
            <Card style={{ alignItems: "center", paddingVertical: 14, paddingHorizontal: 8 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 13,
                  backgroundColor: theme.expenseSoft,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 7,
                }}
              >
                <Ionicons name="remove-circle-outline" size={20} color={theme.expense} />
              </View>
              <Text style={{ color: theme.text, fontWeight: "700", fontSize: 12.5 }}>Add Expense</Text>
            </Card>
          </PressableScale>

          <PressableScale
            style={{ flex: 1 }}
            onPress={() =>
              navigation.navigate("Transactions", {
                screen: "TransactionForm",
                params: { initialType: "income" },
              })
            }
          >
            <Card style={{ alignItems: "center", paddingVertical: 14, paddingHorizontal: 8 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 13,
                  backgroundColor: theme.incomeSoft,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 7,
                }}
              >
                <Ionicons name="add-circle-outline" size={20} color={theme.income} />
              </View>
              <Text style={{ color: theme.text, fontWeight: "700", fontSize: 12.5 }}>Add Income</Text>
            </Card>
          </PressableScale>

          <PressableScale style={{ flex: 1 }} onPress={() => navigation.navigate("Reports")}>
            <Card style={{ alignItems: "center", paddingVertical: 14, paddingHorizontal: 8 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 13,
                  backgroundColor: theme.primarySoft,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 7,
                }}
              >
                <Ionicons name="pie-chart-outline" size={20} color={theme.primary} />
              </View>
              <Text style={{ color: theme.text, fontWeight: "700", fontSize: 12.5 }}>Insights</Text>
            </Card>
          </PressableScale>
        </View>
      </FadeInView>

      {/* Budget Alerts */}
      {alerts.length > 0 && (
        <FadeInView delay={200} triggerKey={animKey}>
          <PressableScale onPress={() => navigation.navigate("Budgets")} scaleTo={0.98}>
            <Card
              style={{
                marginTop: 16,
                borderColor: theme.warn + "55",
                backgroundColor: theme.card,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 9,
                      backgroundColor: theme.warnSoft,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="warning" size={16} color={theme.warn} />
                  </View>
                  <Text style={{ fontWeight: "800", color: theme.text, fontSize: 15 }}>Budget alerts</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.sub} />
              </View>

              <View style={{ gap: 10 }}>
                {alerts.map((a) => {
                  const isOver = a.status === "exceeded";
                  const c = isOver ? theme.expense : theme.warn;
                  return (
                    <View key={a._id}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 5 }}>
                        <Text style={{ color: theme.text, fontWeight: "700", fontSize: 13.5 }}>
                          {a.category.name}
                        </Text>
                        <Text style={{ color: c, fontWeight: "700", fontSize: 12.5 }}>
                          {a.percentUsed}% · {money(a.spent, user?.currency)} / {money(a.limitAmount, user?.currency)}
                        </Text>
                      </View>
                      <ProgressBar pct={a.percentUsed} color={c} height={7} />
                    </View>
                  );
                })}
              </View>
            </Card>
          </PressableScale>
        </FadeInView>
      )}

      {/* Recent Transactions */}
      <FadeInView delay={240} triggerKey={animKey}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 24,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme.text }}>Recent Activity</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate("Transactions")}
            style={{ flexDirection: "row", alignItems: "center", gap: 2 }}
          >
            <Text style={{ color: theme.primary, fontWeight: "700", fontSize: 13.5 }}>See all</Text>
            <Ionicons name="chevron-forward" size={15} color={theme.primary} />
          </TouchableOpacity>
        </View>
      </FadeInView>

      {recent.length === 0 ? (
        <FadeInView delay={280} triggerKey={animKey}>
          <Card>
            <EmptyState
              icon="receipt-outline"
              title="No activity yet"
              subtitle="Add your first income or expense to see your cashflow here."
              actionLabel="Add transaction"
              onAction={() => navigation.navigate("Transactions", { screen: "TransactionForm" })}
            />
          </Card>
        </FadeInView>
      ) : (
        recent.map((t, index) => {
          const isIncome = t.type === "income";
          return (
            <FadeInView key={t._id} delay={260 + index * 55} triggerKey={animKey}>
              <PressableScale
                scaleTo={0.98}
                onPress={() =>
                  navigation.navigate("Transactions", {
                    screen: "TransactionForm",
                    params: { transaction: t },
                  })
                }
              >
                <Card
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 10,
                    padding: 13,
                    borderRadius: 18,
                  }}
                >
                  <Avatar name={t.category?.name} color={t.category?.color} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "700", color: theme.text, fontSize: 15 }}>
                      {t.category?.name || "Uncategorized"}
                    </Text>
                    <Text style={{ color: theme.sub, fontSize: 12, marginTop: 2 }}>
                      {new Date(t.date).toLocaleDateString()}
                      {t.note ? ` · ${t.note}` : ""}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={{
                        fontWeight: "800",
                        fontSize: 15,
                        color: isIncome ? theme.income : theme.expense,
                      }}
                    >
                      {isIncome ? "+" : "-"}
                      {money(t.amount, user?.currency)}
                    </Text>
                    {t.paymentMethod ? (
                      <Text
                        style={{
                          fontSize: 10.5,
                          color: theme.muted,
                          textTransform: "capitalize",
                          marginTop: 2,
                          fontWeight: "600",
                        }}
                      >
                        {t.paymentMethod}
                      </Text>
                    ) : null}
                  </View>
                </Card>
              </PressableScale>
            </FadeInView>
          );
        })
      )}
    </ScrollView>
  );
}
