import { logoutUser } from "@/api/authApi";
import {
  archiveNote,
  deleteNote,
  getNotes,
  Note,
  unarchiveNote,
} from "@/api/noteApi";
import AiAssistModal from "@/components/AiAssistModal";
import SwipeableNoteCard from "@/components/SwipeableNoteCard";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const SwipeableNoteCardWithChildren: any = SwipeableNoteCard;

// Dummy Notes Data

export default function Dashboard() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [aiModalVisible, setAiModalVisible] = useState(false);
  const [profileMenuVisible, setProfileMenuVisible] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [undoNote, setUndoNote] = useState<Note | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchNotes = async () => {
    try {
      const data = await getNotes();
      setNotes(data);
    } catch (error: any) {
      console.error(
        "Fetch Notes Error:",
        error.response?.data || error.message,
      );

      if (error.response?.status === 401) {
        router.replace("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  // refresh notes when the screen is focused
  useFocusEffect(
    useCallback(() => {
      const checkAuthAndFetch = async () => {
        const token = await AsyncStorage.getItem("userToken");
        setIsLoggedIn(Boolean(token));
        if (token) {
          fetchNotes();
        } else {
          setNotes([]);
          setLoading(false);
        }
      };
      checkAuthAndFetch();
    }, []),
  );

  // Search filter + Pinned notes  get to the top of the list
  const filteredNotes = notes.filter(
    (note) =>
      !note.isArchived &&
      (note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.content.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const handleArchiveWithUndo = async (note: Note) => {
    setNotes((prev) => prev.filter((n) => n._id !== note._id));
    setUndoNote(note);

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setUndoNote(null);
    }, 4000);

    try {
      await archiveNote(note._id);
    } catch (err) {
      Alert.alert("Error", "Failed to archive note.");
      fetchNotes();
    }
  };

  const handleUndoArchive = async () => {
    if (!undoNote) return;
    const noteToRestore = undoNote;
    setUndoNote(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);

    try {
      await unarchiveNote(noteToRestore._id);
      fetchNotes();
    } catch (err) {
      Alert.alert("Error", "Failed to undo archive.");
    }
  };

  const handleLogout = async () => {
    setProfileMenuVisible(false);
    await logoutUser();
    setIsLoggedIn(false);
    router.replace("/login");
  };

  const handleNoteActions = (note: Note) => {
    Alert.alert(note.title, "Choose an action", [
      {
        text: "Archive Note",
        onPress: async () => {
          try {
            await archiveNote(note._id);
            fetchNotes();
          } catch (err) {
            Alert.alert("Error", "Failed to archive note.");
          }
        },
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteNote(note._id);
            setNotes((prev) => prev.filter((n) => n._id !== note._id));
          } catch (err) {
            Alert.alert("Error", "Failed to delete note.");
          }
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* Background Gradient */}
      <LinearGradient
        colors={["#e0f2fe", "#fdf4ff", "#e0e7ff"]}
        className="absolute top-0 bottom-0 left-0 right-0"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        className="px-5"
        contentContainerStyle={{
          paddingTop: Platform.OS === "android" ? 40 : 20,
          paddingBottom: 100,
        }}
      >
        {/* Header Section */}
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-base text-slate-600 font-medium mb-1">
              Hello, Dear!
            </Text>
            <View className="flex-row items-center gap-2">
              <Ionicons name="document-text" size={24} color="#8b5cf6" />
              <Text className="text-2xl font-bold text-violet-700">
                NoteNex
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setProfileMenuVisible(true)}
            className="w-11 h-11 rounded-full bg-slate-800 justify-center items-center border-2 border-slate-200"
          >
            <Text className="text-white text-lg font-bold">A</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View
          className="flex-row items-center bg-white rounded-2xl px-3 py-2.5 mb-6"
          style={{
            shadowColor: "#8b5cf6",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.05,
            shadowRadius: 10,
            elevation: 3,
          }}
        >
          <Feather name="search" size={20} color="#64748b" className="mr-2" />
          <TextInput
            placeholder="Search notes or Ask AI..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 text-base text-slate-800"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              className="mr-2"
            >
              <Feather name="x" size={18} color="#64748b" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => {
              setAiModalVisible(true);
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <LinearGradient
              colors={["#06b6d4", "#8b5cf6"]}
              className="p-2 rounded-xl"
              pointerEvents="none"
            >
              <Ionicons name="sparkles" size={16} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Notes Grid */}
        {loading ? (
          <ActivityIndicator size="large" color="#8b5cf6" className="mt-20" />
        ) : (
          <View className="flex-row flex-wrap justify-between gap-y-4">
            {filteredNotes.map((note) => (
              <SwipeableNoteCard
                key={note._id}
                note={note}
                onPress={() =>
                  router.push({
                    pathname: "/note/[id]",
                    params: {
                      id: note._id,
                      title: note.title,
                      content: note.content,
                    },
                  })
                }
                onMorePress={() => handleNoteActions(note)}
                onArchive={handleArchiveWithUndo}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        onPress={() => router.push("/create")}
        className="absolute bottom-8 right-8"
        style={{
          shadowColor: "#8b5cf6",
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.3,
          shadowRadius: 15,
          elevation: 8,
        }}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={["#00c6ff", "#8b5cf6"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="w-[60px] h-[60px] rounded-full justify-center items-center"
        >
          <Feather name="plus" size={28} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
      <AiAssistModal
        visible={aiModalVisible}
        onClose={() => setAiModalVisible(false)}
        onNoteSaved={() => {
          setAiModalVisible(false);
          fetchNotes();
        }}
      />

      {/* Undo Archive Snackbar */}
      {undoNote && (
        <View className="absolute bottom-28 left-5 right-5 bg-slate-900 rounded-2xl px-4 py-3.5 flex-row justify-between items-center">
          <Text className="text-white text-sm font-medium">Note archived</Text>
          <TouchableOpacity onPress={handleUndoArchive}>
            <Text className="text-cyan-400 font-bold text-sm">UNDO</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Profile Menu Modal */}
      <Modal
        visible={profileMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProfileMenuVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setProfileMenuVisible(false)}
          className="flex-1 bg-black/20"
        >
          <View
            className="absolute right-5 bg-white rounded-2xl p-2 w-52 border border-slate-100"
            style={{
              top: Platform.OS === "android" ? 95 : 105,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.12,
              shadowRadius: 16,
              elevation: 8,
            }}
          >
            {isLoggedIn ? (
              <>
                <TouchableOpacity
                  onPress={() => {
                    setProfileMenuVisible(false);
                    router.push("/archive");
                  }}
                  className="flex-row items-center gap-3 px-3 py-3 rounded-xl"
                >
                  <Feather name="archive" size={18} color="#475569" />
                  <Text className="text-slate-700 font-semibold text-sm">
                    Archived Notes
                  </Text>
                </TouchableOpacity>

                <View className="h-[1px] bg-slate-100 my-1" />

                <TouchableOpacity
                  onPress={handleLogout}
                  className="flex-row items-center gap-3 px-3 py-3 rounded-xl"
                >
                  <Feather name="log-out" size={18} color="#ef4444" />
                  <Text className="text-red-500 font-semibold text-sm">
                    Logout
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  setProfileMenuVisible(false);
                  router.push("/login");
                }}
                className="flex-row items-center gap-3 px-3 py-3 rounded-xl"
              >
                <Feather name="log-in" size={18} color="#7c3aed" />
                <Text className="text-violet-700 font-semibold text-sm">
                  Sign In
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}
