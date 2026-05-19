import React, { useState, useEffect, useRef, useCallback } from 'react';
import MessageBubble from './MessageBubble.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import StatusBar from './StatusBar.jsx';
import socket from '../socket.js';

const MAX_LENGTH = 300;

export default function ChatScreen({ onLeave }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [status, setStatus] = useState('searching'); // 'searching' | 'connected' | 'disconnected'
  const [strangerTyping, setStrangerTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, strangerTyping, scrollToBottom]);

  // Show error briefly
  const showError = useCallback((text) => {
    setErrorMsg(text);
    setTimeout(() => setErrorMsg(''), 3000);
  }, []);

  // Add a system message
  const addSystemMessage = useCallback((text) => {
    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), type: 'system', text },
    ]);
  }, []);

  useEffect(() => {
    // Connect socket if not already connected
    if (!socket.connected) {
      socket.connect();
    }

    // Request a partner
    socket.emit('find_partner');

    // ── Event handlers ──────────────────────────────────────────────────────

    const onSearching = () => {
      setStatus('searching');
      setStrangerTyping(false);
    };

    const onMatched = () => {
      setStatus('connected');
      setMessages([]);
      setStrangerTyping(false);
      addSystemMessage('You are now connected to a stranger. Say hi!');
    };

    const onReceiveMessage = ({ message }) => {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + Math.random(), type: 'stranger', text: message },
      ]);
      setStrangerTyping(false);
    };

    const onStrangerTyping = () => {
      setStrangerTyping(true);
    };

    const onStrangerStopTyping = () => {
      setStrangerTyping(false);
    };

    const onPartnerDisconnected = () => {
      setStatus('disconnected');
      setStrangerTyping(false);
      addSystemMessage('Stranger has disconnected.');
    };

    const onErrorMessage = ({ text }) => {
      showError(text);
    };

    const onConnectError = () => {
      showError('Cannot connect to server. Is it running?');
    };

    socket.on('searching', onSearching);
    socket.on('matched', onMatched);
    socket.on('receive_message', onReceiveMessage);
    socket.on('stranger_typing', onStrangerTyping);
    socket.on('stranger_stop_typing', onStrangerStopTyping);
    socket.on('partner_disconnected', onPartnerDisconnected);
    socket.on('error_message', onErrorMessage);
    socket.on('connect_error', onConnectError);

    return () => {
      socket.off('searching', onSearching);
      socket.off('matched', onMatched);
      socket.off('receive_message', onReceiveMessage);
      socket.off('stranger_typing', onStrangerTyping);
      socket.off('stranger_stop_typing', onStrangerStopTyping);
      socket.off('partner_disconnected', onPartnerDisconnected);
      socket.off('error_message', onErrorMessage);
      socket.off('connect_error', onConnectError);
    };
  }, [addSystemMessage, showError]);

  // ── Typing detection ──────────────────────────────────────────────────────

  const handleInputChange = (e) => {
    const val = e.target.value;
    if (val.length > MAX_LENGTH) return;
    setInputValue(val);

    if (status !== 'connected') return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing');
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit('stop_typing');
    }, 1500);
  };

  // ── Send message ──────────────────────────────────────────────────────────

  const sendMessage = () => {
    const trimmed = inputValue.trim();
    if (!trimmed || status !== 'connected') return;

    // Optimistic UI
    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), type: 'own', text: trimmed },
    ]);
    setInputValue('');

    // Stop typing indicator
    clearTimeout(typingTimeoutRef.current);
    isTypingRef.current = false;
    socket.emit('stop_typing');

    socket.emit('send_message', { message: trimmed });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ── Skip ─────────────────────────────────────────────────────────────────

  const handleSkip = () => {
    setMessages([]);
    setStrangerTyping(false);
    setStatus('searching');
    clearTimeout(typingTimeoutRef.current);
    isTypingRef.current = false;
    socket.emit('skip');
  };

  // ── Leave (back to start) ─────────────────────────────────────────────────

  const handleLeave = () => {
    clearTimeout(typingTimeoutRef.current);
    socket.disconnect();
    onLeave();
  };

  const isConnected = status === 'connected';
  const charCount = inputValue.length;

  return (
    <div className="flex flex-col h-full bg-dark-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-dark-800 border-b border-dark-600 flex-shrink-0">
        <button
          onClick={handleLeave}
          className="text-gray-500 hover:text-gray-300 transition-colors p-1 -ml-1"
          title="Leave chat"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          <span className="text-sm font-semibold text-white">Anonymous Chat</span>
        </div>

        <button
          onClick={handleSkip}
          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-dark-500 hover:bg-dark-400 text-gray-300 hover:text-white transition-colors border border-dark-400"
          title="Skip to next stranger"
        >
          Skip
        </button>
      </div>

      {/* Status bar */}
      <StatusBar status={status} />

      {/* Error message */}
      {errorMsg && (
        <div className="mx-3 mt-2 px-3 py-2 bg-red-900/40 border border-red-800/50 rounded-lg text-xs text-red-300 animate-fade-in flex-shrink-0">
          {errorMsg}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-0">
        {messages.length === 0 && status === 'searching' && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-10 h-10 rounded-full border-2 border-t-accent border-r-transparent border-b-transparent border-l-transparent animate-spin mb-4" />
            <p className="text-sm text-gray-500">Looking for a stranger…</p>
          </div>
        )}

        {messages.map((msg) => {
          if (msg.type === 'system') {
            return (
              <div key={msg.id} className="flex justify-center my-3">
                <span className="text-xs text-gray-600 bg-dark-700 px-3 py-1 rounded-full">
                  {msg.text}
                </span>
              </div>
            );
          }
          return (
            <MessageBubble
              key={msg.id}
              message={msg.text}
              isOwn={msg.type === 'own'}
            />
          );
        })}

        {strangerTyping && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 px-3 py-3 bg-dark-800 border-t border-dark-600">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              disabled={!isConnected}
              placeholder={isConnected ? 'Type a message…' : 'Waiting for connection…'}
              rows={1}
              className="
                w-full bg-dark-600 text-white placeholder-gray-600
                rounded-xl px-3 py-2.5 text-sm resize-none
                border border-dark-400 focus:border-accent/50 focus:outline-none
                disabled:opacity-40 disabled:cursor-not-allowed
                transition-colors leading-relaxed
                max-h-24 overflow-y-auto
              "
              style={{ minHeight: '40px' }}
            />
            {isConnected && charCount > 250 && (
              <span className={`absolute bottom-1 right-2 text-xs ${charCount >= MAX_LENGTH ? 'text-red-400' : 'text-gray-500'}`}>
                {charCount}/{MAX_LENGTH}
              </span>
            )}
          </div>

          <button
            onClick={sendMessage}
            disabled={!isConnected || !inputValue.trim()}
            className="
              flex-shrink-0 w-10 h-10 rounded-xl bg-accent hover:bg-accent-hover
              disabled:opacity-30 disabled:cursor-not-allowed
              flex items-center justify-center transition-all active:scale-95
            "
            title="Send message"
          >
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
