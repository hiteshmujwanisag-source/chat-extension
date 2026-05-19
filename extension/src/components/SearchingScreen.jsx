import React from 'react';

export default function SearchingScreen({ onCancel }) {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-dark-900 px-6 animate-fade-in">
      {/* Spinner */}
      <div className="relative mb-8">
        <div className="w-16 h-16 rounded-full border-2 border-dark-400" />
        <div className="absolute inset-0 w-16 h-16 rounded-full border-2 border-t-accent border-r-transparent border-b-transparent border-l-transparent animate-spin" />
      </div>

      <h2 className="text-lg font-semibold text-white mb-2">Finding a stranger…</h2>
      <p className="text-sm text-gray-500 mb-10">
        Connecting you to someone random
      </p>

      <button
        onClick={onCancel}
        className="px-6 py-2 rounded-lg border border-dark-400 text-gray-400 hover:text-white hover:border-gray-500 transition-colors text-sm"
      >
        Cancel
      </button>
    </div>
  );
}
