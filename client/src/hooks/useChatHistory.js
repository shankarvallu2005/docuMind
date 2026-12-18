import { useEffect, useState } from 'react';

const STORAGE_KEY = 'documind_chats';

function readChats() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function useChatHistory(incognito) {
  const [chats, setChats] = useState(() => (incognito ? [] : readChats()));

  useEffect(() => {
    if (incognito) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats.slice(0, 30)));
  }, [chats, incognito]);

  useEffect(() => {
    if (incognito) {
      setChats([]);
      localStorage.removeItem(STORAGE_KEY);
    } else {
      setChats(readChats());
    }
  }, [incognito]);

  const upsertChat = (chat) => {
    if (incognito) return;
    setChats((prev) => {
      const idx = prev.findIndex((c) => c.id === chat.id);
      if (idx === -1) return [chat, ...prev];
      const next = [...prev];
      next[idx] = { ...next[idx], ...chat };
      return next;
    });
  };

  const clearChats = () => {
    setChats([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  return { chats, setChats, upsertChat, clearChats };
}
