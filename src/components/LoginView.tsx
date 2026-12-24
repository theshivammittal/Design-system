import React from 'react';
import { AppIcon } from './ui/AppIcon';

interface LoginViewProps {
  resolvedTheme: 'light' | 'dark';
  signingIn: boolean;
  error: string | null;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onDismissError: () => void;
  onBackToPortfolio?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  resolvedTheme,
  signingIn,
  error,
  onToggleTheme,
  onSignIn,
  onDismissError,
  onBackToPortfolio,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--shell-bg)] text-[var(--shell-text)]">
      {/* Minimal top header */}
      <header
        className="px-6 md:px-10 flex items-center justify-between border-b border-[var(--shell-border)] bg-[var(--shell-surface)]/95 backdrop-blur-sm shrink-0"
        style={{ height: 'var(--os-header-h)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--shell-accent)',
              color: 'var(--shell-accent-fg)',
            }}
            aria-hidden="true"
          >
            SM
          </span>
          <span className="text-[14px] font-semibold tracking-tight text-[var(--shell-text)] whitespace-nowrap">
            Shivam Mittal — Interactive Portfolio
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onBackToPortfolio && (
            <button
              type="button"
              onClick={onBackToPortfolio}
              className="shell-focus h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="public" size={16} />
              View portfolio
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} theme`}
            className="shell-focus h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <AppIcon name={resolvedTheme === 'light' ? 'dark_mode' : 'light_mode'} size={16} />
            {resolvedTheme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </header>

      {/* Main split sign-in layout */}
      <main className="flex-1 flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-[920px] grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] shadow-sm overflow-hidden">
          {/* Left brand / workspace overview panel */}
          <div className="lg:col-span-6 p-8 md:p-10 bg-[var(--shell-surface-subtle)]/60 border-b lg:border-b-0 lg:border-r border-[var(--shell-border)] flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[var(--shell-text-muted)]">
                <AppIcon name="shield" size={16} />
                Protected Workspace
              </div>
              <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[var(--shell-text)] leading-tight">
                Your unified design system, knowledge, and portfolio OS
              </h1>
              <p className="text-sm text-[var(--shell-text-secondary)] leading-relaxed">
                Sign in to access your Master Library, scoped Design System Generator, Projects, AI Studio, Tools &amp; Skills, Workflows, Knowledge base, and Resources.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-[var(--shell-border)]">
              {[
                {
                  icon: 'layers',
                  title: 'Master Library & Generator',
                  detail: 'Independent component specs, tokens, styles, and multi-platform exports.',
                },
                {
                  icon: 'menu_book',
                  title: 'Hierarchical Knowledge Base',
                  detail: 'Structured guidelines, copyable prompts, notes, and source provenance.',
                },
                {
                  icon: 'folder_open',
                  title: 'Projects & AI Studio',
                  detail: 'Curated case studies, prototypes, workflows, and reference links.',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-md border border-[var(--shell-border)] bg-[var(--shell-surface)] inline-flex items-center justify-center text-[var(--shell-text-secondary)] shrink-0 mt-0.5">
                    <AppIcon name={item.icon} size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--shell-text)]">{item.title}</p>
                    <p className="text-[11px] text-[var(--shell-text-muted)] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right sign-in action panel */}
          <div className="lg:col-span-6 p-8 md:p-10 flex flex-col justify-center">
            <div className="space-y-6 max-w-sm w-full mx-auto">
              <div className="space-y-1.5">
                <h2 className="text-xl font-semibold tracking-tight text-[var(--shell-text)]">
                  Sign in to Shivam Mittal — Interactive Portfolio
                </h2>
                <p className="text-xs text-[var(--shell-text-secondary)] leading-relaxed">
                  Continue with your verified Google account. Your existing local workspace records remain preserved in this browser.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300 flex items-start justify-between gap-2"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <AppIcon name="error" size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissError}
                    aria-label="Dismiss error"
                    className="shell-focus rounded shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                  >
                    <AppIcon name="close" size={16} />
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={onSignIn}
                className="shell-focus w-full h-11 px-4 rounded-lg bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] text-sm font-medium inline-flex items-center justify-center gap-2.5 hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <AppIcon name="progress_activity" size={20} className="animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <AppIcon name="login" size={20} />
                    Continue with Google
                  </>
                )}
              </button>

              <div className="pt-5 border-t border-[var(--shell-border)] space-y-2 text-[11px] text-[var(--shell-text-muted)] leading-relaxed">
                <div className="flex items-start gap-2">
                  <AppIcon name="lock" size={16} className="shrink-0 mt-0.5" />
                  <p>
                    Authentication is verified by Google Sign-In. Private profile records are scoped to your account ID and cannot be read by other users.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <AppIcon name="info" size={16} className="shrink-0 mt-0.5" />
                  <p>
                    Shivam Mittal — Interactive Portfolio content currently persists in this browser&apos;s local storage; export a JSON backup in Settings before clearing browser data.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
