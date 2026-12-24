import { generateNoteWithAI } from "@/api/aiApi";
import { createNote } from "@/api/noteApi";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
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

interface AiAssistModalProps {
  visible: boolean;
  onClose: () => void;
  initialPrompt?: string;
  onNoteSaved: () => void;
  onRequireAuth: (pendingPrompt: string) => void | Promise<void>;
}

const QUICK_PROMPTS = [
  "Weekly study schedule",
  "Meeting agenda template",
  "Monthly budget breakdown",
  "Daily morning routine checklist",
  "2-day trip plan to Ella",
  "7-day beginner workout plan",
  "Travel packing checklist",
  "Project launch checklist",
];

export default function AiAssistModal({
  visible,
  onClose,
  initialPrompt = "",
  onNoteSaved,
  onRequireAuth,
}: AiAssistModalProps) {
  const insets = useSafeAreaInsets();
  const [prompt, setPrompt] = useState(initialPrompt);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [generated, setGenerated] = useState<{
    title: string;
    content: string;
  } | null>(null);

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

  // Check login status and reset prompt when modal opens
  useEffect(() => {
    if (!visible) return;
    let active = true;

    const checkLoginStatus = async () => {
      try {
        const token = await AsyncStorage.getItem("userToken");
        if (active) setIsLoggedIn(Boolean(token));
      } catch (error) {
        console.error("AI Login Status Error:", error);
        if (active) {
          Alert.alert("Error", "Unable to check your sign-in status.");
        }
      }
    };

    void checkLoginStatus();
    return () => {
      active = false;
    };
  }, [visible, initialPrompt]);

  const requireAuthentication = async (
    query: string,
    clearInvalidToken = false,
  ) => {
    try {
      if (clearInvalidToken) {
        await AsyncStorage.removeItem("userToken");
      }
      setIsLoggedIn(false);
      await onRequireAuth(query);
    } catch (error) {
      console.error("AI Authentication Handoff Error:", error);
      Alert.alert("Error", "Unable to continue to sign in. Please try again.");
    }
  };

  const handleGenerate = async (customPrompt?: string) => {
    const query = (customPrompt ?? prompt).trim();
    if (!query) return;

    let token: string | null;
    try {
      token = await AsyncStorage.getItem("userToken");
    } catch (error) {
      console.error("AI Login Check Error:", error);
      Alert.alert("Error", "Unable to check your sign-in status.");
      return;
    }

    if (!token) {
      await requireAuthentication(query);
      return;
    }

    setLoading(true);
    setGenerated(null);
    try {
      const result = await generateNoteWithAI(query);
      setGenerated(result);
    } catch (error: any) {
      if (error.response?.status === 401) {
        await requireAuthentication(query, true);
        return;
      }
      console.error(
        "AI Generation Error:",
        error.response?.data || error.message,
      );
      Alert.alert("Error", "AI could not generate the note. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNote = async () => {
    if (!generated || saving) return;
    setSaving(true);
    try {
      await createNote(generated.title, generated.content);
      setPrompt("");
      setGenerated(null);
      onNoteSaved();
    } catch (error) {
      Alert.alert("Error", "Failed to save note. Make sure you are signed in.");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setPrompt("");
    setGenerated(null);
    onClose();
  };

  const screenHeight = Dimensions.get("window").height;
  const androidBottomOffset =
    Platform.OS === "android" ? Math.max(0, keyboardHeight) : 0;
  const sheetMaxHeight = Math.max(
    280,
    Math.round(screenHeight * 0.88) - androidBottomOffset,
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(0, 0, 0, 0.45)",
          paddingBottom: androidBottomOffset,
        }}
      >
        <View
          className="bg-white rounded-t-3xl px-5 pt-4 border-t border-slate-100"
          style={{
            maxHeight: sheetMaxHeight,
            paddingBottom:
              keyboardHeight > 0 ? 12 : Math.max(insets.bottom, 16),
          }}
        >
          {/* Top Drag Handle */}
          <View className="w-12 h-1.5 bg-slate-200 rounded-full self-center mb-4" />

          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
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
                <Ionicons name="sparkles" size={18} color="#fff" />
              </LinearGradient>
              <View className="flex-1">
                <Text className="text-lg font-bold text-slate-800">
                  NoteNex AI
                </Text>
                <Text className="text-xs text-slate-500">
                  Generate a smart note from any idea
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              activeOpacity={0.7}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close AI assistant"
              className="w-9 h-9 rounded-full bg-slate-100 justify-center items-center"
            >
              <Feather name="x" size={19} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Guest Hint Banner */}
          {!isLoggedIn && (
            <View className="flex-row items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-3">
              <Feather name="lock" size={14} color="#b45309" />
              <Text className="text-amber-800 text-xs font-medium flex-1">
                Sign in to generate notes with AI. Your prompt will be saved.
              </Text>
            </View>
          )}

          {/* Quick Prompts */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            className="-mx-5 mb-4"
            contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
          >
            {QUICK_PROMPTS.map((item) => (
              <TouchableOpacity
                key={item}
                disabled={loading}
                onPress={() => {
                  setPrompt(item);
                  handleGenerate(item);
                }}
                className="bg-violet-50 border border-violet-200 px-3.5 py-2 rounded-full"
              >
                <Text className="text-xs font-semibold text-violet-700">
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* AI Response Area */}
          <ScrollView
            className="bg-slate-50 border border-slate-200 rounded-2xl p-4 min-h-[140px] max-h-[240px] mb-4"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {loading ? (
              <View className="flex-row items-center gap-2 py-4">
                <ActivityIndicator size="small" color="#8b5cf6" />
                <Text className="text-violet-600 font-medium text-sm">
                  Generating your note...
                </Text>
              </View>
            ) : generated ? (
              <View>
                <Text className="text-base font-bold text-slate-800 mb-2">
                  {generated.title}
                </Text>
                <Text className="text-slate-700 text-sm leading-6">
                  {generated.content}
                </Text>
              </View>
            ) : (
              <Text className="text-slate-400 text-sm leading-5">
                Select a quick prompt above or type an idea below to generate a
                structured note.
              </Text>
            )}
          </ScrollView>

          {/* Save as Note Button */}
          {generated && !loading && (
            <View className="mb-4">
              <TouchableOpacity
                onPress={() => setGenerated(null)}
                activeOpacity={0.8}
                hitSlop={6}
                className="flex-row items-center justify-center gap-1.5 py-2 mb-2"
              >
                <Feather name="arrow-left" size={15} color="#7c3aed" />
                <Text className="text-violet-700 font-semibold text-sm">
                  Back to editing
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveNote}
                disabled={saving}
                activeOpacity={0.85}
                style={{ minHeight: 46 }}
                className={`flex-row items-center justify-center gap-1.5 rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-2.5 ${
                  saving ? "opacity-50" : ""
                }`}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#0e7490" />
                ) : (
                  <>
                    <Feather name="save" size={17} color="#0e7490" />
                    <Text className="text-sm font-semibold text-cyan-700">
                      Save as Note
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Prompt Input Bar */}
          <View className="flex-row items-center bg-slate-100 border border-slate-200/70 rounded-2xl pl-4 pr-2 py-1.5 gap-2">
            <TextInput
              placeholder="Type a note idea..."
              placeholderTextColor="#94a3b8"
              value={prompt}
              onChangeText={(value) => {
                setPrompt(value);
                if (generated) setGenerated(null);
              }}
              editable={!loading}
              className="flex-1 text-base text-slate-800 py-1.5"
            />
            {prompt.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setPrompt("");
                  setGenerated(null);
                }}
                disabled={loading}
                activeOpacity={0.7}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Clear prompt"
              >
                <Feather name="x-circle" size={19} color="#64748b" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => handleGenerate()}
              disabled={loading}
              activeOpacity={0.8}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel="Generate note"
            >
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name="send" size={16} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
