import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogIn, LogOut } from 'lucide-react';
import { NAV_ITEMS } from '../../constants/navigation';
import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import { UserAvatar } from '../ui/UserAvatar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { user, authReady, authBusy, signInWithGoogle, signOutUser } = useAuth();
  const { t } = usePreferences();

  return (
    <div className="min-h-screen w-full bg-[#202124] text-[#F5F5F5] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-[244px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#1B1C1F] border-r border-[#454545]">
        <div className="px-6 py-6 border-b border-[#34353A]">
          <Link
            to="/"
            className="inline-block font-editorial text-[32px] leading-none font-extrabold tracking-wider text-[#F5F5F5] whitespace-nowrap shrink-0 hover:text-[#C6FF00] transition-colors duration-150"
          >
            BODY LAB
          </Link>
        </div>

        <nav aria-label={t.nav.ariaDesktop} className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded-[2px] text-sm font-medium whitespace-nowrap transition-colors duration-150',
                    isActive
                      ? 'bg-[#C6FF00] text-[#202124] font-semibold'
                      : 'text-[#A0A0A5] hover:text-[#F5F5F5] hover:bg-[#26272B]',
                  ].join(' ')
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
                <span className="truncate">{t.nav[item.labelKey]}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Desktop Sidebar Auth Footer */}
        <div className="px-4 py-4 border-t border-[#34353A] space-y-3">
          {!authReady ? (
            <div className="h-10 rounded-[2px] bg-[#26272B] border border-[#34353A]" aria-hidden="true" />
          ) : user ? (
            <div className="space-y-3">
              <Link
                to="/settings"
                className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity"
              >
                <UserAvatar src={user.photoURL} name={user.displayName} size="sm" />
                <span className="text-xs font-medium text-[#F5F5F5] truncate">
                  {user.displayName || t.nav.settings}
                </span>
              </Link>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signOutUser()}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[38px] px-3 rounded-[2px] border border-[#454545] bg-transparent text-xs font-medium text-[#A0A0A5] hover:text-[#F5F5F5] hover:border-[#F5F5F5] disabled:opacity-45 cursor-pointer transition-colors duration-150 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
                <span>{t.nav.signOut}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3 rounded-[2px] bg-[#C6FF00] text-[#202124] hover:bg-[#D4FF33] disabled:opacity-45 text-xs font-semibold cursor-pointer transition-colors duration-150 whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
              <span>{t.nav.signInGoogle}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile & Tablet Top Bar (48px) */}
      <header className="no-print lg:hidden sticky top-0 z-30 h-12 bg-[#1B1C1F]/95 backdrop-blur-sm border-b border-[#454545] px-4 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="font-editorial text-2xl leading-none font-extrabold tracking-wider text-[#F5F5F5] whitespace-nowrap shrink-0"
        >
          BODY LAB
        </Link>

        {!authReady ? (
          <div className="w-8 h-8 rounded-[2px] bg-[#26272B]" aria-hidden="true" />
        ) : user ? (
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/settings"
              aria-label={t.nav.settings}
              className="inline-flex items-center shrink-0"
            >
              <UserAvatar src={user.photoURL} name={user.displayName} size="sm" />
            </Link>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signOutUser()}
              aria-label={t.nav.signOut}
              className="w-8 h-8 inline-flex items-center justify-center rounded-[2px] border border-[#454545] text-[#A0A0A5] hover:text-[#F5F5F5] hover:border-[#F5F5F5] disabled:opacity-45 cursor-pointer transition-colors duration-150 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.9} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-[2px] bg-[#C6FF00] text-[#202124] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#D4FF33] disabled:opacity-45 cursor-pointer transition-colors duration-150"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.nav.signInShort}</span>
          </button>
        )}
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-12">
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-10">
          {children}
        </div>
      </main>

      {/* Mobile & Tablet Bottom Navigation (56px) */}
      <nav
        aria-label={t.nav.ariaMobile}
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#1B1C1F] border-t border-[#454545] grid grid-cols-6"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center gap-0.5 min-w-0 px-0.5 text-[10px] font-medium whitespace-nowrap transition-colors duration-150',
                  isActive
                    ? 'text-[#C6FF00]'
                    : 'text-[#A0A0A5] hover:text-[#F5F5F5]',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className="w-[18px] h-[18px] shrink-0"
                    strokeWidth={isActive ? 2.2 : 1.75}
                  />
                  <span className="truncate max-w-full leading-tight">
                    {t.nav[item.shortLabelKey]}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
