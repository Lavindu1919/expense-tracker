import React, { useCallback, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useTheme } from "../context/ThemeContext";
import { Card, Chip, Avatar, ErrorText } from "../components/ui";

const FILTERS = [
  { label: "All", value: "" },
  { label: "Income", value: "income" },
  { label: "Expense", value: "expense" },
];

export default function TransactionsScreen({ navigation }) {
  const { theme } = useTheme();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async (p = 1, type = filter) => {
    try {
      setError("");
      const { data } = await client.get("/transactions", { params: { page: p, limit: 15, ...(type ? { type } : {}) } });
      setItems((prev) => (p === 1 ? data.transactions : [...prev, ...data.transactions]));
      setPage(data.page);
      setPages(data.pages);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { load(1, filter); }, [filter]));

  const renderItem = ({ item }) => {
    const income = item.type === "income";
    return (
      <TouchableOpacity activeOpacity={0.8} onPress={() => navigation.navigate("TransactionForm", { transaction: item })}>
        <Card style={{ flexDirection: "row", alignItems: "center", marginBottom: 10, padding: 12 }}>
          <Avatar name={item.category?.name} color={item.category?.color} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "700", color: theme.text, fontSize: 15 }}>{item.category?.name || "Uncategorized"}</Text>
            <Text style={{ color: theme.sub, fontSize: 12, marginTop: 2 }}>
              {new Date(item.date).toLocaleDateString()}{item.note ? ` · ${item.note}` : ""}
            </Text>
          </View>
          {item.receiptUrl ? <Ionicons name="attach" size={16} color={theme.sub} style={{ marginRight: 8 }} /> : null}
          <Text style={{ fontWeight: "800", color: income ? theme.income : theme.expense }}>
            {income ? "+" : "-"}{item.amount.toLocaleString()}
          </Text>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ flexDirection: "row", gap: 8, padding: 14 }}>
        {FILTERS.map((f) => (
          <Chip key={f.label} label={f.label} active={filter === f.value}
            onPress={() => { setLoading(true); setFilter(f.value); }} />
        ))}
      </View>
      <ErrorText>{error}</ErrorText>

      {loading ? <ActivityIndicator style={{ marginTop: 40 }} size="large" color={theme.primary} /> : (
        <FlatList data={items} keyExtractor={(i) => i._id} renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} tintColor={theme.primary}
            onRefresh={() => { setRefreshing(true); load(1); }} />}
          onEndReached={() => { if (page < pages) load(page + 1); }} onEndReachedThreshold={0.4}
          ListEmptyComponent={<Text style={{ textAlign: "center", color: theme.sub, marginTop: 50 }}>No transactions yet. Tap + to add one.</Text>} />
      )}

      <TouchableOpacity onPress={() => navigation.navigate("TransactionForm")} activeOpacity={0.85}
        style={{ position: "absolute", right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30,
          backgroundColor: theme.primary, alignItems: "center", justifyContent: "center", elevation: 6 }}>
        <Ionicons name="add" size={32} color={theme.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}