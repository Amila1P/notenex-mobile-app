import apiClient from "@/api/apiClient";
import { logoutUser } from "@/api/authApi";
import {
  archiveNote,
  deleteNote,
  getNotes,
  Note,
  unarchiveNote,
} from "@/api/noteApi";
import AiAssistModal from "@/components/AiAssistModal";
import ResourceAssistantModal from "@/components/ResourceAssistantModal";
import SwipeableNoteCard from "@/components/SwipeableNoteCard";
import WelcomeHighlightMedia from "@/components/WelcomeHighlightMedia";
import WelcomeView from "@/components/WelcomeView";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useRef, useState } from "react";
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
  const splashHiddenRef = useRef(false);
  const [pendingAiPrompt, setPendingAiPrompt] = useState("");
  const [resourceModalVisible, setResourceModalVisible] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  const handleSaveResourceNote = async (title: string, content: string) => {
    await apiClient.post("/notes", { title, content });
    await fetchNotes();
  };

  // After login, reopen the AI modal if a pending prompt was saved
  const handleRequireAuth = async (promptToSave: string) => {
    try {
      await AsyncStorage.setItem("pendingAiPrompt", promptToSave);
    } catch (error) {
      console.error("Save Pending AI Prompt Error:", error);
      Alert.alert("Error", "Unable to save your prompt. Please try again.");
      return;
    }

    setAiModalVisible(false);
    router.push("/login");
  };

  const fetchNotes = async () => {
    try {
      const data = await getNotes();
      setNotes(data);
    } catch (error: any) {
      if (error.response?.status === 401) {
        try {
          await AsyncStorage.removeItem("userToken");
        } catch (storageError) {
          console.error("Clear Invalid Session Error:", storageError);
          Alert.alert("Session Error", "Unable to clear your expired session.");
        }
        setNotes([]);
        setIsLoggedIn(false);
        return;
      }
      console.error(
        "Fetch Notes Error:",
        error.response?.data || error.message,
      );
    } finally {
      setLoading(false);
    }
  };

  // Restore any saved AI prompt when returning from login
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const restorePendingPrompt = async () => {
        try {
          const token = await AsyncStorage.getItem("userToken");
          const savedPrompt = await AsyncStorage.getItem("pendingAiPrompt");

          if (active && token && savedPrompt) {
            await AsyncStorage.removeItem("pendingAiPrompt");
            setPendingAiPrompt(savedPrompt);
            setAiModalVisible(true);
          }
        } catch (error) {
          console.error("Restore Pending AI Prompt Error:", error);
        }
      };

      void restorePendingPrompt();

      return () => {
        active = false;
      };
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const checkAuthAndFetch = async () => {
        try {
          const token = await AsyncStorage.getItem("userToken");
          if (!active) return;

          setIsLoggedIn(Boolean(token));
          setAuthChecked(true);

          if (token) {
            await fetchNotes();
          } else {
            setNotes([]);
            setLoading(false);
          }
        } catch (error) {
          console.error("Session Check Error:", error);
          if (!active) return;
          setIsLoggedIn(false);
          setNotes([]);
          setLoading(false);
          setAuthChecked(true);
          Alert.alert("Session Error", "Unable to read your saved session.");
        }
      };

      void checkAuthAndFetch();

      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    if (!authChecked || splashHiddenRef.current) return;

    splashHiddenRef.current = true;
    requestAnimationFrame(() => {
      SplashScreen.hideAsync().catch(() => {});
    });
  }, [authChecked]);

  // Search filter excluding archived notes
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

    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }

    await logoutUser();
    setUndoNote(null);
    setNotes([]);
    setSearchQuery("");
    setPendingAiPrompt("");
    setAiModalVisible(false);
    setResourceModalVisible(false);
    setIsLoggedIn(false);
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

  // Hold native splash screen while checking AsyncStorage token
  if (!authChecked) {
    return null;
  }

  // Show Dedicated Welcome Screen when user is logged out
  if (!isLoggedIn) {
    return (
      <WelcomeView
        onLoginPress={() => router.push("/login")}
        onRegisterPress={() => router.push("/register")}
        mediaSlot={<WelcomeHighlightMedia />}
      />
    );
  }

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
            activeOpacity={0.8}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Open profile menu"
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
              activeOpacity={0.7}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              className="mr-2"
            >
              <Feather name="x" size={18} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>

        {/* Resource Assistant Section */}
        <TouchableOpacity
          onPress={() => {
            setResourceModalVisible(true);
          }}
          activeOpacity={0.85}
          className="mx-4 mb-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-3 flex-1">
            <View className="w-9 h-9 rounded-xl bg-violet-600 items-center justify-center">
              <Ionicons name="folder-open" size={18} color="#fff" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-slate-800">
                Ask Resources & Extract Tasks
              </Text>
              <Text className="text-xs text-slate-500">
                Upload PDFs, images or notes and query with AI
              </Text>
            </View>
          </View>
          <Feather name="chevron-right" size={18} color="#7c3aed" />
        </TouchableOpacity>

        {/* Notes Grid */}
        {loading ? (
          <ActivityIndicator size="large" color="#8b5cf6" className="mt-20" />
        ) : (
          filteredNotes.length === 0 ? (
            <View className="items-center px-6 mt-16">
              <Feather
                name={searchQuery.trim() ? "search" : "file-text"}
                size={42}
                color="#94a3b8"
              />
              <Text className="text-lg font-bold text-slate-700 mt-4 text-center">
                {searchQuery.trim()
                  ? "No notes match your search"
                  : notes.length === 0
                    ? "Your notes start here"
                    : "No active notes"}
              </Text>
              <Text className="text-sm text-slate-500 mt-1 text-center">
                {searchQuery.trim()
                  ? "Try another search or clear the current query."
                  : notes.length === 0
                    ? "Create a note to keep your ideas organized."
                    : "Your notes may be in the archive."}
              </Text>
              {searchQuery.trim() ? (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  activeOpacity={0.85}
                  className="mt-5 bg-white border border-slate-200 rounded-xl px-5 py-3"
                >
                  <Text className="font-bold text-violet-700">Clear Search</Text>
                </TouchableOpacity>
              ) : notes.length === 0 ? (
                <TouchableOpacity
                  onPress={() => router.push("/create")}
                  activeOpacity={0.85}
                  className="mt-5 rounded-xl overflow-hidden"
                >
                  <LinearGradient
                    colors={["#06b6d4", "#8b5cf6"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="px-5 py-3"
                  >
                    <Text className="text-white font-bold">
                      Create Your First Note
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : null}
            </View>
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
          )
        )}
      </ScrollView>

      {/* Bottom-Right Floating Action Buttons */}
      <View
        style={{
          position: "absolute",
          bottom: 28,
          right: 20,
          alignItems: "flex-end",
          gap: 12,
          zIndex: 999,
          elevation: 10,
        }}
      >
        {/* AI Assist Pill Button */}
        <TouchableOpacity
          onPress={() => setAiModalVisible(true)}
          activeOpacity={0.85}
          className="flex-row items-center gap-2.5"
        >
          {/* Left Side Label */}
          <View
            className="bg-white px-3.5 py-4 rounded-full border border-slate-200"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.12,
              shadowRadius: 4,
              elevation: 4,
            }}
          >
            <Text
              numberOfLines={1}
              className="text-slate-700 font-semibold text-sm"
            >
              Create Note with AI
            </Text>
          </View>

          {/* Right Side Circular AI Icon Button */}
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              shadowColor: "#8b5cf6",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.35,
              shadowRadius: 8,
              elevation: 6,
            }}
          >
            <LinearGradient
              colors={["#06b6d4", "#8b5cf6"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Ionicons name="sparkles" size={28} color="#fff" />
            </LinearGradient>
          </View>
        </TouchableOpacity>

        {/* Existing + (Add Note) Button */}
        <TouchableOpacity
          onPress={() => router.push("/create")}
          activeOpacity={0.85}
          className="w-14 h-14 rounded-full bg-slate-900 justify-center items-center"
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: "#0f172a",
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.25,
            shadowRadius: 6,
            elevation: 6,
          }}
        >
          <Feather name="plus" size={26} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* AI Assist Modal */}
      <AiAssistModal
        key={pendingAiPrompt}
        visible={aiModalVisible}
        initialPrompt={pendingAiPrompt}
        onClose={() => {
          setAiModalVisible(false);
          setPendingAiPrompt("");
        }}
        onNoteSaved={() => {
          setAiModalVisible(false);
          setPendingAiPrompt("");
          fetchNotes();
        }}
        onRequireAuth={handleRequireAuth}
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
            <View className="flex-row items-center justify-between px-3 py-2">
              <Text className="text-xs font-bold uppercase text-slate-400">
                Account
              </Text>
              <TouchableOpacity
                onPress={() => setProfileMenuVisible(false)}
                activeOpacity={0.7}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close profile menu"
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <Feather name="x" size={16} color="#475569" />
              </TouchableOpacity>
            </View>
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

      <ResourceAssistantModal
        visible={resourceModalVisible}
        onClose={() => setResourceModalVisible(false)}
        onSaveNote={handleSaveResourceNote}
        onUnauthorized={() => {
          setResourceModalVisible(false);
          setIsLoggedIn(false);
          router.push("/login");
        }}
      />
    </SafeAreaView>
  );
}
