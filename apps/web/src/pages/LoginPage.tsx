import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent } from '@cinderpath/ui';
import { useAuth } from '../lib/auth';

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4 topographic-lines">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex items-center gap-2">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="8" r="3" fill="#E95F4D"/>
                <circle cx="16" cy="16" r="3" fill="#E95F4D"/>
                <circle cx="16" cy="24" r="3" fill="#5FE9A0"/>
                <line x1="16" y1="11" x2="16" y2="13" stroke="#9BA3AD" strokeWidth="1.5" strokeDasharray="2 2"/>
                <line x1="16" y1="19" x2="16" y2="21" stroke="#9BA3AD" strokeWidth="1.5" strokeDasharray="2 2"/>
              </svg>
              <span className="text-2xl font-bold text-ember-coral">Cinderpath</span>
            </div>
          </div>
          <CardTitle>Sign in to your account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-500">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-text-secondary">
            Don't have an account?{' '}
            <Link to="/register" className="text-ember-coral hover:underline">
              Sign up
            </Link>
          </p>
          <div className="mt-6 rounded-md bg-surface-hover p-3 text-xs text-text-tertiary">
            <p className="font-medium text-text-secondary">Test accounts:</p>
            <p className="mt-1">alice@cinderpath.dev / password123</p>
            <p>bob@cinderpath.dev / password123</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
