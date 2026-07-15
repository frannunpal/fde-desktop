import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import UserLoginScreen from './UserLoginScreen';
import { useUserStore } from '../../stores/userStore';

// Mock the stores
vi.mock('../../stores/userStore', () => ({
  useUserStore: vi.fn(),
}));

vi.mock('../../stores/desktopStore', async importOriginal => {
  const actual = await importOriginal();
  const mockInitFs = vi.fn().mockResolvedValue(undefined);
  const mockStore = { initFs: mockInitFs };
  return {
    ...actual,
    useDesktopStore: vi.fn((selector?: (s: typeof mockStore) => unknown) => {
      return selector ? selector(mockStore) : mockStore;
    }),
    fileSystem: { isReady: vi.fn(() => false), reinitialize: vi.fn().mockResolvedValue(undefined) },
    resetDesktopState: vi.fn(),
  };
});

vi.mock('./LoginAnimation', () => ({
  default: () => <div data-testid="login-animation" />,
}));

vi.mock('./PixelDustBackground', () => ({
  default: () => <div data-testid="pixel-dust" />,
}));

const mockStore = {
  currentUser: null,
  users: [],
  isLoaded: true,
  loadUsers: vi.fn(),
  addUser: vi.fn(),
  setCurrentUser: vi.fn(),
  authenticate: vi.fn(),
};

function renderWithProviders() {
  return render(
    <MantineProvider>
      <UserLoginScreen />
    </MantineProvider>,
  );
}

