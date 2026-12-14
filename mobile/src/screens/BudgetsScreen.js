import React, { useCallback, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Modal, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useTheme } from "../context/ThemeContext";
import MonthSwitcher from "../components/MonthSwitcher";
import { money } from "../utils/format";
import { Card, Chip, Field, Button, ProgressBar, ErrorText } from "../components/ui";

export default function BudgetsScreen() {
  const { theme } = useTheme();
  const STATUS = { ok: theme.income, warning: theme.warn, exceeded: theme.expense };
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

  const load = async (p = period) => {
    try {
      setError("");
      const { data } = await client.get("/budgets", { params: p });
      setBudgets(data.budgets);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  useFocusEffect(useCallback(() => { setLoading(true); load(period); }, [period]));

  const openAdd = async () => {
    setEditing(null); setLimit(""); setCategoryId(""); setModalError("");
    try {
      const { data } = await client.get("/categories", { params: { type: "expense" } });
      const used = budgets.map((b) => b.category._id);
      setCategories(data.categories.filter((c) => !used.includes(c._id)));
    } catch (err) { setModalError(getErrorMessage(err)); }
    setModalVisible(true);
  };

  const openEdit = (b) => { setEditing(b); setLimit(String(b.limitAmount)); setModalError(""); setModalVisible(true); };

  const save = async () => {
    const n = Number(limit);
    if (!limit || isNaN(n) || n < 1) return setModalError("Enter a limit of at least 1");
    if (!editing && !categoryId) return setModalError("Select a category");
    try {
      if (editing) await client.put(`/budgets/${editing._id}`, { limitAmount: n });
      else await client.post("/budgets", { category: categoryId, limitAmount: n, ...period });
      setModalVisible(false);
      load();
    } catch (err) { setModalError(getErrorMessage(err)); }
  };

  const remove = (b) =>
    Alert.alert("Delete budget", `Delete the ${b.category.name} budget?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
          try { await client.delete(`/budgets/${b._id}`); load(); }
          catch (err) { Alert.alert("Error", getErrorMessage(err)); }
      } },
    ]);

  const renderItem = ({ item }) => {
    const color = STATUS[item.status];
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={() => openEdit(item)} onLongPress={() => remove(item)}>
        <Card style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: theme.text }}>{item.category.name}</Text>
            <View style={{ backgroundColor: color + "26", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
              <Text style={{ color, fontWeight: "700", fontSize: 12 }}>{LABEL[item.status]}</Text>
            </View>
          </View>
          <ProgressBar pct={item.percentUsed} color={color} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
            <Text style={{ color: theme.sub, fontSize: 13 }}>{money(item.spent)} of {money(item.limitAmount)}</Text>
            <Text style={{ color, fontWeight: "700", fontSize: 13 }}>
              {item.remaining >= 0 ? `${money(item.remaining)} left` : `${money(-item.remaining)} over`}
            </Text>
          </View>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <MonthSwitcher period={period} onChange={setPeriod} />
      <ErrorText>{error}</ErrorText>
      {loading ? <ActivityIndicator style={{ marginTop: 40 }} size="large" color={theme.primary} /> : (
        <FlatList data={budgets} keyExtractor={(b) => b._id} renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 100 }}
          ListEmptyComponent={<Text style={{ textAlign: "center", color: theme.sub, marginTop: 40, lineHeight: 22 }}>
            No budgets for this month. Tap + to add one.{"\n"}Tap a budget to edit, long-press to delete.</Text>} />
      )}

      <TouchableOpacity onPress={openAdd} activeOpacity={0.85} style={{ position: "absolute", right: 20, bottom: 24,
        width: 60, height: 60, borderRadius: 30, backgroundColor: theme.primary, alignItems: "center", justifyContent: "center", elevation: 6 }}>
        <Ionicons name="add" size={32} color={theme.onPrimary} />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: theme.overlay }}>
          <View style={{ backgroundColor: theme.card, padding: 22, borderTopLeftRadius: 26, borderTopRightRadius: 26 }}>
            <Text style={{ fontSize: 19, fontWeight: "800", color: theme.text }}>
              {editing ? `Edit ${editing.category.name} budget` : "New budget"}
            </Text>
            {!editing && (
              <>
                <Text style={{ marginTop: 16, marginBottom: 8, fontWeight: "700", color: theme.sub, fontSize: 13 }}>CATEGORY</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {categories.map((c) => (
                    <Chip key={c._id} label={c.name} color={c.color} active={categoryId === c._id} onPress={() => setCategoryId(c._id)} />
                  ))}
                </View>
                {categories.length === 0 && <Text style={{ color: theme.sub }}>Every expense category already has a budget.</Text>}
              </>
            )}
            <Field label="MONTHLY LIMIT" placeholder="e.g. 10000" keyboardType="decimal-pad" value={limit} onChangeText={setLimit} />
            <ErrorText>{modalError}</ErrorText>
            <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
              <Button title="Cancel" variant="ghost" onPress={() => setModalVisible(false)} style={{ flex: 1 }} />
              <Button title="Save" onPress={save} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}