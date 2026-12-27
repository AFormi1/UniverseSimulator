import '@fontsource/saira-semi-condensed/400.css';
import '@fontsource/saira-semi-condensed/500.css';
import '@fontsource/saira-semi-condensed/600.css';
import { startApp, type App } from './app';
import { LEVELS } from './levels/registry';
import './ui/styles.css';

declare global {
  interface Window {
    // for the console
    SIM: App;
  }
}

const [innermostLevel] = LEVELS;
window.SIM = startApp(await innermostLevel.load(), innermostLevel.name);
