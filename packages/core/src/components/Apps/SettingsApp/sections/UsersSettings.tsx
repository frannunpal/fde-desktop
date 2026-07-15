import { type FC, useCallback, useState } from 'react';
import {
  Stack,
  Text,
  Group,
  Button,
  Switch,
  PasswordInput,
  TextInput,
  Alert,
  Modal,
  ActionIcon,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import SettingsSection from '../../../Shared/SettingsSection/SettingsSection';
import { useUserStore, type User } from '../../../../stores/userStore';
import classes from '../SettingsApp.module.css';

const UsersSettings: FC = () => {
  const { users, currentUser, addUser, updateUser, deleteUser, setCurrentUser } = useUserStore();

  // New user modal
  const [opened, { open, close }] = useDisclosure(false);
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [newRememberSession, setNewRememberSession] = useState(true);
  const [newAutoLogin, setNewAutoLogin] = useState(false);
  const [error, setError] = useState('');

  // Edit mode
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editIsAdmin, setEditIsAdmin] = useState(false);
  const [editRememberSession, setEditRememberSession] = useState(true);
  const [editAutoLogin, setEditAutoLogin] = useState(false);

  const isAdmin = currentUser?.isAdmin ?? false;

  const handleAddUser = useCallback(async () => {
    setError('');
    if (!newName.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    try {
      await addUser({
        name: newName.trim(),
        password: newPassword || undefined,
        isAdmin: newIsAdmin,
        rememberSession: newRememberSession,
        autoLogin: newAutoLogin,
      });
      setNewName('');
      setNewPassword('');
      setNewIsAdmin(false);
      setNewRememberSession(true);
      setNewAutoLogin(false);
      close();
    } catch {
      setError('Error al crear usuario');
    }
  }, [newName, newPassword, newIsAdmin, newRememberSession, newAutoLogin, addUser, close]);

  const handleEdit = useCallback((user: User) => {
    setEditingUser(user.id);
    setEditName(user.name);
    setEditPassword('');
    setEditIsAdmin(user.isAdmin);
    setEditRememberSession(user.rememberSession);
    setEditAutoLogin(user.autoLogin);
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!editingUser) return;
    setError('');
    if (!editName.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    try {
      await updateUser(editingUser, {
        name: editName.trim(),
        password: editPassword || undefined,
        isAdmin: editIsAdmin,
        rememberSession: editRememberSession,
        autoLogin: editAutoLogin,
      });
      setEditingUser(null);
    } catch {
      setError('Error al actualizar usuario');
    }
  }, [
    editingUser,
    editName,
    editPassword,
    editIsAdmin,
    editRememberSession,
    editAutoLogin,
    updateUser,
  ]);

  const handleDelete = useCallback(
    async (userId: string) => {
      if (confirm('¿Eliminar este usuario? Esta acción no se puede deshacer.')) {
        await deleteUser(userId);
      }
    },
    [deleteUser],
  );

  const handleSwitchUser = useCallback(
    (user: User) => {
      setCurrentUser(user);
    },
    [setCurrentUser],
  );

  return (
    <SettingsSection
      title="Usuarios"
      description="Gestiona las cuentas de usuario y preferencias de sesión."
    >
      <Stack gap="md">
        {/* Current user info */}
        {currentUser && (
          <div className={classes.userInfoCard}>
            <Text size="sm" fw={500}>
              Usuario actual: {currentUser.name}
            </Text>
            <Text size="xs" c="dimmed">
              {currentUser.isAdmin ? 'Administrador' : 'Usuario'}
              {currentUser.rememberSession ? ' · Sesión recordada' : ''}
              {currentUser.autoLogin ? ' · Auto-login' : ''}
            </Text>
          </div>
        )}

        {/* User list */}
        {users.map(user => (
          <div key={user.id} className={classes.userRow}>
            {editingUser === user.id ? (
              /* Edit mode */
              <Stack gap="xs" style={{ flex: 1 }}>
                <TextInput
                  label="Nombre"
                  value={editName}
                  onChange={e => setEditName(e.currentTarget.value)}
                  size="xs"
                />
                <PasswordInput
                  label="Nueva contraseña (dejar vacío = no cambiar)"
                  value={editPassword}
                  onChange={e => setEditPassword(e.currentTarget.value)}
                  size="xs"
                />
                <Switch
                  label="Administrador"
                  checked={editIsAdmin}
                  onChange={e => setEditIsAdmin(e.currentTarget.checked)}
                  size="xs"
                />
                <Switch
                  label="Recordar sesión"
                  checked={editRememberSession}
                  onChange={e => setEditRememberSession(e.currentTarget.checked)}
                  size="xs"
                />
                {editRememberSession && (
                  <Switch
                    label="Auto-login sin contraseña"
                    checked={editAutoLogin}
                    onChange={e => setEditAutoLogin(e.currentTarget.checked)}
                    size="xs"
                  />
                )}
                {error && (
                  <Alert color="red" variant="light" p="xs">
                    {error}
                  </Alert>
                )}
                <Group gap="xs">
                  <Button size="xs" onClick={handleSaveEdit}>
                    Guardar
                  </Button>
                  <Button size="xs" variant="default" onClick={() => setEditingUser(null)}>
                    Cancelar
                  </Button>
                </Group>
              </Stack>
            ) : (
              /* View mode */
              <Group gap="sm" style={{ flex: 1 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: '#339af0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    fontWeight: 700,
                    color: '#fff',
                  }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <Text size="sm" fw={500}>
                    {user.name}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {user.isAdmin ? 'Admin' : 'User'}
                    {user.password ? ' · 🔒' : ''}
                    {user.rememberSession ? ' · 💾' : ''}
                    {user.autoLogin ? ' · 🚀' : ''}
                  </Text>
                </div>
                {isAdmin && (
                  <Group gap={4}>
                    <Tooltip label="Editar">
                      <ActionIcon size="sm" variant="subtle" onClick={() => handleEdit(user)}>
                        ✏️
                      </ActionIcon>
                    </Tooltip>
                    {user.id !== currentUser?.id && (
                      <Tooltip label="Eliminar">
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="red"
                          onClick={() => handleDelete(user.id)}
                        >
                          🗑️
                        </ActionIcon>
                      </Tooltip>
                    )}
                    {user.id !== currentUser?.id && (
                      <Tooltip label="Cambiar a este usuario">
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          onClick={() => handleSwitchUser(user)}
                        >
                          🔄
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </Group>
                )}
              </Group>
            )}
          </div>
        ))}

        {/* Add user button (admin only) */}
        {isAdmin && (
          <Button onClick={open} size="sm" variant="default">
            + Nuevo usuario
          </Button>
        )}

        {/* Add user modal */}
        <Modal opened={opened} onClose={close} title="Nuevo usuario" size="sm">
          <Stack gap="sm">
            <TextInput
              label="Nombre"
              value={newName}
              onChange={e => setNewName(e.currentTarget.value)}
              autoFocus
              required
            />
            <PasswordInput
              label="Contraseña (opcional)"
              value={newPassword}
              onChange={e => setNewPassword(e.currentTarget.value)}
            />
            <Switch
              label="Administrador"
              checked={newIsAdmin}
              onChange={e => setNewIsAdmin(e.currentTarget.checked)}
            />
            <Switch
              label="Recordar sesión al recargar"
              checked={newRememberSession}
              onChange={e => setNewRememberSession(e.currentTarget.checked)}
            />
            {newRememberSession && (
              <Switch
                label="Auto-login sin contraseña"
                checked={newAutoLogin}
                onChange={e => setNewAutoLogin(e.currentTarget.checked)}
              />
            )}
            {error && (
              <Alert color="red" variant="light">
                {error}
              </Alert>
            )}
            <Group grow>
              <Button variant="default" onClick={close}>
                Cancelar
              </Button>
              <Button onClick={handleAddUser}>Crear</Button>
            </Group>
          </Stack>
        </Modal>
      </Stack>
    </SettingsSection>
  );
};

export default UsersSettings;
