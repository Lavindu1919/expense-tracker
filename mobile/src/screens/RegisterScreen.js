import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getErrorMessage } from "../api/client";
import { validateName, validateEmail, validatePassword } from "../utils/validators";
import { Button, Field, ErrorText, ThemeToggle } from "../components/ui";

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const { theme } = useTheme();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const handleRegister = async () => {
    const e = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirm: form.confirm === form.password ? null : "Passwords do not match",
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setSubmitting(true);
    setServerError("");
    try {
      await register(form.name.trim(), form.email.trim().toLowerCase(), form.password);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ alignItems: "flex-end", paddingTop: 50 }}><ThemeToggle /></View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 28, fontWeight: "800", color: theme.text }}>Create account</Text>
        <Text style={{ color: theme.sub, marginTop: 4 }}>Start tracking your spending today</Text>

        <Field label="Full name" placeholder="Your name" value={form.name} onChangeText={set("name")} error={errors.name} />
        <Field label="Email" placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address"
          value={form.email} onChangeText={set("email")} error={errors.email} />
        <Field label="Password" placeholder="At least 6 characters" secureTextEntry
          value={form.password} onChangeText={set("password")} error={errors.password} />
        <Field label="Confirm password" placeholder="Repeat password" secureTextEntry
          value={form.confirm} onChangeText={set("confirm")} error={errors.confirm} />
        <ErrorText>{serverError}</ErrorText>

        <Button title="Register" onPress={handleRegister} loading={submitting} style={{ marginTop: 24 }} />

        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
          <Text style={{ textAlign: "center", color: theme.sub }}>
            Already registered? <Text style={{ color: theme.primary, fontWeight: "700" }}>Log in</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}