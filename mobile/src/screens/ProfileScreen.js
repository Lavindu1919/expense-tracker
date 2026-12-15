import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../context/AuthContext";
import { useTheme, cardShadow } from "../context/ThemeContext";
import { getErrorMessage } from "../api/client";
import { validateEmail, validateName, validatePassword } from "../utils/validators";
import { Button, Card, Chip, Field, ErrorText, ThemeToggle } from "../components/ui";
import { FadeInView, PressableScale, haptic } from "../components/animated";

const CURRENCIES = ["LKR", "USD", "EUR", "GBP", "INR"];

function SuccessBanner({ message }) {
  const { theme } = useTheme();
  if (!message) return null;
  return (
    <FadeInView delay={0} offset={8}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.incomeSoft,
          borderRadius: 12,
          paddingVertical: 10,
          paddingHorizontal: 14,
          marginTop: 12,
          gap: 7,
        }}
      >
        <Ionicons name="checkmark-circle" size={17} color={theme.income} />
        <Text style={{ color: theme.income, fontWeight: "700", fontSize: 13 }}>{message}</Text>
      </View>
    </FadeInView>
  );
}

export default function ProfileScreen() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { theme, isDark } = useTheme();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [currency, setCurrency] = useState(user?.currency || "LKR");
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [showPasswordCard, setShowPasswordCard] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwErrors, setPwErrors] = useState({});
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setCurrency(user.currency || "LKR");
    }
  }, [user]);

  const handleSaveProfile = async () => {
    const errs = {
      name: validateName(name),
      email: validateEmail(email),
    };
    setProfileErrors(errs);
    setProfileError("");
    setProfileSuccess("");
    if (errs.name || errs.email) return;

    setSavingProfile(true);
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        currency,
      });
      haptic("success");
      setProfileSuccess("Profile updated successfully");
    } catch (err) {
      setProfileError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    const errs = {
      currentPassword: currentPassword ? null : "Current password is required",
      newPassword: validatePassword(newPassword),
      confirmPassword: confirmPassword === newPassword ? null : "Passwords do not match",
    };
    setPwErrors(errs);
    setPwError("");
    setPwSuccess("");
    if (Object.values(errs).some(Boolean)) return;

    setSavingPw(true);
    try {
      await changePassword(currentPassword, newPassword);
      haptic("success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwSuccess("Password updated successfully");
    } catch (err) {
      setPwError(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  const confirmLogout = () =>
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          haptic("medium");
          logout();
        },
      },
    ]);

  const initial = (name || user?.name || "?").trim().charAt(0).toUpperCase();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header Card */}
        <FadeInView delay={20}>
          <LinearGradient
            colors={theme.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 24,
              padding: 20,
              flexDirection: "row",
              alignItems: "center",
              overflow: "hidden",
              ...cardShadow(theme, "lg"),
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: -35,
                right: -25,
                width: 120,
                height: 120,
                borderRadius: 60,
                backgroundColor: "rgba(255,255,255,0.09)",
              }}
            />
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 22,
                backgroundColor: "rgba(255,255,255,0.2)",
                borderWidth: 1.5,
                borderColor: "rgba(255,255,255,0.35)",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 16,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 26, fontWeight: "800" }}>{initial}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "800" }}
              >
                {name.trim() || user?.name}
              </Text>
              <Text
                numberOfLines={1}
                style={{ color: "#E0E7FF", fontSize: 13, marginTop: 2 }}
              >
                {email.trim() || user?.email}
              </Text>
              <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
                <View
                  style={{
                    backgroundColor: "rgba(255,255,255,0.18)",
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 9,
                  }}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 11,
                      fontWeight: "700",
                      textTransform: "capitalize",
                    }}
                  >
                    {user?.role || "user"}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: "rgba(255,255,255,0.18)",
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 9,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "700" }}>
                    {currency}
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </FadeInView>

        {/* Edit Profile Details */}
        <FadeInView delay={80}>
          <Card style={{ marginTop: 16, padding: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: theme.primarySoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="person-outline" size={16} color={theme.primary} />
              </View>
              <Text style={{ fontSize: 16.5, fontWeight: "800", color: theme.text }}>
                Personal Details
              </Text>
            </View>

            <Field
              label="FULL NAME"
              icon="person-outline"
              placeholder="Your name"
              value={name}
              onChangeText={(v) => {
                setName(v);
                setProfileSuccess("");
              }}
              error={profileErrors.name}
            />

            <Field
              label="EMAIL ADDRESS"
              icon="mail-outline"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setProfileSuccess("");
              }}
              error={profileErrors.email}
            />

            <Text
              style={{
                marginTop: 16,
                marginBottom: 8,
                fontWeight: "700",
                color: theme.sub,
                fontSize: 12,
                letterSpacing: 0.4,
              }}
            >
              DEFAULT CURRENCY
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {CURRENCIES.map((c) => (
                <Chip
                  key={c}
                  label={c}
                  active={currency === c}
                  onPress={() => {
                    setCurrency(c);
                    setProfileSuccess("");
                  }}
                />
              ))}
            </View>

            <ErrorText>{profileError}</ErrorText>
            <SuccessBanner message={profileSuccess} />

            <Button
              title="Save profile"
              icon="checkmark-circle-outline"
              loading={savingProfile}
              onPress={handleSaveProfile}
              style={{ marginTop: 18 }}
            />
          </Card>
        </FadeInView>

        {/* Change Password */}
        <FadeInView delay={140}>
          <Card style={{ marginTop: 14, padding: 18 }}>
            <PressableScale
              scaleTo={0.985}
              onPress={() => setShowPasswordCard((s) => !s)}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: theme.warnSoft,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="lock-closed-outline" size={16} color={theme.warn} />
                </View>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: "800", color: theme.text }}>
                    Security & Password
                  </Text>
                  <Text style={{ color: theme.sub, fontSize: 12, marginTop: 1 }}>
                    Update your login password
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showPasswordCard ? "chevron-up" : "chevron-down"}
                size={20}
                color={theme.sub}
              />
            </PressableScale>

            {showPasswordCard && (
              <FadeInView delay={0} offset={10} style={{ marginTop: 6 }}>
                <Field
                  label="CURRENT PASSWORD"
                  icon="key-outline"
                  placeholder="Enter current password"
                  secureTextEntry
                  value={currentPassword}
                  onChangeText={(v) => {
                    setCurrentPassword(v);
                    setPwSuccess("");
                  }}
                  error={pwErrors.currentPassword}
                />
                <Field
                  label="NEW PASSWORD"
                  icon="lock-closed-outline"
                  placeholder="At least 6 characters"
                  secureTextEntry
                  value={newPassword}
                  onChangeText={(v) => {
                    setNewPassword(v);
                    setPwSuccess("");
                  }}
                  error={pwErrors.newPassword}
                />
                <Field
                  label="CONFIRM NEW PASSWORD"
                  icon="shield-checkmark-outline"
                  placeholder="Repeat new password"
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    setPwSuccess("");
                  }}
                  error={pwErrors.confirmPassword}
                />

                <ErrorText>{pwError}</ErrorText>
                <SuccessBanner message={pwSuccess} />

                <Button
                  title="Update password"
                  variant="outline"
                  icon="shield-outline"
                  loading={savingPw}
                  onPress={handleChangePassword}
                  style={{ marginTop: 18 }}
                />
              </FadeInView>
            )}
          </Card>
        </FadeInView>

        {/* Preferences & Logout */}
        <FadeInView delay={200}>
          <Card style={{ marginTop: 14, padding: 18, gap: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: theme.primarySoft,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name={isDark ? "moon-outline" : "sunny-outline"} size={16} color={theme.primary} />
                </View>
                <View>
                  <Text style={{ fontSize: 15.5, fontWeight: "700", color: theme.text }}>
                    Appearance
                  </Text>
                  <Text style={{ color: theme.sub, fontSize: 12 }}>
                    {isDark ? "Dark mode enabled" : "Light mode enabled"}
                  </Text>
                </View>
              </View>
              <ThemeToggle />
            </View>

            <Button
              title="Log out"
              variant="danger"
              icon="log-out-outline"
              onPress={confirmLogout}
            />
          </Card>
        </FadeInView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
