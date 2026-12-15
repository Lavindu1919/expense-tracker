import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import client, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { currencySymbol } from "../utils/format";
import { Button, Card, Chip, ErrorText } from "../components/ui";
import { FadeInView, PressableScale, SegmentedControl, haptic } from "../components/animated";

const METHODS = [
  { key: "cash", label: "Cash", icon: "cash-outline" },
  { key: "card", label: "Card", icon: "card-outline" },
  { key: "online", label: "Online", icon: "globe-outline" },
];

export default function TransactionFormScreen({ route, navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const editing = route.params?.transaction;
  const initialType = editing?.type || route.params?.initialType || "expense";

  const [type, setType] = useState(initialType);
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
      haptic("success");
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
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await client.delete(`/transactions/${editing._id}`);
            haptic("medium");
            navigation.goBack();
          } catch (err) {
            setServerError(getErrorMessage(err));
          }
        },
      },
    ]);

  const typeColor = type === "income" ? theme.income : theme.expense;

  const sectionLabel = (text) => (
    <Text
      style={{
        marginTop: 18,
        marginBottom: 8,
        fontWeight: "700",
        color: theme.sub,
        fontSize: 12,
        letterSpacing: 0.5,
      }}
    >
      {text}
    </Text>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 42 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Type Segmented Toggle */}
        <FadeInView delay={20}>
          <SegmentedControl
            value={type}
            onChange={setType}
            options={[
              { label: "Expense", value: "expense", icon: "arrow-down-circle-outline", color: theme.expense },
              { label: "Income", value: "income", icon: "arrow-up-circle-outline", color: theme.income },
            ]}
          />
        </FadeInView>

        {/* Hero Amount Card */}
        <FadeInView delay={70}>
          <Card
            style={{
              marginTop: 14,
              alignItems: "center",
              paddingVertical: 20,
              borderColor: errors.amount ? theme.expense : typeColor + "40",
            }}
          >
            <Text style={{ color: theme.sub, fontSize: 12, fontWeight: "700", letterSpacing: 0.6 }}>
              AMOUNT
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
              <Text style={{ fontSize: 22, fontWeight: "800", color: typeColor, marginRight: 6 }}>
                {currencySymbol(user?.currency)}
              </Text>
              <TextInput
                placeholder="0"
                placeholderTextColor={theme.muted}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
                style={{
                  fontSize: 36,
                  fontWeight: "800",
                  color: theme.text,
                  minWidth: 90,
                  textAlign: "center",
                  paddingVertical: 4,
                }}
              />
            </View>
            {errors.amount ? (
              <Text style={{ color: theme.expense, fontSize: 12.5, marginTop: 6, fontWeight: "600" }}>
                {errors.amount}
              </Text>
            ) : null}
          </Card>
        </FadeInView>

        {/* Categories */}
        <FadeInView delay={120}>
          {sectionLabel("CATEGORY")}
          <Card style={{ padding: 14 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {categories.map((c) => (
                <Chip
                  key={c._id}
                  label={c.name}
                  dot={c.color || theme.primary}
                  color={c.color || theme.primary}
                  active={categoryId === c._id}
                  onPress={() => setCategoryId(c._id)}
                />
              ))}
            </View>
            {categories.length === 0 && (
              <Text style={{ color: theme.sub, fontSize: 13 }}>
                No categories yet. Add some in the Tags tab.
              </Text>
            )}
            {errors.category ? (
              <Text style={{ color: theme.expense, fontSize: 12.5, marginTop: 8, fontWeight: "600" }}>
                {errors.category}
              </Text>
            ) : null}
          </Card>
        </FadeInView>

        {/* Date & Payment Method */}
        <FadeInView delay={160}>
          {sectionLabel("DATE")}
          <PressableScale onPress={() => setShowPicker(true)} scaleTo={0.98}>
            <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    backgroundColor: theme.primarySoft,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="calendar-outline" size={18} color={theme.primary} />
                </View>
                <Text style={{ color: theme.text, fontWeight: "700", fontSize: 15 }}>
                  {date.toLocaleDateString(undefined, {
                    weekday: "short",
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.sub} />
            </Card>
          </PressableScale>

          {showPicker && (
            <DateTimePicker
              value={date}
              mode="date"
              maximumDate={new Date()}
              onChange={(_, selected) => {
                setShowPicker(Platform.OS === "ios");
                if (selected) setDate(selected);
              }}
            />
          )}

          {sectionLabel("PAYMENT METHOD")}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {METHODS.map((m) => {
              const active = method === m.key;
              return (
                <PressableScale
                  key={m.key}
                  style={{ flex: 1 }}
                  scaleTo={0.95}
                  hapticType="selection"
                  onPress={() => setMethod(m.key)}
                >
                  <View
                    style={{
                      backgroundColor: active ? theme.primary : theme.card,
                      borderWidth: 1,
                      borderColor: active ? theme.primary : theme.border,
                      borderRadius: 15,
                      paddingVertical: 12,
                      alignItems: "center",
                      justifyContent: "center",
                      flexDirection: "row",
                      gap: 6,
                    }}
                  >
                    <Ionicons
                      name={m.icon}
                      size={16}
                      color={active ? "#FFFFFF" : theme.sub}
                    />
                    <Text
                      style={{
                        color: active ? "#FFFFFF" : theme.text,
                        fontWeight: "700",
                        fontSize: 13.5,
                      }}
                    >
                      {m.label}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </FadeInView>

        {/* Note & Receipt */}
        <FadeInView delay={200}>
          {sectionLabel("NOTE (OPTIONAL)")}
          <Card style={{ padding: 12 }}>
            <TextInput
              style={{
                minHeight: 72,
                color: theme.text,
                fontSize: 15,
                textAlignVertical: "top",
              }}
              multiline
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Lunch with friends"
              placeholderTextColor={theme.muted}
            />
            {errors.note ? (
              <Text style={{ color: theme.expense, fontSize: 12, marginTop: 4 }}>{errors.note}</Text>
            ) : null}
          </Card>

          {sectionLabel("RECEIPT (OPTIONAL)")}
          {receipt ? (
            <Card style={{ padding: 12 }}>
              <Image
                source={{ uri: receipt.uri }}
                style={{
                  width: "100%",
                  height: 200,
                  borderRadius: 14,
                  backgroundColor: theme.input,
                }}
              />
              <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: 12 }}>
                <TouchableOpacity
                  onPress={chooseReceipt}
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <Ionicons name="camera-outline" size={17} color={theme.primary} />
                  <Text style={{ color: theme.primary, fontWeight: "700" }}>Change</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setReceipt(null)}
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <Ionicons name="trash-outline" size={17} color={theme.expense} />
                  <Text style={{ color: theme.expense, fontWeight: "700" }}>Remove</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ) : (
            <PressableScale onPress={chooseReceipt} scaleTo={0.98}>
              <View
                style={{
                  borderWidth: 1.5,
                  borderColor: theme.border,
                  borderStyle: "dashed",
                  backgroundColor: theme.card,
                  borderRadius: 18,
                  paddingVertical: 22,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 15,
                    backgroundColor: theme.primarySoft,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="camera-outline" size={22} color={theme.primary} />
                </View>
                <Text style={{ color: theme.primary, fontWeight: "700", fontSize: 14.5 }}>
                  Attach receipt photo
                </Text>
                <Text style={{ color: theme.muted, fontSize: 12 }}>Camera or photo library</Text>
              </View>
            </PressableScale>
          )}
        </FadeInView>

        <ErrorText>{serverError}</ErrorText>

        <FadeInView delay={240} style={{ marginTop: 24, gap: 12 }}>
          <Button
            title={editing ? "Save changes" : "Add transaction"}
            icon={editing ? "checkmark-done" : "add-circle-outline"}
            onPress={handleSubmit}
            loading={submitting}
          />
          {editing && (
            <Button
              title="Delete transaction"
              variant="danger"
              icon="trash-outline"
              onPress={handleDelete}
            />
          )}
        </FadeInView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
