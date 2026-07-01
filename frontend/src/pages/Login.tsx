import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { loginAccount } from '@/lib/auth-api';
import { fullSync } from '@/lib/sync';

export function LoginForm({ from = '/dashboard' }: { from?: string }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await loginAccount(email.trim(), password);
      await fullSync();
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? 'Signing in…' : (
          <>Sign in <KeyRound className="h-4 w-4" /></>
        )}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        No account?{' '}
        <Link to="/register" className="text-primary hover:underline">
          Create one
        </Link>
      </p>
    </form>
  );
}

export function Login() {
  const location = useLocation();
  const from = (location.state as { from?: string })?.from ?? '/dashboard';

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="p-6">
        <Button variant="ghost" asChild>
          <Link to="/"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
        </Button>
      </div>
      <div className="flex-1 flex flex-col justify-center items-center px-4 pb-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center font-serif font-bold text-primary-foreground mx-auto mb-2 text-xl">
              RM
            </div>
            <CardTitle className="font-serif">Welcome back</CardTitle>
            <CardDescription>
              Sign in to sync decisions across devices and track outcomes over time.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm from={from} />
            <Alert variant="info" className="mt-6">
              <AlertTitle className="text-sm">Privacy</AlertTitle>
              <AlertDescription>
                Decisions sync to your account on our server. Export or delete anytime from Settings.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
