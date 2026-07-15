import { type FC, useState, useEffect, useCallback, lazy, Suspense } from 'react';
import {
  TextInput,
  PasswordInput,
  Button,
  Stack,
  Group,
  Switch,
  Divider,
  Alert,
} from '@mantine/core';
import { useUserStore, type User } from '../../stores/userStore';
import { useChunkPreloader } from '../../hooks/useChunkPreloader';
import classes from './UserLoginScreen.module.css';

const LoginAnimation = lazy(() => import('./LoginAnimation'));
const PixelDustBackground = lazy(() => import('./PixelDustBackground'));

const UserLoginScreen: FC = () => {
  const { users, isLoaded, loadUsers, addUser, setCurrentUser, authenticate } = useUserStore();

  // Login mode
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Register mode
  const [showRegister, setShowRegister] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [newRememberSession, setNewRememberSession] = useState(true);
  const [newAutoLogin, setNewAutoLogin] = useState(false);
  const [registerError, setRegisterError] = useState('');

  // Fade from black
  const [showContent, setShowContent] = useState(false);

  // Preload heavy chunks while user is on login screen
  useChunkPreloader();

  // Load users on mount
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Fade in after mount
  useEffect(() => {
    const t = setTimeout(() => setShowContent(true), 100);
    return () => clearTimeout(t);
  }, []);

  const handleLogin = useCallback(
    async (userId?: string) => {
      const id = userId ?? selectedUserId;
      if (!id) return;

      const user = users.find(u => u.id === id);
      if (!user) return;

      if (user.password) {
        if (!authenticate(id, password)) {
          setLoginError('Contraseña incorrecta');
          return;
        }
      }

      setCurrentUser(user);

      // Lazy import desktopStore only when login happens
      const { useDesktopStore, fileSystem, resetDesktopState } =
        await import('../../stores/desktopStore');
      const initFs = useDesktopStore.getState().initFs;
      resetDesktopState();

      // Always call initFs after resetDesktopState — it handles both
      // ready and not-ready filesystem internally
      await initFs(user.id);
    },
    [selectedUserId, users, password, authenticate, setCurrentUser],
  );

  const handleSelectUser = useCallback(
    (user: User) => {
      if (user.password) {
        setSelectedUserId(user.id);
        setPassword('');
        setLoginError('');
      } else {
        handleLogin(user.id);
      }
    },
    [handleLogin],
  );

  const handleRegister = useCallback(async () => {
    setRegisterError('');

    if (!newName.trim()) {
      setRegisterError('El nombre es obligatorio');
      return;
    }

    try {
      const newUser = await addUser({
        name: newName.trim(),
        password: newPassword || undefined,
        isAdmin: newIsAdmin,
        rememberSession: newRememberSession,
        autoLogin: newAutoLogin,
      });
      setCurrentUser(newUser);
      setShowRegister(false);

      // Lazy import desktopStore only when registration happens
      const { useDesktopStore, fileSystem, resetDesktopState } =
        await import('../../stores/desktopStore');
      const initFs = useDesktopStore.getState().initFs;
      resetDesktopState();

      // Always call initFs after resetDesktopState
      await initFs(newUser.id);
    } catch (_e) {
      setRegisterError('Error al crear usuario');
    }
  }, [newName, newPassword, newIsAdmin, newAutoLogin, newRememberSession, addUser, setCurrentUser]);

  const handleCancelLogin = useCallback(() => {
    setSelectedUserId(null);
    setPassword('');
    setLoginError('');
  }, []);

  const renderContent = () => {
    if (showRegister) {
      return (
        <>
          <div className={classes.subtitle}>CREAR NUEVO USUARIO</div>
          <div className={classes.card}>
            <Stack gap="md">
              <div>
                <div className={classes.label}>Nombre</div>
                <TextInput
                  placeholder="Tu nombre"
                  value={newName}
                  onChange={e => setNewName(e.currentTarget.value)}
                  autoFocus
                  required
                />
              </div>
              <div>
                <div className={classes.label}>Contraseña (opcional)</div>
                <PasswordInput
                  placeholder="Dejar vacío = sin contraseña"
                  value={newPassword}
                  onChange={e => setNewPassword(e.currentTarget.value)}
                />
              </div>
              <Switch
                label="Administrador (puede gestionar usuarios)"
                checked={newIsAdmin}
                onChange={e => setNewIsAdmin(e.currentTarget.checked)}
              />
              <Switch
                label="Recordar sesión al recargar"
                checked={newRememberSession}
                onChange={e => setNewRememberSession(e.currentTarget.checked)}
                description="Si no, pedirá login cada vez que recargues"
              />
              {newRememberSession && (
                <Switch
                  label="Auto-login sin contraseña"
                  checked={newAutoLogin}
                  onChange={e => setNewAutoLogin(e.currentTarget.checked)}
                  description="Entra directo al recargar (solo si no hay contraseña)"
                />
              )}
              {registerError && (
                <Alert color="red" variant="filled" p="xs">
                  {registerError}
                </Alert>
              )}
              <Group grow>
                <Button variant="default" onClick={() => setShowRegister(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleRegister}>Crear usuario</Button>
              </Group>
            </Stack>
          </div>
        </>
      );
    }

    if (selectedUserId) {
      return (
        <>
          <div className={classes.subtitle}>INGRESA TU CONTRASEÑA</div>
          <div className={classes.card}>
            <Stack gap="md" align="center">
              {(() => {
                const user = users.find(u => u.id === selectedUserId);
                return user ? (
                  <div style={{ textAlign: 'center', marginBottom: 8 }}>
                    <div className={classes.avatar}>{user.name.charAt(0).toUpperCase()}</div>
                    <div style={{ fontWeight: 500 }}>{user.name}</div>
                  </div>
                ) : null;
              })()}
              <div style={{ width: '100%' }}>
                <div className={classes.label}>Contraseña</div>
                <PasswordInput
                  placeholder="Ingresa tu contraseña"
                  value={password}
                  onChange={e => setPassword(e.currentTarget.value)}
                  onKeyDown={e => e.key === 'Enter' && handleLogin()}
                  autoFocus
                  error={loginError || undefined}
                />
              </div>
              <Group grow>
                <Button variant="default" onClick={handleCancelLogin}>
                  Volver
                </Button>
                <Button onClick={() => handleLogin()}>Entrar</Button>
              </Group>
            </Stack>
          </div>
        </>
      );
    }

    return (
      <>
        <div className={classes.subtitle}>SELECCIONA UN USUARIO</div>

        {users.length === 0 ? (
          <div className={classes.card} style={{ textAlign: 'center' }}>
            <p style={{ opacity: 0.6, marginBottom: 16, fontSize: 14 }}>
              No hay usuarios todavía. Crea el primer usuario para empezar.
            </p>
            <Button onClick={() => setShowRegister(true)}>Crear primer usuario</Button>
          </div>
        ) : (
          <div className={classes.userList}>
            {users.map((user, i) => (
              <div
                key={user.id}
                className={classes.userCard}
                onClick={() => handleSelectUser(user)}
                style={{ animationDelay: `${0.2 + i * 0.06}s` }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className={classes.userAvatar}>{user.name.charAt(0).toUpperCase()}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{user.name}</div>
                    <div style={{ opacity: 0.4, fontSize: 11 }}>
                      {user.isAdmin ? 'Administrador' : 'Usuario'}
                      {user.password ? ' · Con contraseña' : ''}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {users.length > 0 && (
          <>
            <Divider
              label="o"
              labelPosition="center"
              style={{ width: '100%', maxWidth: 380, marginTop: 16, marginBottom: 12 }}
            />
            <Button variant="subtle" onClick={() => setShowRegister(true)}>
              Crear nuevo usuario
            </Button>
          </>
        )}
      </>
    );
  };

  return (
    <div className={`${classes.root} ${showContent ? classes.visible : ''}`}>
      {/* z-index 0: background gradient via CSS */}
      <div className={classes.bgLayer} />

      {/* z-index 1: pixel dust + 3D animation */}
      <div className={classes.animLayer}>
        <Suspense fallback={null}>
          <PixelDustBackground />
          <LoginAnimation />
        </Suspense>
      </div>

      {/* z-index 2: UI overlay */}
      <div className={classes.uiLayer}>
        <div className={classes.logo}>FDE</div>
        {isLoaded ? renderContent() : <div className={classes.subtitle}>Cargando...</div>}
      </div>
    </div>
  );
};

export default UserLoginScreen;
