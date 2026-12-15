import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { useTheme, cardShadow } from "../context/ThemeContext";
import { getErrorMessage } from "../api/client";
import { validateName, validateEmail, validatePassword } from "../utils/validators";
import { Button, Card, Field, ErrorText, ThemeToggle } from "../components/ui";
import { FadeInView, PressableScale } from "../components/animated";

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -70,
          right: -60,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: theme.primarySoft,
        }}
      />

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: Math.max(insets.top + 10, 46),
          paddingHorizontal: 14,
        }}
      >
        <PressableScale
          onPress={() => navigation.goBack()}
          scaleTo={0.9}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: theme.card,
            borderWidth: 1,
            borderColor: theme.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </PressableScale>
        <ThemeToggle />
      </View>

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 22 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <FadeInView delay={40} style={{ marginBottom: 22 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <LinearGradient
              colors={theme.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
                ...cardShadow(theme, "sm"),
              }}
            >
              <Ionicons name="sparkles" size={22} color="#FFFFFF" />
            </LinearGradient>
            <View>
              <Text style={{ fontSize: 27, fontWeight: "800", color: theme.text, letterSpacing: -0.3 }}>
                Create account
              </Text>
              <Text style={{ color: theme.sub, fontSize: 14, marginTop: 2 }}>
                Start tracking your spending today
              </Text>
            </View>
          </View>
        </FadeInView>

        <FadeInView delay={110}>
          <Card shadow="lg" style={{ padding: 20, borderRadius: 24 }}>
            <Field
              label="FULL NAME"
              icon="person-outline"
              placeholder="Your name"
              value={form.name}
              onChangeText={set("name")}
              error={errors.name}
              containerStyle={{ marginTop: 0 }}
            />
            <Field
              label="EMAIL ADDRESS"
              icon="mail-outline"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={form.email}
              onChangeText={set("email")}
              error={errors.email}
            />
            <Field
              label="PASSWORD"
              icon="lock-closed-outline"
              placeholder="At least 6 characters"
              secureTextEntry
              value={form.password}
              onChangeText={set("password")}
              error={errors.password}
            />
            <Field
              label="CONFIRM PASSWORD"
              icon="shield-checkmark-outline"
              placeholder="Repeat password"
              secureTextEntry
              value={form.confirm}
              onChangeText={set("confirm")}
              error={errors.confirm}
            />

            <ErrorText>{serverError}</ErrorText>

            <Button
              title="Create account"
              icon="checkmark-circle-outline"
              onPress={handleRegister}
              loading={submitting}
              style={{ marginTop: 22 }}
            />
          </Card>
        </FadeInView>

        <FadeInView delay={180}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
            <Text style={{ textAlign: "center", color: theme.sub, fontSize: 14.5 }}>
              Already registered?{" "}
              <Text style={{ color: theme.primary, fontWeight: "800" }}>Log in</Text>
            </Text>
          </TouchableOpacity>
        </FadeInView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
