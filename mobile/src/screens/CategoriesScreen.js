import React, { useCallback, useState } from "react";
import {
  View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function CategoriesScreen() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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

  useFocusEffect(useCallback(() => { load(); }, []));

  const add = async () => {
    if (name.trim().length < 2) return setError("Name must be at least 2 characters");
    try {
      setError("");
      await client.post("/categories", { name: name.trim(), type });
      setName("");
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const remove = (cat) =>
    Alert.alert("Delete category", `Delete "${cat.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try {
            await client.delete(`/categories/${cat._id}`);
            load();
          } catch (err) {
            Alert.alert("Cannot delete", getErrorMessage(err)); // e.g. category is in use
          }
        },
      },
    ]);

  const canDelete = (c) => (c.isDefault ? user?.role === "admin" : true);

  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <TextInput style={styles.input} placeholder="New category name" value={name} onChangeText={setName} />
        <View style={styles.toggleRow}>
          {["expense", "income"].map((t) => (
            <TouchableOpacity key={t} style={[styles.toggle, type === t && styles.toggleActive]} onPress={() => setType(t)}>
              <Text style={[styles.toggleText, type === t && { color: "#fff" }]}>{t}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.addBtn} onPress={add}>
            <Text style={{ color: "#fff", fontWeight: "600" }}>Add</Text>
          </TouchableOpacity>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      {loading ? <ActivityIndicator style={{ marginTop: 30 }} /> : (
        <FlatList
          data={categories}
          keyExtractor={(c) => c._id}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={[styles.dot, { backgroundColor: item.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>{item.type}{item.isDefault ? " · default" : ""}</Text>
              </View>
              {canDelete(item) && (
                <TouchableOpacity onPress={() => remove(item)}>
                  <Text style={{ color: "#dc2626" }}>Delete</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No categories yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  form: { backgroundColor: "#fff", padding: 14 },
  input: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, padding: 10 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  toggle: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: "#e5e7eb" },
  toggleActive: { backgroundColor: "#4f46e5" },
  toggleText: { color: "#374151", textTransform: "capitalize" },
  addBtn: { marginLeft: "auto", backgroundColor: "#4f46e5", paddingVertical: 8, paddingHorizontal: 20, borderRadius: 8 },
  row: { flexDirection: "row", alignItems: "center", padding: 14, backgroundColor: "#fff",
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#e5e7eb" },
  dot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  name: { fontSize: 16, fontWeight: "600" },
  meta: { color: "#6b7280", fontSize: 12, textTransform: "capitalize" },
  error: { color: "#dc2626", marginTop: 8 },
  empty: { textAlign: "center", color: "#6b7280", marginTop: 40 },
});