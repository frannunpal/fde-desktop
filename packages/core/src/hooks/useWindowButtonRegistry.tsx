import {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  type FC,
  type ReactNode,
} from 'react';

interface RegistryContextValue {
  register: (id: string, rect: DOMRect) => void;
  unregister: (id: string) => void;
  getRect: (id: string) => DOMRect | undefined;
  minimizeRequest: string | null;
  requestMinimize: (id: string) => void;
  consumeMinimizeRequest: () => string | null;
}

const RegistryContext = createContext<RegistryContextValue | null>(null);

export const WindowButtonRegistryProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const registry = useRef<Map<string, DOMRect>>(new Map());
  const [minimizeRequest, setMinimizeRequest] = useState<string | null>(null);
  const minimizeRequestRef = useRef<string | null>(null);

  const register = (id: string, rect: DOMRect) => {
    registry.current.set(id, rect);
  };

  const unregister = (id: string) => {
    registry.current.delete(id);
  };

  const getRect = (id: string): DOMRect | undefined => {
    return registry.current.get(id);
  };

  const requestMinimize = useCallback((id: string) => {
    minimizeRequestRef.current = id;
    setMinimizeRequest(id);
  }, []);

  const consumeMinimizeRequest = useCallback(() => {
    const id = minimizeRequestRef.current;
    minimizeRequestRef.current = null;
    setMinimizeRequest(null);
    return id;
  }, []);

  return (
    <RegistryContext.Provider
      value={{
        register,
        unregister,
        getRect,
        minimizeRequest,
        requestMinimize,
        consumeMinimizeRequest,
      }}
    >
      {children}
    </RegistryContext.Provider>
  );
};

export const useWindowButtonRegistry = (): RegistryContextValue => {
  const ctx = useContext(RegistryContext);
  if (!ctx)
    throw new Error('useWindowButtonRegistry must be used within WindowButtonRegistryProvider');
  return ctx;
};
