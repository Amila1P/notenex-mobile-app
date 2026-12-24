import { archiveNote, deleteNote, updateNote } from "@/api/noteApi";
import BackButton from "@/components/BackButton";
import PolishModal from "@/components/PolishModal";
import SummarizeModal from "@/components/SummarizeModal";
import { formatNoteDetailTimestamp } from "@/utils/groupNotesByDate";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const getSingleParam = (value?: string | string[]): string => {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
};

export default function NoteDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, title, content, updatedAt, createdAt } = useLocalSearchParams<{
    id: string;
    title?: string;
    content?: string;
    updatedAt?: string;
    createdAt?: string;
  }>();

  const [noteTitle, setNoteTitle] = useState(title || "");
  const [noteContent, setNoteContent] = useState(content || "");
  const [savedTimestamp, setSavedTimestamp] = useState(
    () => getSingleParam(updatedAt) || getSingleParam(createdAt),
  );
  const formattedTimestamp = formatNoteDetailTimestamp(savedTimestamp);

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
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);
  const hasChanges =
    noteTitle !== (title || "") || noteContent !== (content || "");

  const leaveScreen = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [router]);

  const handleBack = useCallback(() => {
    if (hasChanges) {
      Alert.alert("Discard changes?", "Your edits have not been saved.", [
        { text: "Keep Editing", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: leaveScreen,
        },
      ]);
      return;
    }

    leaveScreen();
  }, [hasChanges, leaveScreen]);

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

  const handleOpenSummarize = () => {
    if (!noteContent || noteContent.trim().length < 20) {
      Alert.alert(
        "Note Too Short",
        "Please write at least 20 characters before summarizing with AI.",
      );
      return;
    }
    setSummaryModalVisible(true);
  };

  const handleOpenPolish = () => {
    if (!noteContent || noteContent.trim().length < 10) {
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
      const updated = await updateNote(
        String(id),
        noteTitle.trim(),
        noteContent.trim(),
      );
      if (updated?.updatedAt || updated?.createdAt) {
        setSavedTimestamp(updated.updatedAt || updated.createdAt);
      }
      leaveScreen();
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

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(`${noteTitle}\n\n${noteContent}`);
      Alert.alert("Copied", "Note copied to clipboard.");
    } catch (error) {
      console.error("Copy Note Error:", error);
      Alert.alert("Error", "Unable to copy this note.");
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: noteTitle,
        message: `${noteTitle}\n\n${noteContent}`,
      });
    } catch (error) {
      console.error("Share Note Error:", error);
      Alert.alert("Error", "Unable to share this note.");
    }
  };

  const handleArchive = () => {
    Alert.alert("Archive Note", "Move this note to your archive?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Archive",
        onPress: async () => {
          try {
            await archiveNote(String(id));
            leaveScreen();
          } catch (error) {
            console.error("Archive Note Error:", error);
            Alert.alert("Error", "Failed to archive note.");
          }
        },
      },
    ]);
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
            leaveScreen();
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
    <SafeAreaView className="flex-1 bg-slate-50" edges={["top", "left", "right"]}>
      {/* Background Gradient */}
      <LinearGradient
        colors={["#e0f2fe", "#fdf4ff", "#e0e7ff"]}
        style={StyleSheet.absoluteFill}
      />

      {/* Pinned Top Header */}
      <View className="flex-row justify-between items-center px-5 pt-2 pb-4 relative">
        <BackButton onPress={handleBack} />

        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          className="justify-center items-center pb-2"
        >
          <Text className="text-lg font-bold text-slate-800">Edit Note</Text>
        </View>

        <TouchableOpacity
          onPress={handleUpdate}
          activeOpacity={0.8}
          disabled={saving}
          hitSlop={8}
          style={{ minHeight: 40 }}
          className={`flex-row items-center justify-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3.5 ${
            saving ? "opacity-50" : ""
          }`}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#0e7490" />
          ) : (
            <Feather name="save" size={16} color="#0e7490" />
          )}
          <Text className="text-sm font-semibold text-cyan-700">Save</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 56 : 0}
        style={{ flex: 1 }}
      >
        {/* Note Editor Area */}
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View className="flex-row flex-wrap justify-between gap-y-2 mb-4">
            <TouchableOpacity
              onPress={handleCopy}
              activeOpacity={0.8}
              hitSlop={6}
              className="w-[48%] min-h-11 flex-row items-center justify-center gap-2 bg-white border border-slate-200 rounded-xl"
            >
              <Feather name="copy" size={15} color="#334155" />
              <Text className="text-xs font-semibold text-slate-700">
                Copy Note
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShare}
              activeOpacity={0.8}
              hitSlop={6}
              className="w-[48%] min-h-11 flex-row items-center justify-center gap-2 bg-white border border-slate-200 rounded-xl"
            >
              <Feather name="share-2" size={15} color="#334155" />
              <Text className="text-xs font-semibold text-slate-700">
                Share
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleArchive}
              activeOpacity={0.8}
              hitSlop={6}
              className="w-[48%] min-h-11 flex-row items-center justify-center gap-2 bg-violet-50 border border-violet-200 rounded-xl"
            >
              <Feather name="archive" size={15} color="#7c3aed" />
              <Text className="text-xs font-semibold text-violet-700">
                Archive
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDelete}
              activeOpacity={0.8}
              hitSlop={6}
              className="w-[48%] min-h-11 flex-row items-center justify-center gap-2 bg-red-50 border border-red-200 rounded-xl"
            >
              <Feather name="trash-2" size={15} color="#ef4444" />
              <Text className="text-xs font-semibold text-red-600">Delete</Text>
            </TouchableOpacity>
          </View>

          <View
            className="flex-1 bg-white border border-slate-200/80 rounded-3xl px-5 py-4 min-h-[340px]"
            style={{
              shadowColor: "#0f172a",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <TextInput
              placeholder="Note Title..."
              placeholderTextColor="#94a3b8"
              value={noteTitle}
              onChangeText={setNoteTitle}
              className="text-2xl font-bold text-slate-800 mb-3 pb-3 border-b border-slate-200/80"
            />

            {formattedTimestamp && (
              <View className="flex-row items-center gap-1.5 mb-3">
                <Feather name="clock" size={13} color="#94a3b8" />
                <Text
                  className="text-xs text-slate-400 font-medium"
                  style={{ flexShrink: 1 }}
                  numberOfLines={1}
                >
                  {formattedTimestamp}
                </Text>
              </View>
            )}

            <TextInput
              placeholder="Write your note..."
              placeholderTextColor="#94a3b8"
              value={noteContent}
              onChangeText={setNoteContent}
              multiline
              textAlignVertical="top"
              className="flex-1 text-base text-slate-700 leading-6 min-h-[260px]"
            />
          </View>
          {attachedFiles.length > 0 && (
            <View className="mt-4 mb-2 gap-2">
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
        </ScrollView>

        {/* Bottom AI Assist Toolbar */}
        <View
          className="px-5 pt-3 flex-row items-center justify-between gap-2"
          style={{
            paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 14),
          }}
        >
          <Text className="text-xs text-slate-500 font-medium">
            {noteContent.length} characters
          </Text>

          <View className="flex-row items-center gap-2">
            {/* Polish Button */}
            <TouchableOpacity
              onPress={handleOpenPolish}
              activeOpacity={0.85}
              hitSlop={4}
              className="flex-row items-center justify-center gap-1.5 bg-white border border-violet-200 px-3.5 rounded-full"
              style={{
                minHeight: 42,
                shadowColor: "#0f172a",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.06,
                shadowRadius: 6,
                elevation: 3,
              }}
            >
              <Feather name="edit-3" size={15} color="#7c3aed" />
              <Text className="text-violet-700 font-semibold text-sm">
                Polish
              </Text>
            </TouchableOpacity>

            {/* Summarize Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              hitSlop={4}
              className="flex-row items-center justify-center gap-1.5 bg-white border border-violet-200 px-3.5 rounded-full"
              onPress={handleOpenSummarize}
              style={{
                minHeight: 42,
                shadowColor: "#0f172a",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.06,
                shadowRadius: 6,
                elevation: 3,
              }}
            >
              <Ionicons name="sparkles" size={15} color="#8b5cf6" />
              <Text className="text-sm font-semibold text-violet-700">
                AI Summarize
              </Text>
            </TouchableOpacity>
          </View>
        </View>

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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
