import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Label } from '@cinderpath/ui';
import { api } from '../lib/api';
import { Tabs, type Tab } from '../components/Tabs';
import { Loading } from '../components/Loading';

interface Workspace {
  id: string;
  name: string;
  slug: string;
  avatar: string | null;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

export function SettingsPage() {
  const queryClient = useQueryClient();

  const { data: workspacesData } = useQuery({
    queryKey: ['workspaces'],
    queryFn: () => api.get<{ workspaces: Workspace[] }>('/workspaces'),
  });

  const { data: userData } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => api.get<{ user: User }>('/auth/me'),
  });

  const currentWorkspace = workspacesData?.workspaces?.[0];
  const currentUser = userData?.user;

  const tabs: Tab[] = [
    {
      id: 'profile',
      label: 'Profile',
      content: currentUser ? <ProfileSettings user={currentUser} /> : <Loading />,
    },
    {
      id: 'workspace',
      label: 'Workspace',
      content: currentWorkspace ? <WorkspaceSettings workspace={currentWorkspace} /> : <Loading />,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      content: <NotificationSettings />,
    },
    {
      id: 'appearance',
      label: 'Appearance',
      content: <AppearanceSettings />,
    },
  ];

  return (
    <div className="container mx-auto max-w-5xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary">Settings</h1>
        <p className="mt-1 text-text-secondary">Manage your account and workspace preferences</p>
      </div>

      <Tabs tabs={tabs} defaultTab="profile" />
    </div>
  );
}

function ProfileSettings({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);

  const updateProfileMutation = useMutation({
    mutationFn: (data: { name: string; email: string }) =>
      api.patch(`/users/${user.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate({ name, email });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              required
            />
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your.email@example.com"
              required
            />
          </div>

          <div>
            <Label htmlFor="avatar">Avatar URL</Label>
            <Input
              id="avatar"
              type="url"
              placeholder="https://example.com/avatar.jpg"
            />
            <p className="mt-1 text-xs text-text-tertiary">
              Enter a URL to your avatar image
            </p>
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={updateProfileMutation.isPending}>
              {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setName(user.name);
                setEmail(user.email);
              }}
            >
              Cancel
            </Button>
          </div>

          {updateProfileMutation.isSuccess && (
            <div className="rounded-md bg-mint-accent/10 p-3 text-sm text-mint-accent">
              Profile updated successfully
            </div>
          )}

          {updateProfileMutation.isError && (
            <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-500">
              Failed to update profile
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function WorkspaceSettings({ workspace }: { workspace: Workspace }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(workspace.name);
  const [slug, setSlug] = useState(workspace.slug);

  const updateWorkspaceMutation = useMutation({
    mutationFn: (data: { name: string; slug: string }) =>
      api.patch(`/workspaces/${workspace.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateWorkspaceMutation.mutate({ name, slug });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="workspace-name">Workspace Name</Label>
            <Input
              id="workspace-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Workspace name"
              required
            />
          </div>

          <div>
            <Label htmlFor="workspace-slug">Workspace Slug</Label>
            <Input
              id="workspace-slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="workspace-slug"
              required
            />
            <p className="mt-1 text-xs text-text-tertiary">
              Used in URLs. Lowercase letters, numbers, and hyphens only.
            </p>
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={updateWorkspaceMutation.isPending}>
              {updateWorkspaceMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setName(workspace.name);
                setSlug(workspace.slug);
              }}
            >
              Cancel
            </Button>
          </div>

          {updateWorkspaceMutation.isSuccess && (
            <div className="rounded-md bg-mint-accent/10 p-3 text-sm text-mint-accent">
              Workspace updated successfully
            </div>
          )}
        </form>

        <div className="mt-8 border-t border-border pt-8">
          <h3 className="text-lg font-semibold text-text-primary">Danger Zone</h3>
          <p className="mt-2 text-sm text-text-secondary">
            Irreversible actions that affect your workspace
          </p>
          <div className="mt-4 rounded-lg border border-red-500/50 bg-red-500/5 p-4">
            <h4 className="font-medium text-text-primary">Delete Workspace</h4>
            <p className="mt-1 text-sm text-text-secondary">
              Once deleted, all data will be permanently removed.
            </p>
            <Button variant="danger" className="mt-4">
              Delete Workspace
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function NotificationSettings() {
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [mentionNotifications, setMentionNotifications] = useState(true);
  const [assignmentNotifications, setAssignmentNotifications] = useState(true);
  const [commentNotifications, setCommentNotifications] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification Preferences</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-text-primary">Email Notifications</h4>
              <p className="text-sm text-text-secondary">
                Receive email notifications for activity
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="h-5 w-5 rounded border-border"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-text-primary">Mention Notifications</h4>
              <p className="text-sm text-text-secondary">
                Get notified when someone @mentions you
              </p>
            </div>
            <input
              type="checkbox"
              checked={mentionNotifications}
              onChange={(e) => setMentionNotifications(e.target.checked)}
              className="h-5 w-5 rounded border-border"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-text-primary">Assignment Notifications</h4>
              <p className="text-sm text-text-secondary">
                Get notified when assigned to an issue
              </p>
            </div>
            <input
              type="checkbox"
              checked={assignmentNotifications}
              onChange={(e) => setAssignmentNotifications(e.target.checked)}
              className="h-5 w-5 rounded border-border"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-text-primary">Comment Notifications</h4>
              <p className="text-sm text-text-secondary">
                Get notified of all comments on issues you watch
              </p>
            </div>
            <input
              type="checkbox"
              checked={commentNotifications}
              onChange={(e) => setCommentNotifications(e.target.checked)}
              className="h-5 w-5 rounded border-border"
            />
          </div>

          <Button className="mt-6">Save Preferences</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function AppearanceSettings() {
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark');
  const [compactMode, setCompactMode] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div>
            <Label>Theme</Label>
            <div className="mt-2 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  value="dark"
                  checked={theme === 'dark'}
                  onChange={(e) => setTheme(e.target.value as 'dark')}
                  className="h-4 w-4"
                />
                <span className="text-text-primary">Dark</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  value="light"
                  checked={theme === 'light'}
                  onChange={(e) => setTheme(e.target.value as 'light')}
                  className="h-4 w-4"
                />
                <span className="text-text-primary">Light</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  value="system"
                  checked={theme === 'system'}
                  onChange={(e) => setTheme(e.target.value as 'system')}
                  className="h-4 w-4"
                />
                <span className="text-text-primary">System</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-text-primary">Compact Mode</h4>
              <p className="text-sm text-text-secondary">
                Reduce spacing and padding throughout the app
              </p>
            </div>
            <input
              type="checkbox"
              checked={compactMode}
              onChange={(e) => setCompactMode(e.target.checked)}
              className="h-5 w-5 rounded border-border"
            />
          </div>

          <Button>Save Appearance</Button>
        </div>
      </CardContent>
    </Card>
  );
}
