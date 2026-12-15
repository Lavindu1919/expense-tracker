import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import MonthSwitcher from "../components/MonthSwitcher";
import { money } from "../utils/format";
import {
  Card,
  Chip,
  Field,
  Button,
  ProgressBar,
  ErrorText,
  Avatar,
  EmptyState,
} from "../components/ui";
import {
  FadeInView,
  PressableScale,
  FloatingFAB,
  SkeletonList,
  haptic,
} from "../components/animated";

export default function BudgetsScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const STATUS = { ok: theme.income, warning: theme.warn, exceeded: theme.expense };
  const STATUS_SOFT = {
    ok: theme.incomeSoft,
    warning: theme.warnSoft,
    exceeded: theme.expenseSoft,
  };
  const LABEL = { ok: "On track", warning: "Almost there", exceeded: "Over budget" };

  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [limit, setLimit] = useState("");
  const [modalError, setModalError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async (p = period) => {
    try {
      setError("");
      const { data } = await client.get("/budgets", { params: p });
      setBudgets(data.budgets);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(period);
    }, [period])
  );

  const openAdd = async () => {
    setEditing(null);
    setLimit("");
    setCategoryId("");
    setModalError("");
    try {
      const { data } = await client.get("/categories", { params: { type: "expense" } });
      const used = budgets.map((b) => b.category._id);
      setCategories(data.categories.filter((c) => !used.includes(c._id)));
    } catch (err) {
      setModalError(getErrorMessage(err));
    }
    setModalVisible(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setLimit(String(b.limitAmount));
    setModalError("");
    setModalVisible(true);
  };

  const save = async () => {
    const n = Number(limit);
    if (!limit || isNaN(n) || n < 1) return setModalError("Enter a limit of at least 1");
    if (!editing && !categoryId) return setModalError("Select a category");
    setSaving(true);
    try {
      if (editing) await client.put(`/budgets/${editing._id}`, { limitAmount: n });
      else await client.post("/budgets", { category: categoryId, limitAmount: n, ...period });
      haptic("success");
      setModalVisible(false);
      load();
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = (b) =>
    Alert.alert("Delete budget", `Delete the ${b.category.name} budget?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await client.delete(`/budgets/${b._id}`);
            haptic("medium");
            load();
          } catch (err) {
            Alert.alert("Error", getErrorMessage(err));
          }
        },
      },
    ]);

  const totalLimit = budgets.reduce((sum, b) => sum + (b.limitAmount || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (b.spent || 0), 0);
  const overallPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  const renderHeader = () => {
    if (budgets.length === 0) return null;
    const summaryColor =
      overallPct >= 100 ? theme.expense : overallPct >= 80 ? theme.warn : theme.primary;
    return (
      <FadeInView delay={20}>
        <Card style={{ marginBottom: 14, padding: 16 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <View>
              <Text style={{ color: theme.sub, fontSize: 12, fontWeight: "700", letterSpacing: 0.4 }}>
                TOTAL BUDGETED
              </Text>
              <Text style={{ fontSize: 20, fontWeight: "800", color: theme.text, marginTop: 2 }}>
                {money(totalSpent, user?.currency)}{" "}
                <Text style={{ color: theme.sub, fontSize: 14, fontWeight: "600" }}>
                  / {money(totalLimit, user?.currency)}
                </Text>
              </Text>
            </View>
            <View
              style={{
                backgroundColor: theme.primarySoft,
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: theme.primary, fontWeight: "800", fontSize: 13 }}>
                {overallPct}%
              </Text>
            </View>
          </View>
          <ProgressBar pct={overallPct} color={summaryColor} height={8} />
        </Card>
      </FadeInView>
    );
  };

  const renderItem = ({ item, index }) => {
    const color = STATUS[item.status] || theme.primary;
    const soft = STATUS_SOFT[item.status] || theme.primarySoft;
    return (
      <FadeInView delay={Math.min(index, 10) * 50 + 40}>
        <PressableScale
          scaleTo={0.975}
          onPress={() => openEdit(item)}
          onLongPress={() => remove(item)}
        >
          <Card style={{ marginBottom: 12 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                <Avatar name={item.category.name} color={item.category.color} size={38} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 15.5, fontWeight: "800", color: theme.text }}>
                    {item.category.name}
                  </Text>
                  <Text style={{ color: theme.sub, fontSize: 12, marginTop: 1 }}>
                    {item.percentUsed}% used
                  </Text>
                </View>
              </View>

              <View style={{ backgroundColor: soft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}>
                <Text style={{ color, fontWeight: "700", fontSize: 11.5 }}>{LABEL[item.status]}</Text>
              </View>
            </View>

            <ProgressBar pct={item.percentUsed} color={color} height={9} />

            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
              <Text style={{ color: theme.sub, fontSize: 12.5, fontWeight: "600" }}>
                {money(item.spent, user?.currency)} of {money(item.limitAmount, user?.currency)}
              </Text>
              <Text style={{ color, fontWeight: "700", fontSize: 12.5 }}>
                {item.remaining >= 0
                  ? `${money(item.remaining, user?.currency)} left`
                  : `${money(-item.remaining, user?.currency)} over`}
              </Text>
            </View>
          </Card>
        </PressableScale>
      </FadeInView>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <MonthSwitcher period={period} onChange={setPeriod} />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <SkeletonList count={4} />
      ) : (
        <FlatList
          data={budgets}
          keyExtractor={(b) => b._id}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 104, paddingTop: 4 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon="wallet-outline"
              title="No budgets for this month"
              subtitle="Set spending limits by category. Tap a budget anytime to adjust or long-press to remove."
              actionLabel="Create budget"
              onAction={openAdd}
            />
          }
        />
      )}

      <FloatingFAB onPress={openAdd} />

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "flex-end", backgroundColor: theme.overlay }}
        >
          <View
            style={{
              backgroundColor: theme.card,
              padding: 22,
              paddingBottom: 30,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderTopWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View
              style={{
                width: 42,
                height: 4,
                borderRadius: 2,
                backgroundColor: theme.border,
                alignSelf: "center",
                marginBottom: 16,
              }}
            />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 19, fontWeight: "800", color: theme.text }}>
                {editing ? `Edit ${editing.category.name}` : "New monthly budget"}
              </Text>
              <PressableScale onPress={() => setModalVisible(false)} scaleTo={0.9}>
                <Ionicons name="close-circle" size={26} color={theme.muted} />
              </PressableScale>
            </View>

            {!editing && (
              <>
                <Text style={{ marginTop: 18, marginBottom: 8, fontWeight: "700", color: theme.sub, fontSize: 12 }}>
                  CATEGORY
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {categories.map((c) => (
                    <Chip
                      key={c._id}
                      label={c.name}
                      dot={c.color}
                      color={c.color}
                      active={categoryId === c._id}
                      onPress={() => setCategoryId(c._id)}
                    />
                  ))}
                </View>
                {categories.length === 0 && (
                  <Text style={{ color: theme.sub, fontSize: 13 }}>
                    Every expense category already has a budget for this month.
                  </Text>
                )}
              </>
            )}

            <Field
              label="MONTHLY LIMIT"
              icon="cash-outline"
              placeholder="e.g. 10000"
              keyboardType="decimal-pad"
              value={limit}
              onChangeText={setLimit}
            />
            <ErrorText>{modalError}</ErrorText>

            <View style={{ flexDirection: "row", gap: 12, marginTop: 22 }}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button title="Save" loading={saving} onPress={save} style={{ flex: 1 }} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
