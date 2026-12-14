import React from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "../context/AuthContext";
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

// Shown when logged out
function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

// Nested stack for Transactions tab
function TransactionsNavigator() {
  return (
    <TxStack.Navigator>
      <TxStack.Screen
        name="TransactionsList"
        component={TransactionsScreen}
        options={{ title: "Transactions" }}
      />
      <TxStack.Screen
        name="TransactionForm"
        component={TransactionFormScreen}
      />
    </TxStack.Navigator>
  );
}

// Shown when logged in
function MainNavigator() {
  return (
    <Tabs.Navigator>
      <Tabs.Screen name="Dashboard" component={DashboardScreen} />
      <Tabs.Screen
        name="Transactions"
        component={TransactionsNavigator}
        options={{ headerShown: false }}
      />
      <Tabs.Screen name="Budgets" component={BudgetsScreen} />
      <Tabs.Screen name="Reports" component={ReportsScreen} />
      <Tabs.Screen name="Categories" component={CategoriesScreen} />
    </Tabs.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}