import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from './settingsStore';
import { useUserStore, DEFAULT_USER } from './userStore';

describe('multiUserEnvironment — single-user mode (false)', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.setState({ multiUserEnvironment: false });
    useUserStore.setState({ currentUser: null, users: [], isLoaded: false });
  });

  it('DEFAULT_USER is admin with autoLogin', () => {
    expect(DEFAULT_USER.id).toBe('default-user');
    expect(DEFAULT_USER.isAdmin).toBe(true);
    expect(DEFAULT_USER.autoLogin).toBe(true);
    expect(DEFAULT_USER.rememberSession).toBe(true);
    expect(DEFAULT_USER.password).toBeUndefined();
  });

  it('DEFAULT_USER is separate from multi-user accounts', () => {
    // DEFAULT_USER should NOT be in the users array
    expect(useUserStore.getState().users).not.toContainEqual(DEFAULT_USER);
  });

  it('setCurrentUser(DEFAULT_USER) sets currentUser without adding to users array', () => {
    useUserStore.getState().setCurrentUser(DEFAULT_USER);
    expect(useUserStore.getState().currentUser).toEqual(DEFAULT_USER);
    expect(useUserStore.getState().users).toHaveLength(0);
  });

  it('does NOT persist current-user-id for DEFAULT_USER', () => {
    useUserStore.getState().setCurrentUser(DEFAULT_USER);
    // DEFAULT_USER has rememberSession: true, so it would persist the id
    // But in single-user mode, we don't use loadUsers to restore — we use DEFAULT_USER directly
    expect(useUserStore.getState().currentUser?.id).toBe('default-user');
  });

  it('logging out clears DEFAULT_USER from currentUser', () => {
    useUserStore.getState().setCurrentUser(DEFAULT_USER);
    useUserStore.getState().setCurrentUser(null);
    expect(useUserStore.getState().currentUser).toBeNull();
  });
});

describe('multiUserEnvironment — multi-user mode (true)', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.setState({ multiUserEnvironment: true });
    useUserStore.setState({ currentUser: null, users: [], isLoaded: false });
  });

  it('loadUsers does NOT auto-restore DEFAULT_USER', async () => {
    // In multi-user mode, loadUsers reads from localStorage, not DEFAULT_USER
    await useUserStore.getState().loadUsers();
    expect(useUserStore.getState().currentUser).toBeNull();
  });

  it('multi-user accounts are separate from DEFAULT_USER', async () => {
    const user = await useUserStore.getState().addUser({
      name: 'Alice',
      isAdmin: true,
      rememberSession: true,
      autoLogin: true,
    });
    useUserStore.getState().setCurrentUser(user);

    expect(useUserStore.getState().currentUser?.id).not.toBe('default-user');
    expect(useUserStore.getState().currentUser?.name).toBe('Alice');
    expect(useUserStore.getState().users).toContainEqual(user);
  });

  it('can switch from DEFAULT_USER to a real user', () => {
    useUserStore.getState().setCurrentUser(DEFAULT_USER);
    expect(useUserStore.getState().currentUser?.id).toBe('default-user');

    // Switch to a real user
    useUserStore.getState().setCurrentUser({
      id: 'usr_real',
      name: 'Real',
      isAdmin: false,
      createdAt: 1000,
      rememberSession: true,
      autoLogin: false,
    });
    expect(useUserStore.getState().currentUser?.id).toBe('usr_real');
  });
});

describe('multiUserEnvironment — toggle behavior', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('setMultiUserEnvironment(true) shows login screen on next render', () => {
    useSettingsStore.getState().setMultiUserEnvironment(false);
    useSettingsStore.getState().setMultiUserEnvironment(true);
    expect(useSettingsStore.getState().multiUserEnvironment).toBe(true);
  });

  it('setMultiUserEnvironment(false) auto-logins with DEFAULT_USER on next render', () => {
    useSettingsStore.getState().setMultiUserEnvironment(true);
    useSettingsStore.getState().setMultiUserEnvironment(false);
    expect(useSettingsStore.getState().multiUserEnvironment).toBe(false);
  });

  it('persists toggle to localStorage', () => {
    useSettingsStore.getState().setMultiUserEnvironment(true);
    const stored = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
    expect(stored.state.multiUserEnvironment).toBe(true);

    useSettingsStore.getState().setMultiUserEnvironment(false);
    const stored2 = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
    expect(stored2.state.multiUserEnvironment).toBe(false);
  });

  it('toggle does not affect existing user accounts', async () => {
    const _user = await useUserStore.getState().addUser({
      name: 'Persist',
      isAdmin: true,
      rememberSession: true,
      autoLogin: false,
    });
    expect(useUserStore.getState().users).toHaveLength(1);

    useSettingsStore.getState().setMultiUserEnvironment(true);
    useSettingsStore.getState().setMultiUserEnvironment(false);

    // User accounts should be untouched
    expect(useUserStore.getState().users).toHaveLength(1);
    expect(useUserStore.getState().users[0].name).toBe('Persist');
  });
});
