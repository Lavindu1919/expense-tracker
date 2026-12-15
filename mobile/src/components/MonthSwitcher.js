import React, { useRef } from "react";
import { View, Text, Animated } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, cardShadow } from "../context/ThemeContext";
import { MONTHS } from "../utils/format";
import { PressableScale } from "./animated";

export default function MonthSwitcher({ period, onChange }) {
  const { theme } = useTheme();
  const slideX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const shift = (delta) => {
    slideX.setValue(delta * 18);
    opacity.setValue(0.35);
    Animated.parallel([
      Animated.spring(slideX, {
        toValue: 0,
        speed: 22,
        bounciness: 6,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    const d = new Date(period.year, period.month - 1 + delta, 1);
    onChange({ month: d.getMonth() + 1, year: d.getFullYear() });
  };

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: theme.card,
        marginHorizontal: 14,
        marginTop: 12,
        marginBottom: 8,
        borderRadius: 18,
        padding: 6,
        borderWidth: 1,
        borderColor: theme.border,
        ...cardShadow(theme, "sm"),
      }}
    >
      <PressableScale
        onPress={() => shift(-1)}
        scaleTo={0.88}
        hapticType="selection"
        style={{
          width: 40,
          height: 40,
          borderRadius: 13,
          backgroundColor: theme.input,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="chevron-back" size={20} color={theme.primary} />
      </PressableScale>

      <Animated.View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          opacity,
          transform: [{ translateX: slideX }],
        }}
      >
        <Ionicons name="calendar-outline" size={16} color={theme.primary} />
        <Text style={{ fontSize: 15.5, fontWeight: "800", color: theme.text, letterSpacing: 0.2 }}>
          {MONTHS[period.month - 1]} {period.year}
        </Text>
      </Animated.View>

      <PressableScale
        onPress={() => shift(1)}
        scaleTo={0.88}
        hapticType="selection"
        style={{
          width: 40,
          height: 40,
          borderRadius: 13,
          backgroundColor: theme.input,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="chevron-forward" size={20} color={theme.primary} />
      </PressableScale>
    </View>
  );
}
