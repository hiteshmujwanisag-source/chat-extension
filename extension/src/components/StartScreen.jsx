import React from 'react';

export default function StartScreen({ onStart }) {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-dark-900 px-6 animate-fade-in">
      {/* Logo / Icon */}
      <div className="mb-6 flex items-center justify-center w-20 h-20 rounded-full bg-dark-600 border border-dark-400">
        <svg
          className="w-10 h-10 text-accent"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      </div>

      {/* Title */}
      <h1 className="text-2xl font-bold text-white mb-2 tracking-tight">
        Anonymous Chat
      </h1>
      <p className="text-sm text-gray-500 text-center mb-10 leading-relaxed">
        Connect instantly with a random stranger.
        <br />
        No accounts. No history. Just chat.
      </p>

      {/* Start Button */}
      <button
        onClick={onStart}
        className="w-full py-3 px-6 bg-accent hover:bg-accent-hover active:scale-95 text-white font-semibold rounded-xl transition-all duration-150 text-base shadow-lg shadow-accent/20"
      >
        Start Chat
      </button>

      {/* Disclaimer */}
      <p className="mt-6 text-xs text-gray-600 text-center">
        By chatting you agree to be respectful.
        <br />
        Messages are not stored.
      </p>
    </div>
  );
}
