import { deleteNote, updateNote } from "@/api/noteApi";
import SummarizeModal from "@/components/SummarizeModal";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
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

export default function NoteDetail() {
  const router = useRouter();
  const { id, title, content } = useLocalSearchParams<{
    id: string;
    title?: string;
    content?: string;
  }>();

  const [noteTitle, setNoteTitle] = useState(title || "");
  const [noteContent, setNoteContent] = useState(content || "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [summaryModalVisible, setSummaryModalVisible] = useState(false);

  const handleOpenSummarize = () => {
    if (!content || content.trim().length < 20) {
      Alert.alert(
        "Note Too Short",
        "Please write at least 20 characters before summarizing with AI.",
      );
      return;
    }
    setSummaryModalVisible(true);
  };

  const handleAppendSummary = (formattedSummary: string) => {
    setNoteContent((prev) => `${prev.trim()}\n\n---\n${formattedSummary}`);
  };

  const handleUpdate = async () => {
    if (!noteTitle.trim() || !noteContent.trim()) {
      Alert.alert("Missing Fields", "Title and content cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      await updateNote(String(id), noteTitle.trim(), noteContent.trim());
      router.back();
    } catch (error: any) {
      console.error(
        "Update Note Error:",
        error.response?.data || error.message,
      );
      const errorMsg =
        error.response?.data?.msg ||
        error.response?.data?.message ||
        "Failed to update note.";
      Alert.alert("Error", errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Note", "Are you sure you want to delete this note?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setDeleting(true);
          try {
            await deleteNote(String(id));
            router.back();
          } catch (error: any) {
            console.error(
              "Delete Note Error:",
              error.response?.data || error.message,
            );
            Alert.alert("Error", "Failed to delete note.");
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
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
          {/* Back Button */}
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.7}
            className="w-11 h-11 rounded-full bg-white/70 border border-white/80 justify-center items-center"
          >
            <Feather name="arrow-left" size={22} color="#334155" />
          </TouchableOpacity>

          <Text className="text-lg font-bold text-slate-800">Edit Note</Text>

          {/* Right Actions: Delete & Save */}
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={handleDelete}
              activeOpacity={0.7}
              className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 justify-center items-center"
            >
              <Feather name="trash-2" size={18} color="#ef4444" />
            </TouchableOpacity>

            <TouchableOpacity onPress={handleUpdate} activeOpacity={0.8}>
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="px-4 py-2.5 rounded-xl flex-row items-center gap-1.5"
              >
                <Feather name="check" size={18} color="#fff" />
                <Text className="text-white font-bold text-sm">Save</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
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
              value={noteTitle}
              onChangeText={setNoteTitle}
              className="text-2xl font-bold text-slate-800 mb-4 pb-3 border-b border-slate-200/70"
            />

            <TextInput
              placeholder="Write your note..."
              placeholderTextColor="#94a3b8"
              value={noteContent}
              onChangeText={setNoteContent}
              multiline
              textAlignVertical="top"
              className="flex-1 text-base text-slate-700 leading-6 min-h-[350px]"
            />
          </View>
        </ScrollView>

        {/* Bottom AI Assist Toolbar */}
        <View className="px-5 py-3 flex-row justify-between items-center">
          <Text className="text-xs text-slate-500 font-medium">
            {noteContent.length} characters
          </Text>

          <TouchableOpacity
            activeOpacity={0.8}
            className="flex-row items-center gap-2 bg-white/80 border border-violet-200 px-4 py-2.5 rounded-full"
            onPress={handleOpenSummarize}
          >
            <Ionicons name="sparkles" size={16} color="#8b5cf6" />
            <Text className="text-sm font-semibold text-violet-700">
              AI Summarize
            </Text>
          </TouchableOpacity>
          <SummarizeModal
            visible={summaryModalVisible}
            title={noteTitle}
            content={noteContent}
            onClose={() => setSummaryModalVisible(false)}
            onAppendToNote={handleAppendSummary}
            onUnauthorized={() => {
              setSummaryModalVisible(false);
              router.push("/login");
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
