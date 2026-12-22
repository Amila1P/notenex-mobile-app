import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface WelcomeViewProps {
  onLoginPress: () => void;
  onRegisterPress?: () => void;
  // Pass your GIF, Lottie animation, or Video component here later
  mediaSlot?: ReactNode;
}

export default function WelcomeView({
  onLoginPress,
  onRegisterPress,
  mediaSlot,
}: WelcomeViewProps) {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "space-between",
          paddingHorizontal: 24,
          paddingVertical: 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Brand Section */}
        <View className="items-center mt-2">
          <LinearGradient
            colors={["#06b6d4", "#8b5cf6"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 68,
              height: 68,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <Ionicons name="sparkles" size={30} color="#ffffff" />
          </LinearGradient>

          <Text className="text-3xl font-bold text-slate-900 tracking-tight">
            NoteNex
          </Text>
          <Text className="text-sm text-slate-500 text-center mt-2 leading-5 max-w-[280px]">
            Write smarter, organize faster, and unlock insights from your notes
            and resources with AI.
          </Text>
        </View>

        {/* Empty Feature Highlights Media Slot */}
        <View className="my-8">
          <View
            className={`w-full rounded-3xl overflow-hidden ${
              mediaSlot
                ? "bg-slate-900"
                : "bg-slate-50 border border-dashed border-violet-200 items-center justify-center"
            }`}
            style={mediaSlot ? { aspectRatio: 16 / 9 } : { height: 300 }}
          >
            {mediaSlot ? (
              mediaSlot
            ) : (
              <View className="items-center px-6">
                <View className="w-12 h-12 rounded-2xl bg-violet-100 items-center justify-center mb-3">
                  <Feather name="play-circle" size={24} color="#7c3aed" />
                </View>
                <Text className="text-xs font-medium text-slate-400 text-center">
                  Feature highlights animation area
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Bottom Action Buttons */}
        <View className="gap-3 mb-2">
          <TouchableOpacity onPress={onLoginPress} activeOpacity={0.85}>
            <LinearGradient
              colors={["#06b6d4", "#8b5cf6"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                paddingVertical: 15,
                borderRadius: 18,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <Text className="text-white font-bold text-base">
                Get Started / Log In
              </Text>
              <Feather name="arrow-right" size={18} color="#ffffff" />
            </LinearGradient>
          </TouchableOpacity>

          {onRegisterPress && (
            <TouchableOpacity
              onPress={onRegisterPress}
              activeOpacity={0.8}
              className="py-3.5 rounded-2xl border border-slate-200 bg-slate-50 items-center justify-center"
            >
              <Text className="text-slate-700 font-semibold text-sm">
                Create New Account
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
