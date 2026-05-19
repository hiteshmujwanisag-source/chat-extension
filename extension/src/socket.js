import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:3001';

// Create a single socket instance, not auto-connecting.
// We connect manually when the user starts chatting.
const socket = io(BACKEND_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  timeout: 10000,
});

export default socket;
