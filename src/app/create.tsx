import { createNote } from "@/api/noteApi";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function CreateNote() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert("Missing Fields", "Please enter both a title and content.");
      return;
    }

    setLoading(true);
    try {
      await createNote(title.trim(), content.trim());
      router.back();
    } catch (error: any) {
      console.error(
        "Create Note Error:",
        error.response?.data || error.message,
      );
      const errorMsg =
        error.response?.data?.msg ||
        error.response?.data?.message ||
        "Failed to save note. Please try again.";
      Alert.alert("Error", errorMsg);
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

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        {/* Top Header */}
        <View
          className="flex-row justify-between items-center px-5 pb-4"
          style={{ paddingTop: Platform.OS === "android" ? 40 : 16 }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.7}
            className="w-11 h-11 rounded-full bg-white/70 border border-white/80 justify-center items-center"
          >
            <Feather name="arrow-left" size={22} color="#334155" />
          </TouchableOpacity>

          <Text className="text-lg font-bold text-slate-800">New Note</Text>

          <TouchableOpacity
            onPress={handleSave}
            activeOpacity={0.8}
            disabled={loading}
          >
            <LinearGradient
              colors={["#06b6d4", "#8b5cf6"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="px-4 py-2.5 rounded-xl flex-row items-center gap-1.5"
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text className="text-white font-bold text-sm">Save</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Note Editor Area */}
        <ScrollView
          className="flex-1 px-5"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="bg-white/70 border border-white/80 rounded-3xl p-5 min-h-[450px]">
            <TextInput
              placeholder="Note Title..."
              placeholderTextColor="#94a3b8"
              value={title}
              onChangeText={setTitle}
              className="text-2xl font-bold text-slate-800 mb-4 pb-3 border-b border-slate-200/70"
            />

            <TextInput
              placeholder="Start typing your thoughts here..."
              placeholderTextColor="#94a3b8"
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              className="flex-1 text-base text-slate-700 leading-6 min-h-[350px]"
            />
          </View>
        </ScrollView>

        {/* Bottom AI Assist Toolbar */}
        <View className="px-5 py-3 flex-row justify-between items-center">
          <Text className="text-xs text-slate-500 font-medium">
            {content.length} characters
          </Text>

          <TouchableOpacity
            activeOpacity={0.8}
            className="flex-row items-center gap-2 bg-white/80 border border-violet-200 px-4 py-2.5 rounded-full"
          >
            <Ionicons name="sparkles" size={16} color="#8b5cf6" />
            <Text className="text-sm font-semibold text-violet-700">
              AI Assist
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