describe('UserLoginScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector?: (state: typeof mockStore) => unknown) => {
        const state = mockStore;
        return selector ? selector(state) : state;
      },
    );
    (useUserStore as unknown as ReturnType<typeof vi.fn>).getState = vi.fn(() => mockStore);
  });

  describe('loading state', () => {
    it('renders loading state when not loaded', () => {
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore & { isLoaded: boolean }) => unknown) => {
          const state = { ...mockStore, isLoaded: false };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      expect(screen.getByText('Cargando...')).toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('renders empty state when no users', () => {
      renderWithProviders();
      expect(
        screen.getByText('No hay usuarios todavía. Crea el primer usuario para empezar.'),
      ).toBeInTheDocument();
      expect(screen.getByText('Crear primer usuario')).toBeInTheDocument();
    });

    it('shows register form when clicking create user', async () => {
      renderWithProviders();
      fireEvent.click(screen.getByText('Crear primer usuario'));
      await waitFor(() => {
        expect(screen.getByText('CREAR NUEVO USUARIO')).toBeInTheDocument();
      });
    });
  });

  describe('user list', () => {
    it('shows user list when users exist', () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
        {
          id: '2',
          name: 'Bob',
          isAdmin: false,
          rememberSession: true,
          autoLogin: false,
          createdAt: 1001,
        },
      ];
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      expect(screen.getByText('Alice')).toBeInTheDocument();
      expect(screen.getByText('Bob')).toBeInTheDocument();
      expect(screen.getByText('SELECCIONA UN USUARIO')).toBeInTheDocument();
    });

    it('shows admin badge for admin users', () => {
      const users = [
        {
          id: '1',
          name: 'Admin',
          isAdmin: true,
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      expect(screen.getByText('Administrador')).toBeInTheDocument();
    });

    it('shows "Crear nuevo usuario" button when users exist', () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      expect(screen.getByText('Crear nuevo usuario')).toBeInTheDocument();
    });
  });

  describe('password login', () => {
    it('shows password prompt when clicking a user with password', () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          password: 'h_hash',
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      fireEvent.click(screen.getByText('Alice'));
      expect(screen.getByText('INGRESA TU CONTRASEÑA')).toBeInTheDocument();
    });

    it('shows user avatar in password prompt', () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          password: 'h_hash',
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      fireEvent.click(screen.getByText('Alice'));
      expect(screen.getByText('A')).toBeInTheDocument(); // Avatar initial
    });

    it('shows error on wrong password', async () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          password: 'h_hash',
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      const authenticate = vi.fn().mockReturnValue(false);
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users, authenticate };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      fireEvent.click(screen.getByText('Alice'));

      // Type wrong password
      const pwInput = screen.getByPlaceholderText('Ingresa tu contraseña');
      fireEvent.change(pwInput, { target: { value: 'wrong' } });

      // Click Entrar
      fireEvent.click(screen.getByText('Entrar'));

      await waitFor(() => {
        expect(screen.getByText('Contraseña incorrecta')).toBeInTheDocument();
      });
    });

    it('calls handleLogin on Enter key', () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          password: 'h_hash',
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      fireEvent.click(screen.getByText('Alice'));

      const pwInput = screen.getByPlaceholderText('Ingresa tu contraseña');
      fireEvent.keyDown(pwInput, { key: 'Enter' });

      expect(mockStore.authenticate).toHaveBeenCalled();
    });

    it('has a Volver button to go back to user list', () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          password: 'h_hash',
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      fireEvent.click(screen.getByText('Alice'));

      fireEvent.click(screen.getByText('Volver'));
      expect(screen.getByText('SELECCIONA UN USUARIO')).toBeInTheDocument();
    });
  });

  describe('login without password', () => {
    it('calls handleLogin when clicking user without password', async () => {
      const users = [
        {
          id: '1',
          name: 'Alice',
          isAdmin: true,
          rememberSession: true,
          autoLogin: false,
          createdAt: 1000,
        },
      ];
      const authenticate = vi.fn().mockReturnValue(true);
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, users, authenticate };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      fireEvent.click(screen.getByText('Alice'));
      await waitFor(() => {
        expect(mockStore.setCurrentUser).toHaveBeenCalled();
      });
    });
  });

  describe('register form', () => {
    it('shows register form fields', async () => {
      renderWithProviders();
      fireEvent.click(screen.getByText('Crear primer usuario'));

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Dejar vacío = sin contraseña')).toBeInTheDocument();
        expect(screen.getByText('Administrador (puede gestionar usuarios)')).toBeInTheDocument();
        expect(screen.getByText('Recordar sesión al recargar')).toBeInTheDocument();
      });
    });

    it('shows auto-login switch when rememberSession is on', async () => {
      renderWithProviders();
      fireEvent.click(screen.getByText('Crear primer usuario'));

      await waitFor(() => {
        expect(screen.getByText('Auto-login sin contraseña')).toBeInTheDocument();
      });
    });

    it('hides auto-login switch when rememberSession is off', async () => {
      renderWithProviders();
      fireEvent.click(screen.getByText('Crear primer usuario'));

      // Toggle rememberSession off
      const rememberSwitch = screen.getByText('Recordar sesión al recargar');
      fireEvent.click(rememberSwitch);

      await waitFor(() => {
        expect(screen.queryByText('Auto-login sin contraseña')).not.toBeInTheDocument();
      });
    });

    it('shows error when name is empty', async () => {
      renderWithProviders();
      fireEvent.click(screen.getByText('Crear primer usuario'));

      await waitFor(() => {
        fireEvent.click(screen.getByText('Crear usuario'));
      });

      await waitFor(() => {
        expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
      });
    });

    it('calls addUser with correct data', async () => {
      const addUser = vi
        .fn()
        .mockResolvedValue({ id: 'new', name: 'Test', isAdmin: true, createdAt: Date.now() });
      (useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector?: (state: typeof mockStore) => unknown) => {
          const state = { ...mockStore, addUser };
          return selector ? selector(state) : state;
        },
      );

      renderWithProviders();
      fireEvent.click(screen.getByText('Crear primer usuario'));

      await waitFor(() => {
        const nameInput = screen.getByPlaceholderText('Tu nombre');
        fireEvent.change(nameInput, { target: { value: 'TestUser' } });
      });

      fireEvent.click(screen.getByText('Crear usuario'));

      await waitFor(() => {
        expect(addUser).toHaveBeenCalledWith({
          name: 'TestUser',
          password: undefined,
          isAdmin: false,
          rememberSession: true,
          autoLogin: false,
        });
      });
    });

    it('has a Cancelar button to go back', async () => {
      renderWithProviders();
      fireEvent.click(screen.getByText('Crear primer usuario'));

      await waitFor(() => {
        fireEvent.click(screen.getByText('Cancelar'));
      });

      expect(screen.getByText('SELECCIONA UN USUARIO')).toBeInTheDocument();
    });
  });

  describe('UI elements', () => {
    it('renders the logo', () => {
      renderWithProviders();
      expect(screen.getByText('FDE')).toBeInTheDocument();
    });

    it('renders pixel dust and animation', () => {
      renderWithProviders();
      expect(screen.getByTestId('pixel-dust')).toBeInTheDocument();
      expect(screen.getByTestId('login-animation')).toBeInTheDocument();
    });
  });
});
