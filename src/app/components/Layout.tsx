import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  Calculator,
  CreditCard,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  User,
  UserCog,
  Users,
  X,
} from 'lucide-react';

import { AuthNotification, AuthUser } from '../types/auth';

interface LayoutProps {
  children: React.ReactNode;
  user: AuthUser;
  onLogout: () => Promise<void>;
}

interface NotificationResponse {
  unread_count: number;
  notifications: AuthNotification[];
}

interface MenuItem {
  path: string;
  icon: any;
  label: string;
  section?: string;
}

const desktopBreakpoint = 1024;

export default function Layout({ children, user, onLogout }: LayoutProps) {
  const location = useLocation();
  const notificationsRef = useRef<HTMLDivElement | null>(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= desktopBreakpoint : true
  );
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= desktopBreakpoint : true
  );
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AuthNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdminUser = user.is_superuser || user.is_staff || user.role === 'admin';
  const userDisplayName = user.full_name || user.username;
  const roleLabel = user.role.replace('_', ' ');

  const menuItems: MenuItem[] = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard', section: 'main' },
    ...(isAdminUser ? [{ path: '/admin-users', icon: UserCog, label: 'Users & Projects', section: 'main' }] : []),
    { path: '/projects', icon: FolderKanban, label: 'Projects', section: 'projects' },
    { path: '/expenses', icon: Receipt, label: 'Expenses', section: 'projects' },
    { path: '/contractors', icon: Users, label: 'Contractors', section: 'projects' },
    { path: '/payments', icon: CreditCard, label: 'Payments', section: 'finance' },
    { path: '/reports', icon: FileText, label: 'Reports', section: 'finance' },
    { path: '/estimator', icon: Calculator, label: 'Cost Estimator', section: 'finance' },
  ];

  useEffect(() => {
    const handleResize = () => {
      const nextIsDesktop = window.innerWidth >= desktopBreakpoint;
      setIsDesktop(nextIsDesktop);
      if (nextIsDesktop) {
        setSidebarOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loadNotifications = async () => {
    setLoadingNotifications(true);
    setNotificationError(null);
    try {
      const response = await fetch('/api/auth/notifications/', {
        method: 'GET',
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error('Could not fetch notifications.');
      }
      const data = (await response.json()) as NotificationResponse;
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : 'Notification service unavailable.');
    } finally {
      setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };

    if (notificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [notificationsOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_24%),linear-gradient(180deg,_#f8fbff_0%,_#f6f8fc_55%,_#f8fbff_100%)]">
      <nav className="fixed left-0 right-0 top-0 z-40 border-b border-white/70 bg-white/82 shadow-sm backdrop-blur-xl">
        <div className="flex h-16 items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              aria-label="Toggle navigation"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
                Construction Finance
              </div>
              <h1 className="text-base font-semibold text-slate-900 lg:text-lg">Operations Workspace</h1>
            </div>
          </div>

          <div className="relative flex items-center gap-3" ref={notificationsRef}>
            <button
              onClick={() => {
                const nextOpen = !notificationsOpen;
                setNotificationsOpen(nextOpen);
                if (nextOpen) {
                  loadNotifications();
                }
              }}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-14 z-50 w-[min(24rem,90vw)] rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_24px_48px_rgba(15,23,42,0.14)]">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                  <button
                    onClick={loadNotifications}
                    className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
                  >
                    Refresh
                  </button>
                </div>

                {loadingNotifications && (
                  <p className="py-3 text-sm text-slate-500">Loading notifications...</p>
                )}

                {!loadingNotifications && notificationError && (
                  <p className="rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {notificationError}
                  </p>
                )}

                {!loadingNotifications && !notificationError && notifications.length === 0 && (
                  <p className="py-3 text-sm text-slate-500">No notifications right now.</p>
                )}

                <div className="max-h-80 space-y-2 overflow-auto">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`rounded-2xl border px-3 py-2 text-sm ${
                        notification.type === 'danger'
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : notification.type === 'warning'
                          ? 'border-orange-200 bg-orange-50 text-orange-700'
                          : notification.type === 'success'
                          ? 'border-green-200 bg-green-50 text-green-700'
                          : 'border-blue-200 bg-blue-50 text-blue-700'
                      }`}
                    >
                      {notification.message}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <User className="h-5 w-5" />
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-slate-900">{userDisplayName}</div>
                <div className="text-xs capitalize tracking-wide text-slate-500">{roleLabel}</div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {!isDesktop && sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/35 backdrop-blur-[1px]"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar overlay"
        />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-16 z-30 w-72 border-r border-white/70 bg-slate-950 text-slate-100 shadow-[20px_0_50px_rgba(15,23,42,0.18)] transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col p-4">
          <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-4">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-200">Signed in as</div>
            <div className="mt-2 text-lg font-semibold">{userDisplayName}</div>
            <div className="mt-1 text-sm capitalize text-slate-400">{roleLabel}</div>
          </div>

          <nav className="mt-5 space-y-4 overflow-y-auto flex-1">
            {(() => {
              const sections: Record<string, typeof menuItems> = {};
              const sectionOrder = ['main', 'projects', 'finance', 'ai'];
              const sectionLabels: Record<string, string> = {
                main: 'Navigation',
                projects: 'Projects',
                finance: 'Finance',
                ai: 'AI Features',
              };

              menuItems.forEach((item) => {
                const section = item.section || 'main';
                if (!sections[section]) {
                  sections[section] = [];
                }
                sections[section].push(item);
              });

              return sectionOrder.map((section) => {
                const items = sections[section];
                if (!items || items.length === 0) return null;

                return (
                  <div key={section}>
                    {section !== 'main' && (
                      <div className="px-4 py-2">
                        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                          {sectionLabels[section]}
                        </div>
                      </div>
                    )}
                    <div className="space-y-2">
                      {items.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                          item.path === '/'
                            ? location.pathname === '/'
                            : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);

                        return (
                          <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => {
                              if (!isDesktop) {
                                setSidebarOpen(false);
                              }
                            }}
                            className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition ${
                              isActive
                                ? 'bg-blue-500/18 text-white shadow-[0_16px_30px_rgba(59,130,246,0.18)] ring-1 ring-blue-300/20'
                                : 'text-slate-300 hover:bg-white/6 hover:text-white'
                            }`}
                          >
                            <Icon className="h-5 w-5 flex-shrink-0" />
                            <span className="font-medium">{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()}
          </nav>

          <div className="mt-auto">
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center gap-3 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 font-medium text-red-200 transition hover:bg-red-500/16 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-5 w-5" />
              <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </aside>

      <main className={`pt-20 transition-all duration-300 ${sidebarOpen && isDesktop ? 'lg:pl-72' : ''}`}>
        <div className="px-4 pb-6 lg:px-6">{children}</div>
      </main>
    </div>
  );
}
