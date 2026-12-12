import React, { useCallback, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";

const FILTERS = [
  { label: "All", value: "" },
  { label: "Income", value: "income" },
  { label: "Expense", value: "expense" },
];

export default function TransactionsScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async (pageToLoad = 1, type = filter) => {
    try {
      setError("");
      const { data } = await client.get("/transactions", {
        params: { page: pageToLoad, limit: 15, ...(type ? { type } : {}) },
      });
      setItems((prev) => (pageToLoad === 1 ? data.transactions : [...prev, ...data.transactions]));
      setPage(data.page);
      setPages(data.pages);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Reload whenever this screen comes into focus (e.g. after adding one)
  useFocusEffect(
    useCallback(() => {
      load(1, filter);
    }, [filter])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load(1);
  };

  const loadMore = () => {
    if (page < pages) load(page + 1);
  };

  const renderItem = ({ item }) => {
    const isIncome = item.type === "income";
    return (
      <TouchableOpacity
        style={styles.row}
        onPress={() => navigation.navigate("TransactionForm", { transaction: item })}
      >
        <View style={[styles.dot, { backgroundColor: item.category?.color || "#9ca3af" }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.category}>{item.category?.name || "Uncategorized"}</Text>
          <Text style={styles.meta}>
            {new Date(item.date).toLocaleDateString()}
            {item.note ? ` · ${item.note}` : ""}
            {item.receiptUrl ? " · 📎" : ""}
          </Text>
        </View>
        <Text style={[styles.amount, { color: isIncome ? "#16a34a" : "#dc2626" }]}>
          {isIncome ? "+" : "-"}{item.amount.toLocaleString()}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.label}
            style={[styles.chip, filter === f.value && styles.chipActive]}
            onPress={() => { setLoading(true); setFilter(f.value); }}
          >
            <Text style={[styles.chipText, filter === f.value && styles.chipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i._id}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Text style={styles.empty}>No transactions yet. Tap + to add one.</Text>}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate("TransactionForm")}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  filters: { flexDirection: "row", padding: 12, gap: 8 },
  chip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: "#e5e7eb" },
  chipActive: { backgroundColor: "#4f46e5" },
  chipText: { color: "#374151" },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", padding: 14, backgroundColor: "#fff",
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#e5e7eb" },
  dot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  category: { fontSize: 16, fontWeight: "600" },
  meta: { color: "#6b7280", fontSize: 12, marginTop: 2 },
  amount: { fontSize: 16, fontWeight: "700" },
  empty: { textAlign: "center", color: "#6b7280", marginTop: 40 },
  error: { color: "#dc2626", textAlign: "center", margin: 8 },
  fab: { position: "absolute", right: 20, bottom: 24, width: 56, height: 56, borderRadius: 28,
    backgroundColor: "#4f46e5", alignItems: "center", justifyContent: "center", elevation: 4 },
  fabText: { color: "#fff", fontSize: 30, marginTop: -2 },
});