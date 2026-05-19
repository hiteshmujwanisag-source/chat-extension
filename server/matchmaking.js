const { v4: uuidv4 } = require('uuid');

// Queue of socket IDs waiting for a partner
const waitingQueue = [];

// Map of roomId -> { user1: socketId, user2: socketId }
const rooms = new Map();

// Map of socketId -> roomId (for quick lookup)
const socketToRoom = new Map();

/**
 * Add a socket to the waiting queue.
 * Prevents duplicate entries.
 */
function addToQueue(socketId) {
  if (!waitingQueue.includes(socketId)) {
    waitingQueue.push(socketId);
  }
}

/**
 * Remove a socket from the waiting queue.
 */
function removeFromQueue(socketId) {
  const index = waitingQueue.indexOf(socketId);
  if (index !== -1) {
    waitingQueue.splice(index, 1);
  }
}

/**
 * Try to match the given socket with another waiting user.
 * Returns { roomId, partnerId } if matched, or null if still waiting.
 */
function tryMatch(socketId) {
  // Find a waiting user that is not the current socket
  const partnerIndex = waitingQueue.findIndex((id) => id !== socketId);

  if (partnerIndex === -1) {
    // No partner available yet
    return null;
  }

  const partnerId = waitingQueue[partnerIndex];

  // Remove both from queue
  removeFromQueue(socketId);
  removeFromQueue(partnerId);

  // Create a room
  const roomId = uuidv4();
  rooms.set(roomId, { user1: socketId, user2: partnerId });
  socketToRoom.set(socketId, roomId);
  socketToRoom.set(partnerId, roomId);

  return { roomId, partnerId };
}

/**
 * Get the room a socket is currently in.
 */
function getRoomForSocket(socketId) {
  const roomId = socketToRoom.get(socketId);
  if (!roomId) return null;
  return { roomId, room: rooms.get(roomId) };
}

/**
 * Get the partner socket ID for a given socket in a room.
 */
function getPartner(socketId) {
  const entry = getRoomForSocket(socketId);
  if (!entry) return null;
  const { room } = entry;
  if (!room) return null;
  return room.user1 === socketId ? room.user2 : room.user1;
}

/**
 * Remove a socket from its current room.
 * Returns the partner's socket ID if one existed.
 */
function leaveRoom(socketId) {
  const entry = getRoomForSocket(socketId);
  if (!entry) return null;

  const { roomId, room } = entry;
  const partnerId = room.user1 === socketId ? room.user2 : room.user1;

  // Clean up room
  rooms.delete(roomId);
  socketToRoom.delete(socketId);
  socketToRoom.delete(partnerId);

  return partnerId;
}

/**
 * Full cleanup when a socket disconnects.
 * Removes from queue and leaves any active room.
 * Returns partner ID if they were in a room together.
 */
function cleanupSocket(socketId) {
  removeFromQueue(socketId);
  const partnerId = leaveRoom(socketId);
  return partnerId;
}

/**
 * Check if a socket is currently in a room.
 */
function isInRoom(socketId) {
  return socketToRoom.has(socketId);
}

/**
 * Check if a socket is currently in the queue.
 */
function isInQueue(socketId) {
  return waitingQueue.includes(socketId);
}

module.exports = {
  addToQueue,
  removeFromQueue,
  tryMatch,
  getRoomForSocket,
  getPartner,
  leaveRoom,
  cleanupSocket,
  isInRoom,
  isInQueue,
};
