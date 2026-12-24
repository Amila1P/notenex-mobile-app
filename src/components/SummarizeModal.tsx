import { NoteSummary, summarizeNoteWithAI } from "@/api/aiApi";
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

interface SummarizeModalProps {
  visible: boolean;
  title: string;
  content: string;
  onClose: () => void;
  onAppendToNote?: (formattedText: string) => void;
  onUnauthorized?: () => void;
}

const formatSummaryText = (data: NoteSummary) => {
  const bullets = data.keyPoints.map((point) => `• ${point}`).join("\n");
  return `Summary:\n${data.summary}\n\nKey Points:\n${bullets}`;
};

export default function SummarizeModal({
  visible,
  title,
  content,
  onClose,
  onAppendToNote,
  onUnauthorized,
}: SummarizeModalProps) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [summaryData, setSummaryData] = useState<NoteSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cacheKeyRef = useRef<string>("");
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const fetchSummary = async (
    currentTitle: string,
    currentContent: string,
    isActive: () => boolean = () => true,
  ) => {
    setLoading(true);
    setErrorMsg(null);
    setCopied(false);

    try {
      const result = await summarizeNoteWithAI(currentTitle, currentContent);
      if (!isActive()) return;
      setSummaryData(result);
      cacheKeyRef.current = `${currentTitle}::${currentContent}`;
    } catch (error: any) {
      if (!isActive()) return;

      if (error.response?.status === 401) {
        await AsyncStorage.removeItem("userToken");
        onUnauthorized?.();
        return;
      }

      setErrorMsg(
        error.response?.data?.msg ||
          "Could not summarize this note. Please try again.",
      );
    } finally {
      if (isActive()) setLoading(false);
    }
  };

  useEffect(() => {
    if (!visible) return;

    let active = true;
    const currentKey = `${title}::${content}`;

    // If the title and content haven't changed since the last fetch, don't fetch again
    if (cacheKeyRef.current === currentKey && summaryData) {
      setErrorMsg(null);
      return;
    }

    fetchSummary(title, content, () => active);

    return () => {
      active = false;
    };
  }, [visible, title, content]);

  const handleCopy = async () => {
    if (!summaryData) return;
    await Clipboard.setStringAsync(formatSummaryText(summaryData));
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  const handleAppend = () => {
    if (!summaryData || !onAppendToNote) return;
    onAppendToNote(formatSummaryText(summaryData));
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
            maxHeight: "82%",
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
                  AI Summary
                </Text>
                <Text className="text-xs text-slate-500">
                  Summary & key points from your note
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close summary"
              className="w-9 h-9 rounded-full bg-slate-100 justify-center items-center"
            >
              <Feather name="x" size={20} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: 340 }}
            className="mb-4"
          >
            {loading ? (
              <View className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 items-center justify-center gap-3">
                <ActivityIndicator size="large" color="#8b5cf6" />
                <Text className="text-violet-600 font-medium text-sm">
                  Summarizing your note...
                </Text>
              </View>
            ) : errorMsg ? (
              <View className="bg-red-50 border border-red-200 rounded-2xl p-4 items-center gap-3">
                <Feather name="alert-circle" size={24} color="#dc2626" />
                <Text className="text-red-700 text-sm text-center">
                  {errorMsg}
                </Text>
                <TouchableOpacity
                  onPress={() => fetchSummary(title, content)}
                  className="bg-red-600 px-4 py-2 rounded-xl"
                >
                  <Text className="text-white font-semibold text-xs">
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : summaryData ? (
              <View className="gap-4">
                {/* Summary Box */}
                <View className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                  <Text className="text-xs font-bold uppercase tracking-wider text-violet-600 mb-2">
                    Summary
                  </Text>
                  <Text className="text-slate-700 text-sm leading-6">
                    {summaryData.summary}
                  </Text>
                </View>

                {/* Key Points Box */}
                <View className="bg-violet-50/60 border border-violet-200/80 rounded-2xl p-4">
                  <Text className="text-xs font-bold uppercase tracking-wider text-violet-700 mb-2.5">
                    Key Points
                  </Text>
                  <View className="gap-2">
                    {summaryData.keyPoints.map((point, index) => (
                      <View
                        key={`${index}-${point.slice(0, 12)}`}
                        className="flex-row items-start gap-2.5"
                      >
                        <View
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: "#8b5cf6",
                            marginTop: 7,
                          }}
                        />
                        <Text className="flex-1 text-slate-700 text-sm leading-5">
                          {point}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ) : null}
          </ScrollView>

          {/* Action Buttons */}
          {summaryData && !loading && (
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

              {onAppendToNote && (
                <TouchableOpacity
                  onPress={handleAppend}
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
                    <Feather name="plus-circle" size={16} color="#fff" />
                    <Text className="text-white font-bold text-sm">
                      Add to Note
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
