import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

export interface User {
  id: string;
  name: string;
  password?: string;
  isAdmin: boolean;
  avatar?: string;
  createdAt: number;
  /** If false, always show login on reload (option A) */
  rememberSession: boolean;
  /** If true and no password, auto-login on reload (option B) */
  autoLogin: boolean;
}

/** Virtual default user for single-user mode (multiUserEnvironment: false). Separate from multi-user accounts. */
export const DEFAULT_USER: User = {
  id: 'default-user',
  name: 'User',
  isAdmin: true,
  createdAt: 0,
  rememberSession: true,
  autoLogin: true,
};

interface UserState {
  currentUser: User | null;
  users: User[];
  isLoaded: boolean;
  setCurrentUser: (user: User | null) => void;
  loadUsers: () => Promise<void>;
  saveUsers: () => Promise<void>;
  addUser: (user: Omit<User, 'id' | 'createdAt'>) => Promise<User>;
  updateUser: (id: string, data: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  authenticate: (id: string, password?: string) => boolean;
}

// Simple hash for passwords (not crypto-grade, enough for local desktop)
function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return 'h_' + Math.abs(hash).toString(36);
}

const STORAGE_KEY = 'fde-desktop:user-accounts';

function readAccounts(): { version: number; users: User[] } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeAccounts(users: User[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, users }));
  } catch (e) {
    console.warn('[UserStore] Failed to persist accounts:', e);
  }
}

export const useUserStore = create<UserState>((set, get) => ({
  currentUser: null,
  users: [],
  isLoaded: false,

  setCurrentUser: user => {
    set({ currentUser: user });
    // Only persist if rememberSession is true
    if (user && user.rememberSession) {
      localStorage.setItem('fde-desktop:current-user-id', user.id);
    } else {
      localStorage.removeItem('fde-desktop:current-user-id');
    }
  },

  loadUsers: async () => {
    const data = readAccounts();
    if (data?.users) {
      // Restore current user from stored ID (only if rememberSession is true)
      const savedId = localStorage.getItem('fde-desktop:current-user-id');
      let currentUser: User | null = null;
      if (savedId) {
        const saved = data.users.find(u => u.id === savedId) ?? null;
        if (saved) {
          // Option A: if rememberSession is false, don't restore
          if (saved.rememberSession) {
            // Option B: if autoLogin is true, auto-restore
            // (works with or without password — autoLogin is the user's explicit choice)
            if (saved.autoLogin) {
              currentUser = saved;
            }
          }
        }
      }
      set({ users: data.users, currentUser, isLoaded: true });
    } else {
      set({ isLoaded: true });
    }
  },

  saveUsers: async () => {
    const { users } = get();
    writeAccounts(users);
  },

  addUser: async userData => {
    const { users } = get();
    // First user must be admin
    const isFirstUser = users.length === 0;
    const newUser: User = {
      ...userData,
      id: uuidv4(),
      createdAt: Date.now(),
      isAdmin: isFirstUser ? true : userData.isAdmin,
      password: userData.password ? hashPassword(userData.password) : undefined,
      rememberSession: userData.rememberSession ?? true,
      autoLogin: userData.autoLogin ?? false,
    };
    set(state => ({ users: [...state.users, newUser] }));
    writeAccounts([...get().users]);
    return newUser;
  },

  updateUser: async (id, data) => {
    set(state => ({
      users: state.users.map(u =>
        u.id === id
          ? { ...u, ...data, password: data.password ? hashPassword(data.password) : u.password }
          : u,
      ),
    }));
    // Also update currentUser if it's the same user
    const { currentUser } = get();
    if (currentUser?.id === id) {
      set(state => ({
        currentUser: state.users.find(u => u.id === id) ?? currentUser,
      }));
    }
    writeAccounts(get().users);
  },

  deleteUser: async id => {
    set(state => ({
      users: state.users.filter(u => u.id !== id),
      currentUser: state.currentUser?.id === id ? null : state.currentUser,
    }));
    writeAccounts(get().users);
  },

  authenticate: (id, password) => {
    const user = get().users.find(u => u.id === id);
    if (!user) return false;
    if (!user.password) return true; // No password = free access
    if (!password) return false;
    return user.password === hashPassword(password);
  },
}));
