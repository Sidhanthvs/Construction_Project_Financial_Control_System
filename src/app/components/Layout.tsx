import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  LayoutDashboard,
  FolderKanban,
  Receipt,
  Users,
  UserCog,
  CreditCard,
  FileText,
  Calculator,
  LogOut,
  Bell,
  User,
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

export default function Layout({ children, user, onLogout }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AuthNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const location = useLocation();
  const notificationsRef = useRef<HTMLDivElement | null>(null);

  const isAdminUser = user.is_superuser || user.is_staff || user.role === 'admin';
  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    ...(isAdminUser ? [{ path: '/admin-users', icon: UserCog, label: 'Users & Projects' }] : []),
    { path: '/projects', icon: FolderKanban, label: 'Projects' },
    { path: '/expenses', icon: Receipt, label: 'Expenses' },
    { path: '/contractors', icon: Users, label: 'Contractors' },
    { path: '/payments', icon: CreditCard, label: 'Payments' },
    { path: '/reports', icon: FileText, label: 'Reports' },
    { path: '/estimator', icon: Calculator, label: 'Estimator' },
  ];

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

  const userDisplayName = user.full_name || user.username;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200 fixed top-0 left-0 right-0 z-30">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-xl font-semibold text-gray-800">Construction Finance System</h1>
          </div>

          <div className="flex items-center gap-3 relative" ref={notificationsRef}>
            <button
              onClick={() => {
                const nextOpen = !notificationsOpen;
                setNotificationsOpen(nextOpen);
                if (nextOpen) {
                  loadNotifications();
                }
              }}
              className="p-2 hover:bg-gray-100 rounded-lg relative"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-12 w-96 bg-white border border-gray-200 rounded-xl shadow-lg p-3 z-50">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-gray-800">Notifications</h3>
                  <button
                    onClick={loadNotifications}
                    className="text-xs text-blue-600 hover:text-blue-700"
                  >
                    Refresh
                  </button>
                </div>

                {loadingNotifications && (
                  <p className="text-sm text-gray-500 py-2">Loading notifications...</p>
                )}

                {!loadingNotifications && notificationError && (
                  <p className="text-sm text-red-600 py-2">{notificationError}</p>
                )}

                {!loadingNotifications && !notificationError && notifications.length === 0 && (
                  <p className="text-sm text-gray-500 py-2">No notifications.</p>
                )}

                <div className="space-y-2 max-h-72 overflow-auto">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`border rounded-lg px-3 py-2 text-sm ${
                        notification.type === 'danger'
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : notification.type === 'warning'
                          ? 'bg-orange-50 border-orange-200 text-orange-700'
                          : notification.type === 'success'
                          ? 'bg-green-50 border-green-200 text-green-700'
                          : 'bg-blue-50 border-blue-200 text-blue-700'
                      }`}
                    >
                      {notification.message}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-2 rounded-lg flex items-center gap-2">
              <User className="w-5 h-5 text-gray-600" />
              <div className="text-right hidden sm:block">
                <p className="text-sm text-gray-700 leading-4">{userDisplayName}</p>
                <p className="text-xs text-gray-500 capitalize leading-4">
                  {user.role.replace('_', ' ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <aside
        className={`fixed left-0 top-16 bottom-0 bg-white border-r border-gray-200 transition-all duration-300 z-20 ${
          sidebarOpen ? 'w-64' : 'w-0'
        } overflow-hidden`}
      >
        <nav className="p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 w-full transition-colors mt-8 disabled:opacity-50"
          >
            <LogOut className="w-5 h-5" />
            <span className="whitespace-nowrap">{loggingOut ? 'Logging out...' : 'Logout'}</span>
          </button>
        </nav>
      </aside>

      <main
        className={`pt-16 transition-all duration-300 ${
          sidebarOpen ? 'ml-64' : 'ml-0'
        }`}
      >
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
