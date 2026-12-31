<div align="center">
  <img src="./assets/icon.png" alt="NoteNex Logo" width="104" height="104" style="border-radius: 24px;" />

# NoteNex

**AI-powered note-taking mobile app built with React Native, Expo, and TypeScript.**

![Version](https://img.shields.io/badge/version-v1.0.0-7c3aed?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Android%20APK-0e7490?style=flat-square)
![Expo](https://img.shields.io/badge/Expo-React%20Native-0f172a?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-Typed%20Routes-3178c6?style=flat-square)
![NativeWind](https://img.shields.io/badge/Styling-NativeWind-06b6d4?style=flat-square)

</div>

---

## Overview

**NoteNex** is a mobile note-taking app designed with a clean light cyan-violet interface. It combines everyday note management with AI-assisted note creation, writing polish, summarization, and document-based Q&A and task extraction, backed by a separately deployed cloud REST API.

---

## Features

### Onboarding & Authentication

- **Branded Launch Experience:** Custom NoteNex app icon, splash screen (`expo-splash-screen`), and a welcome screen featuring video playback (`expo-video`).
- **Account Authentication:** Login and Registration screens connected to the deployed backend API.
- **Token-Based Sessions:** Auth tokens are stored locally using `AsyncStorage` (`userToken`) and attached automatically to API requests via an Axios `x-auth-token` interceptor.
- **Profile Menu:** Avatar dropdown on the dashboard with logout support and app version footer (`NoteNex v1.0.0`).

### Notes Dashboard & Organization

- **Date-Grouped Note List:** Notes are organized automatically into `TODAY`, `YESTERDAY`, `THIS WEEK`, and `EARLIER` sections.
- **Standalone Rectangular Cards:** Full-width rounded note cards displaying each note's title, text preview, and saved date.
- **Swipe-to-Archive & Archive Screen:** Swipe notes on the dashboard to archive them and view archived items inside the dedicated Archive screen.
- **Dashboard Search Bar:** Quick search input bar on the home screen.

### Note Editor & Timestamps

- **Create, Edit & Delete:** Clean editor screens with live character counts, save actions, and note deletion.
- **Consistent Date & Time Display:**
  - **List Cards:** Short day name and numeric date (e.g., `Fri, 25 Dec 2026`) across all date groups.
  - **Note Detail View:** Full weekday, date, and saved time (e.g., `Friday, 25 Dec 2026 • 10:24 PM`), updated immediately after saving.

### AI Note Assistance

- **Create Note with AI:** Floating AI button (`Create Note with AI`) opening an assistant modal with quick-prompt chips for generating notes.
- **AI Summarize:** Generate concise summaries directly inside the note editor.
- **Polish:** Improve writing clarity and grammar directly inside the note editor.

### Ask Resources & Extract Tasks

- **Document & Media Q&A:** Upload PDFs, images, or notes inside the Resource Assistant modal to ask questions and extract actionable tasks using AI.
- **Local Attachment Reopening:** Uploaded resources are stored locally in the app's document directory (`notenex-resources/` via `expo-file-system/legacy`) and can be reopened directly from `"Open:"` chips inside linked notes.

---

## Download & Install (Android)

1. Open the **Releases** section of this repository.
2. Under **NoteNex v1.0.0**, download **`NoteNex-v1.0.0.apk`** from the **Assets** list.
3. Open the downloaded file on your Android device (Android Settings may ask you to allow **Install unknown apps** for your browser or Files app).
4. Launch **NoteNex** and create an account or sign in.

---

## Tech Stack

| Layer                | Technology                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Framework            | React Native, Expo (`typedRoutes` & `reactCompiler` enabled)                                                                |
| Navigation           | Expo Router (file-based routing)                                                                                            |
| Language             | TypeScript                                                                                                                  |
| Styling              | NativeWind                                                                                                                  |
| Networking           | Axios (`src/api/apiClient.ts`)                                                                                              |
| Local Storage        | `@react-native-async-storage/async-storage`                                                                                 |
| Icons                | `@expo/vector-icons` (`Feather`, `Ionicons`)                                                                                |
| Expo Modules         | `expo-file-system`, `expo-image`, `expo-splash-screen`, `expo-status-bar`, `expo-web-browser`, `expo-sharing`, `expo-video` |
| Build & Distribution | EAS Build (Android preview `.apk`)                                                                                          |
| Backend              | Separate cloud-deployed REST API configured via `EXPO_PUBLIC_API_URL`                                                       |

---

## Project Structure

```text
notenex-mobile/
├── assets/
│   └── icon.png                        # App icon, splash graphic & in-app logo
├── src/
│   ├── api/
│   │   ├── apiClient.ts                # Axios instance & x-auth-token interceptor
│   │   └── noteApi.ts                  # Note API requests and types
│   ├── app/
│   │   ├── _layout.tsx                 # Root layout & splash-screen handling
│   │   ├── index.tsx                   # Date-grouped dashboard & FAB controls
│   │   ├── login.tsx                   # Login screen
│   │   ├── register.tsx                # Registration screen
│   │   ├── create.tsx                  # New note editor
│   │   ├── archive.tsx                 # Archived notes screen
│   │   └── note/
│   │       └── [id].tsx                # Edit note, timestamps, AI tools & file chips
│   ├── components/
│   │   ├── AppLogo.tsx                 # Reusable rounded NoteNex logo component
│   │   ├── WelcomeView.tsx             # Welcome onboarding view with video
│   │   ├── SwipeableNoteCard.tsx       # Rectangular note card with swipe-to-archive
│   │   ├── AiAssistModal.tsx           # AI note generation modal & quick prompts
│   │   └── ResourceAssistantModal.tsx  # PDF/image/note Q&A & task extraction modal
│   └── utils/
│       └── groupNotesByDate.ts         # Date grouping & timestamp formatting helpers
├── app.json                            # Expo configuration (com.amila.notenex, v1.0.0)
├── eas.json                            # EAS Build profiles (preview APK, production)
└── package.json
```

---

## Getting Started (Local Development)

### Prerequisites

- Node.js and npm
- Expo CLI (via `npx expo`)
- Expo Go on an Android device (or an Android emulator)
- A running backend URL compatible with the NoteNex API

### Setup & Run

1. Clone this repository using the URL from the **Code** button above and move into the project folder:

   ```bash
   cd notenex-mobile
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root with your backend API URL (do not commit `.env` to Git):

   ```env
   EXPO_PUBLIC_API_URL=https://your-backend-url
   ```

   Match the exact base path format expected by `noteApi.ts` (including `/api` if your backend routes are mounted under it).

4. Start the development server:

   ```bash
   npx expo start -c
   ```

5. Run TypeScript checks before committing changes:
   ```bash
   npx tsc --noEmit
   ```

---

## Building the Android APK (EAS Build)

1. Install EAS CLI and log in to your Expo account:

   ```bash
   npm install -g eas-cli
   eas login
   ```

2. Set **`EXPO_PUBLIC_API_URL`** in your Expo project's **Environment Variables** dashboard for the **`Preview`** (and **`Production`**) environments so the cloud build embeds the live backend URL.

3. Build the standalone `.apk`:
   ```bash
   eas build -p android --profile preview
   ```

---

## App Configuration Highlights

- **Version:** `1.0.0` (`versionCode: 1`)
- **Android Package:** `com.amila.notenex`
- **URL Scheme:** `notenex`
- **Orientation:** Portrait
- **UI Style:** Light (`userInterfaceStyle: "light"`)
- **Keyboard Mode (Android):** `resize`
- **Splash Screen:** `#f8fafc` background with centered `./assets/icon.png` (`imageWidth: 180`, `resizeMode: "contain"`)
