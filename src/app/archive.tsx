import { deleteNote, getNotes, Note, unarchiveNote } from "@/api/noteApi";
import BackButton from "@/components/BackButton";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ArchiveScreen() {
  const router = useRouter();
  const [archivedNotes, setArchivedNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArchivedNotes = async () => {
    try {
      const data = await getNotes();
      setArchivedNotes(data.filter((n) => Boolean(n.isArchived)));
    } catch (error) {
      console.error("Fetch Archived Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchArchivedNotes();
    }, []),
  );

  const handleRestore = async (id: string) => {
    try {
      await unarchiveNote(id);
      setArchivedNotes((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      Alert.alert("Error", "Failed to restore note.");
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Permanently", "Delete this archived note?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteNote(id);
            setArchivedNotes((prev) => prev.filter((n) => n._id !== id));
          } catch (err) {
            Alert.alert("Error", "Failed to delete note.");
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <LinearGradient
        colors={["#e0f2fe", "#fdf4ff", "#e0e7ff"]}
        style={StyleSheet.absoluteFill}
      />

      {/* Header */}
      <View className="flex-row items-center justify-between px-5 pt-2 pb-4 relative">
        <BackButton onPress={() => router.replace("/")} />
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          className="justify-center items-center pb-2"
        >
          <Text className="text-lg font-bold text-slate-800">
            Archived Notes
          </Text>
        </View>
        <View className="w-11 h-11" />
      </View>

      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {loading ? (
          <ActivityIndicator size="large" color="#8b5cf6" className="mt-10" />
        ) : archivedNotes.length === 0 ? (
          <View className="items-center px-6 mt-20">
            <Feather name="archive" size={44} color="#94a3b8" />
            <Text className="text-lg font-bold text-slate-700 mt-4 text-center">
              No archived notes yet
            </Text>
            <Text className="text-sm text-slate-500 mt-1 text-center">
              Notes you archive will appear here for safekeeping.
            </Text>
          </View>
        ) : (
          <View className="gap-y-3">
            {archivedNotes.map((note) => (
              <View
                key={note._id}
                className="bg-white border border-slate-200 rounded-2xl p-4"
                style={{
                  shadowColor: "#0f172a",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2,
                }}
              >
                <Text className="text-base font-bold text-slate-800 mb-1">
                  {note.title}
                </Text>
                <Text className="text-sm text-slate-600 mb-3 leading-5" numberOfLines={3}>
                  {note.content}
                </Text>
                <View className="flex-row justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <TouchableOpacity
                    onPress={() => handleRestore(note._id)}
                    activeOpacity={0.8}
                    hitSlop={6}
                    style={{ minHeight: 40 }}
                    className="flex-row items-center gap-1.5 bg-violet-50 border border-violet-200 px-3.5 rounded-xl"
                  >
                    <Feather name="rotate-ccw" size={14} color="#7c3aed" />
                    <Text className="text-violet-700 font-semibold text-xs">
                      Restore
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDelete(note._id)}
                    activeOpacity={0.8}
                    hitSlop={6}
                    style={{ minHeight: 40 }}
                    className="flex-row items-center gap-1.5 bg-red-50 border border-red-200 px-3.5 rounded-xl"
                  >
                    <Feather name="trash-2" size={14} color="#ef4444" />
                    <Text className="text-red-600 font-semibold text-xs">
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
