import React from 'react';

export default function TypingIndicator() {
  return (
    <div className="flex justify-start mb-2 animate-fade-in">
      <div className="bg-dark-500 px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}
