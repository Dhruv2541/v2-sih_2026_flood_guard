import React, { Suspense, lazy, useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { PublicRiskHero } from './components/PublicRiskHero';
import { AlertDirectiveBanner } from './components/AlertDirectiveBanner';
import { BasinOverviewSections } from './components/BasinOverviewSections';
import { ActionCards } from './components/ActionCards';
import { Footer } from './components/Footer';
import { CanonicalPredictionView } from './components/CanonicalPredictionView';
import { CanonicalAlertsView } from './components/CanonicalAlertsView';
import { SelectDistrictPrompt } from './components/SelectDistrictPrompt';
import { ApiError } from './api/client';
import { getCanonicalMapPredictions, getDatabaseHealth, CanonicalMapPrediction } from './api/canonical';
import { DataState } from './components/data-state/types';
import { LoadingState } from './components/data-state';
import { MapLoader } from './components/MapLoader';
import { CanonicalUnavailableView } from './components/CanonicalUnavailableView';
import { copy, EMERGENCY_TEL } from './copy/en';
import { LazyMotion } from 'motion/react';
import { useDeviceCapability } from './hooks/useDeviceCapability';
import { FloodGuardSplash } from './components/FloodGuardSplash';
const loadMotionFeatures = () => import('motion/react').then(({ domMax }) => domMax);

const MethodologyView = lazy(() =>
  import('./components/MethodologyView').then((m) => ({ default: m.MethodologyView })),
);
const GuideModal = lazy(() =>
  import('./components/GuideModal').then((m) => ({ default: m.GuideModal })),
);
const AssamMap = lazy(() =>
  import('./components/AssamMap').then((m) => ({ default: m.AssamMap })),
);

const PATH_TO_TAB: Record<string, string> = {
  '/': 'overview',
  '/map': 'map',
  '/alerts': 'alerts',
  '/history': 'historical',
  '/historical': 'historical',
  '/predictions': 'predictions',
  '/methodology': 'methodology',
  '/impact': 'impact',
  '/simulation': 'simulation',
};

const TAB_TO_PATH: Record<string, string> = {
  overview: '/',
  map: '/map',
  alerts: '/alerts',
  historical: '/history',
  predictions: '/predictions',
  methodology: '/methodology',
  impact: '/impact',
  simulation: '/simulation',
};

function getTabFromLocation(): string {
  if (typeof window === 'undefined') return 'overview';
  const normalized = window.location.pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/alerts' && !import.meta.env.DEV) return 'overview';
  return PATH_TO_TAB[normalized] ?? 'overview';
}

export default function App() {
  const { tier: appCapabilityTier, prefersReducedMotion: appReducedMotion, isPageVisible: appPageVisible } = useDeviceCapability();
  const [activeTab, setActiveTabState] = useState<string>(getTabFromLocation);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [splashOpened, setSplashOpened] = useState<boolean>(false);
  const handleSplashOpened = useCallback(() => setSplashOpened(true), []);
  const [mapPredictions, setMapPredictions] = useState<CanonicalMapPrediction[]>([]);
  const [mapDataState, setMapDataState] = useState<DataState>('LOADING');
  const [mapError, setMapError] = useState<string>('');
  const [mapRefreshKey, setMapRefreshKey] = useState(0);
  const [selectedBackendRegionId, setSelectedBackendRegionId] = useState<string | null>(null);
  const [databaseOffline, setDatabaseOffline] = useState(false);
  const [lastSuccessfulRefresh, setLastSuccessfulRefresh] = useState<number | null>(null);
  const [refreshFailure, setRefreshFailure] = useState(false);
  const initialDataLoadedRef = useRef(false);
  const nextRefreshAllowedRef = useRef(0);
  const refreshBackoffMsRef = useRef(5 * 60 * 1000);
  const lastRefreshAttemptRef = useRef(0);
  const [devStatePreview, setDevStatePreview] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    if (!import.meta.env.DEV || window.location.search !== '?state=all') return;
    import('./dev/StatePreview').then((module) => setDevStatePreview(() => module.StatePreview));
  }, []);

  const setActiveTab = useCallback((nextTab: string) => {
    setActiveTabState(nextTab);
    if (typeof window !== 'undefined') {
      const targetPath = TAB_TO_PATH[nextTab] ?? '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ tab: nextTab }, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveTabState(getTabFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const selectedBackendPrediction = selectedBackendRegionId
    ? mapPredictions.find((prediction) => prediction.region_id === selectedBackendRegionId) ?? null
    : null;
  const districtCount = new Set(mapPredictions.map((prediction) => prediction.district).filter(Boolean)).size;

  useEffect(() => {
    const controller = new AbortController();
    if (!initialDataLoadedRef.current) setMapDataState('LOADING');
    setMapError('');
    lastRefreshAttemptRef.current = Date.now();

    getCanonicalMapPredictions(controller.signal)
      .then((predictions) => {
        if (controller.signal.aborted) return;
        setMapPredictions(predictions);
        setMapDataState(predictions.length > 0 ? 'SUCCESS' : 'EMPTY');
        initialDataLoadedRef.current = true;
        setLastSuccessfulRefresh(Date.now());
        setRefreshFailure(false);
        refreshBackoffMsRef.current = 5 * 60 * 1000;
        nextRefreshAllowedRef.current = Date.now() + refreshBackoffMsRef.current;
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const apiError = error instanceof ApiError ? error : null;
        if (!initialDataLoadedRef.current) {
          setMapDataState(apiError?.status === 0 || apiError?.status === 503 ? 'BACKEND_UNAVAILABLE' : 'ERROR');
          setMapError(error instanceof Error ? error.message.split('\n')[0] : 'Unable to load regional predictions.');
        } else {
          setRefreshFailure(true);
        }
        refreshBackoffMsRef.current = Math.min(refreshBackoffMsRef.current * 2, 30 * 60 * 1000);
        nextRefreshAllowedRef.current = Date.now() + refreshBackoffMsRef.current;
      });

    return () => controller.abort();
  }, [mapRefreshKey]);

  useEffect(() => {
    const refreshIfStale = () => {
      if (document.hidden || !initialDataLoadedRef.current) return;
      const last = lastSuccessfulRefresh ?? 0;
      if (Date.now() - last < 5 * 60 * 1000 || Date.now() < nextRefreshAllowedRef.current || Date.now() - lastRefreshAttemptRef.current < 10_000) return;
      setMapRefreshKey((value) => value + 1);
    };
    const interval = window.setInterval(refreshIfStale, 60_000);
    const onVisibility = () => { if (!document.hidden) refreshIfStale(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', onVisibility); };
  }, [lastSuccessfulRefresh]);

  useEffect(() => {
    let cancelled = false;
    const checkDatabase = () => {
      getDatabaseHealth()
        .then((health) => {
          if (!cancelled) setDatabaseOffline(health.database !== 'connected');
        })
        .catch(() => {
          if (!cancelled) setDatabaseOffline(true);
        });
    };
    checkDatabase();
    const interval = window.setInterval(checkDatabase, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const handleCallSeoc = () => {
    window.location.href = EMERGENCY_TEL;
  };

  const handleCallNumber = (num: string) => {
    window.location.href = `tel:${num.replace(/[^0-9]/g, '')}`;
  };

  if (import.meta.env.DEV && devStatePreview) {
    const Preview = devStatePreview;
    return <Preview />;
  }

  const handleCheckMyRisk = useCallback(() => {
    setActiveTab('overview');
    window.setTimeout(() => {
      const el = document.getElementById('circle-lookup-band');
      const input = document.getElementById('flood-risk-search-input');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (input) {
        input.focus();
      }
    }, 60);
  }, [setActiveTab]);

  return (
    <LazyMotion features={loadMotionFeatures} strict>
    <div data-motion-tier={appCapabilityTier} data-motion-paused={!appPageVisible || appReducedMotion ? 'true' : 'false'} className="min-h-screen bg-[var(--background)] fg-telemetry-bg text-[var(--text-primary)] flex flex-col font-sans transition-colors duration-200 w-full max-w-full overflow-x-hidden min-w-0 pb-16 md:pb-0">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onCheckMyRisk={handleCheckMyRisk}
        onSearchSelect={(regionId) => setSelectedBackendRegionId(regionId)}
        databaseOffline={databaseOffline}
        onOpenSafetyGuide={() => setIsGuideOpen(true)}
      />

      {databaseOffline && (
        <div
          role="status"
          className="border-b border-[var(--risk-moderate-border)] bg-[var(--risk-moderate-bg)] px-4 py-2 text-center text-sm text-[var(--text-primary)]"
        >
          {copy.notices.databaseOffline}
        </div>
      )}
      {refreshFailure && lastSuccessfulRefresh && (
        <div role="status" className="border-b border-[var(--risk-moderate-border)] bg-[var(--risk-moderate-bg)] px-4 py-2 text-center text-sm text-[var(--text-primary)]">
          Couldn't refresh. Showing data from {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(lastSuccessfulRefresh)}.
        </div>
      )}

      <main className="flex-1 w-full min-w-0">
        <div className="fg-aurora" aria-hidden="true" />
        {activeTab === 'overview' && (
          <div className="pb-10 w-full min-w-0 fg-page-enter">
            {/* Elevated Risk Advisory Banner — strictly for selected HIGH/CRITICAL canonical prediction */}
            {selectedBackendPrediction &&
              (selectedBackendPrediction.risk_level === 'HIGH' ||
                selectedBackendPrediction.risk_level === 'CRITICAL') && (
                <AlertDirectiveBanner
                  prediction={selectedBackendPrediction}
                  onCallSeoc={handleCallSeoc}
                  onOpenGuide={() => setIsGuideOpen(true)}
                />
              )}

            {/* Hybrid 3D Basin Hero, Live Search & Selected Circle Command Briefing */}
            <PublicRiskHero
              predictions={mapPredictions}
              totalCircleCount={mapPredictions.length}
              districtCount={districtCount}
              selectedRegionId={selectedBackendRegionId}
              onSelectRegion={setSelectedBackendRegionId}
              onViewRiskMap={() => setActiveTab('map')}
              onViewPredictions={() => setActiveTab('predictions')}
              onRetry={() => setMapRefreshKey((value) => value + 1)}
              dataState={mapDataState}
              heroOpened={splashOpened}
            />

            {/* Assam Geospatial Risk Map */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mt-14 sm:mt-20 w-full min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-heading font-bold text-2xl sm:text-4xl text-[var(--text-primary)] tracking-tight">
                    Assam flood risk map
                  </h2>
                  <p className="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)]">
                    Click any revenue circle to inspect its six-hour probability, or filter by severity tier.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-muted)] transition-colors inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <span>Open full map</span>
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>

              <Suspense fallback={<MapLoader height="clamp(420px, 56vh, 580px)" label={copy.notices.mapLoading} />}>
              <AssamMap
                predictions={mapPredictions}
                dataState={mapDataState}
                errorMessage={mapError}
                onRetry={() => setMapRefreshKey((value) => value + 1)}
                onSelectRegion={(prediction) =>
                  setSelectedBackendRegionId(prediction.region_id ?? null)
                }
                onOpenPredictionRecord={(regionId) => {
                  setSelectedBackendRegionId(regionId);
                  setActiveTab('predictions');
                  window.setTimeout(() => {
                    const briefing = document.getElementById('prediction-briefing');
                    briefing?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    briefing?.classList.add('fg-briefing-highlight');
                    window.setTimeout(() => briefing?.classList.remove('fg-briefing-highlight'), 1400);
                  }, 80);
                }}
                selectedRegionId={selectedBackendRegionId ?? undefined}
                isDevelopmentMock={false}
                height="clamp(420px, 56vh, 580px)"
              />
              </Suspense>
            </div>

            {/* How Prediction Works & Monitoring Coverage */}
            <BasinOverviewSections
              onOpenMethodology={() => setActiveTab('methodology')}
              activeCircleCount={mapPredictions.filter((item) => item.has_prediction).length}
              totalCircleCount={mapPredictions.length}
              districtCount={districtCount}
            />

            {/* Preparedness Protocols & SEOC Emergency Action */}
            <ActionCards
              onOpenGuideModal={() => setIsGuideOpen(true)}
              onCallNumber={handleCallNumber}
            />
          </div>
        )}

        {activeTab === 'map' && (
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-5 fg-page-enter">
            <Suspense fallback={<MapLoader height="calc(100dvh - 156px)" label={copy.notices.mapLoading} />}>
            <AssamMap
              predictions={mapPredictions}
              dataState={mapDataState}
              errorMessage={mapError}
              onRetry={() => setMapRefreshKey((value) => value + 1)}
              onSelectRegion={(prediction) =>
                setSelectedBackendRegionId(prediction.region_id ?? null)
              }
              onOpenPredictionRecord={(regionId) => {
                setSelectedBackendRegionId(regionId);
                setActiveTab('predictions');
                window.setTimeout(() => {
                  const briefing = document.getElementById('prediction-briefing');
                  briefing?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  briefing?.classList.add('fg-briefing-highlight');
                  window.setTimeout(() => briefing?.classList.remove('fg-briefing-highlight'), 1400);
                }, 80);
              }}
              selectedRegionId={selectedBackendRegionId ?? undefined}
              isDevelopmentMock={false}
              height="calc(100dvh - 156px)"
              showControls
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'predictions' &&
          (selectedBackendPrediction ? (
            <CanonicalPredictionView
              prediction={selectedBackendPrediction}
              locations={mapPredictions}
              onSelectLocation={(regionId) => setSelectedBackendRegionId(regionId)}
              onGoToMap={() => setActiveTab('map')}
            />
          ) : (
            <SelectDistrictPrompt onGoToSearch={handleCheckMyRisk} />
          ))}

        {import.meta.env.DEV && activeTab === 'alerts' && (
          <CanonicalAlertsView
            predictions={mapPredictions}
            dataState={mapDataState}
            onSelectRegion={setSelectedBackendRegionId}
            onGoToMap={() => setActiveTab('map')}
            onGoToPredictions={() => setActiveTab('predictions')}
          />
        )}

        {activeTab === 'historical' && (
          <CanonicalUnavailableView
            moduleTag="Historical Gauge Archive"
            expectedEndpoint="Verified longitudinal observation & flood event API"
            title="Verified historical flood data is not available."
            description="The repository's legacy historical fixtures are not treated as regional ground truth. This archive will activate only after verified historical observations are served through a canonical backend endpoint."
            onGoToMap={() => setActiveTab('map')}
          />
        )}

        {activeTab === 'impact' && (
          <CanonicalUnavailableView
            moduleTag="Impact & Exposure Module"
            expectedEndpoint="Verified inundation, population & shelter GIS datasets"
            title="Impact assessment data is not available."
            description="The canonical backend does not currently provide verified inundation extent, population exposure, infrastructure, or shelter datasets. No impact figures are shown until those records are served by the backend."
            onGoToMap={() => setActiveTab('map')}
          />
        )}

        {activeTab === 'methodology' && (
          <Suspense
            fallback={
              <div className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 py-12">
                <LoadingState message="Loading system architecture documentation..." />
              </div>
            }
          >
            <MethodologyView />
          </Suspense>
        )}

        {activeTab === 'simulation' && (
          <CanonicalUnavailableView
            moduleTag="Hydrological Stress Simulator"
            expectedEndpoint="Backend scenario simulation API"
            title="Scenario simulation is not available."
            description="The canonical backend does not currently expose a simulation endpoint. No hypothetical result is generated in the production UI."
            onGoToMap={() => setActiveTab('map')}
          />
        )}
      </main>

      <Footer
        onOpenMethodology={() => setActiveTab('methodology')}
        onOpenSafetyGuide={() => setIsGuideOpen(true)}
      />

      {isGuideOpen && (
        <Suspense fallback={null}>
          <GuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        </Suspense>
      )}

      <FloodGuardSplash onOpened={handleSplashOpened} />
    </div>
    </LazyMotion>
  );
}
