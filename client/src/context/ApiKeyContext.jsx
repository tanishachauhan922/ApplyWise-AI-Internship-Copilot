import React, { createContext, useContext, useState, useEffect } from 'react';

const ApiKeyContext = createContext();

export const ApiKeyProvider = ({ children }) => {
  const [geminiKey, setGeminiKey] = useState(() => {
    return localStorage.getItem('applywise_gemini_key') || '';
  });

  const saveKey = (key) => {
    const trimmed = (key || '').trim();
    setGeminiKey(trimmed);
    if (trimmed) {
      localStorage.setItem('applywise_gemini_key', trimmed);
    } else {
      localStorage.removeItem('applywise_gemini_key');
    }
  };

  const removeKey = () => {
    setGeminiKey('');
    localStorage.removeItem('applywise_gemini_key');
  };

  return (
    <ApiKeyContext.Provider value={{ geminiKey, saveKey, removeKey, hasKey: !!geminiKey }}>
      {children}
    </ApiKeyContext.Provider>
  );
};

export const useApiKey = () => useContext(ApiKeyContext);
