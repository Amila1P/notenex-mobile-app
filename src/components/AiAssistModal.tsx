import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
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
}

const QUICK_PROMPTS = [
  "Summarize my recent notes",
  "Extract to-do items",
  "Brainstorm project ideas",
];

export default function AiAssistModal({
  visible,
  onClose,
  initialPrompt = "",
}: AiAssistModalProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [response, setResponse] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAskAI = (customPrompt?: string) => {
    const query = customPrompt || prompt;
    if (!query.trim()) return;

    setLoading(true);
    setResponse(null);

    // Before connect Backend AI API, display Dummy response
    setTimeout(() => {
      setResponse(
        `AI Response for "${query}":\n\n• Here is a quick summary based on your notes.\n• Backend AI integration එකෙන් පස්සේ ඇත්තම AI උත්තර මෙතන පෙනේවි.`,
      );
      setLoading(false);
    }, 800);
  };

  const handleClose = () => {
    setPrompt("");
    setResponse(null);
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
          className="bg-white rounded-t-3xl p-5 max-h-[80%] border-t border-white/80"
          style={{ maxHeight: "80%" }}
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
                  NoteNexus AI
                </Text>
                <Text className="text-xs text-slate-500">
                  Ask anything about your notes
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
                  onPress={() => {
                    setPrompt(item);
                    handleAskAI(item);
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
            className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 min-h-[150px] max-h-[260px] mb-4"
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <Text className="text-violet-600 font-medium text-sm">
                Thinking...
              </Text>
            ) : response ? (
              <Text className="text-slate-700 text-sm leading-6">
                {response}
              </Text>
            ) : (
              <Text className="text-slate-400 text-sm">
                Select a quick action above or type a question below to get
                started.
              </Text>
            )}
          </ScrollView>

          {/* Prompt Input Bar */}
          <View className="flex-row items-center bg-slate-100 rounded-2xl px-3 py-2 gap-2">
            <TextInput
              placeholder="Ask AI..."
              placeholderTextColor="#94a3b8"
              value={prompt}
              onChangeText={setPrompt}
              className="flex-1 text-base text-slate-800 py-1"
            />
            <TouchableOpacity onPress={() => handleAskAI()} activeOpacity={0.8}>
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
