import { loginUser, registerUser } from "@/api/authApi";
import AppLogo from "@/components/AppLogo";
import BackButton from "@/components/BackButton";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Missing Fields", "Please fill in all fields.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Weak Password", "Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Password Mismatch", "Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const data = await registerUser(name.trim(), email.trim(), password);
      let token = data?.token;

      if (!token) {
        const loginData = await loginUser(email.trim(), password);
        token = loginData?.token;
      }
      if (token) {
        await AsyncStorage.setItem("userToken", token);
      }

      router.replace("/");
    } catch (error: any) {
      console.error("Register Error:", error.response?.data || error.message);
      const errorMsg =
        error.response?.data?.msg ||
        error.response?.data?.message ||
        "Registration failed. Please try again.";
      Alert.alert("Error", errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <LinearGradient
        colors={["#e0f2fe", "#fdf4ff", "#e0e7ff"]}
        style={StyleSheet.absoluteFill}
      />

      <View className="px-5 pt-2 pb-1">
        <BackButton onPress={() => router.replace("/")} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 32,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo / Header */}
          <View className="items-center mb-7">
            <LinearGradient
              colors={["#06b6d4", "#8b5cf6"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <AppLogo size={64} />
            </LinearGradient>
            <Text className="text-3xl font-bold text-slate-900 tracking-tight">
              Create Account
            </Text>
            <Text className="text-slate-500 mt-1 text-sm">
              Join NoteNex and sync your notes
            </Text>
          </View>

          {/* Form Card */}
          <View
            className="bg-white border border-slate-200/80 rounded-3xl p-6"
            style={{
              shadowColor: "#0f172a",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.06,
              shadowRadius: 14,
              elevation: 3,
            }}
          >
            {/* Name */}
            <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
              Full Name
            </Text>
            <View
              className="flex-row items-center bg-slate-50 border border-slate-200/90 rounded-2xl px-4 mb-4"
              style={{ minHeight: 50 }}
            >
              <Feather name="user" size={18} color="#94a3b8" />
              <TextInput
                placeholder="John Doe"
                placeholderTextColor="#94a3b8"
                value={name}
                onChangeText={setName}
                className="flex-1 ml-3 text-slate-800 text-base"
              />
            </View>

            {/* Email */}
            <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
              Email Address
            </Text>
            <View
              className="flex-row items-center bg-slate-50 border border-slate-200/90 rounded-2xl px-4 mb-4"
              style={{ minHeight: 50 }}
            >
              <Feather name="mail" size={18} color="#94a3b8" />
              <TextInput
                placeholder="you@example.com"
                placeholderTextColor="#94a3b8"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                className="flex-1 ml-3 text-slate-800 text-base"
              />
            </View>

            {/* Password */}
            <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
              Password
            </Text>
            <View
              className="flex-row items-center bg-slate-50 border border-slate-200/90 rounded-2xl px-4 mb-4"
              style={{ minHeight: 50 }}
            >
              <Feather name="lock" size={18} color="#94a3b8" />
              <TextInput
                placeholder="••••••••"
                placeholderTextColor="#94a3b8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                className="flex-1 ml-3 text-slate-800 text-base"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={10}
                accessibilityLabel={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={18}
                  color="#94a3b8"
                />
              </TouchableOpacity>
            </View>

            {/* Confirm Password */}
            <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
              Confirm Password
            </Text>
            <View
              className="flex-row items-center bg-slate-50 border border-slate-200/90 rounded-2xl px-4 mb-6"
              style={{ minHeight: 50 }}
            >
              <Feather name="shield" size={18} color="#94a3b8" />
              <TextInput
                placeholder="••••••••"
                placeholderTextColor="#94a3b8"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                className="flex-1 ml-3 text-slate-800 text-base"
              />
            </View>

            {/* Sign Up Button */}
            <TouchableOpacity
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  minHeight: 52,
                  paddingVertical: 14,
                  paddingHorizontal: 20,
                  borderRadius: 18,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text className="text-white font-bold text-base">
                    Sign Up
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Back to Login Link */}
          <View className="flex-row justify-center mt-6">
            <Text className="text-slate-600 text-sm">
              Already have an account?{" "}
            </Text>
            <TouchableOpacity
              onPress={() => router.replace("/login")}
              hitSlop={6}
            >
              <Text className="text-violet-700 font-bold text-sm">Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
