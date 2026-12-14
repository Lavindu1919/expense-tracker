import React from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { ThemeToggle } from "../components/ui";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import DashboardScreen from "../screens/DashboardScreen";
import TransactionsScreen from "../screens/TransactionsScreen";
import TransactionFormScreen from "../screens/TransactionFormScreen";
import BudgetsScreen from "../screens/BudgetsScreen";
import ReportsScreen from "../screens/ReportsScreen";
import CategoriesScreen from "../screens/CategoriesScreen";

const AuthStack = createNativeStackNavigator();
const TxStack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const ICONS = {
  Dashboard: "home", Transactions: "swap-horizontal", Budgets: "wallet",
  Reports: "bar-chart", Categories: "pricetags",
};

function useHeader() {
  const { theme } = useTheme();
  return {
    headerStyle: { backgroundColor: theme.card },
    headerTintColor: theme.text,
    headerTitleStyle: { fontWeight: "700" },
    headerShadowVisible: false,
    headerRight: () => <ThemeToggle />,
  };
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function TransactionsNavigator() {
  const header = useHeader();
  return (
    <TxStack.Navigator screenOptions={header}>
      <TxStack.Screen name="TransactionsList" component={TransactionsScreen} options={{ title: "Transactions" }} />
      <TxStack.Screen name="TransactionForm" component={TransactionFormScreen} />
    </TxStack.Navigator>
  );
}

function MainNavigator() {
  const { theme } = useTheme();
  const header = useHeader();
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        ...header,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.sub,
        tabBarStyle: { backgroundColor: theme.card, borderTopColor: theme.border, height: 62, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? ICONS[route.name] : ICONS[route.name] + "-outline"} size={size} color={color} />
        ),
      })}
    >
      <Tabs.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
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
    colors: { ...base.colors, primary: theme.primary, background: theme.bg, card: theme.card,
      text: theme.text, border: theme.border },
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.bg }}>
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