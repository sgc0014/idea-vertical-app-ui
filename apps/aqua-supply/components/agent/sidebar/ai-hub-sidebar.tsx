import React from 'react';
import { ChatList } from './chatlist';

export const AIHubSidebar = () => {
  return (
    <div className="max-w-sm bg-background h-full p-4 px-6 flex flex-col gap-4 border-r">
      <p className="font-bold">Agents</p>
      <ChatList />
    </div>
  );
};
