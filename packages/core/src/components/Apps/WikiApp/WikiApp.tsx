import { type FC, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import { useSettingsStore } from '../../../stores/settingsStore';
import classes from './WikiApp.module.css';

const WIKI_URL = `${import.meta.env.BASE_URL}wiki/index.html`;

const WikiApp: FC<WindowContentProps> = ({ notifyReady, window: win }) => {
  const { t } = useTranslation('common');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const hasNotified = useRef(false);
  const [wikiReady, setWikiReady] = useState(false);
  const themeMode = useSettingsStore(state => state.theme.mode);
  const themeModeRef = useRef(themeMode);

  // Keep themeModeRef in sync
  useEffect(() => {
    themeModeRef.current = themeMode;
  }, [themeMode]);

  // Reset scroll on iframe navigation
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      try {
        iframe.contentWindow?.scrollTo(0, 0);
      } catch {
        // Cross-origin restriction - ignore
      }
    };

    iframe.addEventListener('load', handleLoad);
    return () => iframe.removeEventListener('load', handleLoad);
  }, []);

  // Enviar tema al iframe cuando cambie
  useEffect(() => {
    if (iframeRef.current && wikiReady) {
      iframeRef.current.contentWindow?.postMessage({ type: 'fde-theme', mode: themeMode }, '*');
    }
  }, [themeMode, wikiReady]);

  // Escuchar mensajes del iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'wiki-ready') {
        setWikiReady(true);
        // Enviar tema actual inmediatamente
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'fde-theme', mode: themeModeRef.current },
          '*',
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Notificar ready
  useEffect(() => {
    if (hasNotified.current) return;
    hasNotified.current = true;
    notifyReady?.({
      ...(win?.contentData ?? {}),
    });
  }, [notifyReady, win?.contentData]);

  return (
    <div className={classes.container}>
      <iframe
        ref={iframeRef}
        src={WIKI_URL}
        className={classes.frame}
        title={t('common:wiki.title')}
        aria-label={t('common:wiki.ariaLabel')}
      />
    </div>
  );
};

export default WikiApp;
