import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Image, Alert, ActivityIndicator, Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import client, { getErrorMessage } from "../api/client";

const METHODS = ["cash", "card", "online"];

export default function TransactionFormScreen({ route, navigation }) {
  const editing = route.params?.transaction;

  const [type, setType] = useState(editing?.type || "expense");
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [categoryId, setCategoryId] = useState(editing?.category?._id || "");
  const [date, setDate] = useState(editing ? new Date(editing.date) : new Date());
  const [note, setNote] = useState(editing?.note || "");
  const [method, setMethod] = useState(editing?.paymentMethod || "cash");
  const [receipt, setReceipt] = useState(
    editing?.receiptUrl ? { uri: editing.receiptUrl, remote: true } : null
  );
  const [categories, setCategories] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: editing ? "Edit Transaction" : "Add Transaction" });
  }, []);

  // Reload categories whenever the type changes
  useEffect(() => {
    (async () => {
      try {
        const { data } = await client.get("/categories", { params: { type } });
        setCategories(data.categories);
        if (!data.categories.some((c) => c._id === categoryId)) setCategoryId("");
      } catch (err) {
        setServerError(getErrorMessage(err));
      }
    })();
  }, [type]);

  const pickFrom = async (source) => {
    let result;
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert("Permission needed", "Allow camera access to take a photo.");
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6 });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
    }
    if (!result.canceled) setReceipt({ uri: result.assets[0].uri, mimeType: result.assets[0].mimeType });
  };

  const chooseReceipt = () =>
    Alert.alert("Add receipt", "Choose a source", [
      { text: "Camera", onPress: () => pickFrom("camera") },
      { text: "Gallery", onPress: () => pickFrom("gallery") },
      { text: "Cancel", style: "cancel" },
    ]);

  const validate = () => {
    const e = {};
    const n = Number(amount);
    if (!amount || isNaN(n) || n <= 0) e.amount = "Enter an amount greater than 0";
    if (!categoryId) e.category = "Select a category";
    if (note.length > 200) e.note = "Note must be 200 characters or less";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    setServerError("");
    try {
      const fd = new FormData();
      fd.append("amount", amount);
      fd.append("type", type);
      fd.append("category", categoryId);
      fd.append("date", date.toISOString());
      fd.append("note", note);
      fd.append("paymentMethod", method);
      if (receipt && !receipt.remote) {
        const ext = receipt.uri.split(".").pop().toLowerCase();
        fd.append("receipt", {
          uri: receipt.uri,
          name: `receipt.${ext}`,
          type: receipt.mimeType || (ext === "png" ? "image/png" : "image/jpeg"),
        });
      }
      const config = { headers: { "Content-Type": "multipart/form-data" } };
      if (editing) await client.put(`/transactions/${editing._id}`, fd, config);
      else await client.post("/transactions", fd, config);
      navigation.goBack();
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = () =>
    Alert.alert("Delete transaction", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try {
            await client.delete(`/transactions/${editing._id}`);
            navigation.goBack();
          } catch (err) {
            setServerError(getErrorMessage(err));
          }
        },
      },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Type toggle */}
      <View style={styles.toggleRow}>
        {["expense", "income"].map((t) => (
          <TouchableOpacity key={t} style={[styles.toggle, type === t && styles.toggleActive]}
            onPress={() => setType(t)}>
            <Text style={[styles.toggleText, type === t && styles.toggleTextActive]}>
              {t === "expense" ? "Expense" : "Income"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Amount</Text>
      <TextInput style={styles.input} placeholder="0.00" keyboardType="decimal-pad"
        value={amount} onChangeText={setAmount} />
      {errors.amount && <Text style={styles.error}>{errors.amount}</Text>}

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
      {categories.length === 0 && <Text style={styles.hint}>No categories yet. Add some in the Categories tab.</Text>}
      {errors.category && <Text style={styles.error}>{errors.category}</Text>}

      <Text style={styles.label}>Date</Text>
      <TouchableOpacity style={styles.input} onPress={() => setShowPicker(true)}>
        <Text>{date.toLocaleDateString()}</Text>
      </TouchableOpacity>
      {showPicker && (
        <DateTimePicker value={date} mode="date" maximumDate={new Date()}
          onChange={(_, selected) => {
            setShowPicker(Platform.OS === "ios");
            if (selected) setDate(selected);
          }} />
      )}

      <Text style={styles.label}>Payment method</Text>
      <View style={styles.wrap}>
        {METHODS.map((m) => (
          <TouchableOpacity key={m} style={[styles.pill, method === m && styles.pillActive]}
            onPress={() => setMethod(m)}>
            <Text style={[styles.pillText, method === m && { color: "#fff" }]}>{m}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput style={[styles.input, { height: 70 }]} multiline value={note}
        onChangeText={setNote} placeholder="e.g. Lunch with friends" />
      {errors.note && <Text style={styles.error}>{errors.note}</Text>}

      <Text style={styles.label}>Receipt (optional)</Text>
      {receipt ? (
        <View>
          <Image source={{ uri: receipt.uri }} style={styles.preview} />
          <View style={styles.row}>
            <TouchableOpacity onPress={chooseReceipt}><Text style={styles.link}>Change</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setReceipt(null)}><Text style={[styles.link, { color: "#dc2626" }]}>Remove</Text></TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.upload} onPress={chooseReceipt}>
          <Text style={styles.link}>📷 Add receipt photo</Text>
        </TouchableOpacity>
      )}

      {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

      <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={submitting}>
        {submitting ? <ActivityIndicator color="#fff" /> :
          <Text style={styles.buttonText}>{editing ? "Save changes" : "Add transaction"}</Text>}
      </TouchableOpacity>

      {editing && (
        <TouchableOpacity onPress={handleDelete}>
          <Text style={[styles.link, { color: "#dc2626", textAlign: "center", marginTop: 16 }]}>Delete transaction</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: "#fff", flexGrow: 1 },
  toggleRow: { flexDirection: "row", backgroundColor: "#e5e7eb", borderRadius: 10, padding: 4 },
  toggle: { flex: 1, padding: 10, alignItems: "center", borderRadius: 8 },
  toggleActive: { backgroundColor: "#4f46e5" },
  toggleText: { color: "#374151", fontWeight: "600" },
  toggleTextActive: { color: "#fff" },
  label: { marginTop: 16, marginBottom: 6, fontWeight: "600", color: "#374151" },
  input: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, padding: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: "#e5e7eb" },
  pillActive: { backgroundColor: "#4f46e5" },
  pillText: { color: "#374151", textTransform: "capitalize" },
  hint: { color: "#6b7280", fontSize: 13 },
  preview: { width: "100%", height: 200, borderRadius: 8, backgroundColor: "#f3f4f6" },
  row: { flexDirection: "row", justifyContent: "space-around", marginTop: 8 },
  upload: { borderWidth: 1, borderColor: "#d1d5db", borderStyle: "dashed", borderRadius: 8,
    padding: 20, alignItems: "center" },
  link: { color: "#4f46e5", fontWeight: "600" },
  error: { color: "#dc2626", marginTop: 4, fontSize: 13 },
  button: { backgroundColor: "#4f46e5", padding: 14, borderRadius: 8, marginTop: 24, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
});