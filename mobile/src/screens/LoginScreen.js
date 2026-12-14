import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getErrorMessage } from "../api/client";
import { validateEmail } from "../utils/validators";
import { Button, Field, ErrorText, ThemeToggle } from "../components/ui";

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { theme } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    const e = { email: validateEmail(email), password: password ? null : "Password is required" };
    setErrors(e);
    if (e.email || e.password) return;
    setSubmitting(true);
    setServerError("");
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={{ alignItems: "flex-end", paddingTop: 50 }}><ThemeToggle /></View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: "center", marginBottom: 28 }}>
          <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: theme.primary,
            alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="wallet" size={38} color={theme.onPrimary} />
          </View>
          <Text style={{ fontSize: 28, fontWeight: "800", color: theme.text, marginTop: 16 }}>Welcome back</Text>
          <Text style={{ color: theme.sub, marginTop: 4 }}>Log in to track your money</Text>
        </View>

        <Field label="Email" placeholder="you@example.com" autoCapitalize="none"
          keyboardType="email-address" value={email} onChangeText={setEmail} error={errors.email} />
        <Field label="Password" placeholder="Your password" secureTextEntry
          value={password} onChangeText={setPassword} error={errors.password} />
        <ErrorText>{serverError}</ErrorText>

        <Button title="Log in" onPress={handleLogin} loading={submitting} style={{ marginTop: 24 }} />

        <TouchableOpacity onPress={() => navigation.navigate("Register")} style={{ marginTop: 20 }}>
          <Text style={{ textAlign: "center", color: theme.sub }}>
            No account? <Text style={{ color: theme.primary, fontWeight: "700" }}>Register</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}