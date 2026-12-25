'use client';

import { useState, useEffect, useRef } from 'react';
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
  Search,
  ExternalLink,
  Plus,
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
  accentTone?: 'nepali';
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
    accentTone: 'nepali',
    names: ['Nepali Portal (नेपाली)', 'Nepali Posts', 'ऐन तथा कानून (PDF)'],
    nestedSubmenu: {
      id: 'nepali-direct-add',
      label: 'सिधै थप्नुहोस् (Add)',
      icon: Plus,
      names: [
        'देवानी फैसला (थप्नुहोस्)',
        'फौजदारी फैसला (थप्नुहोस्)',
        'रिट फैसला (थप्नुहोस्)',
        'देवानी नजिर (थप्नुहोस्)',
        'फौजदारी नजिर (थप्नुहोस्)',
        'रिट नजिर (थप्नुहोस्)',
        'ऐन तथा कानून PDF (थप्नुहोस्)',
      ],
    },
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
  currentLang: string | null,
  currentSub: string | null = null
): boolean {
  const [targetPath, targetQuery] = href.split('?');
  const targetParams = new URLSearchParams(targetQuery || '');
  const targetType = targetParams.get('type');
  const targetSub = targetParams.get('sub');

  if (href === '/admin' || href === '/admin/nepali') {
    return pathname === href;
  }
  if (targetSub) {
    return pathname === targetPath && currentType === targetType && currentSub === targetSub;
  }
  if (targetType) {
    return pathname === targetPath && currentType === targetType;
  }
  if (targetPath === '/admin/nepali/acts/new') {
    return pathname === targetPath;
  }
  if (targetPath === '/admin/nepali/acts' && pathname === '/admin/nepali/acts/new') {
    return false;
  }
  if (targetPath === '/admin/nepali/posts' && pathname === '/admin/nepali/posts/new' && currentSub) {
    return false;
  }
  if (pathname === targetPath && (currentType || currentLang === 'ne')) {
    return false;
  }
  if (pathname.startsWith(`${targetPath}/`) && currentLang === 'ne') {
    return false;
  }
  return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export default function AdminSidebar({
  userRole,
  pendingConsultations = 0,
  userName,
}: {
  userRole: string;
  pendingConsultations?: number;
  userName?: string | null;
}) {
  const pathname = usePathname() || '/admin';
  const searchParams = useSearchParams();
  const currentType = searchParams?.get('type') ?? null;
  const currentLang = searchParams?.get('lang') ?? null;
  const currentSub = searchParams?.get('sub') ?? null;
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isDesktop = useMediaQuery('(min-width: 64rem)', true);

  const navItems: NavItem[] = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Consultations', href: '/admin/consultations', icon: MessageSquare, roles: ['ADMIN', 'EDITOR'], badge: pendingConsultations },
    { name: 'Consult Lawyers', href: '/admin/lawyers', icon: Scale, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Nepali Portal (नेपाली)', href: '/admin/nepali', icon: Globe, roles: ['ADMIN', 'EDITOR'] },
    { name: 'Nepali Posts', href: '/admin/nepali/posts', icon: FileText, roles: ['ADMIN', 'EDITOR'] },
    { name: 'ऐन तथा कानून (PDF)', href: '/admin/nepali/acts', icon: Scroll, roles: ['ADMIN', 'EDITOR'] },
    { name: 'देवानी फैसला (थप्नुहोस्)', href: '/admin/nepali/posts/new?type=NEPALI_MUKHYA_SAMACHAR&sub=dewani-faisla', icon: Plus, roles: ['ADMIN', 'EDITOR'] },
    { name: 'फौजदारी फैसला (थप्नुहोस्)', href: '/admin/nepali/posts/new?type=NEPALI_MUKHYA_SAMACHAR&sub=faujdari-faisla', icon: Plus, roles: ['ADMIN', 'EDITOR'] },
    { name: 'रिट फैसला (थप्नुहोस्)', href: '/admin/nepali/posts/new?type=NEPALI_MUKHYA_SAMACHAR&sub=writ-faisla', icon: Plus, roles: ['ADMIN', 'EDITOR'] },
    { name: 'देवानी नजिर (थप्नुहोस्)', href: '/admin/nepali/posts/new?type=NEPALI_NAJIRHARU&sub=dewani', icon: Plus, roles: ['ADMIN', 'EDITOR'] },
    { name: 'फौजदारी नजिर (थप्नुहोस्)', href: '/admin/nepali/posts/new?type=NEPALI_NAJIRHARU&sub=faujdari', icon: Plus, roles: ['ADMIN', 'EDITOR'] },
    { name: 'रिट नजिर (थप्नुहोस्)', href: '/admin/nepali/posts/new?type=NEPALI_NAJIRHARU&sub=writ', icon: Plus, roles: ['ADMIN', 'EDITOR'] },
    { name: 'ऐन तथा कानून PDF (थप्नुहोस्)', href: '/admin/nepali/acts/new', icon: Plus, roles: ['ADMIN', 'EDITOR'] },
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
  const activeNavItem = filteredNavItems.find((item) =>
    isNavItemActive(item.href, pathname, currentType, currentLang, currentSub)
  );

  const computeInitialOpen = () => {
    const initial: Record<string, boolean> = {};
    for (const group of NAV_GROUPS) {
      const groupItemNames = [...group.names, ...(group.nestedSubmenu?.names ?? [])];
      const hasActive = groupItemNames.some((name) => {
        const item = itemByName.get(name);
        return item ? isNavItemActive(item.href, pathname, currentType, currentLang, currentSub) : false;
      });
      if (hasActive) initial[group.id] = true;
      if (group.nestedSubmenu) {
        const nestedActive = group.nestedSubmenu.names.some((name) => {
          const item = itemByName.get(name);
          return item ? isNavItemActive(item.href, pathname, currentType, currentLang, currentSub) : false;
        });
        if (nestedActive) initial[group.nestedSubmenu.id] = true;
      }
    }
    return initial;
  };

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(computeInitialOpen);
  const routeKey = `${pathname}?${currentType ?? ''}&${currentLang ?? ''}&${currentSub ?? ''}`;
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);

  // Close mobile drawer, clear transient search, and auto-expand the active section
  // during render when the route changes (React 19 derived-state pattern).
  if (lastRouteKey !== routeKey) {
    setLastRouteKey(routeKey);
    setIsMobileOpen(false);
    setSearchQuery('');
    const activeAdditions = computeInitialOpen();
    if (Object.keys(activeAdditions).length > 0) {
      setOpenMenus((prev) => ({ ...prev, ...activeAdditions }));
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.activeElement === searchInputRef.current && searchQuery) {
          setSearchQuery('');
          return;
        }
        setIsMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [searchQuery]);

  useEffect(() => {
    document.body.style.overflow = isMobileOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileOpen]);

  const toggleMenu = (id: string) => {
    setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;
  const matchesFilter = (name: string) => !isSearching || name.toLowerCase().includes(normalizedQuery);

  const renderNavItem = (item: NavItem, isSubItem = false) => {
    const isActive = isNavItemActive(item.href, pathname, currentType, currentLang, currentSub);
    return (
      <Link
        key={item.name}
        href={item.href}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative flex items-center gap-3 px-3 ${
          isSubItem ? 'py-2 text-sm min-h-[42px] lg:min-h-0' : 'py-2.5 text-[15px] min-h-[44px] lg:min-h-0'
        } rounded-xl transition-all duration-150 font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
          isActive
            ? 'bg-white dark:bg-zinc-900 text-accent dark:text-accent-light font-semibold shadow-xs ring-1 ring-black/[0.06] dark:ring-white/10'
            : 'text-text-secondary dark:text-white/75 hover:bg-white/70 dark:hover:bg-white/[0.05] hover:text-navy dark:hover:text-white'
        }`}
      >
        <item.icon
          className={`${isSubItem ? 'w-4 h-4' : 'w-[19px] h-[19px]'} shrink-0 transition-transform duration-150 ${
            isActive ? 'text-accent scale-105' : 'opacity-80 group-hover:opacity-100'
          }`}
        />
        <span className="truncate">{item.name}</span>
        <span className="ml-auto flex items-center gap-1.5 shrink-0">
          {item.badge && item.badge > 0 ? (
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white min-w-[20px] text-center tabular-nums shadow-xs">
              {item.badge > 99 ? '99+' : item.badge}
            </span>
          ) : null}
          {isActive ? (
            <m.span
              layoutId="admin-sidebar-active"
              className="w-1 h-4 rounded-full bg-accent"
              transition={springSnappy}
            />
          ) : null}
        </span>
      </Link>
    );
  };

  const dashboardItem = itemByName.get('Dashboard');
  const showDashboard = Boolean(dashboardItem && matchesFilter(dashboardItem.name));

  let visibleGroupCount = 0;
  for (const group of NAV_GROUPS) {
    const hasMatch = [...group.names, ...(group.nestedSubmenu?.names ?? [])].some((name) => {
      const item = itemByName.get(name);
      return Boolean(item && matchesFilter(item.name));
    });
    if (hasMatch) visibleGroupCount += 1;
  }
  const hasAnyVisibleResults = showDashboard || visibleGroupCount > 0;

  return (
    <>
      {/* Mobile & Tablet Top Bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md z-40 flex items-center justify-between gap-3 px-4 sm:px-6 border-b border-black/[0.06] dark:border-white/[0.06] shadow-xs safe-area-top">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin"
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent-hover text-white flex items-center justify-center shadow-xs shrink-0 touch-manipulation"
            aria-label="Go to dashboard"
          >
            <Scale className="w-[18px] h-[18px]" />
          </Link>
          <div className="min-w-0">
            <Link
              href="/admin"
              className="block text-base font-bold text-navy dark:text-white tracking-tight truncate hover:text-accent transition-colors"
            >
              {activeNavItem && activeNavItem.name !== 'Dashboard'
                ? activeNavItem.name
                : userRole === 'ADMIN'
                  ? 'Admin Portal'
                  : 'Editor Portal'}
            </Link>
            <p className="text-xs font-semibold text-text-muted dark:text-white/50 truncate">
              {userRole === 'ADMIN' ? 'Admin' : 'Editor'} Workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Link
            href="/"
            className="p-2 rounded-xl text-text-secondary dark:text-white/70 hover:text-navy dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.05] min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors touch-manipulation"
            aria-label="Open live site"
            title="Live Site"
          >
            <Globe className="w-5 h-5" />
          </Link>
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="relative p-2 -mr-1.5 rounded-xl text-navy dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 min-h-[44px] min-w-[44px] flex items-center justify-center touch-manipulation"
            aria-label="Open navigation menu"
            aria-expanded={isMobileOpen}
          >
            <Menu className="w-5 h-5" />
            {pendingConsultations > 0 && (
              <span
                className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-zinc-950"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </header>

      {/* Mobile & Tablet Backdrop */}
      <AnimatePresence>
        {isMobileOpen && (
          <Backdrop
            key="admin-sidebar-backdrop"
            className="fixed inset-0 bg-black/55 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Drawer */}
      <m.aside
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
        className={`admin-sidebar w-[min(84vw,20rem)] lg:w-64 bg-slate-50/95 dark:bg-zinc-950/95 backdrop-blur-xl h-dvh flex flex-col border-r border-black/[0.06] dark:border-white/[0.06] rounded-r-2xl lg:rounded-none shadow-2xl lg:shadow-none shrink-0 fixed top-0 bottom-0 z-50 transition-[translate] duration-300 ease-in-out safe-area-top safe-area-bottom lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0 left-0' : '-translate-x-full left-0 lg:left-0'
        }`}
      >
        {/* Brand Header */}
        <div className="px-4 pt-4 pb-3.5 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-2">
          <Link
            href="/admin"
            className="flex items-center gap-2.5 min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 rounded-xl p-0.5 -m-0.5"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent-hover text-white flex items-center justify-center shadow-sm shadow-accent/20 shrink-0 group-hover:scale-105 transition-transform">
              <Scale className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-extrabold text-navy dark:text-white tracking-tight truncate">
                  {userRole === 'ADMIN' ? 'Admin Portal' : 'Editor Portal'}
                </h2>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                    userRole === 'ADMIN'
                      ? 'bg-accent/12 text-accent'
                      : 'bg-purple-500/12 text-purple-600 dark:text-purple-300'
                  }`}
                >
                  {userRole}
                </span>
              </div>
              <p className="text-text-muted dark:text-white/45 text-[11px] font-semibold tracking-wider uppercase mt-0.5 truncate">
                Entertain Lawyers
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden p-2 -mr-1 rounded-xl text-text-secondary dark:text-white/50 hover:text-navy dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.06] min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 focus:outline-none touch-manipulation"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Menu Filter */}
        <div className="px-3 pt-3 pb-1">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-text-muted dark:text-white/45 absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Jump to page..."
              aria-label="Filter navigation menu"
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-white/90 dark:bg-zinc-900/80 border border-black/[0.08] dark:border-white/[0.08] text-sm font-medium text-navy dark:text-white placeholder:text-text-muted dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/40 transition-all"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 p-1 rounded-lg text-text-muted hover:text-navy dark:hover:text-white transition-colors"
                aria-label="Clear filter"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Navigation */}
        <nav className="flex-1 px-2.5 py-2.5 space-y-1.5 overflow-y-auto overflow-x-hidden overscroll-contain">
          {showDashboard && dashboardItem && (
            <div className="pb-2 mb-1.5 border-b border-black/[0.06] dark:border-white/[0.06]">
              {renderNavItem(dashboardItem, false)}
            </div>
          )}

          {!hasAnyVisibleResults ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm font-semibold text-text-secondary dark:text-white/60">
                No matching menu items
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2 text-sm font-bold text-accent hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            NAV_GROUPS.map((group) => {
              const allDirectItems = group.names
                .map((name) => itemByName.get(name))
                .filter((item): item is NavItem => Boolean(item));
              const allNestedItems = (group.nestedSubmenu?.names ?? [])
                .map((name) => itemByName.get(name))
                .filter((item): item is NavItem => Boolean(item));

              if (allDirectItems.length === 0 && allNestedItems.length === 0) return null;

              const directItems = isSearching
                ? allDirectItems.filter((item) => matchesFilter(item.name))
                : allDirectItems;
              const nestedItems = isSearching
                ? allNestedItems.filter((item) => matchesFilter(item.name))
                : allNestedItems;

              if (isSearching && directItems.length === 0 && nestedItems.length === 0) return null;

              const isOpen = isSearching ? true : Boolean(openMenus[group.id]);
              const allGroupItems = [...allDirectItems, ...allNestedItems];
              const hasActiveChild = allGroupItems.some((item) =>
                isNavItemActive(item.href, pathname, currentType, currentLang, currentSub)
              );
              const totalBadge = allGroupItems.reduce((sum, item) => sum + (item.badge ?? 0), 0);
              const GroupIcon = group.icon;

              const nested = group.nestedSubmenu;
              const isNestedOpen = isSearching
                ? nestedItems.length > 0
                : nested
                  ? Boolean(openMenus[nested.id])
                  : false;
              const hasActiveNested = allNestedItems.some((item) =>
                isNavItemActive(item.href, pathname, currentType, currentLang, currentSub)
              );
              const NestedIcon = nested?.icon;

              const isNepaliGroup = group.accentTone === 'nepali';

              return (
                <div key={group.id} className="rounded-xl">
                  <button
                    type="button"
                    onClick={() => toggleMenu(group.id)}
                    aria-expanded={isOpen}
                    className={`group w-full flex items-center gap-3 px-2.5 py-2 min-h-[44px] lg:min-h-[42px] rounded-xl text-[15px] font-semibold transition-all duration-150 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                      hasActiveChild
                        ? 'bg-accent/10 text-accent dark:bg-accent/15 dark:text-accent-light'
                        : isOpen
                          ? 'bg-black/[0.04] dark:bg-white/[0.06] text-navy dark:text-white'
                          : 'text-text-secondary dark:text-white/80 hover:bg-black/[0.035] dark:hover:bg-white/[0.045] hover:text-navy dark:hover:text-white'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        hasActiveChild
                          ? 'bg-accent text-white shadow-xs'
                          : isNepaliGroup
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                            : isOpen
                              ? 'bg-white dark:bg-zinc-800 text-navy dark:text-white shadow-2xs'
                              : 'bg-black/[0.04] dark:bg-white/[0.05] text-text-secondary dark:text-white/70 group-hover:bg-white dark:group-hover:bg-zinc-800'
                      }`}
                    >
                      <GroupIcon className="w-4 h-4" />
                    </span>
                    <span className="truncate">{group.label}</span>
                    <span className="ml-auto flex items-center gap-1.5 shrink-0">
                      {!isOpen && totalBadge > 0 ? (
                        <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white min-w-[20px] text-center tabular-nums">
                          {totalBadge > 99 ? '99+' : totalBadge}
                        </span>
                      ) : null}
                      <ChevronDown
                        className={`w-4 h-4 opacity-65 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 opacity-95' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {/* CSS grid row collapse keeps animations 60fps and RBAC DOM intact with inert/aria-hidden when closed */}
                  <div
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                    }`}
                  >
                    <div className="overflow-hidden min-h-0">
                      <div className="mt-1 ml-[1.3rem] pl-3 border-l border-black/10 dark:border-white/10 space-y-0.5 py-0.5">
                        {directItems.map((item) => renderNavItem(item, true))}

                        {nested && nestedItems.length > 0 && NestedIcon && (
                          <div className="pt-0.5">
                            <button
                              type="button"
                              onClick={() => toggleMenu(nested.id)}
                              aria-expanded={isNestedOpen}
                              className={`w-full flex items-center gap-3 px-3 py-2 min-h-[42px] lg:min-h-0 rounded-xl text-sm font-medium transition-all duration-150 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                                hasActiveNested
                                  ? 'bg-accent/10 text-accent dark:bg-accent/15 dark:text-accent-light font-semibold'
                                  : isNestedOpen
                                    ? 'bg-black/[0.035] dark:bg-white/[0.04] text-navy dark:text-white'
                                    : 'text-text-secondary dark:text-white/75 hover:bg-white/70 dark:hover:bg-white/[0.05] hover:text-navy dark:hover:text-white'
                              }`}
                            >
                              <NestedIcon className="w-4 h-4 shrink-0 opacity-80" />
                              <span className="truncate">{nested.label}</span>
                              <ChevronDown
                                className={`w-4 h-4 ml-auto shrink-0 opacity-65 transition-transform duration-200 ${
                                  isNestedOpen ? 'rotate-180 opacity-95' : ''
                                }`}
                              />
                            </button>

                            <div
                              aria-hidden={!isNestedOpen}
                              inert={!isNestedOpen}
                              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                                isNestedOpen
                                  ? 'grid-rows-[1fr] opacity-100'
                                  : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                              }`}
                            >
                              <div className="overflow-hidden min-h-0">
                                <div className="mt-0.5 ml-3 pl-3 border-l border-black/10 dark:border-white/10 space-y-0.5 py-0.5">
                                  {nestedItems.map((item) => renderNavItem(item, true))}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </nav>

        {/* Footer Actions & Signed-in Identity */}
        <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.06] bg-white/60 dark:bg-zinc-900/40 backdrop-blur-xs space-y-2">
          {userName && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
              <div className="w-8 h-8 rounded-lg bg-navy/10 dark:bg-white/10 text-navy dark:text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(userName)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-navy dark:text-white truncate">{userName}</p>
                <p className="text-xs font-medium text-text-muted dark:text-white/50 truncate">
                  {userRole === 'ADMIN' ? 'Administrator' : 'Editor'}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              className="group flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] lg:min-h-[38px] rounded-xl text-[13px] font-semibold text-text-secondary dark:text-white/75 bg-white/80 dark:bg-zinc-900/70 border border-black/[0.06] dark:border-white/[0.08] hover:text-navy dark:hover:text-white hover:border-black/15 dark:hover:border-white/15 transition-all touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span className="truncate">Main Site</span>
              <ExternalLink className="w-3 h-3 opacity-0 -ml-0.5 group-hover:opacity-60 transition-opacity hidden sm:inline" />
            </Link>
            <button
              type="button"
              onClick={() => {
                clearClientSessionCache();
                signOut({ callbackUrl: '/' });
              }}
              className="group flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] lg:min-h-[38px] rounded-xl text-[13px] font-semibold text-text-secondary dark:text-white/75 bg-white/80 dark:bg-zinc-900/70 border border-black/[0.06] dark:border-white/[0.08] hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/40 transition-all touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="truncate">Logout</span>
            </button>
          </div>
        </div>
      </m.aside>
    </>
  );
}
