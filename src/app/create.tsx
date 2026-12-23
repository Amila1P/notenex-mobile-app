import { createNote } from "@/api/noteApi";
import AiAssistModal from "@/components/AiAssistModal";
import BackButton from "@/components/BackButton";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreateNote() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiModalVisible, setAiModalVisible] = useState(false);

  const handleBack = useCallback(() => {
    if (title.trim() || content.trim()) {
      Alert.alert("Discard changes?", "Your note has not been saved.", [
        { text: "Keep Editing", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            if (router.canGoBack()) router.back();
            else router.replace("/");
          },
        },
      ]);
      return;
    }

    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [content, router, title]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        handleBack();
        return true;
      },
    );

    return () => subscription.remove();
  }, [handleBack]);

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert("Missing Fields", "Please enter both a title and content.");
      return;
    }

    setLoading(true);
    try {
      await createNote(title.trim(), content.trim());
      if (router.canGoBack()) router.back();
      else router.replace("/");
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
        <View className="flex-row justify-between items-center px-5 pt-2 pb-4">
          <BackButton onPress={handleBack} />

          <Text className="text-lg font-bold text-slate-800">New Note</Text>

          <TouchableOpacity
            onPress={handleSave}
            activeOpacity={0.8}
            disabled={loading}
            hitSlop={8}
            className={`flex-row items-center justify-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2`}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#0e7490" />
            ) : (
              <Feather name="save" size={18} color="#0e7490" />
            )}
            <Text className="text-sm font-semibold text-cyan-700">Save</Text>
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
            onPress={() => setAiModalVisible(true)}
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
      <AiAssistModal
        visible={aiModalVisible}
        onClose={() => setAiModalVisible(false)}
        onNoteSaved={() => {
          setAiModalVisible(false);
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
        onRequireAuth={async (pendingPrompt) => {
          try {
            await AsyncStorage.setItem("pendingAiPrompt", pendingPrompt);
            setAiModalVisible(false);
            router.push("/login");
          } catch (error) {
            console.error("Save Pending AI Prompt Error:", error);
            Alert.alert(
              "Error",
              "Unable to save your prompt. Please try again.",
            );
          }
        }}
      />
    </SafeAreaView>
  );
}
