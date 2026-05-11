import { useState, useEffect } from 'react';
import { GeneratedContent } from '../types';

const STORAGE_KEY = 'yt_faceless_generator_history';

export function useHistory() {
  const [history, setHistory] = useState<GeneratedContent[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch (err) {
        console.error('Failed to parse history', err);
      }
    }
  }, []);

  const saveToHistory = (item: GeneratedContent) => {
    const newHistory = [item, ...history];
    setHistory(newHistory);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
  };

  const deleteFromHistory = (id: string) => {
    const newHistory = history.filter((item) => item.id !== id);
    setHistory(newHistory);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  return { history, saveToHistory, deleteFromHistory, clearHistory };
}
