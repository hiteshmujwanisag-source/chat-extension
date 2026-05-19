import React, { useState } from 'react';
import StartScreen from './components/StartScreen.jsx';
import ChatScreen from './components/ChatScreen.jsx';

// App-level state machine: 'start' | 'chat'
export default function App() {
  const [screen, setScreen] = useState('start');

  const handleStart = () => {
    setScreen('chat');
  };

  const handleLeave = () => {
    setScreen('start');
  };

  return (
    <div className="w-[380px] h-[560px] overflow-hidden bg-dark-900">
      {screen === 'start' && <StartScreen onStart={handleStart} />}
      {screen === 'chat' && <ChatScreen onLeave={handleLeave} />}
    </div>
  );
}
