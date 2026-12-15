import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Easing,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { useTheme, cardShadow } from "../context/ThemeContext";
import { getErrorMessage } from "../api/client";
import { validateEmail } from "../utils/validators";
import { Button, Card, Field, ErrorText, ThemeToggle } from "../components/ui";
import { FadeInView } from "../components/animated";

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -6,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const handleLogin = async () => {
    const e = {
      email: validateEmail(email),
      password: password ? null : "Password is required",
    };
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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Decorative subtle background orbs */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -90,
          left: -70,
          width: 240,
          height: 240,
          borderRadius: 120,
          backgroundColor: theme.primarySoft,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 40,
          right: -80,
          width: 190,
          height: 190,
          borderRadius: 95,
          backgroundColor: theme.incomeSoft,
        }}
      />

      <View style={{ alignItems: "flex-end", paddingTop: Math.max(insets.top + 10, 46), paddingRight: 10 }}>
        <ThemeToggle />
      </View>

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 22 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <FadeInView delay={40} style={{ alignItems: "center", marginBottom: 26 }}>
          <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>
            <LinearGradient
              colors={theme.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 82,
                height: 82,
                borderRadius: 26,
                alignItems: "center",
                justifyContent: "center",
                ...cardShadow(theme, "lg"),
              }}
            >
              <Ionicons name="wallet" size={38} color="#FFFFFF" />
            </LinearGradient>
          </Animated.View>
          <Text
            style={{
              fontSize: 30,
              fontWeight: "800",
              color: theme.text,
              marginTop: 18,
              letterSpacing: -0.4,
            }}
          >
            Welcome back
          </Text>
          <Text style={{ color: theme.sub, marginTop: 6, fontSize: 15 }}>
            Sign in to stay on top of your finances
          </Text>
        </FadeInView>

        <FadeInView delay={120}>
          <Card shadow="lg" style={{ padding: 20, borderRadius: 24 }}>
            <Field
              label="EMAIL ADDRESS"
              icon="mail-outline"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              error={errors.email}
              containerStyle={{ marginTop: 0 }}
            />
            <Field
              label="PASSWORD"
              icon="lock-closed-outline"
              placeholder="Your password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              error={errors.password}
            />

            <ErrorText>{serverError}</ErrorText>

            <Button
              title="Log in"
              icon="arrow-forward"
              onPress={handleLogin}
              loading={submitting}
              style={{ marginTop: 22 }}
            />
          </Card>
        </FadeInView>

        <FadeInView delay={200}>
          <TouchableOpacity onPress={() => navigation.navigate("Register")} style={{ marginTop: 22 }}>
            <Text style={{ textAlign: "center", color: theme.sub, fontSize: 14.5 }}>
              New here?{" "}
              <Text style={{ color: theme.primary, fontWeight: "800" }}>Create an account</Text>
            </Text>
          </TouchableOpacity>
        </FadeInView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
