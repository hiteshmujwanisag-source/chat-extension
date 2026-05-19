import React from 'react';

export default function MessageBubble({ message, isOwn }) {
  return (
    <div
      className={`flex mb-2 animate-slide-up ${isOwn ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`
          max-w-[75%] px-3 py-2 rounded-2xl text-sm leading-relaxed break-words
          ${isOwn
            ? 'bg-accent text-white rounded-br-sm'
            : 'bg-dark-500 text-gray-200 rounded-bl-sm'
          }
        `}
      >
        {message}
      </div>
    </div>
  );
}
