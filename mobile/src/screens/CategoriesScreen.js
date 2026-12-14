import React, { useCallback, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Card, Chip, Field, Button, Avatar, ErrorText } from "../components/ui";

export default function CategoriesScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await client.get("/categories");
      setCategories(data.categories);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  const add = async () => {
    if (name.trim().length < 2) return setError("Name must be at least 2 characters");
    try {
      setError("");
      await client.post("/categories", { name: name.trim(), type });
      setName("");
      load();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  const remove = (cat) =>
    Alert.alert("Delete category", `Delete "${cat.name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
          try { await client.delete(`/categories/${cat._id}`); load(); }
          catch (err) { Alert.alert("Cannot delete", getErrorMessage(err)); }
      } },
    ]);

  const canDelete = (c) => (c.isDefault ? user?.role === "admin" : true);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Card style={{ margin: 12 }}>
        <Field placeholder="New category name" value={name} onChangeText={setName} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
          {["expense", "income"].map((t) => <Chip key={t} label={t} active={type === t} onPress={() => setType(t)} />)}
          <Button title="Add" icon="add" onPress={add} style={{ marginLeft: "auto", paddingVertical: 10, paddingHorizontal: 18 }} />
        </View>
        <ErrorText>{error}</ErrorText>
      </Card>

      {loading ? <ActivityIndicator style={{ marginTop: 30 }} color={theme.primary} /> : (
        <FlatList data={categories} keyExtractor={(c) => c._id} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 30 }}
          renderItem={({ item }) => (
            <Card style={{ flexDirection: "row", alignItems: "center", marginBottom: 10, padding: 12 }}>
              <Avatar name={item.name} color={item.color} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", color: theme.text, fontSize: 15 }}>{item.name}</Text>
                <Text style={{ color: theme.sub, fontSize: 12, textTransform: "capitalize" }}>
                  {item.type}{item.isDefault ? " · default" : ""}
                </Text>
              </View>
              {canDelete(item) && (
                <TouchableOpacity onPress={() => remove(item)} hitSlop={10}>
                  <Ionicons name="trash-outline" size={20} color={theme.expense} />
                </TouchableOpacity>
              )}
            </Card>
          )}
          ListEmptyComponent={<Text style={{ textAlign: "center", color: theme.sub, marginTop: 40 }}>No categories yet.</Text>} />
      )}
    </View>
  );
}