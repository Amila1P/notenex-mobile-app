import AsyncStorage from "@react-native-async-storage/async-storage";
import apiClient from "./apiClient";

export const loginUser = async (email: string, password: string) => {
  const response = await apiClient.post("/auth/login", { email, password });
  // Backend එකෙන් token එක එන්නේ response.data.token විදියට නම්:
  if (response.data?.token) {
    await AsyncStorage.setItem("userToken", response.data.token);
  }
  return response.data;
};

export const registerUser = async (
  name: string,
  email: string,
  password: string,
) => {
  const response = await apiClient.post("/auth/register", {
    name,
    email,
    password,
  });
  if (response.data?.token) {
    await AsyncStorage.setItem("userToken", response.data.token);
  }
  return response.data;
};

export const logoutUser = async () => {
  await AsyncStorage.removeItem("userToken");
};
