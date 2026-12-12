import axios from "axios";
import * as SecureStore from "expo-secure-store";

export const TOKEN_KEY = "auth_token";

const client = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 60000, // Render's free tier can take ~1 min to wake up
});

client.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any error into a readable message
export const getErrorMessage = (err) =>
  err.response?.data?.message ||
  (err.code === "ECONNABORTED" ? "Server took too long. Try again." : null) ||
  "Network error. Check your connection.";

export default client;