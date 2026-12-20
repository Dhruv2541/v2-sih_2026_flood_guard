import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Map,
  Bell,
  Menu,
  X,
  Activity,
  Info,
  PhoneCall,
  ChevronRight,
  ShieldAlert,
  Sliders,
  Radio,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { Logo } from './Logo';
import { FloodGuardBrandReveal } from './FloodGuardBrandReveal';
import { EMERGENCY_NUMBER, EMERGENCY_TEL } from '../copy/en';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onCheckMyRisk: () => void;
  onSearchSelect?: (sectorId: string) => void;
  databaseOffline?: boolean;
  onOpenSafetyGuide: () => void;
}

interface PrimaryNavItem {
  id: string;
  label: string;
  icon: React.ElementType;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onCheckMyRisk,
  databaseOffline = false,
  onOpenSafetyGuide,
}) => {
  const [isAlertDrawerOpen, setIsAlertDrawerOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAnalyticsDropdownOpen, setIsAnalyticsDropdownOpen] = useState(false);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const [mobileIndicator, setMobileIndicator] = useState({ x: 0, width: 0 });

  const analyticsDropdownRef = useRef<HTMLDivElement>(null);
  const alertDrawerRef = useRef<HTMLDivElement>(null);
  const headerSentinelRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!headerSentinelRef.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setIsHeaderCompact(!entry.isIntersecting));
    observer.observe(headerSentinelRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const nav = mobileNavRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>(`[data-nav-id="${activeTab}"]`);
    if (active) setMobileIndicator({ x: active.offsetLeft, width: active.offsetWidth });
  }, [activeTab]);

  useEffect(() => {
    if (!isAlertDrawerOpen && !isAnalyticsDropdownOpen && !isMobileMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        isAnalyticsDropdownOpen &&
        analyticsDropdownRef.current &&
        !analyticsDropdownRef.current.contains(target)
      ) {
        setIsAnalyticsDropdownOpen(false);
      }
      if (
        isAlertDrawerOpen &&
        alertDrawerRef.current &&
        !alertDrawerRef.current.contains(target)
      ) {
        setIsAlertDrawerOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAlertDrawerOpen(false);
        setIsAnalyticsDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAlertDrawerOpen, isAnalyticsDropdownOpen, isMobileMenuOpen]);

  const primaryNavItems: PrimaryNavItem[] = [
    { id: 'overview', label: 'Home', icon: Home },
    { id: 'map', label: 'Risk Map', icon: Map },
  ];

  const secondaryNavItems = [
    {
      id: 'predictions',
      label: 'Predictions & Hydrograph',
      icon: Activity,
      desc: 'Persisted probability & circle telemetry',
      live: true,
    },
    {
      id: 'methodology',
      label: 'How It Works',
      icon: Info,
      desc: 'Open-Meteo pipeline & risk thresholds',
      live: true,
    },
  ];

  const isSecondaryActive = secondaryNavItems.some((item) => item.id === activeTab);

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
    setIsAnalyticsDropdownOpen(false);
  };

  return (
    <>
      <div ref={headerSentinelRef} className="h-px w-full" aria-hidden="true" />
      <header className={`fg-header sticky top-0 z-50 w-full bg-[var(--surface)]/95 border-b border-[var(--border)] transition-colors ${isHeaderCompact ? 'is-compact' : ''}`}>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="flex items-center cursor-pointer group flex-shrink-0 rounded-xl py-1 pr-1 min-h-[44px]"
            id="brand-logo-floodguard"
            aria-label="FloodGuard Home"
          >
            <FloodGuardBrandReveal />
          </button>

          {/* Desktop Navigation Rail */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 bg-[var(--surface-recessed)] border border-[var(--border)] rounded-xl p-1"
          >
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative px-3.5 py-2 min-h-[38px] text-xs lg:text-sm font-semibold transition-colors flex items-center gap-2 rounded-lg cursor-pointer ${
                    isActive
                      ? 'text-[var(--text-primary)] bg-[var(--surface)] shadow-xs border border-[var(--border-strong)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]/60 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-[var(--accent)]' : 'opacity-80'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Desktop Analytics & Tools Popover */}
            <div className="relative" ref={analyticsDropdownRef}>
              <button
                id="nav-dropdown-analytics"
                type="button"
                onClick={() => setIsAnalyticsDropdownOpen(!isAnalyticsDropdownOpen)}
                className={`relative px-3 py-2 min-h-[38px] text-xs lg:text-sm font-semibold transition-colors flex items-center gap-1.5 rounded-lg cursor-pointer ${
                  isSecondaryActive
                    ? 'text-[var(--text-primary)] bg-[var(--surface)] shadow-xs border border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]/60 border border-transparent'
                }`}
                aria-expanded={isAnalyticsDropdownOpen}
                aria-haspopup="true"
                aria-label="Analytics & Tools Navigation"
              >
                <Sliders
                  className={`w-4 h-4 ${
                    isSecondaryActive ? 'text-[var(--accent)]' : 'opacity-80'
                  }`}
                  aria-hidden="true"
                />
                <span>Analytics</span>
                <ChevronRight
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    isAnalyticsDropdownOpen ? 'rotate-90' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isAnalyticsDropdownOpen && (
                <div
                  className="absolute right-0 mt-2.5 w-80 bg-[var(--surface)] rounded-2xl shadow-2xl border border-[var(--border-strong)] p-2 z-50 fg-details-enter"
                  id="analytics-dropdown-menu"
                  role="menu"
                >
                  <div className="text-xs font-semibold text-[var(--text-muted)] px-2.5 py-1.5">
                    Intelligence modules
                  </div>
                  <div className="space-y-1">
                    {secondaryNavItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          id={`nav-link-${item.id}`}
                          type="button"
                          role="menuitem"
                          onClick={() => handleNavClick(item.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors flex items-start gap-3 min-h-[44px] cursor-pointer ${
                            isActive
                              ? 'bg-[var(--accent-muted)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                              : 'hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-transparent'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                              item.live ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold truncate">{item.label}</span>
                              {!item.live && (
                                <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-muted)] flex-shrink-0">
                                  Pending
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5">
                              {item.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right Utility Cluster (modularly structured for future Account / Saved Regions slot) */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            {/* Alert & Dispatch Status Flyout */}
            <div className="relative" ref={alertDrawerRef}>
              <button
                type="button"
                onClick={() => setIsAlertDrawerOpen(!isAlertDrawerOpen)}
                id="nav-notification-indicator"
                className="relative min-w-[44px] min-h-[44px] flex items-center justify-center p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] border border-[var(--border)] transition-colors cursor-pointer"
                title="Backend data status"
                aria-label="Backend data status"
                aria-expanded={isAlertDrawerOpen}
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
              </button>

              {isAlertDrawerOpen && (
                <div
                  className="absolute right-0 mt-2.5 w-[min(22rem,calc(100vw-24px))] bg-[var(--surface)] rounded-2xl shadow-2xl border border-[var(--border-strong)] p-4 z-50 fg-details-enter"
                  id="notification-flyout"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                      <span className="font-heading font-bold text-sm text-[var(--text-primary)]">
                        Backend Data Status
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[var(--surface-elevated)] text-[var(--text-muted)] rounded-md border border-[var(--border)]">
                      SMS Offline
                    </span>
                  </div>

                  <p className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {databaseOffline
                      ? 'Database offline: predictions may not be saved or current.'
                      : 'Backend connection available. Risk Map and Predictions use current API records.'}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setIsAlertDrawerOpen(false)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 min-h-[36px] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Future Extension Slot: Account / Saved Regions / Preferences will mount cleanly here */}
            <div id="nav-future-account-slot" className="hidden" aria-hidden="true" />

            {/* Primary CTA */}
            <button
              type="button"
              onClick={onCheckMyRisk}
              id="nav-check-risk-btn"
              className="fg-interactive flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 min-h-[44px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-bright)] text-[var(--accent-ink)] text-xs sm:text-sm font-semibold tracking-tight transition-colors whitespace-nowrap cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span>Check My Risk</span>
            </button>

            {/* Mobile Menu Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              id="nav-mobile-menu-btn"
              aria-label="Open Navigation Menu"
              aria-expanded={isMobileMenuOpen}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center p-2 rounded-xl text-[var(--text-primary)] bg-[var(--surface-elevated)] border border-[var(--border)] transition-colors cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Ergonomic Bottom Navigation Bar (Primary Operational Views) */}
      <nav
        aria-label="Mobile Primary"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--surface)]/95 border-t border-[var(--border)] safe-area-bottom shadow-[0_-6px_24px_-12px_rgba(2,6,23,0.28)]"
      >
        <div ref={mobileNavRef} className="relative grid grid-cols-4 gap-1 px-2 py-1">
          <span className="fg-mobile-nav-indicator" style={{ transform: `translateX(${mobileIndicator.x}px)`, width: `${mobileIndicator.width}px` }} aria-hidden="true" />
          {[
            ...primaryNavItems,
            { id: 'safety', label: 'Safety', icon: ShieldAlert },
            { id: 'methodology', label: 'How it works', icon: Info },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-nav-id={item.id}
                type="button"
                onClick={() => item.id === 'safety' ? onOpenSafetyGuide() : handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[48px] py-1.5 flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--accent)] font-semibold bg-[var(--accent-muted)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className="text-[11px] leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Slide-Over Menu Drawer (Secondary Analytics, Display Theme & Emergency) */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-[var(--background)]/80 flex justify-end"
          onClick={() => setIsMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="FloodGuard Menu"
        >
          <div
            className="w-[86%] max-w-sm bg-[var(--surface)] border-l border-[var(--border)] h-full shadow-2xl p-5 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                <div className="flex items-center gap-2.5">
                  <Logo size={28} />
                  <span className="font-heading font-bold text-[var(--text-primary)] text-base">
                    FloodGuard Navigation
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="min-w-[44px] min-h-[44px] p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-1.5">
                <div className="text-xs font-semibold text-[var(--text-muted)] px-3 py-1">
                  Primary views
                </div>
                {primaryNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--accent-muted)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-1.5">
                <div className="text-xs font-semibold text-[var(--text-muted)] px-3 py-1">
                  Analytics &amp; tools
                </div>
                {secondaryNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--accent-muted)] border border-[var(--border-strong)]'
                          : 'hover:bg-[var(--surface-elevated)] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[var(--text-primary)]">
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-[var(--accent)] flex-shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {!item.live && (
                          <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-muted)]">
                            Pending
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] pl-6.5 mt-0.5">
                        {item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border)] space-y-3">
              <div className="flex items-center justify-between px-1 min-h-[44px]">
                <span className="text-xs text-[var(--text-secondary)] font-medium">
                  Display Theme
                </span>
                <ThemeToggle />
              </div>

              <a
                href={EMERGENCY_TEL}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--risk-critical)] hover:opacity-90 text-[var(--text-inverse)] font-semibold text-xs transition-colors"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call State Emergency: {EMERGENCY_NUMBER}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
