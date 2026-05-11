import { type FC, useEffect, useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import { isDocker } from '../../../utils/getRuntime';
import { CodeServerNotSupported } from './CodeServerNotSupported';
import classes from './CodeServerApp.module.css';

type CodeServerStatus = 'idle' | 'starting' | 'running' | 'error';

interface CodeServerAppState {
  status: CodeServerStatus;
  url: string | null;
  error: string | null;
}

const CodeServerAppInner: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const { t } = useTranslation('apps');
  const win = window;

  const [state, setState] = useState<CodeServerAppState>({
    status: 'idle',
    url: null,
    error: null,
  });

  const hasNotifiedRef = useRef(false);
  const startingRef = useRef(false);
  const mountedRef = useRef(true);
  const startCodeServerRef = useRef<() => void>(() => {});
  const stopCodeServerRef = useRef<() => void>(() => {});

  const stopCodeServer = useCallback(async () => {
    try {
      await fetch('/api/code-server/stop', { method: 'POST' });
    } catch (err) {
      console.error('[CodeServerApp] Error stopping code-server:', err);
    }
  }, []);

  const startCodeServer = useCallback(async () => {
    if (startingRef.current) return;
    startingRef.current = true;

    setState(prev => ({ ...prev, status: 'starting', error: null }));

    try {
      const response = await fetch('/api/code-server/start', { method: 'POST' });
      if (!mountedRef.current) return;
      const data = await response.json();

      if (data.success && data.url) {
        setState({
          status: 'running',
          url: data.url,
          error: null,
        });
      } else {
        setState({
          status: 'error',
          url: null,
          error: data.error || 'Failed to start code-server',
        });
      }
    } catch (err) {
      setState({
        status: 'error',
        url: null,
        error: err instanceof Error ? err.message : 'Failed to start code-server',
      });
    } finally {
      startingRef.current = false;
    }
  }, []);

  useEffect(() => {
    startCodeServerRef.current = startCodeServer;
  }, [startCodeServer]);

  useEffect(() => {
    stopCodeServerRef.current = stopCodeServer;
  }, [stopCodeServer]);

  useEffect(() => {
    startCodeServerRef.current();

    return () => {
      mountedRef.current = false;
      stopCodeServerRef.current();
    };
  }, []);

  useEffect(() => {
    if (!hasNotifiedRef.current && notifyReady) {
      hasNotifiedRef.current = true;
      notifyReady({
        ...(win?.contentData ?? {}),
        status: state.status,
        restart: startCodeServer,
      });
    }
  }, [notifyReady, state.status, startCodeServer, win?.contentData]);

  useEffect(() => {
    if (hasNotifiedRef.current && notifyReady) {
      notifyReady({
        ...(win?.contentData ?? {}),
        status: state.status,
      });
    }
  }, [state.status, notifyReady, win?.contentData]);

  if (state.status === 'idle' || state.status === 'starting') {
    return (
      <div className={classes.container}>
        <div className={classes.loading}>
          <div className={classes.spinner} />
          <p>{t('apps:codeServer.starting')}</p>
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className={classes.container}>
        <div className={classes.error}>
          <h3>{t('apps:codeServer.failed')}</h3>
          <p>{state.error}</p>
          <button onClick={startCodeServer} className={classes.retryButton}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={classes.container}>
      <iframe
        src={state.url || ''}
        className={classes.iframe}
        title={t('codeServer.title')}
        allow="clipboard-read; clipboard-write"
      />
    </div>
  );
};

const CodeServerApp: FC<WindowContentProps> = props => {
  if (!isDocker()) {
    return <CodeServerNotSupported />;
  }
  return <CodeServerAppInner {...props} />;
};

export default CodeServerApp;
