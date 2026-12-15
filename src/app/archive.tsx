import { deleteNote, getNotes, Note, unarchiveNote } from "@/api/noteApi";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Platform,
    SafeAreaView,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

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
        className="absolute top-0 bottom-0 left-0 right-0"
      />

      {/* Header */}
      <View
        className="flex-row items-center px-5 pb-4 gap-4"
        style={{ paddingTop: Platform.OS === "android" ? 40 : 16 }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-white/80 justify-center items-center border border-white"
        >
          <Feather name="arrow-left" size={20} color="#334155" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-slate-800">Archived Notes</Text>
      </View>

      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {loading ? (
          <ActivityIndicator size="large" color="#8b5cf6" className="mt-10" />
        ) : archivedNotes.length === 0 ? (
          <View className="items-center mt-20">
            <Feather name="archive" size={44} color="#94a3b8" />
            <Text className="text-slate-500 mt-3 text-base">
              No archived notes yet.
            </Text>
          </View>
        ) : (
          <View className="gap-y-3">
            {archivedNotes.map((note) => (
              <View
                key={note._id}
                className="bg-white/80 border border-white rounded-2xl p-4"
              >
                <Text className="text-base font-bold text-slate-800 mb-1">
                  {note.title}
                </Text>
                <Text className="text-sm text-slate-600 mb-3" numberOfLines={3}>
                  {note.content}
                </Text>
                <View className="flex-row justify-end gap-3 pt-2 border-t border-slate-200/60">
                  <TouchableOpacity
                    onPress={() => handleRestore(note._id)}
                    className="flex-row items-center gap-1.5 bg-violet-100 px-3 py-1.5 rounded-xl"
                  >
                    <Feather name="rotate-ccw" size={14} color="#7c3aed" />
                    <Text className="text-violet-700 font-semibold text-xs">
                      Restore
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDelete(note._id)}
                    className="flex-row items-center gap-1.5 bg-red-50 px-3 py-1.5 rounded-xl"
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
