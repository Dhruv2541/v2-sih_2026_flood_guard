/** Single source of truth for static public-facing copy. */
export const EMERGENCY_NUMBER = '1070';
export const EMERGENCY_TEL = `tel:${EMERGENCY_NUMBER}`;
export const EMERGENCY_LABEL = 'State Emergency Operations Centre';
export const EMERGENCY_ALTERNATE_NUMBER = '1079';
export const EMERGENCY_ALTERNATE_TEL = `tel:${EMERGENCY_ALTERNATE_NUMBER}`;
export const EMERGENCY_DISTRICT_NUMBER = '1077';
export const EMERGENCY_DISTRICT_TEL = `tel:${EMERGENCY_DISTRICT_NUMBER}`;
export const EMERGENCY_DISTRICT_LABEL = 'District control room';
export const EMERGENCY_NATIONAL_NUMBER = '112';
export const EMERGENCY_NATIONAL_TEL = `tel:${EMERGENCY_NATIONAL_NUMBER}`;
export const EMERGENCY_NATIONAL_LABEL = 'National emergency';
export const copy = {
  risk: {
    low: 'Conditions are currently calm. Continue normal preparation and check again before heavy rain.',
    moderate: 'Conditions are changing. Keep essentials ready and monitor local updates.',
    high: 'Flood risk is elevated. Prepare to move early and follow local authority guidance.',
    critical: 'Immediate danger is possible. Move to safer ground and contact emergency services if needed.',
    noData: 'No current prediction is available for this circle.',
  },
  safety: {
    title: 'What to do now',
    moveEarly: 'Prepare to move early if water levels rise or officials issue instructions.',
    avoidWater: 'Never walk or drive through moving floodwater.',
    emergency: `For emergency support, contact your local authorities or call ${EMERGENCY_NUMBER}.`,
  },
  notices: {
    sampleData: 'Sample data — for interface demonstration only.',
    backendUnavailable: 'Live flood intelligence is temporarily unavailable. Try again shortly.',
    expired: `This forecast is out of date. Check official sources or call ${EMERGENCY_NUMBER}.`,
    deviceClock: 'Your device clock looks wrong. FloodGuard is using server time.',
    noData: 'This circle has no usable persisted prediction yet.',
    modelEstimate: 'Model estimate, not an official government warning.',
    mapLoading: 'Loading the interactive circle map…',
    outsideAssam: 'You appear to be outside Assam. Search by circle or district instead.',
    databaseOffline: 'Database offline: predictions may not be saved or current.',
    briefingPrompt: 'Search above to open the latest prediction and its risk context.',
    searchOverlayTitle: 'Find an Assam revenue circle',
    searchOverlayHint: 'Search by circle, district, or canonical region ID.',
  },
} as const;
