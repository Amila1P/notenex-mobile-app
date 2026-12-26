import {
  askResourcesWithAI,
  ResourceChatTurn,
  UploadedResource,
  uploadResourcesWithAI,
} from "@/api/aiApi";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppLogo from "./AppLogo";

interface ResourceAssistantModalProps {
  visible: boolean;
  onClose: () => void;
  onSaveNote: (title: string, content: string) => Promise<void>;
  onUnauthorized?: () => void;
}

interface PendingFile {
  uri: string;
  name: string;
  mimeType?: string;
  size?: number;
}

interface LocalSessionResource extends UploadedResource {
  localUri: string;
}

const LOCAL_RESOURCE_DIR = `${FileSystem.documentDirectory}notenex-resources/`;

const persistFileLocally = async (
  file: PendingFile,
  index: number,
): Promise<string> => {
  if (!FileSystem.documentDirectory) return file.uri;

  const dirInfo = await FileSystem.getInfoAsync(LOCAL_RESOURCE_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(LOCAL_RESOURCE_DIR, {
      intermediates: true,
    });
  }

  const safeName = (file.name || `resource-${index + 1}`).replace(
    /[^a-zA-Z0-9._-]/g,
    "_",
  );
  const destUri = `${LOCAL_RESOURCE_DIR}${Date.now()}-${index}-${safeName}`;

  await FileSystem.copyAsync({
    from: file.uri,
    to: destUri,
  });

  return destUri;
};

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  noteTitle?: string;
  referencedFiles?: string[];
}

const QUICK_PROMPTS = [
  "List all tasks & action items as a checklist",
  "Give me all activities & exercises",
  "Summarize the key points",
];

