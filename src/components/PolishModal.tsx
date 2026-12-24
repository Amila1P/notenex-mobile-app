import { PolishedNote, polishNoteWithAI, PolishTone } from "@/api/aiApi";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface PolishModalProps {
  visible: boolean;
  content: string;
  onClose: () => void;
  onReplaceNote: (polishedText: string) => void;
  onUnauthorized?: () => void;
}

const TONE_OPTIONS: {
  key: PolishTone;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}[] = [
  { key: "professional", label: "Professional", icon: "briefcase" },
  { key: "casual", label: "Casual", icon: "coffee" },
  { key: "concise", label: "Concise", icon: "zap" },
];

export default function PolishModal({
  visible,
  content,
  onClose,
  onReplaceNote,
  onUnauthorized,
}: PolishModalProps) {
  const insets = useSafeAreaInsets();
  const [selectedTone, setSelectedTone] = useState<PolishTone>("professional");
  const [activeTab, setActiveTab] = useState<"polished" | "original">(
    "polished",
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PolishedNote | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cacheRef = useRef<Partial<Record<PolishTone, PolishedNote>>>({});
  const lastContentRef = useRef<string>("");
  const requestIdRef = useRef<number>(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const runPolish = async (tone: PolishTone, forceRefresh = false) => {
    setSelectedTone(tone);
    setErrorMsg(null);
    setCopied(false);

    const cached = cacheRef.current[tone];
    if (cached && !forceRefresh) {
      setLoading(false);
      setResult(cached);
      return;
    }

    const currentReqId = ++requestIdRef.current;
    setLoading(true);
    setResult(null);

    try {
      const data = await polishNoteWithAI(content, tone);
      if (requestIdRef.current !== currentReqId) return;

      cacheRef.current[tone] = data;
      setResult(data);
    } catch (error: any) {
      if (requestIdRef.current !== currentReqId) return;

      if (error.response?.status === 401) {
        await AsyncStorage.removeItem("userToken");
        onUnauthorized?.();
        return;
      }

      setErrorMsg(
        error.response?.data?.msg ||
          "Could not polish this note. Please try again.",
      );
    } finally {
      if (requestIdRef.current === currentReqId) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!visible) {
      requestIdRef.current += 1;
      return;
    }

    // Clear cache if content has changed
    if (lastContentRef.current !== content) {
      cacheRef.current = {};
      lastContentRef.current = content;
    }

    setActiveTab("polished");
    runPolish("professional");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, content]);

  const handleCopy = async () => {
    if (!result) return;
    await Clipboard.setStringAsync(result.polishedContent);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  const handleReplace = () => {
    if (!result) return;
    onReplaceNote(result.polishedContent);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(0, 0, 0, 0.45)",
        }}
      >
        <View
          className="bg-white rounded-t-3xl px-5 pt-4 border-t border-slate-100"
          style={{
            maxHeight: "86%",
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          {/* Drag Handle */}
          <View className="w-12 h-1.5 bg-slate-200 rounded-full self-center mb-4" />

          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-row items-center gap-2.5">
              <LinearGradient
                colors={["#06b6d4", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Ionicons name="sparkles" size={18} color="#fff" />
              </LinearGradient>
              <View>
                <Text className="text-lg font-bold text-slate-800">
                  Polish & Fix Grammar
                </Text>
                <Text className="text-xs text-slate-500">
                  Choose a tone to clean up your note
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close polish assistant"
              className="w-9 h-9 rounded-full bg-slate-100 justify-center items-center"
            >
              <Feather name="x" size={20} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Tone Selector */}
          <View className="flex-row gap-2 mb-3.5">
            {TONE_OPTIONS.map((tone) => {
              const isActive = selectedTone === tone.key;
              return (
                <TouchableOpacity
                  key={tone.key}
                  onPress={() => runPolish(tone.key)}
                  activeOpacity={0.8}
                  className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl border ${
                    isActive
                      ? "bg-violet-600 border-violet-600"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <Feather
                    name={tone.icon}
                    size={13}
                    color={isActive ? "#fff" : "#475569"}
                  />
                  <Text
                    className={`text-xs font-semibold ${
                      isActive ? "text-white" : "text-slate-700"
                    }`}
                  >
                    {tone.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Polished / Original Toggle */}
          <View className="flex-row bg-slate-100 p-1 rounded-xl mb-3">
            <TouchableOpacity
              onPress={() => setActiveTab("polished")}
              className={`flex-1 py-1.5 rounded-lg items-center ${
                activeTab === "polished" ? "bg-white" : ""
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  activeTab === "polished"
                    ? "text-violet-700"
                    : "text-slate-500"
                }`}
              >
                Polished
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setActiveTab("original")}
              className={`flex-1 py-1.5 rounded-lg items-center ${
                activeTab === "original" ? "bg-white" : ""
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  activeTab === "original" ? "text-slate-800" : "text-slate-500"
                }`}
              >
                Original
              </Text>
            </TouchableOpacity>
          </View>

          {/* Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: 310 }}
            className="mb-4"
          >
            {activeTab === "original" ? (
              <View className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                <Text className="text-slate-600 text-sm leading-6">
                  {content}
                </Text>
              </View>
            ) : loading ? (
              <View className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 items-center justify-center gap-3">
                <ActivityIndicator size="large" color="#8b5cf6" />
                <Text className="text-violet-600 font-medium text-sm">
                  Polishing in {selectedTone} tone...
                </Text>
              </View>
            ) : errorMsg ? (
              <View className="bg-red-50 border border-red-200 rounded-2xl p-4 items-center gap-3">
                <Feather name="alert-circle" size={24} color="#dc2626" />
                <Text className="text-red-700 text-sm text-center">
                  {errorMsg}
                </Text>
                <TouchableOpacity
                  onPress={() => runPolish(selectedTone, true)}
                  className="bg-red-600 px-4 py-2 rounded-xl"
                >
                  <Text className="text-white font-semibold text-xs">
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : result ? (
              <View className="gap-3">
                {/* Polished Note Box */}
                <View className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                  <Text className="text-slate-800 text-sm leading-6">
                    {result.polishedContent}
                  </Text>
                </View>

                {/* What Changed */}
                {result.changes.length > 0 && (
                  <View className="bg-cyan-50/70 border border-cyan-200/80 rounded-2xl p-3.5">
                    <Text className="text-xs font-bold uppercase tracking-wider text-cyan-800 mb-2">
                      What Changed
                    </Text>
                    <View className="gap-1.5">
                      {result.changes.map((item, idx) => (
                        <View
                          key={`${idx}-${item.slice(0, 10)}`}
                          className="flex-row items-start gap-2"
                        >
                          <Feather
                            name="check"
                            size={13}
                            color="#0e7490"
                            style={{ marginTop: 3 }}
                          />
                          <Text className="flex-1 text-slate-700 text-xs leading-5">
                            {item}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            ) : null}
          </ScrollView>

          {/* Action Buttons */}
          {result && !loading && (
            <View className="flex-row gap-2.5">
              <TouchableOpacity
                onPress={handleCopy}
                activeOpacity={0.8}
                className="flex-1 flex-row items-center justify-center gap-2 bg-slate-100 py-3 rounded-2xl"
              >
                <Feather
                  name={copied ? "check" : "copy"}
                  size={16}
                  color={copied ? "#16a34a" : "#334155"}
                />
                <Text
                  className={`font-semibold text-sm ${
                    copied ? "text-green-600" : "text-slate-700"
                  }`}
                >
                  {copied ? "Copied" : "Copy"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleReplace}
                activeOpacity={0.85}
                className="flex-1"
              >
                <LinearGradient
                  colors={["#06b6d4", "#8b5cf6"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingVertical: 12,
                    borderRadius: 16,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                >
                  <Feather name="edit-3" size={16} color="#fff" />
                  <Text className="text-white font-bold text-sm">
                    Replace Note
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
