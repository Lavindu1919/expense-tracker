import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Pressable, Text, View } from "react-native";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { useTheme, cardShadow } from "../context/ThemeContext";
import { ThemeToggle } from "../components/ui";
import { haptic } from "../components/animated";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import DashboardScreen from "../screens/DashboardScreen";
import ProfileScreen from "../screens/ProfileScreen";
import TransactionsScreen from "../screens/TransactionsScreen";
import TransactionFormScreen from "../screens/TransactionFormScreen";
import BudgetsScreen from "../screens/BudgetsScreen";
import ReportsScreen from "../screens/ReportsScreen";
import CategoriesScreen from "../screens/CategoriesScreen";

const AuthStack = createNativeStackNavigator();
const DashboardStack = createNativeStackNavigator();
const TxStack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const ICONS = {
  Dashboard: "home",
  Transactions: "swap-horizontal",
  Budgets: "wallet",
  Reports: "bar-chart",
  Categories: "pricetags",
};

const LABELS = {
  Dashboard: "Home",
  Transactions: "Activity",
  Budgets: "Budgets",
  Reports: "Reports",
  Categories: "Tags",
};

function TabItem({ route, focused, onPress, onLongPress }) {
  const { theme } = useTheme();
  const scale = useRef(new Animated.Value(focused ? 1 : 0.94)).current;
  const pillOpacity = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.06 : 1,
        speed: 24,
        bounciness: focused ? 10 : 4,
        useNativeDriver: true,
      }),
      Animated.timing(pillOpacity, {
        toValue: focused ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  const iconName = focused ? ICONS[route.name] : `${ICONS[route.name]}-outline`;
  const color = focused ? theme.primary : theme.sub;

  return (
    <Pressable
      onPress={() => {
        haptic("selection");
        onPress();
      }}
      onLongPress={onLongPress}
      style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 6 }}
    >
      <Animated.View
        style={{
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 14,
          paddingVertical: 5,
          borderRadius: 16,
          transform: [{ scale }],
        }}
      >
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: 16,
            backgroundColor: theme.primarySoft,
            opacity: pillOpacity,
          }}
        />
        <Ionicons name={iconName} size={21} color={color} />
      </Animated.View>
      <Text
        numberOfLines={1}
        style={{
          fontSize: 10.5,
          fontWeight: focused ? "700" : "600",
          color,
          marginTop: 2,
        }}
      >
        {LABELS[route.name] || route.name}
      </Text>
    </Pressable>
  );
}

function AnimatedTabBar({ state, descriptors, navigation }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: theme.card,
        borderTopWidth: 1,
        borderTopColor: theme.border,
        paddingTop: 6,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingHorizontal: 8,
        ...cardShadow(theme, "lg"),
      }}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({ type: "tabLongPress", target: route.key });
        };

        return (
          <TabItem
            key={route.key}
            route={route}
            focused={focused}
            options={options}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        );
      })}
    </View>
  );
}

function useHeader() {
  const { theme } = useTheme();
  return {
    headerStyle: { backgroundColor: theme.card },
    headerTintColor: theme.text,
    headerTitleStyle: { fontWeight: "800", fontSize: 18 },
    headerShadowVisible: false,
    headerRight: () => <ThemeToggle />,
  };
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false, animation: "fade" }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function DashboardNavigator() {
  const header = useHeader();
  return (
    <DashboardStack.Navigator screenOptions={{ ...header, animation: "slide_from_right" }}>
      <DashboardStack.Screen
        name="DashboardHome"
        component={DashboardScreen}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "Edit Profile" }}
      />
    </DashboardStack.Navigator>
  );
}

function TransactionsNavigator() {
  const header = useHeader();
  return (
    <TxStack.Navigator screenOptions={{ ...header, animation: "slide_from_right" }}>
      <TxStack.Screen
        name="TransactionsList"
        component={TransactionsScreen}
        options={{ title: "Transactions" }}
      />
      <TxStack.Screen
        name="TransactionForm"
        component={TransactionFormScreen}
        options={{ animation: "fade_from_bottom" }}
      />
    </TxStack.Navigator>
  );
}

function MainNavigator() {
  const header = useHeader();
  return (
    <Tabs.Navigator
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{ ...header }}
    >
      <Tabs.Screen name="Dashboard" component={DashboardNavigator} options={{ headerShown: false }} />
      <Tabs.Screen name="Transactions" component={TransactionsNavigator} options={{ headerShown: false }} />
      <Tabs.Screen name="Budgets" component={BudgetsScreen} />
      <Tabs.Screen name="Reports" component={ReportsScreen} />
      <Tabs.Screen name="Categories" component={CategoriesScreen} />
    </Tabs.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const { theme, isDark } = useTheme();

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.primary,
      background: theme.bg,
      card: theme.card,
      text: theme.text,
      border: theme.border,
    },
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.bg }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {user ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
