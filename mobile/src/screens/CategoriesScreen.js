import React, { useCallback, useState } from "react";
import { View, Text, FlatList, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Card, Field, Button, Avatar, ErrorText, EmptyState } from "../components/ui";
import {
  FadeInView,
  PressableScale,
  SegmentedControl,
  SkeletonList,
  haptic,
} from "../components/animated";

const SWATCHES = [
  "#5B52F0",
  "#10B981",
  "#EF4444",
  "#F59E0B",
  "#EC4899",
  "#06B6D4",
  "#8B5CF6",
  "#F97316",
];

export default function CategoriesScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [color, setColor] = useState(SWATCHES[0]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const load = async () => {
    try {
      const { data } = await client.get("/categories");
      setCategories(data.categories);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const add = async () => {
    if (name.trim().length < 2) return setError("Name must be at least 2 characters");
    setAdding(true);
    try {
      setError("");
      await client.post("/categories", { name: name.trim(), type, color });
      haptic("success");
      setName("");
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const remove = (cat) =>
    Alert.alert("Delete category", `Delete "${cat.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await client.delete(`/categories/${cat._id}`);
            haptic("medium");
            load();
          } catch (err) {
            Alert.alert("Cannot delete", getErrorMessage(err));
          }
        },
      },
    ]);

  const canDelete = (c) => (c.isDefault ? user?.role === "admin" : true);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <FadeInView delay={20}>
        <Card style={{ margin: 14, padding: 16 }}>
          <Field
            placeholder="New category name (e.g. Coffee)"
            icon="pricetag-outline"
            value={name}
            onChangeText={setName}
            containerStyle={{ marginTop: 0 }}
          />

          <SegmentedControl
            value={type}
            onChange={setType}
            style={{ marginTop: 12 }}
            options={[
              { label: "Expense", value: "expense", icon: "arrow-down-circle-outline", color: theme.expense },
              { label: "Income", value: "income", icon: "arrow-up-circle-outline", color: theme.income },
            ]}
          />

          {/* Color Swatches */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", flex: 1 }}>
              {SWATCHES.map((sw) => {
                const selected = color === sw;
                return (
                  <PressableScale
                    key={sw}
                    scaleTo={0.85}
                    hapticType="selection"
                    onPress={() => setColor(sw)}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      backgroundColor: sw,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: selected ? 2.5 : 0,
                      borderColor: theme.text,
                    }}
                  >
                    {selected ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
                  </PressableScale>
                );
              })}
            </View>

            <Button
              title="Add"
              icon="add"
              loading={adding}
              onPress={add}
              style={{ marginLeft: 10 }}
            />
          </View>

          <ErrorText>{error}</ErrorText>
        </Card>
      </FadeInView>

      {loading ? (
        <SkeletonList count={5} />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(c) => c._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 32 }}
          renderItem={({ item, index }) => {
            const isIncome = item.type === "income";
            return (
              <FadeInView delay={Math.min(index, 12) * 35}>
                <Card
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 10,
                    padding: 13,
                    borderRadius: 18,
                  }}
                >
                  <Avatar name={item.name} color={item.color} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "700", color: theme.text, fontSize: 15 }}>
                      {item.name}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <View
                        style={{
                          backgroundColor: isIncome ? theme.incomeSoft : theme.expenseSoft,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: 7,
                        }}
                      >
                        <Text
                          style={{
                            color: isIncome ? theme.income : theme.expense,
                            fontSize: 11,
                            fontWeight: "700",
                            textTransform: "capitalize",
                          }}
                        >
                          {item.type}
                        </Text>
                      </View>
                      {item.isDefault ? (
                        <View
                          style={{
                            backgroundColor: theme.input,
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                            borderRadius: 7,
                          }}
                        >
                          <Text style={{ color: theme.sub, fontSize: 11, fontWeight: "600" }}>
                            Default
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  {canDelete(item) && (
                    <PressableScale
                      onPress={() => remove(item)}
                      scaleTo={0.85}
                      hitSlop={10}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 12,
                        backgroundColor: theme.expenseSoft,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color={theme.expense} />
                    </PressableScale>
                  )}
                </Card>
              </FadeInView>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="pricetags-outline"
              title="No categories yet"
              subtitle="Add custom categories above to organize your income and expenses."
            />
          }
        />
      )}
    </View>
  );
}
