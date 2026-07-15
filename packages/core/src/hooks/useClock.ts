import { useState, useEffect, useRef } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

const formatTime = (date: Date, locale: string): string =>
  new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);

export const useClock = (): string => {
  const language = useSettingsStore(state => state.language);
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [time, setTime] = useState(() => formatTime(new Date(), language));

  useEffect(() => {
    const id = setInterval(() => setTime(formatTime(new Date(), languageRef.current)), 1000);
    return () => clearInterval(id);
  }, []);

  return time;
};
