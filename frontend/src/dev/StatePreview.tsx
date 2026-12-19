import React from 'react';

const states = [
  ['LOADING', 'Loading regional predictions'],
  ['COLD_START', 'The server is waking up. This can take up to a minute.'],
  ['SUCCESS', 'Fresh backend predictions available'],
  ['BACKEND_UNAVAILABLE', 'Database offline: predictions may not be saved or current'],
  ['NO_DATA', 'No data for this circle'],
  ['EXPIRED', 'Out of date forecast'],
  ['LOW', 'Low risk'],
  ['MODERATE', 'Moderate risk'],
  ['HIGH', 'High risk'],
  ['CRITICAL', 'Critical risk'],
] as const;

export function StatePreview() {
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: 32, fontFamily: 'Inter, sans-serif' }}>
      <h1>Development state preview</h1>
      <p>Fixture-only route. This page exists only when running the Vite development server with <code>?state=all</code>.</p>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
        {states.map(([state, description]) => (
          <article key={state} style={{ border: '1px solid var(--border, #94a3b8)', borderRadius: 16, padding: 18 }}>
            <strong>{state}</strong>
            <p>{description}</p>
            <small>Fixture state · not production data</small>
          </article>
        ))}
      </div>
    </main>
  );
}
