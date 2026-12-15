import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, cardShadow } from "../context/ThemeContext";

/** Trigger subtle haptic feedback on iOS/Android without crashing on web. */
export function haptic(kind = "light") {
  if (Platform.OS === "web") return;
  try {
    if (kind === "selection") Haptics.selectionAsync().catch(() => {});
    else if (kind === "medium") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    else if (kind === "success") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  } catch {
    // Ignore on unsupported devices
  }
}

/** Spring-scaled pressable wrapper for tactile cards, pills, and buttons. */
export function PressableScale({
  children,
  onPress,
  onLongPress,
  disabled,
  style,
  containerStyle,
  scaleTo = 0.96,
  hapticType = "light",
  ...rest
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const flat = StyleSheet.flatten(style) || {};
  const outerKeys = [
    "flex",
    "flexGrow",
    "flexShrink",
    "flexBasis",
    "alignSelf",
    "margin",
    "marginTop",
    "marginBottom",
    "marginLeft",
    "marginRight",
    "marginHorizontal",
    "marginVertical",
  ];
  const outerStyle = {};
  const innerStyle = { ...flat };
  for (const k of outerKeys) {
    if (flat[k] !== undefined) {
      outerStyle[k] = flat[k];
      delete innerStyle[k];
    }
  }

  const animateTo = (val) => {
    Animated.spring(scale, {
      toValue: val,
      useNativeDriver: true,
      speed: 36,
      bounciness: 6,
    }).start();
  };

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      style={[outerStyle, containerStyle]}
      onPressIn={() => !disabled && animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}
      onPress={(e) => {
        if (hapticType) haptic(hapticType);
        onPress?.(e);
      }}
      onLongPress={(e) => {
        if (onLongPress) {
          haptic("medium");
          onLongPress(e);
        }
      }}
    >
      <Animated.View style={[innerStyle, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Stagger-friendly entrance container (fade + slide up + subtle scale). */
export function FadeInView({
  children,
  delay = 0,
  duration = 380,
  offset = 16,
  style,
  triggerKey,
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offset)).current;
  const scale = useRef(new Animated.Value(0.98)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(offset);
    scale.setValue(0.98);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        speed: 18,
        bounciness: 5,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [triggerKey]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }, { scale }] }]}>
      {children}
    </Animated.View>
  );
}

/** Smoothly counts formatted numbers (like Rs. 12,500) on mount or change. */
export function AnimatedNumber({ value = 0, formatter, style, duration = 600 }) {
  const target = Number(value || 0);
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const diff = target - start;
    if (diff === 0) {
      setDisplay(target);
      return;
    }

    let rafId;
    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const current = start + diff * eased;
      setDisplay(t < 1 ? Math.round(current) : target);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return <Text style={style}>{formatter ? formatter(display) : String(display)}</Text>;
}

/** Animated sliding-pill segmented control. */
export function SegmentedControl({ options, value, onChange, activeColor, style }) {
  const { theme } = useTheme();
  const [width, setWidth] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const pad = 4;
  const segWidth = width > 0 ? (width - pad * 2) / options.length : 0;

  useEffect(() => {
    if (segWidth <= 0) return;
    Animated.spring(translateX, {
      toValue: activeIdx * segWidth,
      useNativeDriver: true,
      speed: 24,
      bounciness: 6,
    }).start();
  }, [activeIdx, segWidth]);

  const currentOpt = options[activeIdx];
  const pillColor = activeColor || currentOpt?.color || theme.primary;

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[
        {
          flexDirection: "row",
          backgroundColor: theme.input,
          borderRadius: 16,
          padding: pad,
          borderWidth: 1,
          borderColor: theme.border,
          position: "relative",
        },
        style,
      ]}
    >
      {segWidth > 0 && (
        <Animated.View
          style={{
            position: "absolute",
            top: pad,
            left: pad,
            bottom: pad,
            width: segWidth,
            borderRadius: 12,
            backgroundColor: pillColor,
            transform: [{ translateX }],
            ...cardShadow(theme, "sm"),
          }}
        />
      )}
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            onPress={() => {
              if (opt.value !== value) {
                haptic("selection");
                onChange(opt.value);
              }
            }}
            style={{
              flex: 1,
              paddingVertical: 10,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              zIndex: 1,
            }}
          >
            {opt.icon ? (
              <Ionicons
                name={opt.icon}
                size={15}
                color={isActive ? "#FFFFFF" : theme.sub}
              />
            ) : null}
            <Text
              style={{
                fontWeight: "700",
                fontSize: 13,
                color: isActive ? "#FFFFFF" : theme.sub,
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Floating Action Button with gradient fill, entrance spring, and press scale. */
export function FloatingFAB({ onPress, icon = "add", style }) {
  const { theme } = useTheme();
  const enterScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(enterScale, {
      toValue: 1,
      delay: 180,
      speed: 14,
      bounciness: 10,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          right: 20,
          bottom: 24,
          transform: [{ scale: enterScale }],
        },
        style,
      ]}
    >
      <PressableScale onPress={onPress} scaleTo={0.9} hapticType="medium">
        <LinearGradient
          colors={theme.buttonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: 60,
            height: 60,
            borderRadius: 30,
            alignItems: "center",
            justifyContent: "center",
            ...cardShadow(theme, "lg"),
          }}
        >
          <Ionicons name={icon} size={30} color="#FFFFFF" />
        </LinearGradient>
      </PressableScale>
    </Animated.View>
  );
}

/** Pulsing skeleton block for smooth loading states. */
export function SkeletonBlock({ width = "100%", height = 16, radius = 10, style }) {
  const { theme } = useTheme();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: theme.skeleton,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

export function SkeletonList({ count = 5 }) {
  const { theme } = useTheme();
  return (
    <View style={{ paddingHorizontal: 14, paddingTop: 6, gap: 10 }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={{
            backgroundColor: theme.card,
            borderRadius: 18,
            padding: 14,
            borderWidth: 1,
            borderColor: theme.border,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <SkeletonBlock width={44} height={44} radius={22} style={{ marginRight: 12 }} />
          <View style={{ flex: 1, gap: 8 }}>
            <SkeletonBlock width="48%" height={14} radius={6} />
            <SkeletonBlock width="32%" height={11} radius={6} />
          </View>
          <SkeletonBlock width={68} height={16} radius={6} />
        </View>
      ))}
    </View>
  );
}
