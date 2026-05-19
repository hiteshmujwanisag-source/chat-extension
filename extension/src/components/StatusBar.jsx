import React from 'react';

export default function StatusBar({ status }) {
  const configs = {
    connected: {
      dot: 'bg-green-500',
      text: 'Connected to stranger',
      textColor: 'text-green-400',
    },
    disconnected: {
      dot: 'bg-red-500',
      text: 'Stranger disconnected',
      textColor: 'text-red-400',
    },
    searching: {
      dot: 'bg-yellow-500 animate-pulse',
      text: 'Searching…',
      textColor: 'text-yellow-400',
    },
  };

  const config = configs[status] || configs.searching;

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-dark-800 border-b border-dark-600">
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${config.dot}`} />
      <span className={`text-xs font-medium ${config.textColor}`}>
        {config.text}
      </span>
    </div>
  );
}
