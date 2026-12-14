import React, { useCallback, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Modal,
  TextInput, Alert, ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import MonthSwitcher from "../components/MonthSwitcher";
import { money } from "../utils/format";

const STATUS_COLOR = { ok: "#16a34a", warning: "#f59e0b", exceeded: "#dc2626" };

export default function BudgetsScreen() {
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modal state: editing is a budget object, null when adding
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
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { setLoading(true); load(period); }, [period]));

  const openAdd = async () => {
    setEditing(null);
    setLimit("");
    setCategoryId("");
    setModalError("");
    try {
      const { data } = await client.get("/categories", { params: { type: "expense" } });
      const used = budgets.map((b) => b.category._id);
      setCategories(data.categories.filter((c) => !used.includes(c._id))); // hide already-budgeted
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

    try {
      if (editing) {
        await client.put(`/budgets/${editing._id}`, { limitAmount: n });
      } else {
        await client.post("/budgets", { category: categoryId, limitAmount: n, ...period });
      }
      setModalVisible(false);
      load();
    } catch (err) {
      setModalError(getErrorMessage(err));
    }
  };

  const remove = (b) =>
    Alert.alert("Delete budget", `Delete the ${b.category.name} budget?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try { await client.delete(`/budgets/${b._id}`); load(); }
          catch (err) { Alert.alert("Error", getErrorMessage(err)); }
        },
      },
    ]);

  const renderItem = ({ item }) => {
    const color = STATUS_COLOR[item.status];
    return (
      <TouchableOpacity style={styles.card} onPress={() => openEdit(item)} onLongPress={() => remove(item)}>
        <View style={styles.cardTop}>
          <Text style={styles.name}>{item.category.name}</Text>
          <Text style={[styles.status, { color }]}>
            {item.status === "exceeded" ? "Over budget" : item.status === "warning" ? "Almost there" : "On track"}
          </Text>
        </View>
        <View style={styles.barBg}>
          <View style={[styles.barFill, { width: `${Math.min(item.percentUsed, 100)}%`, backgroundColor: color }]} />
        </View>
        <View style={styles.cardTop}>
          <Text style={styles.meta}>{money(item.spent)} of {money(item.limitAmount)}</Text>
          <Text style={[styles.meta, { color }]}>
            {item.remaining >= 0 ? `${money(item.remaining)} left` : `${money(-item.remaining)} over`}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <MonthSwitcher period={period} onChange={setPeriod} />
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? <ActivityIndicator style={{ marginTop: 40 }} size="large" /> : (
        <FlatList
          data={budgets}
          keyExtractor={(b) => b._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12 }}
          ListEmptyComponent={<Text style={styles.empty}>No budgets for this month. Tap + to add one.{"\n"}Tap a budget to edit it, long-press to delete.</Text>}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={openAdd}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{editing ? `Edit ${editing.category.name} budget` : "New budget"}</Text>

            {!editing && (
              <>
                <Text style={styles.label}>Category</Text>
                <View style={styles.wrap}>
                  {categories.map((c) => (
                    <TouchableOpacity key={c._id}
                      style={[styles.pill, categoryId === c._id && { backgroundColor: c.color || "#4f46e5" }]}
                      onPress={() => setCategoryId(c._id)}>
                      <Text style={[styles.pillText, categoryId === c._id && { color: "#fff" }]}>{c.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {categories.length === 0 && <Text style={styles.meta}>Every expense category already has a budget.</Text>}
              </>
            )}

            <Text style={styles.label}>Monthly limit</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" value={limit}
              onChangeText={setLimit} placeholder="e.g. 10000" />
            {modalError ? <Text style={styles.error}>{modalError}</Text> : null}

            <View style={styles.actions}>
              <TouchableOpacity onPress={() => setModalVisible(false)}><Text style={styles.cancel}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={save}><Text style={styles.saveText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 14, marginBottom: 12, elevation: 1 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 16, fontWeight: "700" },
  status: { fontSize: 13, fontWeight: "600" },
  barBg: { height: 10, backgroundColor: "#e5e7eb", borderRadius: 5, marginVertical: 10, overflow: "hidden" },
  barFill: { height: 10, borderRadius: 5 },
  meta: { color: "#6b7280", fontSize: 13 },
  empty: { textAlign: "center", color: "#6b7280", marginTop: 40, lineHeight: 22 },
  error: { color: "#dc2626", textAlign: "center", margin: 8 },
  fab: { position: "absolute", right: 20, bottom: 24, width: 56, height: 56, borderRadius: 28,
    backgroundColor: "#4f46e5", alignItems: "center", justifyContent: "center", elevation: 4 },
  fabText: { color: "#fff", fontSize: 30, marginTop: -2 },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { backgroundColor: "#fff", padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  sheetTitle: { fontSize: 18, fontWeight: "700" },
  label: { marginTop: 16, marginBottom: 6, fontWeight: "600", color: "#374151" },
  input: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, padding: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: "#e5e7eb" },
  pillText: { color: "#374151" },
  actions: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: 20, gap: 20 },
  cancel: { color: "#6b7280", fontWeight: "600" },
  saveBtn: { backgroundColor: "#4f46e5", paddingVertical: 10, paddingHorizontal: 24, borderRadius: 8 },
  saveText: { color: "#fff", fontWeight: "600" },
});