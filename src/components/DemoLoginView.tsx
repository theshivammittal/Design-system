import React, { useState } from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';

interface DemoLoginViewProps {
  shellTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  onEnterWorkspace: (name: string) => void;
}

export const DemoLoginView: React.FC<DemoLoginViewProps> = ({
  shellTheme,
  onToggleTheme,
  onEnterWorkspace,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEnterWorkspace(name.trim() || 'Himani Gupta');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--shell-bg)] text-[var(--shell-text)]">
      <header className="h-16 px-6 md:px-10 flex items-center justify-between border-b border-[var(--shell-border)] bg-[var(--shell-surface)]">
        <span className="text-base font-semibold tracking-tight whitespace-nowrap shrink-0">
          Universal Smart Design System
        </span>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${shellTheme === 'light' ? 'dark' : 'light'} mode`}
          className="shell-focus inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md border border-[var(--shell-border)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors whitespace-nowrap shrink-0"
        >
          {shellTheme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          {shellTheme === 'light' ? 'Dark' : 'Light'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[var(--shell-surface)] border border-[var(--shell-border)] rounded-xl p-8">
          <p className="text-xs font-medium text-[var(--shell-text-muted)] mb-2">
            Local Prototype · No authentication server
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--shell-text)] mb-2">
            Open your design workspace
          </h1>
          <p className="text-sm text-[var(--shell-text-secondary)] leading-relaxed mb-6">
            This demo stores projects locally in your browser. Credentials are optional and never validated or transmitted—click below to enter immediately.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="demo-name" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                Designer name (optional)
              </label>
              <input
                id="demo-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Himani Gupta"
                className="shell-focus w-full h-10 px-3 text-sm rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)]"
              />
            </div>

            <div>
              <label htmlFor="demo-email" className="block text-xs font-medium text-[var(--shell-text-secondary)] mb-1.5">
                Workspace email (optional)
              </label>
              <input
                id="demo-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="designer@company.com"
                className="shell-focus w-full h-10 px-3 text-sm rounded-md bg-[var(--shell-surface)] border border-[var(--shell-border-strong)] text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)]"
              />
            </div>

            <button
              type="submit"
              className="shell-focus w-full h-11 mt-2 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-md bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90 transition-opacity"
            >
              Log in to demo workspace
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-[var(--shell-border)] text-xs text-[var(--shell-text-muted)] leading-relaxed">
            Production SaaS security requires server-side authentication, workspace isolation, and encrypted storage. Do not store confidential client secrets in this local prototype.
          </p>
        </div>
      </main>
    </div>
  );
};
