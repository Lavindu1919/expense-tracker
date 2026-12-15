import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Animated, Easing } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme, cardShadow } from "../context/ThemeContext";
import { PressableScale, haptic } from "./animated";

export function ThemeToggle() {
  const { theme, isDark, toggle } = useTheme();
  const spin = useRef(new Animated.Value(0)).current;

  const handlePress = () => {
    haptic("light");
    spin.setValue(0);
    Animated.spring(spin, {
      toValue: 1,
      speed: 14,
      bounciness: 10,
      useNativeDriver: true,
    }).start();
    toggle();
  };

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <PressableScale
      onPress={handlePress}
      hapticType={null}
      scaleTo={0.88}
      hitSlop={10}
      accessibilityLabel="Switch between light and dark mode"
      style={{
        marginHorizontal: 10,
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: theme.input,
        borderWidth: 1,
        borderColor: theme.border,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Ionicons
          name={isDark ? "sunny" : "moon"}
          size={19}
          color={isDark ? theme.warn : theme.primary}
        />
      </Animated.View>
    </PressableScale>
  );
}

export function Card({ style, children, shadow = "sm", ...rest }) {
  const { theme } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: theme.card,
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: theme.border,
          ...cardShadow(theme, shadow),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({ title, onPress, loading, variant = "primary", style, icon }) {
  const { theme } = useTheme();

  if (variant === "primary") {
    return (
      <PressableScale onPress={onPress} disabled={loading} scaleTo={0.97} hapticType="light" style={style}>
        <LinearGradient
          colors={theme.buttonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: 15,
            paddingHorizontal: 20,
            borderRadius: 15,
            alignItems: "center",
            flexDirection: "row",
            justifyContent: "center",
            opacity: loading ? 0.72 : 1,
            ...cardShadow(theme, "sm"),
          }}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              {icon ? <Ionicons name={icon} size={18} color="#FFFFFF" style={{ marginRight: 8 }} /> : null}
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 16, letterSpacing: 0.2 }}>
                {title}
              </Text>
            </>
          )}
        </LinearGradient>
      </PressableScale>
    );
  }

  const isDanger = variant === "danger";
  const isOutline = variant === "outline";
  const bg = isDanger ? theme.expenseSoft : isOutline ? theme.card : "transparent";
  const color = isDanger ? theme.expense : theme.primary;
  const borderColor = isDanger ? theme.expense + "40" : isOutline ? theme.border : "transparent";

  return (
    <PressableScale onPress={onPress} disabled={loading} scaleTo={0.97} hapticType="light" style={style}>
      <View
        style={{
          backgroundColor: bg,
          paddingVertical: 14,
          paddingHorizontal: 18,
          borderRadius: 15,
          alignItems: "center",
          flexDirection: "row",
          justifyContent: "center",
          borderWidth: isDanger || isOutline ? 1 : 0,
          borderColor,
          opacity: loading ? 0.7 : 1,
        }}
      >
        {loading ? (
          <ActivityIndicator color={color} />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={18} color={color} style={{ marginRight: 8 }} /> : null}
            <Text style={{ color, fontWeight: "700", fontSize: 15 }}>{title}</Text>
          </>
        )}
      </View>
    </PressableScale>
  );
}

export function Field({ label, error, secureTextEntry, icon, style, containerStyle, ...props }) {
  const { theme } = useTheme();
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? theme.expense
    : focused
    ? theme.primary
    : theme.border;

  return (
    <View style={[{ marginTop: 14 }, containerStyle]}>
      {label ? (
        <Text
          style={{
            color: focused ? theme.primary : theme.sub,
            fontSize: 12,
            fontWeight: "700",
            letterSpacing: 0.4,
            marginBottom: 7,
          }}
        >
          {label}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: focused ? theme.card : theme.input,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor,
          paddingHorizontal: 14,
        }}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? theme.primary : theme.sub}
            style={{ marginRight: 10 }}
          />
        ) : null}
        <TextInput
          {...props}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          secureTextEntry={hidden}
          placeholderTextColor={theme.muted}
          style={[{ flex: 1, paddingVertical: 13, color: theme.text, fontSize: 15.5 }, style]}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} hitSlop={10}>
            <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={20} color={theme.sub} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 5, gap: 4 }}>
          <Ionicons name="alert-circle" size={13} color={theme.expense} />
          <Text style={{ color: theme.expense, fontSize: 12, fontWeight: "500" }}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Chip({ label, active, onPress, color, dot }) {
  const { theme } = useTheme();
  const activeBg = color || theme.primary;
  return (
    <PressableScale onPress={onPress} scaleTo={0.94} hapticType="selection">
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingVertical: 8,
          paddingHorizontal: 14,
          borderRadius: 20,
          backgroundColor: active ? activeBg : theme.input,
          borderWidth: 1,
          borderColor: active ? activeBg : theme.border,
        }}
      >
        {dot && !active ? (
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
        ) : null}
        <Text
          style={{
            color: active ? "#FFFFFF" : theme.text,
            fontWeight: "600",
            fontSize: 13.5,
            textTransform: "capitalize",
          }}
        >
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

export function ProgressBar({ pct = 0, color, height = 10 }) {
  const { theme } = useTheme();
  const clamped = Math.max(0, Math.min(Number(pct || 0), 100));
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: clamped,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped]);

  const width = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  return (
    <View
      style={{
        height,
        backgroundColor: theme.input,
        borderRadius: height / 2,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={{
          height,
          borderRadius: height / 2,
          width,
          backgroundColor: color || theme.primary,
        }}
      />
    </View>
  );
}

export function Avatar({ name = "?", color, size = 44 }) {
  const { theme } = useTheme();
  const c = color || theme.primary;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.36,
        backgroundColor: c + "20",
        borderWidth: 1,
        borderColor: c + "38",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
      }}
    >
      <Text style={{ color: c, fontWeight: "800", fontSize: size * 0.4 }}>
        {(name || "?").charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

export function EmptyState({ icon = "sparkles-outline", title, subtitle, actionLabel, onAction }) {
  const { theme } = useTheme();
  return (
    <View style={{ alignItems: "center", paddingVertical: 44, paddingHorizontal: 24 }}>
      <View
        style={{
          width: 68,
          height: 68,
          borderRadius: 24,
          backgroundColor: theme.primarySoft,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 14,
        }}
      >
        <Ionicons name={icon} size={30} color={theme.primary} />
      </View>
      <Text style={{ fontSize: 17, fontWeight: "800", color: theme.text, textAlign: "center" }}>
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={{
            color: theme.sub,
            fontSize: 13.5,
            textAlign: "center",
            marginTop: 6,
            lineHeight: 20,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} icon="add" style={{ marginTop: 18 }} />
      ) : null}
    </View>
  );
}

export function ErrorText({ children }) {
  const { theme } = useTheme();
  if (!children) return null;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.expenseSoft,
        borderRadius: 12,
        paddingVertical: 9,
        paddingHorizontal: 14,
        marginTop: 10,
        marginHorizontal: 12,
        gap: 6,
      }}
    >
      <Ionicons name="alert-circle" size={16} color={theme.expense} />
      <Text style={{ color: theme.expense, fontWeight: "600", fontSize: 13, flexShrink: 1 }}>
        {children}
      </Text>
    </View>
  );
}
