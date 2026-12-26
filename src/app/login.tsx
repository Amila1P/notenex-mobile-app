import { loginUser } from "@/api/authApi";
import AppLogo from "@/components/AppLogo";
import BackButton from "@/components/BackButton";
import { Feather } from "@expo/vector-icons";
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

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing Fields", "Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const data = await loginUser(email.trim(), password);
      console.log("Login Success:", data);
      // Navigate to the home screen after successful login
      router.replace("/");
    } catch (error: any) {
      console.error("Login Error:", error.response?.data || error.message);
      const errorMsg =
        error.response?.data?.msg ||
        error.response?.data?.message ||
        "Login failed. Check your credentials or server connection.";
      Alert.alert("Login Failed", errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* Background Gradient */}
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
          {/* App Branding */}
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
              NoteNex
            </Text>
            <Text className="text-sm text-slate-500 mt-1">
              Sign in to sync your notes
            </Text>
          </View>

          {/* Login Form Card */}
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
            {/* Email Input */}
            <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
              Email Address
            </Text>
            <View
              className="flex-row items-center bg-slate-50 rounded-2xl px-4 mb-4 border border-slate-200/90"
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
                className="flex-1 ml-3 text-base text-slate-800"
              />
            </View>

            {/* Password Input */}
            <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
              Password
            </Text>
            <View
              className="flex-row items-center bg-slate-50 rounded-2xl px-4 mb-6 border border-slate-200/90"
              style={{ minHeight: 50 }}
            >
              <Feather name="lock" size={18} color="#94a3b8" />
              <TextInput
                placeholder="••••••••"
                placeholderTextColor="#94a3b8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                className="flex-1 ml-3 text-base text-slate-800"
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

            {/* Login Button */}
            <TouchableOpacity
              onPress={handleLogin}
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
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-bold text-base">
                    Sign In
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <View className="flex-row justify-center mt-6">
            <Text className="text-slate-600 text-sm">
              Don't have an account?{" "}
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/register")}
              hitSlop={6}
            >
              <Text className="text-violet-700 font-bold text-sm">Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
