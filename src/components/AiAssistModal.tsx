import { generateNoteWithAI } from "@/api/aiApi";
import { createNote } from "@/api/noteApi";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface AiAssistModalProps {
  visible: boolean;
  onClose: () => void;
  initialPrompt?: string;
  onNoteSaved: () => void;
}

const QUICK_PROMPTS = [
  "Study plan for final exams",
  "Monthly budget breakdown",
  "Meeting agenda template",
  "React Native interview checklist",
  "7-day beginner workout plan",
];

export default function AiAssistModal({
  visible,
  onClose,
  initialPrompt = "",
  onNoteSaved,
}: AiAssistModalProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generated, setGenerated] = useState<{
    title: string;
    content: string;
  } | null>(null);

  const handleGenerate = async (customPrompt?: string) => {
    const query = (customPrompt ?? prompt).trim();
    if (!query) return;

    setLoading(true);
    setGenerated(null);
    try {
      const result = await generateNoteWithAI(query);
      setGenerated(result);
    } catch (error) {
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
        }}
      >
        <View
          className="bg-white rounded-t-3xl p-5 max-h-[85%] border-t border-white/80"
          style={{ maxHeight: "85%" }}
        >
          {/* Top Drag Handle */}
          <View className="w-12 h-1.5 bg-slate-200 rounded-full self-center mb-4" />

          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-row items-center gap-2">
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                className="w-9 h-9 rounded-xl justify-center items-center"
              >
                <Ionicons name="sparkles" size={18} color="#fff" />
              </LinearGradient>
              <View>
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
              className="w-9 h-9 rounded-full bg-slate-100 justify-center items-center"
            >
              <Feather name="x" size={20} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Quick Prompts */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
          >
            <View className="flex-row gap-2">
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
            </View>
          </ScrollView>

          {/* AI Response Area */}
          <ScrollView
            className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 min-h-[160px] max-h-[260px] mb-4"
            showsVerticalScrollIndicator={false}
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
              <Text className="text-slate-400 text-sm">
                Select a quick prompt above or type an idea below to generate a
                structured note.
              </Text>
            )}
          </ScrollView>

          {/* Save as Note Button (appears when note is generated) */}
          {generated && !loading && (
            <TouchableOpacity
              onPress={handleSaveNote}
              disabled={saving}
              activeOpacity={0.85}
              className="mb-4"
            >
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="py-3 rounded-2xl flex-row items-center justify-center gap-2"
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Feather name="check-circle" size={18} color="#fff" />
                    <Text className="text-white font-bold text-sm">
                      Save as Note
                    </Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* Prompt Input Bar */}
          <View className="flex-row items-center bg-slate-100 rounded-2xl px-3 py-2 gap-2">
            <TextInput
              placeholder="Type a note idea..."
              placeholderTextColor="#94a3b8"
              value={prompt}
              onChangeText={setPrompt}
              editable={!loading}
              className="flex-1 text-base text-slate-800 py-1"
            />
            <TouchableOpacity
              onPress={() => handleGenerate()}
              disabled={loading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                className="p-2.5 rounded-xl"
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
