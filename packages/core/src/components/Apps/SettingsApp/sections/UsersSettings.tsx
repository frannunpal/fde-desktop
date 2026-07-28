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
import { useTranslation, Trans } from 'react-i18next';
import SettingsSection from '../../../Shared/SettingsSection/SettingsSection';
import { useUserStore, type User } from '../../../../stores/userStore';
import { useSettingsStore } from '../../../../stores/settingsStore';
import classes from '../SettingsApp.module.css';

const UsersSettings: FC = () => {
  const { t } = useTranslation('settings');
  const { users, currentUser, addUser, updateUser, deleteUser, setCurrentUser } = useUserStore();
  const multiUserEnvironment = useSettingsStore(state => state.multiUserEnvironment);
  const setMultiUserEnvironment = useSettingsStore(state => state.setMultiUserEnvironment);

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

  // Confirm mode switch modal
  const [confirmModeSwitch, setConfirmModeSwitch] = useState(false);
  const [pendingMode, setPendingMode] = useState<boolean | null>(null);

  const isAdmin = currentUser?.isAdmin ?? false;

  const handleModeToggle = useCallback((checked: boolean) => {
    setPendingMode(checked);
    setConfirmModeSwitch(true);
  }, []);

  const handleConfirmModeSwitch = useCallback(() => {
    if (pendingMode !== null) {
      setMultiUserEnvironment(pendingMode);
      setConfirmModeSwitch(false);
      // Force write to localStorage before reload to ensure persistence
      try {
        const key = 'fde-desktop:settings';
        const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
        stored.state = stored.state || {};
        stored.state.multiUserEnvironment = pendingMode;
        localStorage.setItem(key, JSON.stringify(stored));
      } catch {
        // ignore parse errors
      }
      window.location.reload();
    }
  }, [pendingMode, setMultiUserEnvironment]);

  const handleAddUser = useCallback(async () => {
    setError('');
    if (!newName.trim()) {
      setError(t('settings:users.nameRequired'));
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
      setError(t('settings:users.createError'));
    }
  }, [newName, newPassword, newIsAdmin, newRememberSession, newAutoLogin, addUser, close, t]);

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
      setError(t('settings:users.nameRequired'));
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
      setError(t('settings:users.updateError'));
    }
  }, [
    editingUser,
    editName,
    editPassword,
    editIsAdmin,
    editRememberSession,
    editAutoLogin,
    updateUser,
    t,
  ]);

  const handleDelete = useCallback(
    async (userId: string) => {
      if (confirm(t('settings:users.confirmDelete'))) {
        await deleteUser(userId);
      }
    },
    [deleteUser, t],
  );

  const handleSwitchUser = useCallback(
    (user: User) => {
      setCurrentUser(user);
    },
    [setCurrentUser],
  );

  return (
    <SettingsSection
      title={t('settings:users.title')}
      description={t('settings:users.description')}
    >
      <Stack gap="md">
        {/* Multi-user environment toggle (admin only) */}
        {currentUser?.isAdmin && (
          <Switch
            label={t('settings:users.multiUserEnvironment')}
            description={t('settings:users.multiUserEnvironmentDescription')}
            checked={multiUserEnvironment}
            onChange={e => handleModeToggle(e.currentTarget.checked)}
          />
        )}

        {/* Current user info */}
        {currentUser && (
          <div className={classes.userInfoCard}>
            <Text size="sm" fw={500}>
              {t('settings:users.currentUser', { name: currentUser.name })}
            </Text>
            <Text size="xs" c="dimmed">
              {currentUser.isAdmin ? t('settings:users.admin') : t('settings:users.user')}
              {currentUser.rememberSession ? ` · ${t('settings:users.sessionRemembered')}` : ''}
              {currentUser.autoLogin ? ` · ${t('settings:users.autoLogin')}` : ''}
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
                  label={t('settings:users.name')}
                  value={editName}
                  onChange={e => setEditName(e.currentTarget.value)}
                  size="xs"
                />
                <PasswordInput
                  label={t('settings:users.newPassword')}
                  value={editPassword}
                  onChange={e => setEditPassword(e.currentTarget.value)}
                  size="xs"
                />
                <Switch
                  label={t('settings:users.isAdmin')}
                  checked={editIsAdmin}
                  onChange={e => setEditIsAdmin(e.currentTarget.checked)}
                  size="xs"
                />
                <Switch
                  label={t('settings:users.rememberSession')}
                  checked={editRememberSession}
                  onChange={e => setEditRememberSession(e.currentTarget.checked)}
                  size="xs"
                />
                {editRememberSession && (
                  <Switch
                    label={t('settings:users.autoLoginNoPassword')}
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
                    {t('settings:users.save')}
                  </Button>
                  <Button size="xs" variant="default" onClick={() => setEditingUser(null)}>
                    {t('settings:users.cancel')}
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
                    {user.isAdmin ? t('settings:users.admin') : t('settings:users.user')}
                    {user.password ? ' · 🔒' : ''}
                    {user.rememberSession ? ' · 💾' : ''}
                    {user.autoLogin ? ' · 🚀' : ''}
                  </Text>
                </div>
                {isAdmin && (
                  <Group gap={4}>
                    <Tooltip label={t('settings:users.edit')}>
                      <ActionIcon size="sm" variant="subtle" onClick={() => handleEdit(user)}>
                        ✏️
                      </ActionIcon>
                    </Tooltip>
                    {user.id !== currentUser?.id && (
                      <Tooltip label={t('settings:users.delete')}>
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
                      <Tooltip label={t('settings:users.switchUser')}>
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
            {t('settings:users.newUser')}
          </Button>
        )}

        {/* Confirm mode switch modal */}
        <Modal
          opened={confirmModeSwitch}
          onClose={() => setConfirmModeSwitch(false)}
          title={t('settings:users.confirmModeSwitchTitle')}
          size="sm"
          centered
        >
          <Text size="sm" mb="md" component="div">
            <Trans
              i18nKey="settings:users.confirmModeSwitchMessage"
              t={t}
              values={{
                mode: pendingMode ? t('settings:users.multiUser') : t('settings:users.singleUser'),
              }}
              components={{ strong: <strong /> }}
            />
          </Text>
          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={() => setConfirmModeSwitch(false)}>
              {t('settings:users.cancel')}
            </Button>
            <Button color="red" onClick={handleConfirmModeSwitch}>
              {t('settings:users.confirmAndReload')}
            </Button>
          </Group>
        </Modal>

        {/* Add user modal */}
        <Modal
          opened={opened}
          onClose={close}
          title={t('settings:users.newUserModalTitle')}
          size="sm"
        >
          <Stack gap="sm">
            <TextInput
              label={t('settings:users.name')}
              value={newName}
              onChange={e => setNewName(e.currentTarget.value)}
              autoFocus
              required
            />
            <PasswordInput
              label={t('settings:users.passwordOptional')}
              value={newPassword}
              onChange={e => setNewPassword(e.currentTarget.value)}
            />
            <Switch
              label={t('settings:users.isAdmin')}
              checked={newIsAdmin}
              onChange={e => setNewIsAdmin(e.currentTarget.checked)}
            />
            <Switch
              label={t('settings:users.rememberSessionReload')}
              checked={newRememberSession}
              onChange={e => setNewRememberSession(e.currentTarget.checked)}
            />
            {newRememberSession && (
              <Switch
                label={t('settings:users.autoLoginNoPassword')}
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
                {t('settings:users.cancel')}
              </Button>
              <Button onClick={handleAddUser}>{t('settings:users.create')}</Button>
            </Group>
          </Stack>
        </Modal>
      </Stack>
    </SettingsSection>
  );
};

export default UsersSettings;
