# FloodGuard UI Redesign

## Summary

Public-first FloodGuard redesign for the Assam flood-risk prototype. The UI now presents backend prediction records, freshness states, explicit unavailable data, and responsive navigation without fabricating browser-side risk values.

## What changed

- Replaced Leaflet with MapLibre using a self-contained style, 180 centroid markers, tier-specific marker shapes, search/list fallback, hover details, nearest-marker tap selection, and pitched camera entrance.
- Added semantic light/dark tokens, system-preference initialization, persisted theme toggle, self-hosted fonts, and a no-flash theme bootstrap.
- Added reduced-motion/capability-aware entrance motion, marker reveal, risk pulse, count-up, hover interactions, progressive scroll reveals, a guarded scroll-driven pipeline line, briefing navigation, theme View Transitions, and a capability-gated aurora.
- Added explicit current, expired, no-data, backend-unavailable, loading, refresh-failure, and sample-data states.
- Added five-minute visible-tab refresh with backoff and server-time freshness handling.
- Simplified public navigation and kept touch targets at least 44px.
- Removed Leaflet and unused frontend dependencies in earlier commits.

## Environment variables

- `VITE_API_BASE_URL`
- `VITE_API_URL`

No API key is required for the self-contained MapLibre style.

## Not verified in a browser

- Full manual browser pass after the latest launch-check changes.
- Edge clicks while the map camera is pitched.
- Theme transition behavior with a live MapLibre canvas.
- Grayscale marker verification at 390px.
- Reduced-motion behavior, blocked animation chunk behavior, and 6x CPU throttling.
- Keyboard-only navigation, offline backend, and cold-start presentation.

## Known risks

- The repository still contains unreachable legacy mock components and adapters; they have not been deleted.
- The legacy `PredictionsView` contains mock-capable chart code but is not used by the current production route.
- The normal Windows Vite/esbuild process can fail with an access-denied file-lock issue; local verification used `--configLoader runner`.
- Cursor spotlight was intentionally omitted because a true pointer spotlight requires JavaScript pointer tracking, conflicting with the CSS-only constraint.
- MapLibre's vendor chunk is large, although it is lazy-loaded.

## Manual QA checklist

- [ ] Click markers at all four map edges while the camera is pitched.
- [ ] Confirm theme toggle has no white/blank map flash.
- [ ] Confirm LOW, MODERATE, HIGH, CRITICAL, NO DATA, and EXPIRED remain distinguishable in grayscale at 390px.
- [ ] Enable reduced motion and confirm content is immediately visible.
- [ ] Block the animation chunk and confirm search/buttons remain usable.
- [ ] Apply 6x CPU throttling and inspect frame drops.
- [ ] Navigate using keyboard only and verify visible focus rings.
- [ ] Disable the backend and verify the offline banner plus retained last result.
- [ ] Simulate a cold start and verify the eight-second waking-server caption without an error flash.
