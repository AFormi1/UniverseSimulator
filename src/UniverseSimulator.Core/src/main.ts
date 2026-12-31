import '@fontsource/saira-semi-condensed/400.css';
import '@fontsource/saira-semi-condensed/500.css';
import '@fontsource/saira-semi-condensed/600.css';
import { startApp, type App } from './app';
import { loadBackground } from './background';
import { CREDITS } from './credits';
import { loadFlights } from './levels/flights';
import { loadJourneys } from './levels/journeys';
import { loadLevel, loadSearchEntries, OUTERMOST_REGION_ID, PASSAGES, REGION_LINKS } from './levels/registry';
import './ui/styles.css';

declare global {
  interface Window {
    // for the console
    SIM: App;
  }
}

const background = await loadBackground(location);

window.SIM = startApp(await loadLevel(background?.levelId ?? 'solar-system'), {
  regionLinks: REGION_LINKS,
  outermostRegionId: OUTERMOST_REGION_ID,
  credits: CREDITS,
  loadLevel,
  loadSearchEntries,
  loadJourneys,
  loadFlights,
  shipLevelId: 'solar-system',
  passages: PASSAGES,
  isBackground: background !== null,
  backgroundView: background?.view ?? null,
});

if (background?.regionId) await window.SIM.openRegion(background.regionId);
