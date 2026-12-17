import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Map,
  Bell,
  History,
  Menu,
  X,
  Activity,
  BarChart3,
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

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onCheckMyRisk: () => void;
  onSearchSelect?: (sectorId: string) => void;
  elevatedCount?: number;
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
  elevatedCount = 0,
}) => {
  const [isAlertDrawerOpen, setIsAlertDrawerOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAnalyticsDropdownOpen, setIsAnalyticsDropdownOpen] = useState(false);

  const analyticsDropdownRef = useRef<HTMLDivElement>(null);
  const alertDrawerRef = useRef<HTMLDivElement>(null);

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
    { id: 'alerts', label: 'Alerts', icon: Bell },
    { id: 'historical', label: 'History', icon: History },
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
    {
      id: 'impact',
      label: 'Impact & Exposure',
      icon: BarChart3,
      desc: 'Pending verified GIS & shelter dataset',
      live: false,
    },
    {
      id: 'simulation',
      label: 'Scenario Simulation',
      icon: Sliders,
      desc: 'Pending backend simulation endpoint',
      live: false,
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
      <header className="sticky top-0 z-50 w-full bg-[var(--surface)]/95 border-b border-[var(--border)] transition-colors">
        <div className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4">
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
                  {item.id === 'alerts' && elevatedCount > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded-full bg-orange-600/15 text-orange-700 dark:text-orange-300 border border-orange-500/30 font-mono text-[10px] font-bold tabular-nums"
                      title={`${elevatedCount} elevated circles from live model`}
                    >
                      {elevatedCount}
                    </span>
                  )}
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
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] px-2.5 py-1.5">
                    Intelligence Modules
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
                title="Alert Feed Status"
                aria-label="Alert Feed Status"
                aria-expanded={isAlertDrawerOpen}
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {elevatedCount > 0 && (
                  <span
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-orange-500"
                    aria-hidden="true"
                  />
                )}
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
                        Alert Dispatch Status
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[var(--surface-elevated)] text-[var(--text-muted)] rounded-md border border-[var(--border)]">
                      SMS Offline
                    </span>
                  </div>

                  <p className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Official ASDMA broadcast and SMS alert subscriptions are not connected yet.
                    {elevatedCount > 0
                      ? ` Currently ${elevatedCount} circle${elevatedCount === 1 ? ' shows' : 's show'} model-estimated HIGH or CRITICAL risk.`
                      : ' Use the Risk Map and Predictions views for live circle estimates.'}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAlertDrawerOpen(false);
                        handleNavClick('alerts');
                      }}
                      className="text-xs text-[var(--accent)] hover:underline font-semibold px-1 min-h-[36px] cursor-pointer"
                    >
                      View Alerts Workspace
                    </button>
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
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[44px] rounded-xl bg-[#0b1727] dark:bg-sky-600 hover:bg-[#152944] dark:hover:bg-sky-500 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold tracking-tight transition-colors shadow-xs whitespace-nowrap cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-sky-300 dark:text-white flex-shrink-0" aria-hidden="true" />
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
        <div className="grid grid-cols-4 gap-1 px-2 py-1">
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[48px] py-1.5 flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--accent)] font-semibold bg-[var(--accent-muted)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className="text-[11px] leading-tight">{item.label}</span>
                {item.id === 'alerts' && elevatedCount > 0 && (
                  <span
                    className="absolute top-1.5 right-4 w-1.5 h-1.5 rounded-full bg-orange-500"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Slide-Over Menu Drawer (Secondary Analytics, Display Theme & Emergency) */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-950/65 flex justify-end"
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
                <div className="text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase px-3 py-1 font-mono">
                  Primary Views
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
                <div className="text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase px-3 py-1 font-mono">
                  Analytics &amp; Tools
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
                href="tel:1070"
                className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-colors"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call State Emergency: 1070</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
