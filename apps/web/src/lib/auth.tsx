import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { User } from '@cinderpath/domain';

interface AuthUser extends User {
  workspaceId: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ user: User }>;
  register: (email: string, password: string, name: string) => Promise<{ user: User }>;
  logout: () => Promise<void>;
  selectWorkspace: (workspaceId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);

  const { data: authData, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        const response = await api.get<{ user: User; workspaceId: string | null }>('/auth/me');
        return response;
      } catch {
        return null;
      }
    },
  });

  useEffect(() => {
    if (authData) {
      setUser({ ...authData.user, workspaceId: authData.workspaceId });
    } else {
      setUser(null);
    }
  }, [authData]);

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const response = await api.post<{ user: User }>('/auth/login', { email, password });
      return response;
    },
    onSuccess: (data) => {
      setUser({ ...data.user, workspaceId: null });
      queryClient.invalidateQueries({ queryKey: ['auth'] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async ({
      email,
      password,
      name,
    }: {
      email: string;
      password: string;
      name: string;
    }) => {
      const response = await api.post<{ user: User }>('/auth/register', {
        email,
        password,
        name,
      });
      return response;
    },
    onSuccess: (data) => {
      setUser({ ...data.user, workspaceId: null });
      queryClient.invalidateQueries({ queryKey: ['auth'] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.post('/auth/logout');
    },
    onSuccess: () => {
      setUser(null);
      queryClient.clear();
    },
  });

  const selectWorkspaceMutation = useMutation({
    mutationFn: async (workspaceId: string) => {
      await api.post('/auth/workspace', { workspaceId });
    },
    onSuccess: (_, workspaceId) => {
      if (user) {
        setUser({ ...user, workspaceId });
      }
      queryClient.invalidateQueries();
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login: (email, password) => loginMutation.mutateAsync({ email, password }),
        register: (email, password, name) => registerMutation.mutateAsync({ email, password, name }),
        logout: () => logoutMutation.mutateAsync(),
        selectWorkspace: (workspaceId) => selectWorkspaceMutation.mutateAsync(workspaceId),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
