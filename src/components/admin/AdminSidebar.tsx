'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Database,
  Users,
  Settings,
  LogOut,
  Globe,
  History,
  Menu,
  X,
  MessageSquare,
  Brain,
  LayoutTemplate,
  Images,
  BookOpen,
  ShieldCheck,
  Home,
  ArrowRightLeft,
  Scale,
  Scroll,
  Megaphone,
  ChevronDown,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { AnimatePresence, Backdrop, m } from '@/components/motion/primitives';
import { springSnappy } from '@/lib/motion';
import { useMediaQuery } from '@/hooks/use-media-query';
import { clearClientSessionCache } from '@/hooks/use-client-session';

type NavItem = {
  name: string;
  href: string;
  icon: typeof FileText;
  roles: string[];
  badge?: number;
};

type SectionConfig = {
  id: string;
  label: string;
  icon: typeof FileText;
  names: string[];
  nestedSubmenu?: {
    id: string;
    label: string;
    icon: typeof FileText;
    names: string[];
  };
};

const NAV_GROUPS: SectionConfig[] = [
  {
    id: 'requests',
    label: 'Requests',
    icon: MessageSquare,
    names: ['Consultations', 'Consult Lawyers'],
  },
  {
    id: 'resources',
    label: 'Resources',
    icon: BookOpen,
    names: ['Resources', 'Law Notes', 'Case Laws'],
    nestedSubmenu: {
      id: 'curriculum',
      label: 'Curriculum',
      icon: Database,
      names: ['Semesters', 'Subjects', 'Units'],
    },
  },
  {
    id: 'publishing',
    label: 'Publishing',
    icon: FileText,
    names: ['Posts', 'Acts & Laws', 'Visual Pages', 'Events', 'FAQs', 'Gallery', 'Publications', 'Team'],
  },
  {
    id: 'nepali',
    label: 'नेपाली (Nepali Site)',
    icon: Globe,
    names: ['Nepali Portal (नेपाली)', 'Nepali Posts', 'ऐन तथा कानून (PDF)'],
  },
  {
    id: 'site-control',
    label: 'Site Control',
    icon: Settings,
    names: ['Site Settings', 'Homepage', 'Announcements', 'Redirects'],
  },
  {
    id: 'system',
    label: 'System',
    icon: ShieldCheck,
    names: ['Users & Roles', 'Protection Center', 'Audit Logs', 'AI Index'],
  },
];

function isNavItemActive(
  href: string,
  pathname: string,
  currentType: string | null,
  currentLang: string | null
): boolean {
  const [targetPath, targetQuery] = href.split('?');
  const targetParams = new URLSearchParams(targetQuery || '');
  const targetType = targetParams.get('type');

  if (href === '/admin' || href === '/admin/nepali') {
    return pathname === href;
  }
  if (targetType) {
    return pathname === targetPath && currentType === targetType;
  }
  if (pathname === targetPath && (currentType || currentLang === 'ne')) {
    return false;
  }
  if (pathname.startsWith(`${targetPath}/`) && currentLang === 'ne') {
    return false;
  }
  return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
}

