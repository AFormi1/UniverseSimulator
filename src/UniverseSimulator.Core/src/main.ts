import '@fontsource/saira-semi-condensed/400.css';
import '@fontsource/saira-semi-condensed/500.css';
import '@fontsource/saira-semi-condensed/600.css';
import { startApp, type App } from './app';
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

window.SIM = startApp(await loadLevel('solar-system'), {
  regionLinks: REGION_LINKS,
  outermostRegionId: OUTERMOST_REGION_ID,
  credits: CREDITS,
  loadLevel,
  loadSearchEntries,
  loadJourneys,
  loadFlights,
  passages: PASSAGES,
});
