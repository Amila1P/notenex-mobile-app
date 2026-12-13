import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Dummy Notes Data
const notes = [
  {
    id: "1",
    title: "Project Ideas",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, ...",
  },
  {
    id: "2",
    title: "Shopping List",
    content: "Lorem ipsum dolor sit amet, consectetur list, wopnung slit t....",
  },
  {
    id: "3",
    title: "To-Do: Weekend",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, ...",
  },
  {
    id: "4",
    title: "Meeting Minutes",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, ...",
  },
];

export default function Dashboard() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* Background Gradient */}
      <LinearGradient
        colors={["#e0f2fe", "#fdf4ff", "#e0e7ff"]}
        className="absolute top-0 bottom-0 left-0 right-0"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        className="px-5 pb-[100px]"
        style={{ paddingTop: Platform.OS === "android" ? 40 : 20 }}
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
          <TouchableOpacity className="w-11 h-11 rounded-full bg-slate-800 justify-center items-center border-2 border-slate-200">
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
            className="flex-1 text-base text-slate-800"
          />
          <TouchableOpacity>
            <LinearGradient
              colors={["#06b6d4", "#8b5cf6"]}
              className="p-2 rounded-xl"
            >
              <Ionicons name="sparkles" size={16} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Notes Grid */}
        <View className="flex-row flex-wrap justify-between gap-y-4">
          {notes.map((note) => (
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
                  <Text
                    className="text-base font-bold text-slate-800 flex-1 mr-2"
                    numberOfLines={1}
                  >
                    {note.title}
                  </Text>
                  <TouchableOpacity>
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
    </SafeAreaView>
  );
}
