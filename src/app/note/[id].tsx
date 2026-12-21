import { deleteNote, updateNote } from "@/api/noteApi";
import PolishModal from "@/components/PolishModal";
import SummarizeModal from "@/components/SummarizeModal";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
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

  const attachedFiles = (() => {
    if (!content) return [];
    const regex =
      /File:\s*(.+)\r?\nType:\s*(.+)\r?\nLocal:\s*((?:file|content):\/\/[^\r\n]+)/g;
    const found: { name: string; mimeType: string; uri: string }[] = [];
    let match: RegExpExecArray | null;

    while ((match = regex.exec(content)) !== null) {
      found.push({
        name: match[1].trim(),
        mimeType: match[2].trim(),
        uri: match[3].trim(),
      });
    }
    return found;
  })();

  const handleOpenResourceFile = async (file: {
    name: string;
    mimeType: string;
    uri: string;
  }) => {
    try {
      const info = await FileSystem.getInfoAsync(file.uri);
      if (!info.exists) {
        Alert.alert(
          "File Not Found on Device",
          "This document is not available on this device (it may have been deleted, or the note was created on another phone).",
        );
        return;
      }

      if (Platform.OS === "android") {
        const contentUri = await FileSystem.getContentUriAsync(file.uri);
        await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
          data: contentUri,
          flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
          type: file.mimeType || "*/*",
        });
        return;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: file.mimeType || undefined,
          dialogTitle: file.name,
        });
      }
    } catch {
      // Not Available  PDF/file viewer on device , give share/open option
      try {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(file.uri, {
            mimeType: file.mimeType || undefined,
            dialogTitle: file.name,
          });
        } else {
          Alert.alert(
            "Cannot Open File",
            "Please make sure you have a compatible viewer app installed (e.g., a PDF reader).",
          );
        }
      } catch {
        Alert.alert(
          "Cannot Open File",
          "Unable to open this file on your device.",
        );
      }
    }
  };

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [summaryModalVisible, setSummaryModalVisible] = useState(false);
  const [polishModalVisible, setPolishModalVisible] = useState(false);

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

  const handleOpenPolish = () => {
    if (!content || content.trim().length < 10) {
      Alert.alert(
        "Note Too Short",
        "Please write at least 10 characters before polishing with AI.",
      );
      return;
    }
    setPolishModalVisible(true);
  };

  const handleReplaceWithPolished = (polishedText: string) => {
    setNoteContent(polishedText);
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

        {attachedFiles.length > 0 && (
          <View className="mt-3 gap-2">
            <Text className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Source Files (Saved on Device)
            </Text>
            {attachedFiles.map((file) => (
              <TouchableOpacity
                key={file.uri}
                onPress={() => handleOpenResourceFile(file)}
                activeOpacity={0.8}
                className="flex-row items-center justify-between bg-cyan-50 border border-cyan-200 rounded-2xl px-4 py-3"
              >
                <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                  <Feather name="file-text" size={16} color="#0e7490" />
                  <Text
                    className="text-sm font-semibold text-cyan-900 flex-1"
                    numberOfLines={1}
                  >
                    Open: {file.name}
                  </Text>
                </View>
                <Feather name="external-link" size={16} color="#0e7490" />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Bottom AI Assist Toolbar */}
        <View
          style={{
            position: "absolute",
            bottom: 24,
            left: 20,
            right: 20,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text className="text-xs text-slate-500 font-medium">
            {noteContent.length} characters
          </Text>

          <View className="flex-column items-center gap-3">
            {/*Polish Button*/}
            <TouchableOpacity
              onPress={handleOpenPolish}
              activeOpacity={0.85}
              className="flex-row items-center gap-1.5 bg-white border border-violet-200 px-4 py-3 rounded-full"
              style={{ elevation: 8 }}
            >
              <Feather name="edit-3" size={16} color="#7c3aed" />
              <Text className="text-violet-700 font-semiold text-sm">
                Polish
              </Text>
            </TouchableOpacity>

            {/* Summarize Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              className="flex-row items-center gap-1.5 bg-white border border-violet-200 px-4 py-3 rounded-full"
              onPress={handleOpenSummarize}
              style={{ elevation: 8 }}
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

            <PolishModal
              visible={polishModalVisible}
              content={noteContent}
              onClose={() => setPolishModalVisible(false)}
              onReplaceNote={handleReplaceWithPolished}
              onUnauthorized={() => {
                setPolishModalVisible(false);
                router.push("/login");
              }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
