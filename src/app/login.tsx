import { loginUser } from "@/api/authApi";
import BackButton from "@/components/BackButton";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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
        className="absolute top-0 bottom-0 left-0 right-0"
      />

      <View className="px-5 pt-2">
        <BackButton onPress={() => router.replace("/")} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-center px-6"
      >
        {/* App Branding */}
        <View className="items-center mb-8">
          <LinearGradient
            colors={["#06b6d4", "#8b5cf6"]}
            className="w-16 h-16 rounded-2xl justify-center items-center mb-3"
          >
            <Ionicons name="document-text" size={32} color="#fff" />
          </LinearGradient>
          <Text className="text-3xl font-bold text-violet-700">NoteNex</Text>
          <Text className="text-sm text-slate-500 mt-1">
            Sign in to sync your notes
          </Text>
        </View>

        {/* Login Form Card */}
        <View className="bg-white/75 border border-white/80 rounded-3xl p-6">
          {/* Email Input */}
          <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
            Email Address
          </Text>
          <View className="flex-row items-center bg-white rounded-2xl px-4 py-3 mb-4 border border-slate-200/80">
            <Feather name="mail" size={18} color="#94a3b8" className="mr-3" />
            <TextInput
              placeholder="you@example.com"
              placeholderTextColor="#94a3b8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              className="flex-1 text-base text-slate-800"
            />
          </View>

          {/* Password Input */}
          <Text className="text-xs font-semibold text-slate-600 mb-1.5 ml-1">
            Password
          </Text>
          <View className="flex-row items-center bg-white rounded-2xl px-4 py-3 mb-6 border border-slate-200/80">
            <Feather name="lock" size={18} color="#94a3b8" className="mr-3" />
            <TextInput
              placeholder="••••••••"
              placeholderTextColor="#94a3b8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              className="flex-1 text-base text-slate-800"
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={10}
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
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
              className="py-4 rounded-2xl items-center justify-center"
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-bold text-base">Sign In</Text>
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
