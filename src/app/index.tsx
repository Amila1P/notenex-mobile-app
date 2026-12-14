import AiAssistModal from "@/components/AiAssistModal";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Dummy Notes Data
const initialNotes = [
  {
    id: "1",
    title: "Project Ideas",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, ...",
    isPinned: true,
  },
  {
    id: "2",
    title: "Shopping List",
    content: "Lorem ipsum dolor sit amet, consectetur list, wopnung slit t....",
    isPinned: false,
  },
  {
    id: "3",
    title: "To-Do: Weekend",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, ...",
    isPinned: false,
  },
  {
    id: "4",
    title: "Meeting Minutes",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, ...",
    isPinned: false,
  },
];

export default function Dashboard() {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [searchQuery, setSearchQuery] = useState("");
  const [aiModalVisible, setAiModalVisible] = useState(false);

  // Search filter + Pinned notes  get to the top of the list
  const filteredNotes = notes
    .filter(
      (note) =>
        note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.content.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));

  // Touch thw ... button on the card & provide menu
  const handleNoteActions = (note: (typeof initialNotes)[0]) => {
    Alert.alert(note.title, "Choose an action", [
      {
        text: note.isPinned ? "Unpin Note" : "Pin Note",
        onPress: () => {
          setNotes((prev) =>
            prev.map((n) =>
              n.id === note.id ? { ...n, isPinned: !n.isPinned } : n,
            ),
          );
        },
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setNotes((prev) => prev.filter((n) => n.id !== note.id));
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
                NoteNexus
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/login")}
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
        <View className="flex-row flex-wrap justify-between gap-y-4">
          {filteredNotes.map((note) => (
            <TouchableOpacity
              key={note.id}
              activeOpacity={0.7}
              onPress={() =>
                router.push({
                  pathname: "/note/[id]",
                  params: {
                    id: note.id,
                    title: note.title,
                    content: note.content,
                  },
                })
              }
              className="w-[47%] aspect-[0.85] rounded-2xl overflow-hidden"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.08,
                shadowRadius: 15,
                elevation: 5,
              }}
            >
              <LinearGradient
                colors={["rgba(255,255,255,0.8)", "rgba(255,255,255,0.4)"]}
                className="flex-1 p-4 border border-white/60 rounded-2xl"
              >
                <View className="flex-row justify-between items-start mb-3">
                  <View className="flex-row items-center flex-1 mr-2 gap-1">
                    {note.isPinned && (
                      <Ionicons name="pin" size={14} color="#8b5cf6" />
                    )}
                    <Text
                      className="text-base font-bold text-slate-800 flex-1 mr-2"
                      numberOfLines={1}
                    >
                      {note.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleNoteActions(note)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather name="more-horizontal" size={20} color="#475569" />
                  </TouchableOpacity>
                </View>
                <Text
                  className="text-sm text-slate-600 leading-5"
                  numberOfLines={4}
                >
                  {note.content}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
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
      />
    </SafeAreaView>
  );
}