export default function AdminSidebar({
  userRole,
  pendingConsultations = 0,
}: {
  userRole: string;
  pendingConsultations?: number;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentType = searchParams.get('type');
  const currentLang = searchParams.get('lang');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 64rem)', true);

  const navItems: NavItem[] = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Consultations', href: '/admin/consultations', icon: MessageSquare, roles: ['ADMIN', 'EDITOR'], badge: pendingConsultations },
    { name: 'Consult Lawyers', href: '/admin/lawyers', icon: Scale, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Nepali Portal (नेपाली)', href: '/admin/nepali', icon: Globe, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Nepali Posts', href: '/admin/nepali/posts', icon: FileText, roles: ['ADMIN', 'EDITOR'] },
    { name: 'ऐन तथा कानून (PDF)', href: '/admin/nepali/acts', icon: Scroll, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Posts', href: '/admin/posts', icon: FileText, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Acts & Laws', href: '/admin/acts', icon: Scroll, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Visual Pages', href: '/admin/pages', icon: LayoutTemplate, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Events', href: '/admin/events', icon: FileText, roles: ['ADMIN', 'EDITOR'] },
    { name: 'FAQs', href: '/admin/faqs', icon: FileText, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Gallery', href: '/admin/gallery', icon: Images, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Publications', href: '/admin/publications', icon: BookOpen, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Team', href: '/admin/team', icon: Users, roles: ['ADMIN'] },
    { name: 'Resources', href: '/admin/study/resources', icon: FileText, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Law Notes', href: '/admin/study/resources?type=LAW_NOTE', icon: BookOpen, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Case Laws', href: '/admin/study/resources?type=CASE_LAW', icon: Scale, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Semesters', href: '/admin/study/semesters', icon: Database, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Subjects', href: '/admin/study/subjects', icon: Database, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Units', href: '/admin/study/units', icon: Database, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Site Settings', href: '/admin/settings', icon: Settings, roles: ['ADMIN'] },
    { name: 'Homepage', href: '/admin/homepage', icon: Home, roles: ['ADMIN'] },
    { name: 'Announcements', href: '/admin/announcements', icon: Megaphone, roles: ['ADMIN'] },
    { name: 'Redirects', href: '/admin/redirects', icon: ArrowRightLeft, roles: ['ADMIN'] },
    { name: 'Users & Roles', href: '/admin/users', icon: Users, roles: ['ADMIN'] },
    { name: 'Protection Center', href: '/admin/protection', icon: ShieldCheck, roles: ['ADMIN'] },
    { name: 'Audit Logs', href: '/admin/audit-logs', icon: History, roles: ['ADMIN'] },
    { name: 'AI Index', href: '/admin/ai', icon: Brain, roles: ['ADMIN', 'EDITOR'] },
  ];

  const filteredNavItems = navItems.filter((item) => item.roles.includes(userRole));
  const itemByName = new Map(filteredNavItems.map((item) => [item.name, item]));

  const computeInitialOpen = () => {
    const initial: Record<string, boolean> = {};
    for (const group of NAV_GROUPS) {
      const groupItemNames = [...group.names, ...(group.nestedSubmenu?.names ?? [])];
      const hasActive = groupItemNames.some((name) => {
        const item = itemByName.get(name);
        return item ? isNavItemActive(item.href, pathname, currentType, currentLang) : false;
      });
      if (hasActive) initial[group.id] = true;
      if (group.nestedSubmenu) {
        const nestedActive = group.nestedSubmenu.names.some((name) => {
          const item = itemByName.get(name);
          return item ? isNavItemActive(item.href, pathname, currentType, currentLang) : false;
        });
        if (nestedActive) initial[group.nestedSubmenu.id] = true;
      }
    }
    return initial;
  };

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(computeInitialOpen);
  const routeKey = `${pathname}?${currentType ?? ''}&${currentLang ?? ''}`;
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);

  // Close mobile drawer and auto-expand the section matching the active route
  // during render (React 19 pattern — avoids effect cascades).
  if (lastRouteKey !== routeKey) {
    setLastRouteKey(routeKey);
    setIsMobileOpen(false);
    const activeAdditions = computeInitialOpen();
    if (Object.keys(activeAdditions).length > 0) {
      setOpenMenus((prev) => ({ ...prev, ...activeAdditions }));
    }
  }

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileOpen]);

  const toggleMenu = (id: string) => {
    setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNavItem = (item: NavItem, isSubItem = false) => {
    const isActive = isNavItemActive(item.href, pathname, currentType, currentLang);
    return (
      <Link
        key={item.name}
        href={item.href}
        aria-current={isActive ? 'page' : undefined}
        className={`group flex items-center gap-3 px-3 ${
          isSubItem ? 'py-2 text-[13px] min-h-[42px] lg:min-h-0' : 'py-2.5 text-sm min-h-[44px] lg:min-h-0'
        } rounded-xl transition-all duration-150 font-medium touch-manipulation ${
          isActive
            ? 'bg-accent/10 text-accent dark:bg-accent/15 dark:text-accent-light font-semibold'
            : 'text-text-secondary dark:text-white/65 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-navy dark:hover:text-white'
        }`}
      >
        <item.icon className={`${isSubItem ? 'w-4 h-4' : 'w-[18px] h-[18px]'} shrink-0`} />
        <span className="truncate">{item.name}</span>
        <span className="ml-auto flex items-center gap-2">
          {item.badge && item.badge > 0 ? (
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white min-w-[20px] text-center tabular-nums">
              {item.badge > 99 ? '99+' : item.badge}
            </span>
          ) : null}
          {isActive ? (
            <m.span layoutId="admin-sidebar-active" className="w-1 h-4 rounded-full bg-accent" transition={springSnappy} />
          ) : null}
        </span>
      </Link>
    );
  };

  const dashboardItem = itemByName.get('Dashboard');

  return (
    <>
      {/* Mobile & Tablet Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md z-40 flex items-center justify-between px-4 sm:px-6 border-b border-black/5 dark:border-white/5 shadow-xs safe-area-top">
        <Link
          href="/admin"
          className="text-lg sm:text-xl font-bold text-navy dark:text-white tracking-tight hover:text-accent transition-colors touch-manipulation"
        >
          {userRole === 'ADMIN' ? 'Admin Portal' : 'Editor Portal'}
        </Link>
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          className="p-2 -mr-2 rounded-xl text-text-secondary dark:text-white/70 hover:text-navy dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors focus:outline-none min-h-[44px] min-w-[44px] flex items-center justify-center touch-manipulation"
          aria-label="Open menu"
          aria-expanded={isMobileOpen}
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isMobileOpen && (
          <Backdrop
            key="admin-sidebar-backdrop"
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Drawer */}
      <m.div
        drag={isMobileOpen && !isDesktop ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.5, right: 0 }}
        dragSnapToOrigin
        onDragEnd={(_, info) => {
          if (info.offset.x < -80 || info.velocity.x < -500) setIsMobileOpen(false);
        }}
        inert={!isDesktop && !isMobileOpen}
        role={!isDesktop ? 'dialog' : undefined}
        aria-modal={!isDesktop && isMobileOpen ? true : undefined}
        aria-label="Admin navigation"
        className={`admin-sidebar w-[min(82vw,19rem)] lg:w-64 bg-slate-50/95 dark:bg-zinc-950 h-dvh flex flex-col border-r border-black/5 dark:border-white/5 shadow-2xl lg:shadow-none shrink-0 fixed top-0 bottom-0 z-50 transition-[translate] duration-300 ease-in-out safe-area-top safe-area-bottom lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0 left-0' : '-translate-x-full left-0 lg:left-0'
        }`}
      >
        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={() => setIsMobileOpen(false)}
          className="lg:hidden absolute top-4 right-4 p-2 rounded-xl text-text-secondary dark:text-white/50 hover:text-navy dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.05] min-h-[44px] min-w-[44px] flex items-center justify-center z-20 focus:outline-none touch-manipulation"
          aria-label="Close menu"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Brand Header */}
        <div className="px-5 pt-6 pb-4 border-b border-black/5 dark:border-white/5">
          <h2 className="text-lg font-extrabold text-navy dark:text-white tracking-tight">
            {userRole === 'ADMIN' ? 'Admin Portal' : 'Editor Portal'}
          </h2>
          <p className="text-text-muted dark:text-white/40 text-[11px] font-semibold tracking-wider uppercase mt-0.5">
            Management System
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto overflow-x-hidden overscroll-contain">
          {dashboardItem && <div className="mb-2">{renderNavItem(dashboardItem, false)}</div>}

          {NAV_GROUPS.map((group) => {
            const directItems = group.names
              .map((name) => itemByName.get(name))
              .filter((item): item is NavItem => Boolean(item));
            const nestedItems = (group.nestedSubmenu?.names ?? [])
              .map((name) => itemByName.get(name))
              .filter((item): item is NavItem => Boolean(item));

            if (directItems.length === 0 && nestedItems.length === 0) return null;

            const isOpen = Boolean(openMenus[group.id]);
            const allGroupItems = [...directItems, ...nestedItems];
            const hasActiveChild = allGroupItems.some((item) =>
              isNavItemActive(item.href, pathname, currentType, currentLang)
            );
            const totalBadge = allGroupItems.reduce((sum, item) => sum + (item.badge ?? 0), 0);
            const GroupIcon = group.icon;

            const nested = group.nestedSubmenu;
            const isNestedOpen = nested ? Boolean(openMenus[nested.id]) : false;
            const hasActiveNested = nestedItems.some((item) =>
              isNavItemActive(item.href, pathname, currentType, currentLang)
            );
            const NestedIcon = nested?.icon;

            return (
              <div key={group.id} className="rounded-xl">
                <button
                  type="button"
                  onClick={() => toggleMenu(group.id)}
                  aria-expanded={isOpen}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] lg:min-h-0 rounded-xl text-sm font-semibold transition-all duration-150 touch-manipulation ${
                    hasActiveChild
                      ? 'bg-accent/10 text-accent dark:bg-accent/15 dark:text-accent-light'
                      : isOpen
                      ? 'bg-black/[0.04] dark:bg-white/[0.05] text-navy dark:text-white'
                      : 'text-text-secondary dark:text-white/70 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-navy dark:hover:text-white'
                  }`}
                >
                  <GroupIcon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{group.label}</span>
                  <span className="ml-auto flex items-center gap-2">
                    {!isOpen && totalBadge > 0 ? (
                      <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white min-w-[20px] text-center tabular-nums">
                        {totalBadge > 99 ? '99+' : totalBadge}
                      </span>
                    ) : null}
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 opacity-70 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <m.div
                      key={`${group.id}-submenu`}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="mt-1 ml-3.5 pl-3 border-l border-black/10 dark:border-white/10 space-y-0.5 py-0.5">
                        {directItems.map((item) => renderNavItem(item, true))}

                        {nested && nestedItems.length > 0 && NestedIcon && (
                          <div className="pt-0.5">
                            <button
                              type="button"
                              onClick={() => toggleMenu(nested.id)}
                              aria-expanded={isNestedOpen}
                              className={`w-full flex items-center gap-3 px-3 py-2 min-h-[42px] lg:min-h-0 rounded-xl text-[13px] font-medium transition-all duration-150 touch-manipulation ${
                                hasActiveNested
                                  ? 'bg-accent/10 text-accent dark:bg-accent/15 dark:text-accent-light font-semibold'
                                  : 'text-text-secondary dark:text-white/65 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-navy dark:hover:text-white'
                              }`}
                            >
                              <NestedIcon className="w-4 h-4 shrink-0" />
                              <span className="truncate">{nested.label}</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 ml-auto shrink-0 opacity-70 transition-transform duration-200 ${
                                  isNestedOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            <AnimatePresence initial={false}>
                              {isNestedOpen && (
                                <m.div
                                  key={`${nested.id}-nested-submenu`}
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.16, ease: 'easeOut' }}
                                  className="overflow-hidden"
                                >
                                  <div className="mt-0.5 ml-3 pl-3 border-l border-black/10 dark:border-white/10 space-y-0.5 py-0.5">
                                    {nestedItems.map((item) => renderNavItem(item, true))}
                                  </div>
                                </m.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t border-black/5 dark:border-white/5 space-y-1">
          <Link
            href="/"
            className="group flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-text-secondary dark:text-white/65 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-navy dark:hover:text-white transition-colors"
          >
            <Globe className="w-[18px] h-[18px] shrink-0" />
            <span>Main Site</span>
          </Link>
          <button
            onClick={() => {
              clearClientSessionCache();
              signOut({ callbackUrl: '/' });
            }}
            className="group flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-text-secondary dark:text-white/65 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            <span>Secure Logout</span>
          </button>
        </div>
      </m.div>
    </>
  );
}
