import { describe, it, expect, beforeEach } from 'vitest';
import { useUserStore } from './userStore';

describe('userStore', () => {
  beforeEach(() => {
    useUserStore.setState({
      currentUser: null,
      users: [],
      isLoaded: false,
    });
    localStorage.clear();
  });

  describe('initial state', () => {
    it('starts with no current user', () => {
      expect(useUserStore.getState().currentUser).toBeNull();
    });

    it('starts with empty users array', () => {
      expect(useUserStore.getState().users).toEqual([]);
    });

    it('starts with isLoaded false', () => {
      expect(useUserStore.getState().isLoaded).toBe(false);
    });
  });

  describe('setCurrentUser', () => {
    it('sets the current user and persists to localStorage when rememberSession is true', () => {
      const user = {
        id: 'usr_1',
        name: 'Alice',
        isAdmin: true,
        createdAt: 1000,
        rememberSession: true,
        autoLogin: false,
      };
      useUserStore.getState().setCurrentUser(user);
      expect(useUserStore.getState().currentUser).toEqual(user);
      expect(localStorage.getItem('fde-desktop:current-user-id')).toBe('usr_1');
    });

    it('does NOT persist to localStorage when rememberSession is false', () => {
      const user = {
        id: 'usr_2',
        name: 'Bob',
        isAdmin: false,
        createdAt: 1000,
        rememberSession: false,
        autoLogin: false,
      };
      useUserStore.getState().setCurrentUser(user);
      expect(useUserStore.getState().currentUser).toEqual(user);
      expect(localStorage.getItem('fde-desktop:current-user-id')).toBeNull();
    });

    it('removes localStorage key when set to null', () => {
      const user = {
        id: 'usr_1',
        name: 'Alice',
        isAdmin: true,
        createdAt: 1000,
        rememberSession: true,
        autoLogin: false,
      };
      useUserStore.getState().setCurrentUser(user);
      useUserStore.getState().setCurrentUser(null);
      expect(useUserStore.getState().currentUser).toBeNull();
      expect(localStorage.getItem('fde-desktop:current-user-id')).toBeNull();
    });
  });

  describe('addUser', () => {
    it('adds a user with generated id and createdAt', async () => {
      const user = await useUserStore.getState().addUser({
        name: 'Bob',
        isAdmin: false,
        rememberSession: true,
        autoLogin: false,
      });

      expect(user.id).toBeTruthy();
      expect(user.name).toBe('Bob');
      expect(user.createdAt).toBeGreaterThan(0);
      expect(user.password).toBeUndefined();
      expect(user.rememberSession).toBe(true);
      expect(user.autoLogin).toBe(false);
    });

    it('forces first user to be admin', async () => {
      const user = await useUserStore.getState().addUser({
        name: 'First',
        isAdmin: false,
      });

      expect(user.isAdmin).toBe(true);
    });

    it('allows non-first user to be non-admin', async () => {
      await useUserStore.getState().addUser({ name: 'Admin', isAdmin: true });
      const user = await useUserStore.getState().addUser({ name: 'Regular', isAdmin: false });

      expect(user.isAdmin).toBe(false);
    });

    it('hashes password if provided', async () => {
      const user = await useUserStore.getState().addUser({
        name: 'Carol',
        isAdmin: true,
        password: 'secret123',
      });

      expect(user.password).toBeTruthy();
      expect(user.password).not.toBe('secret123');
      expect(user.password).toMatch(/^h_/);
    });

    it('adds user to the users array', async () => {
      await useUserStore.getState().addUser({ name: 'Dave', isAdmin: true });
      expect(useUserStore.getState().users).toHaveLength(1);
      expect(useUserStore.getState().users[0].name).toBe('Dave');
    });

    it('persists to localStorage', async () => {
      await useUserStore.getState().addUser({ name: 'Persist', isAdmin: true });
      const raw = localStorage.getItem('fde-desktop:user-accounts');
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed.users).toHaveLength(1);
      expect(parsed.users[0].name).toBe('Persist');
    });

    it('defaults rememberSession to true and autoLogin to false', async () => {
      const user = await useUserStore.getState().addUser({ name: 'Default', isAdmin: true });
      expect(user.rememberSession).toBe(true);
      expect(user.autoLogin).toBe(false);
    });
  });

  describe('updateUser', () => {
    it('updates user name', async () => {
      const user = await useUserStore.getState().addUser({ name: 'Eve', isAdmin: true });
      await useUserStore.getState().updateUser(user.id, { name: 'Eve Updated' });

      const updated = useUserStore.getState().users.find(u => u.id === user.id);
      expect(updated?.name).toBe('Eve Updated');
    });

    it('updates currentUser if it is the same user', async () => {
      const user = await useUserStore.getState().addUser({ name: 'Frank', isAdmin: true });
      useUserStore.getState().setCurrentUser(user);
      await useUserStore.getState().updateUser(user.id, { name: 'Frank Updated' });

      expect(useUserStore.getState().currentUser?.name).toBe('Frank Updated');
    });

    it('hashes password on update', async () => {
      const user = await useUserStore.getState().addUser({ name: 'Grace', isAdmin: true });
      await useUserStore.getState().updateUser(user.id, { password: 'newpass' });

      const updated = useUserStore.getState().users.find(u => u.id === user.id);
      expect(updated?.password).toMatch(/^h_/);
    });

    it('does not change password if not provided', async () => {
      const user = await useUserStore
        .getState()
        .addUser({ name: 'Hank', isAdmin: true, password: 'original' });
      await useUserStore.getState().updateUser(user.id, { name: 'Hank Updated' });

      const updated = useUserStore.getState().users.find(u => u.id === user.id);
      expect(updated?.password).toMatch(/^h_/);
      expect(updated?.name).toBe('Hank Updated');
    });
  });

  describe('deleteUser', () => {
    it('removes user from array', async () => {
      const user = await useUserStore.getState().addUser({ name: 'Heidi', isAdmin: true });
      expect(useUserStore.getState().users).toHaveLength(1);

      await useUserStore.getState().deleteUser(user.id);
      expect(useUserStore.getState().users).toHaveLength(0);
    });

    it('sets currentUser to null if deleted user was current', async () => {
      const user = await useUserStore.getState().addUser({ name: 'Ivan', isAdmin: true });
      useUserStore.getState().setCurrentUser(user);

      await useUserStore.getState().deleteUser(user.id);
      expect(useUserStore.getState().currentUser).toBeNull();
    });

    it('does not affect currentUser if deleting another user', async () => {
      const user1 = await useUserStore.getState().addUser({ name: 'Admin', isAdmin: true });
      const user2 = await useUserStore.getState().addUser({ name: 'Other', isAdmin: false });
      useUserStore.getState().setCurrentUser(user1);

      await useUserStore.getState().deleteUser(user2.id);
      expect(useUserStore.getState().currentUser?.id).toBe(user1.id);
      expect(useUserStore.getState().users).toHaveLength(1);
    });
  });

  describe('authenticate', () => {
    it('returns true for user without password', async () => {
      const user = await useUserStore.getState().addUser({ name: 'Judy', isAdmin: true });
      expect(useUserStore.getState().authenticate(user.id)).toBe(true);
    });

    it('returns true for correct password', async () => {
      const user = await useUserStore
        .getState()
        .addUser({ name: 'Karl', isAdmin: true, password: 'pass' });
      expect(useUserStore.getState().authenticate(user.id, 'pass')).toBe(true);
    });

    it('returns false for wrong password', async () => {
      const user = await useUserStore
        .getState()
        .addUser({ name: 'Leo', isAdmin: true, password: 'correct' });
      expect(useUserStore.getState().authenticate(user.id, 'wrong')).toBe(false);
    });

    it('returns false for non-existent user', () => {
      expect(useUserStore.getState().authenticate('nonexistent')).toBe(false);
    });

    it('returns false when password is required but not provided', async () => {
      const user = await useUserStore
        .getState()
        .addUser({ name: 'Mike', isAdmin: true, password: 'secret' });
      expect(useUserStore.getState().authenticate(user.id)).toBe(false);
    });
  });

  describe('loadUsers', () => {
    it('restores currentUser from localStorage when rememberSession and autoLogin are true', async () => {
      const user = {
        id: 'usr_restore',
        name: 'Restore',
        isAdmin: true,
        createdAt: 1000,
        rememberSession: true,
        autoLogin: true,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_restore');

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser?.id).toBe('usr_restore');
      expect(useUserStore.getState().users).toHaveLength(1);
      expect(useUserStore.getState().isLoaded).toBe(true);
    });

    it('does NOT restore currentUser if rememberSession is false', async () => {
      const user = {
        id: 'usr_no_remember',
        name: 'NoRemember',
        isAdmin: true,
        createdAt: 1000,
        rememberSession: false,
        autoLogin: false,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_no_remember');

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
      expect(useUserStore.getState().users).toHaveLength(1);
    });

    it('does NOT restore currentUser if autoLogin is false (even with rememberSession)', async () => {
      const user = {
        id: 'usr_no_auto',
        name: 'NoAuto',
        isAdmin: true,
        createdAt: 1000,
        rememberSession: true,
        autoLogin: false,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_no_auto');

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
      expect(useUserStore.getState().users).toHaveLength(1);
    });

    it('does NOT restore if no saved userId', async () => {
      const user = {
        id: 'usr_no_restore',
        name: 'NoRestore',
        isAdmin: true,
        createdAt: 1000,
        rememberSession: true,
        autoLogin: true,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
      expect(useUserStore.getState().users).toHaveLength(1);
    });

    it('does NOT restore if saved userId does not match any user', async () => {
      const user = {
        id: 'usr_exists',
        name: 'Exists',
        isAdmin: true,
        createdAt: 1000,
        rememberSession: true,
        autoLogin: true,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_nonexistent');

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
      expect(useUserStore.getState().users).toHaveLength(1);
    });

    it('handles empty localStorage gracefully', async () => {
      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
      expect(useUserStore.getState().users).toEqual([]);
      expect(useUserStore.getState().isLoaded).toBe(true);
    });

    it('handles corrupted localStorage gracefully', async () => {
      localStorage.setItem('fde-desktop:user-accounts', 'not-json');

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
      expect(useUserStore.getState().users).toEqual([]);
      expect(useUserStore.getState().isLoaded).toBe(true);
    });
  });

  describe('saveUsers', () => {
    it('persists current users to localStorage', async () => {
      await useUserStore.getState().addUser({ name: 'SaveTest', isAdmin: true });
      await useUserStore.getState().saveUsers();

      const raw = localStorage.getItem('fde-desktop:user-accounts');
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed.users).toHaveLength(1);
      expect(parsed.users[0].name).toBe('SaveTest');
    });
  });

  describe('edge cases', () => {
    it('can add multiple users', async () => {
      await useUserStore.getState().addUser({ name: 'U1', isAdmin: true });
      await useUserStore.getState().addUser({ name: 'U2', isAdmin: false });
      await useUserStore.getState().addUser({ name: 'U3', isAdmin: false });

      expect(useUserStore.getState().users).toHaveLength(3);
    });

    it('can switch between users', async () => {
      const u1 = await useUserStore.getState().addUser({ name: 'Admin', isAdmin: true });
      const u2 = await useUserStore.getState().addUser({ name: 'User', isAdmin: false });

      useUserStore.getState().setCurrentUser(u1);
      expect(useUserStore.getState().currentUser?.name).toBe('Admin');

      useUserStore.getState().setCurrentUser(u2);
      expect(useUserStore.getState().currentUser?.name).toBe('User');
    });

    it('autoLogin with password DOES auto-restore (autoLogin is user choice)', async () => {
      const user = {
        id: 'usr_pw_auto',
        name: 'PwAuto',
        isAdmin: true,
        password: 'h_hash',
        createdAt: 1000,
        rememberSession: true,
        autoLogin: true,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_pw_auto');

      await useUserStore.getState().loadUsers();

      // Has password but autoLogin is true — should restore
      expect(useUserStore.getState().currentUser?.id).toBe('usr_pw_auto');
    });

    it('autoLogin with password but rememberSession false does NOT restore', async () => {
      const user = {
        id: 'usr_pw_no_remember',
        name: 'PwNoRemember',
        isAdmin: true,
        password: 'h_hash',
        createdAt: 1000,
        rememberSession: false,
        autoLogin: true,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_pw_no_remember');

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
    });

    it('password with autoLogin false does NOT restore', async () => {
      const user = {
        id: 'usr_pw_no_auto',
        name: 'PwNoAuto',
        isAdmin: true,
        password: 'h_hash',
        createdAt: 1000,
        rememberSession: true,
        autoLogin: false,
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [user] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_pw_no_auto');

      await useUserStore.getState().loadUsers();

      expect(useUserStore.getState().currentUser).toBeNull();
    });
  });
});
