import React, { useCallback, useState } from "react";
import { View, Text, FlatList, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { money } from "../utils/format";
import { Card, Avatar, ErrorText, EmptyState } from "../components/ui";
import {
  FadeInView,
  PressableScale,
  SegmentedControl,
  FloatingFAB,
  SkeletonList,
} from "../components/animated";

const FILTERS = [
  { label: "All", value: "", icon: "layers-outline" },
  { label: "Income", value: "income", icon: "arrow-up-circle-outline" },
  { label: "Expense", value: "expense", icon: "arrow-down-circle-outline" },
];

export default function TransactionsScreen({ navigation }) {
  const { user } = useAuth();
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
      const { data } = await client.get("/transactions", {
        params: { page: p, limit: 15, ...(type ? { type } : {}) },
      });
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

  useFocusEffect(
    useCallback(() => {
      load(1, filter);
    }, [filter])
  );

  const renderItem = ({ item, index }) => {
    const income = item.type === "income";
    return (
      <FadeInView delay={Math.min(index, 10) * 40} duration={300}>
        <PressableScale
          scaleTo={0.975}
          onPress={() => navigation.navigate("TransactionForm", { transaction: item })}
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
            <Avatar name={item.category?.name} color={item.category?.color} size={44} />
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text numberOfLines={1} style={{ fontWeight: "700", color: theme.text, fontSize: 15 }}>
                {item.category?.name || "Uncategorized"}
              </Text>
              <Text numberOfLines={1} style={{ color: theme.sub, fontSize: 12, marginTop: 3 }}>
                {new Date(item.date).toLocaleDateString()}
                {item.note ? ` · ${item.note}` : ""}
              </Text>
            </View>

            {item.receiptUrl ? (
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  backgroundColor: theme.input,
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 8,
                }}
              >
                <Ionicons name="attach" size={15} color={theme.sub} />
              </View>
            ) : null}

            <View style={{ alignItems: "flex-end" }}>
              <Text
                style={{
                  fontWeight: "800",
                  fontSize: 15,
                  color: income ? theme.income : theme.expense,
                }}
              >
                {income ? "+" : "-"}
                {money(item.amount, user?.currency)}
              </Text>
              {item.paymentMethod ? (
                <View
                  style={{
                    marginTop: 3,
                    backgroundColor: theme.input,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 6,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      color: theme.sub,
                      fontWeight: "600",
                      textTransform: "capitalize",
                    }}
                  >
                    {item.paymentMethod}
                  </Text>
                </View>
              ) : null}
            </View>
          </Card>
        </PressableScale>
      </FadeInView>
    );
  };

  const activeFilterColor =
    filter === "income" ? theme.income : filter === "expense" ? theme.expense : theme.primary;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10 }}>
        <SegmentedControl
          options={FILTERS}
          value={filter}
          activeColor={activeFilterColor}
          onChange={(val) => {
            setLoading(true);
            setFilter(val);
          }}
        />
      </View>

      <ErrorText>{error}</ErrorText>

      {loading ? (
        <SkeletonList count={6} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i._id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 104, paddingTop: 2 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={theme.primary}
              onRefresh={() => {
                setRefreshing(true);
                load(1);
              }}
            />
          }
          onEndReached={() => {
            if (page < pages) load(page + 1);
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              icon="swap-horizontal-outline"
              title="No transactions found"
              subtitle="Tap the + button below to record your income or expenses."
              actionLabel="Add transaction"
              onAction={() => navigation.navigate("TransactionForm")}
            />
          }
        />
      )}

      <FloatingFAB
        onPress={() =>
          navigation.navigate("TransactionForm", {
            ...(filter ? { initialType: filter } : {}),
          })
        }
      />
    </View>
  );
}
