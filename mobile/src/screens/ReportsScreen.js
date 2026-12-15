import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, Animated, Easing, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme, cardShadow } from "../context/ThemeContext";
import MonthSwitcher from "../components/MonthSwitcher";
import { money } from "../utils/format";
import { Card, ProgressBar, ErrorText, EmptyState } from "../components/ui";
import {
  FadeInView,
  AnimatedNumber,
  SkeletonBlock,
  SkeletonList,
  haptic,
} from "../components/animated";

function AnimatedBar({ day, expense, maxDaily, index, selected, onSelect }) {
  const { theme } = useTheme();
  const targetHeight = Math.max(6, (expense / maxDaily) * 124);
  const animHeight = useRef(new Animated.Value(4)).current;

  useEffect(() => {
    animHeight.setValue(4);
    Animated.timing(animHeight, {
      toValue: targetHeight,
      duration: 500,
      delay: Math.min(index, 20) * 28,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [targetHeight]);

  return (
    <Pressable
      onPress={() => {
        haptic("selection");
        onSelect();
      }}
      style={{ alignItems: "center", width: 32, paddingHorizontal: 4 }}
    >
      <Animated.View
        style={{
          width: selected ? 20 : 15,
          height: animHeight,
          borderRadius: 8,
          backgroundColor: selected
            ? theme.expense
            : expense > 0
            ? theme.primary
            : theme.border,
          opacity: selected ? 1 : expense > 0 ? 0.88 : 0.4,
        }}
      />
      <Text
        style={{
          fontSize: 11,
          fontWeight: selected ? "800" : "600",
          color: selected ? theme.text : theme.sub,
          marginTop: 6,
        }}
      >
        {day}
      </Text>
    </Pressable>
  );
}

export default function ReportsScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDay, setSelectedDay] = useState(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          setLoading(true);
          setError("");
          setSelectedDay(null);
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
  const change = report?.comparison?.expenseChangePercent ?? null;
  const activeDayObj = report?.daily?.find((d) => d.day === selectedDay) || null;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <MonthSwitcher period={period} onChange={setPeriod} />
      <ErrorText>{error}</ErrorText>

      {loading || !report ? (
        <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <SkeletonBlock height={88} radius={20} style={{ flex: 1 }} />
            <SkeletonBlock height={88} radius={20} style={{ flex: 1 }} />
          </View>
          <SkeletonBlock width="100%" height={100} radius={20} />
          <SkeletonList count={3} />
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 14, paddingBottom: 42 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Income & Expense Split */}
          <FadeInView delay={20}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Card style={{ flex: 1, padding: 15 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 9,
                      backgroundColor: theme.incomeSoft,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="arrow-up" size={15} color={theme.income} />
                  </View>
                  <Text style={{ color: theme.sub, fontSize: 13, fontWeight: "600" }}>Income</Text>
                </View>
                <AnimatedNumber
                  value={report.totalIncome}
                  formatter={(v) => money(v, user?.currency)}
                  style={{ fontSize: 19, fontWeight: "800", color: theme.income, marginTop: 10 }}
                />
              </Card>

              <Card style={{ flex: 1, padding: 15 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 9,
                      backgroundColor: theme.expenseSoft,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="arrow-down" size={15} color={theme.expense} />
                  </View>
                  <Text style={{ color: theme.sub, fontSize: 13, fontWeight: "600" }}>Expenses</Text>
                </View>
                <AnimatedNumber
                  value={report.totalExpense}
                  formatter={(v) => money(v, user?.currency)}
                  style={{ fontSize: 19, fontWeight: "800", color: theme.expense, marginTop: 10 }}
                />
              </Card>
            </View>
          </FadeInView>

          {/* Net Balance Banner */}
          <FadeInView delay={70}>
            <LinearGradient
              colors={theme.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                marginTop: 10,
                borderRadius: 22,
                padding: 18,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                ...cardShadow(theme, "md"),
              }}
            >
              <View>
                <Text style={{ color: "#E0E7FF", fontSize: 12.5, fontWeight: "600" }}>Net Balance</Text>
                <AnimatedNumber
                  value={report.balance}
                  formatter={(v) => money(v, user?.currency)}
                  style={{ fontSize: 25, fontWeight: "800", color: "#FFFFFF", marginTop: 4 }}
                />
              </View>
              <View
                style={{
                  backgroundColor: "rgba(255,255,255,0.16)",
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 14,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 16 }}>
                  {report.transactionCount}
                </Text>
                <Text style={{ color: "#E0E7FF", fontSize: 11, fontWeight: "600" }}>txns</Text>
              </View>
            </LinearGradient>
          </FadeInView>

          {/* Month-over-Month Comparison Pill */}
          {change !== null && (
            <FadeInView delay={110}>
              <View
                style={{
                  marginTop: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 14,
                  backgroundColor: change > 0 ? theme.expenseSoft : theme.incomeSoft,
                }}
              >
                <Ionicons
                  name={change > 0 ? "trending-up" : "trending-down"}
                  size={17}
                  color={change > 0 ? theme.expense : theme.income}
                />
                <Text
                  style={{
                    fontWeight: "700",
                    fontSize: 13,
                    color: change > 0 ? theme.expense : theme.income,
                  }}
                >
                  Spending is {Math.abs(change)}% {change > 0 ? "higher" : "lower"} than last month
                </Text>
              </View>
            </FadeInView>
          )}

          {/* Category Breakdown */}
          <FadeInView delay={140}>
            <Text style={{ fontSize: 17.5, fontWeight: "800", color: theme.text, marginTop: 24, marginBottom: 10 }}>
              Spending by category
            </Text>
          </FadeInView>

          {report.expenseByCategory.length === 0 ? (
            <Card>
              <EmptyState
                icon="pie-chart-outline"
                title="No expenses this month"
                subtitle="Your category breakdown will appear here once you log expenses."
              />
            </Card>
          ) : (
            report.expenseByCategory.map((c, idx) => {
              const barColor = c.color || theme.primary;
              return (
                <FadeInView key={c.categoryId} delay={160 + idx * 45}>
                  <Card style={{ marginBottom: 10, padding: 14 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 9,
                      }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <View
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: barColor,
                          }}
                        />
                        <Text style={{ fontWeight: "700", color: theme.text, fontSize: 14.5 }}>
                          {c.name}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Text style={{ fontWeight: "800", color: theme.text, fontSize: 14 }}>
                          {money(c.total, user?.currency)}
                        </Text>
                        <View
                          style={{
                            backgroundColor: barColor + "20",
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 8,
                          }}
                        >
                          <Text style={{ color: barColor, fontWeight: "800", fontSize: 11.5 }}>
                            {c.percent}%
                          </Text>
                        </View>
                      </View>
                    </View>
                    <ProgressBar pct={c.percent} color={barColor} height={8} />
                  </Card>
                </FadeInView>
              );
            })
          )}

          {/* Interactive Daily Spending Chart */}
          <FadeInView delay={220}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 22,
                marginBottom: 10,
              }}
            >
              <Text style={{ fontSize: 17.5, fontWeight: "800", color: theme.text }}>
                Daily spending
              </Text>
              {activeDayObj ? (
                <View
                  style={{
                    backgroundColor: theme.expenseSoft,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 10,
                  }}
                >
                  <Text style={{ color: theme.expense, fontWeight: "800", fontSize: 12 }}>
                    Day {activeDayObj.day}: {money(activeDayObj.expense, user?.currency)}
                  </Text>
                </View>
              ) : report.daily.length > 0 ? (
                <Text style={{ color: theme.muted, fontSize: 12, fontWeight: "600" }}>
                  Tap a bar for details
                </Text>
              ) : null}
            </View>
          </FadeInView>

          {report.daily.length === 0 ? (
            <Card>
              <EmptyState
                icon="bar-chart-outline"
                title="No daily activity"
                subtitle="Daily spending bars will animate here as transactions are recorded."
              />
            </Card>
          ) : (
            <FadeInView delay={260}>
              <Card style={{ paddingVertical: 18, paddingHorizontal: 12 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: "row", alignItems: "flex-end", height: 156, paddingTop: 10 }}>
                    {report.daily.map((d, idx) => (
                      <AnimatedBar
                        key={d.day}
                        day={d.day}
                        expense={d.expense}
                        maxDaily={maxDaily}
                        index={idx}
                        selected={selectedDay === d.day}
                        onSelect={() => setSelectedDay((prev) => (prev === d.day ? null : d.day))}
                      />
                    ))}
                  </View>
                </ScrollView>
              </Card>
            </FadeInView>
          )}
        </ScrollView>
      )}
    </View>
  );
}