const formatSize = (bytes?: number) => {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function ResourceAssistantModal({
  visible,
  onClose,
  onSaveNote,
  onUnauthorized,
}: ResourceAssistantModalProps) {
  const insets = useSafeAreaInsets();
  const [selectedFiles, setSelectedFiles] = useState<PendingFile[]>([]);
  const [uploadedResources, setUploadedResources] = useState<
    LocalSessionResource[]
  >([]);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const handleAuthError = async (error: any) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem("userToken");
      onUnauthorized?.();
      return true;
    }
    return false;
  };

  const handlePickFiles = async () => {
    setErrorMsg(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "image/*",
          "text/plain",
          "text/csv",
          "text/markdown",
        ],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const picked: PendingFile[] = result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
      }));

      setSelectedFiles((prev) => {
        const merged = [...prev];
        for (const f of picked) {
          if (!merged.some((item) => item.uri === f.uri)) {
            merged.push(f);
          }
        }
        return merged.slice(0, 5);
      });
    } catch {
      setErrorMsg("Could not open file picker. Please try again.");
    }
  };

  const handleRemovePending = (uri: string) => {
    setSelectedFiles((prev) => prev.filter((f) => f.uri !== uri));
  };

  const handleUploadAndRead = async () => {
    if (selectedFiles.length === 0) {
      Alert.alert(
        "No Files Selected",
        "Please upload at least one file first.",
      );
      return;
    }

    setUploading(true);
    setErrorMsg(null);

    try {
      const res = await uploadResourcesWithAI(selectedFiles);

      // Temporary cache file eka app eke permanent documentDirectory ekata copy karanawa
      const persistedResources: LocalSessionResource[] = await Promise.all(
        res.resources.map(async (item, idx) => {
          const picked = selectedFiles[idx];
          const localUri = picked ? await persistFileLocally(picked, idx) : "";
          return { ...item, localUri };
        }),
      );

      setUploadedResources(persistedResources);
      setMessages([
        {
          id: `welcome-${Date.now()}`,
          role: "assistant",
          text: res.message,
        },
      ]);
      setSavedIds({});
    } catch (error: any) {
      if (await handleAuthError(error)) return;
      setErrorMsg(
        error.response?.data?.msg ||
          "Could not read uploaded files. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleAsk = async (promptOverride?: string) => {
    const cleanQ = (promptOverride ?? question).trim();
    if (!cleanQ || asking || uploadedResources.length === 0) return;

    setErrorMsg(null);
    setQuestion("");

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: cleanQ,
    };

    const history: ResourceChatTurn[] = messages
      .filter((m) => !m.id.startsWith("welcome-"))
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setAsking(true);

    try {
      const res = await askResourcesWithAI(
        uploadedResources.map((r) => r.id),
        cleanQ,
        history,
      );

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        text: res.answer,
        noteTitle: res.noteTitle,
        referencedFiles: res.referencedFiles,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (error: any) {
      if (await handleAuthError(error)) return;
      setErrorMsg(
        error.response?.data?.msg ||
          "Could not get an answer from your resources. Please try again.",
      );
    } finally {
      setAsking(false);
    }
  };

  const buildNoteContent = (msg: ChatMessage) => {
    const matched = uploadedResources.filter(
      (r) =>
        !msg.referencedFiles?.length ||
        msg.referencedFiles.some(
          (name) => name.toLowerCase() === r.originalName.toLowerCase(),
        ),
    );
    const listToLink = matched.length > 0 ? matched : uploadedResources;
    const linksBlock = listToLink
      .filter((f) => f.localUri)
      .map(
        (f) =>
          `File: ${f.originalName}\nType: ${f.mimeType || "application/octet-stream"}\nLocal: ${f.localUri}`,
      )
      .join("\n\n");

    if (!linksBlock) return msg.text;
    return `${msg.text}\n\n---\nSource Resources:\n${linksBlock}`;
  };

  const handleCopy = async (msg: ChatMessage) => {
    await Clipboard.setStringAsync(msg.text);
    setCopiedId(msg.id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddToNote = async (msg: ChatMessage) => {
    if (savingId || savedIds[msg.id]) return;

    setSavingId(msg.id);
    setErrorMsg(null);
    try {
      const finalTitle =
        msg.noteTitle ||
        `${uploadedResources[0]?.originalName || "Resource"} — Notes`;
      const finalContent = buildNoteContent(msg);
      await onSaveNote(finalTitle, finalContent);
      setSavedIds((prev) => ({ ...prev, [msg.id]: true }));
    } catch (error: any) {
      if (await handleAuthError(error)) return;
      setErrorMsg("Failed to save note. Please try again.");
    } finally {
      setSavingId(null);
    }
  };

  const handleResetSession = () => {
    setUploadedResources([]);
    setSelectedFiles([]);
    setMessages([]);
    setQuestion("");
    setSavedIds({});
    setErrorMsg(null);
  };

  const screenHeight = Dimensions.get("window").height;
  const androidBottomOffset =
    Platform.OS === "android" ? Math.max(0, keyboardHeight) : 0;
  const cardMaxHeight = Math.max(
    300,
    Math.round(screenHeight * 0.88) - androidBottomOffset - insets.top,
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          backgroundColor: "rgba(15, 23, 42, 0.55)",
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: Math.max(insets.top, 16),
          paddingBottom:
            androidBottomOffset > 0
              ? androidBottomOffset + 12
              : Math.max(insets.bottom, 16),
        }}
      >
        <View
          className="bg-white w-full rounded-3xl p-5 border border-slate-100"
          style={{ maxHeight: cardMaxHeight, maxWidth: 460 }}
        >
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-row items-center gap-2.5 flex-1">
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <AppLogo size={24} />
              </LinearGradient>
              <View className="flex-1">
                <Text className="text-lg font-bold text-slate-800">
                  Resource AI
                </Text>
                <Text className="text-xs text-slate-500">
                  Upload materials & extract tasks or answers
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close resource assistant"
              className="w-9 h-9 rounded-full bg-slate-100 justify-center items-center"
            >
              <Feather name="x" size={19} color="#475569" />
            </TouchableOpacity>
          </View>

          {errorMsg && (
            <View className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-3 flex-row items-center gap-2">
              <Feather name="alert-circle" size={15} color="#dc2626" />
              <Text className="text-red-700 text-xs flex-1">{errorMsg}</Text>
            </View>
          )}

          {/* STEP 1: Upload View */}
          {uploadedResources.length === 0 ? (
            <View>
              <TouchableOpacity
                onPress={handlePickFiles}
                activeOpacity={0.8}
                disabled={uploading}
                className="border-2 border-dashed border-violet-300 bg-violet-50/50 rounded-2xl p-6 items-center justify-center mb-4"
              >
                <View className="w-12 h-12 rounded-2xl bg-violet-100 items-center justify-center mb-3">
                  <Feather name="upload-cloud" size={24} color="#7c3aed" />
                </View>
                <Text className="text-sm font-bold text-slate-800 mb-1">
                  Upload your resources
                </Text>
                <Text className="text-xs text-slate-500 text-center">
                  Lecture notes, PDFs, meeting agendas, images or TXT/CSV (up to
                  5 files, 20MB each)
                </Text>
              </TouchableOpacity>

              {selectedFiles.length > 0 && (
                <ScrollView
                  style={{ maxHeight: 150 }}
                  className="mb-4"
                  showsVerticalScrollIndicator={false}
                >
                  <View className="gap-2">
                    {selectedFiles.map((file) => (
                      <View
                        key={file.uri}
                        className="flex-row items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                      >
                        <View className="flex-row items-center gap-2 flex-1 mr-2">
                          <Feather name="file-text" size={16} color="#6366f1" />
                          <View className="flex-1">
                            <Text
                              className="text-xs font-semibold text-slate-700"
                              numberOfLines={1}
                            >
                              {file.name}
                            </Text>
                            {!!file.size && (
                              <Text className="text-[11px] text-slate-400">
                                {formatSize(file.size)}
                              </Text>
                            )}
                          </View>
                        </View>
                        <TouchableOpacity
                          onPress={() => handleRemovePending(file.uri)}
                          disabled={uploading}
                          activeOpacity={0.7}
                          hitSlop={10}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${file.name}`}
                        >
                          <Feather name="x-circle" size={18} color="#94a3b8" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}

              <TouchableOpacity
                onPress={handleUploadAndRead}
                disabled={uploading || selectedFiles.length === 0}
                activeOpacity={0.85}
                style={{ opacity: selectedFiles.length === 0 ? 0.5 : 1 }}
              >
                <LinearGradient
                  colors={["#06b6d4", "#8b5cf6"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingVertical: 13,
                    borderRadius: 16,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                >
                  {uploading ? (
                    <>
                      <ActivityIndicator size="small" color="#fff" />
                      <Text className="text-white font-bold text-sm">
                        Reading {selectedFiles.length} file(s)...
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="sparkles" size={17} color="#fff" />
                      <Text className="text-white font-bold text-sm">
                        Read with AI
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            /* STEP 2: Interactive Resource Q&A View */
            <View style={{ flexShrink: 1 }}>
              {/* Loaded files bar */}
              <View className="flex-row items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 mb-3">
                <Text
                  className="text-xs font-semibold text-slate-700 flex-1 mr-2"
                  numberOfLines={1}
                >
                  {uploadedResources.length} loaded:{" "}
                  {uploadedResources.map((r) => r.originalName).join(", ")}
                </Text>
                <TouchableOpacity
                  onPress={handleResetSession}
                  activeOpacity={0.7}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Change files"
                  className="flex-row items-center gap-1"
                >
                  <Feather name="arrow-left" size={13} color="#7c3aed" />
                  <Text className="text-xs font-bold text-violet-600">
                    Change Files
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Conversation Area */}
              <ScrollView
                ref={scrollRef}
                onContentSizeChange={() =>
                  scrollRef.current?.scrollToEnd({ animated: true })
                }
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 300, flexShrink: 1 }}
                className="mb-3"
              >
                <View className="gap-3">
                  {messages.map((msg) => {
                    const isUser = msg.role === "user";
                    const canSave = !isUser && !!msg.noteTitle;

                    return (
                      <View
                        key={msg.id}
                        className={`rounded-2xl p-3.5 ${
                          isUser
                            ? "bg-violet-600 self-end max-w-[88%]"
                            : "bg-slate-50 border border-slate-200/80 self-stretch"
                        }`}
                      >
                        {canSave && (
                          <Text className="text-[11px] font-bold text-violet-600 mb-1.5">
                            Note Title: {msg.noteTitle}
                          </Text>
                        )}

                        <Text
                          className={`text-sm leading-5 ${
                            isUser ? "text-white" : "text-slate-800"
                          }`}
                        >
                          {msg.text}
                        </Text>

                        {canSave && (
                          <View className="flex-row gap-2 mt-3 pt-2.5 border-t border-slate-200">
                            <TouchableOpacity
                              onPress={() => handleCopy(msg)}
                              className="flex-1 flex-row items-center justify-center gap-1.5 bg-white border border-slate-200 py-2 rounded-xl"
                            >
                              <Feather
                                name={copiedId === msg.id ? "check" : "copy"}
                                size={14}
                                color={
                                  copiedId === msg.id ? "#16a34a" : "#334155"
                                }
                              />
                              <Text
                                className={`text-xs font-semibold ${
                                  copiedId === msg.id
                                    ? "text-green-600"
                                    : "text-slate-700"
                                }`}
                              >
                                {copiedId === msg.id ? "Copied" : "Copy"}
                              </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              onPress={() => handleAddToNote(msg)}
                              disabled={
                                savingId === msg.id || !!savedIds[msg.id]
                              }
                              className="flex-1"
                            >
                              <LinearGradient
                                colors={
                                  savedIds[msg.id]
                                    ? ["#16a34a", "#15803d"]
                                    : ["#06b6d4", "#8b5cf6"]
                                }
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={{
                                  paddingVertical: 8,
                                  borderRadius: 12,
                                  flexDirection: "row",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  gap: 6,
                                }}
                              >
                                {savingId === msg.id ? (
                                  <ActivityIndicator
                                    size="small"
                                    color="#fff"
                                  />
                                ) : (
                                  <Feather
                                    name={
                                      savedIds[msg.id]
                                        ? "check-circle"
                                        : "file-plus"
                                    }
                                    size={14}
                                    color="#fff"
                                  />
                                )}
                                <Text className="text-white text-xs font-bold">
                                  {savedIds[msg.id]
                                    ? "Added to Notes"
                                    : "Add to Note"}
                                </Text>
                              </LinearGradient>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    );
                  })}

                  {asking && (
                    <View className="flex-row items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
                      <ActivityIndicator size="small" color="#8b5cf6" />
                      <Text className="text-xs text-violet-600 font-medium">
                        Analyzing your resource(s)...
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>

              {/* Quick Suggestions */}
              {messages.length <= 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  className="mb-3"
                  contentContainerStyle={{ gap: 8 }}
                >
                  {QUICK_PROMPTS.map((chip) => (
                    <TouchableOpacity
                      key={chip}
                      onPress={() => handleAsk(chip)}
                      disabled={asking}
                      className="bg-violet-50 border border-violet-200 px-3.5 py-2 rounded-full"
                    >
                      <Text className="text-xs font-medium text-violet-700">
                        {chip}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              {/* Question Input */}
              <View className="flex-row items-center gap-2">
                <TextInput
                  value={question}
                  onChangeText={setQuestion}
                  placeholder="Ask anything or request tasks..."
                  placeholderTextColor="#94a3b8"
                  editable={!asking}
                  multiline
                  style={{ maxHeight: 80, minHeight: 44 }}
                  className="flex-1 bg-slate-100 border border-slate-200/70 rounded-2xl px-4 py-2.5 text-sm text-slate-800"
                />
                <TouchableOpacity
                  onPress={() => handleAsk()}
                  disabled={asking || !question.trim()}
                  activeOpacity={0.85}
                  style={{ opacity: asking || !question.trim() ? 0.5 : 1 }}
                >
                  <LinearGradient
                    colors={["#06b6d4", "#8b5cf6"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="send" size={18} color="#fff" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
