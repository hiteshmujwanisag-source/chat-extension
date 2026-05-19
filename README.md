# Anonymous Random Chat — Chrome Extension

A real-time anonymous chat Chrome extension. Click the icon, hit **Start Chat**, and you're instantly connected to a random stranger. No accounts, no history, completely anonymous.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  Chrome Extension (Popup)                           │
│  React + Tailwind + Vite + Socket.IO client         │
│                                                     │
│  StartScreen → ChatScreen                           │
│       ↕ WebSocket (Socket.IO)                       │
└─────────────────────────────────────────────────────┘
                        │
                        │ ws://localhost:3001
                        │
┌─────────────────────────────────────────────────────┐
│  Node.js Backend                                    │
│  Express + Socket.IO + Matchmaking Queue            │
│                                                     │
│  Queue: [socketA, socketB, ...]                     │
│  Rooms: { roomId: { user1, user2 } }                │
└─────────────────────────────────────────────────────┘
```

**Flow:**
1. User opens popup → clicks "Start Chat"
2. Socket connects → emits `find_partner`
3. Server adds to queue → tries to match
4. If match found → both get `matched` event → chat begins
5. Messages relay through server to partner
6. Skip → server notifies partner → both re-queue
7. Disconnect → partner gets `partner_disconnected` → auto re-queues

---

## Project Structure

```
project-root/
├── server/
│   ├── package.json
│   ├── server.js          # Express + Socket.IO server
│   ├── matchmaking.js     # Queue & room management
│   ├── profanity.js       # bad-words filter wrapper
│   └── .env.example
├── extension/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── manifest.json      # Chrome Extension Manifest V3
│   ├── index.html
│   ├── public/
│   │   └── icons/         # Extension icons
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── socket.js      # Socket.IO client singleton
│       ├── styles/
│       │   └── index.css
│       └── components/
│           ├── StartScreen.jsx
│           ├── SearchingScreen.jsx
│           ├── ChatScreen.jsx
│           ├── MessageBubble.jsx
│           ├── TypingIndicator.jsx
│           └── StatusBar.jsx
└── README.md
```

---

## Setup & Installation

### 1. Install Backend Dependencies

```bash
cd server
npm install
```

### 2. Install Frontend Dependencies

```bash
cd extension
npm install
```

---

## Running the App

### Start the Backend Server

```bash
cd server
npm start
```

The server runs on **http://localhost:3001**

For development with auto-reload:
```bash
cd server
npm run dev
```

### Build the Chrome Extension

```bash
cd extension
npm run build
```

This outputs the built extension to `extension/dist/`.

---

## Loading the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `extension/dist/` folder
5. The extension icon appears in your toolbar

> **Important:** The backend server must be running before using the extension.

---

## Socket Events Reference

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `find_partner` | — | Join matchmaking queue |
| `send_message` | `{ message: string }` | Send a chat message |
| `typing` | — | User started typing |
| `stop_typing` | — | User stopped typing |
| `skip` | — | Skip current stranger |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `searching` | — | Added to queue, waiting |
| `matched` | `{ roomId: string }` | Matched with a partner |
| `receive_message` | `{ message: string }` | Incoming message from stranger |
| `stranger_typing` | — | Stranger is typing |
| `stranger_stop_typing` | — | Stranger stopped typing |
| `partner_disconnected` | — | Partner left or disconnected |
| `error_message` | `{ text: string }` | Server-side error (rate limit, etc.) |

---

## Safety Features

- **Rate limiting:** Max 1 message per second per user
- **Profanity filter:** Uses `bad-words` library to clean messages
- **Message length:** Max 300 characters
- **Empty message prevention:** Trimmed messages must be non-empty
- **Duplicate queue prevention:** Can't join queue twice
- **Stale socket handling:** Dead sockets are cleaned up on match

---

## Development Notes

- The extension popup is **380×560px** — fixed dimensions for Chrome popup
- Socket connects only when user enters the chat screen, disconnects on leave
- Typing indicator auto-clears after 1.5s of no input
- Auto-scroll triggers on new messages and typing indicator appearance
- The `bad-words` filter replaces profanity with `***` rather than blocking
