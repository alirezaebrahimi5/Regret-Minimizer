import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { clearSession } from '@/lib/auth';

interface AppShellProps {
  title: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  dark?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function AppShell({
  title,
  subtitle,
  backTo,
  backLabel = 'Back',
  actions,
  dark = false,
  children,
  className,
}: AppShellProps) {
  const navigate = useNavigate();

  const signOut = () => {
    clearSession();
    navigate('/login');
  };

  return (
    <div className={cn('min-h-screen flex flex-col', dark ? 'bg-[oklch(0.208_0.042_265)]' : 'bg-background', className)}>
      <header
        className={cn(
          'sticky top-0 z-20 border-b',
          dark ? 'bg-[oklch(0.208_0.042_265)] border-white/10 text-white' : 'bg-card border-border',
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {backTo && (
              <Button variant="ghost" size="icon" asChild className={dark ? 'text-white/70 hover:text-white hover:bg-white/10' : ''}>
                <Link to={backTo} aria-label={backLabel}>
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
            )}
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center font-serif font-bold text-primary-foreground text-sm shrink-0">
                RM
              </div>
              <div className="min-w-0">
                {subtitle && (
                  <p className={cn('text-xs uppercase tracking-wider truncate', dark ? 'text-teal-400' : 'text-primary')}>
                    {subtitle}
                  </p>
                )}
                <h1 className="font-semibold truncate">{title}</h1>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {actions}
            {!dark && (
              <Button variant="ghost" size="icon" onClick={() => navigate('/settings')} aria-label="Settings">
                <Settings className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              className={dark ? 'text-white/70 hover:text-white hover:bg-white/10' : ''}
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
