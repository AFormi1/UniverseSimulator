import type { Credit } from './ui/credits-dialog';

const CC_BY = { text: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.de' };
const CC_BY_SA = { text: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/deed.de' };
const CC_0 = { text: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/deed.de' };
const CC_BY_NC_IGO = { text: 'CC BY-NC 3.0 IGO', url: 'https://creativecommons.org/licenses/by-nc/3.0/igo/deed.en' };

// paths start at index.html, the texts are in public/licenses/
const licenseText = (file: string, text: string) => ({ text, url: `./licenses/${file}` });

export const CREDITS: readonly Credit[] = [
  {
    usedFor: 'Bilder von Planeten und Mond',
    source: { text: 'Solar System Scope', url: 'https://www.solarsystemscope.com/textures/' },
    license: CC_BY,
    remark: 'Verkleinert und angepasst.',
  },
  {
    usedFor: 'Sterne',
    source: { text: 'HYG 4.4 von David Nash, astronexus.com', url: 'https://codeberg.org/astronexus/hyg' },
    license: CC_BY_SA,
    remark: 'Auswahl der mit freiem Auge sichtbaren Sterne, umgerechnet. Unser Auszug steht unter derselben Lizenz.',
  },
  {
    usedFor: 'Sternbilder',
    source: { text: 'd3-celestial von Olaf Frohn', url: 'https://github.com/ofrohn/d3-celestial' },
    license: licenseText('d3-celestial.txt', 'BSD-Lizenz'),
    remark: 'Gekürzt.',
  },
  {
    usedFor: 'Offene Sternhaufen',
    source: {
      text: 'Hunt & Reffert 2023, A&A 673, A114, über CDS/VizieR',
      url: 'https://doi.org/10.26093/cds/vizier/bc-n1/lbbe',
    },
    license: CC_BY_NC_IGO,
    remark:
      'Auswahl, umgerechnet. Beruht auf Daten der ESA-Mission Gaia: ESA/Gaia/DPAC. Nur für nicht kommerzielle Nutzung.',
  },
  {
    usedFor: 'Kugelsternhaufen',
    source: {
      text: 'W. E. Harris 1996, AJ 112, 1487 (Ausgabe 2010)',
      url: 'https://physics.mcmaster.ca/~harris/mwgc.dat',
    },
    remark: 'Kostenlos für alle, umgerechnet.',
  },
  {
    usedFor: 'Spiralarme und Sternentstehungsgebiete',
    source: { text: 'Reid u. a. 2019, ApJ 885, 131', url: 'https://arxiv.org/abs/1910.03357' },
    remark: 'Messwerte aus den Tabellen 1 und 2, umgerechnet.',
  },
  {
    usedFor: 'Zwerggalaxien',
    source: { text: 'Local Volume Database von A. B. Pace', url: 'https://github.com/apace7/local_volume_database' },
    license: CC_0,
    remark: 'Version 1.1.3, Auswahl, umgerechnet. Studie: Pace 2025, arXiv 2411.07424.',
  },
  {
    usedFor: 'Alpha Centauri',
    source: { text: 'Akeson u. a. 2021', url: 'https://arxiv.org/abs/2104.10086' },
    remark: 'Bahn von A und B. Ort von Proxima: Kervella u. a. 2017, arXiv 1611.03495. Nur Messwerte.',
  },
  {
    usedFor: 'Positionen der Planeten',
    source: { text: 'Astronomy Engine von Don Cross', url: 'https://github.com/cosinekitty/astronomy' },
    license: licenseText('astronomy-engine.txt', 'MIT-Lizenz'),
  },
  {
    usedFor: '3D-Darstellung',
    source: { text: 'three.js', url: 'https://threejs.org' },
    license: licenseText('three.txt', 'MIT-Lizenz'),
  },
  {
    usedFor: 'Schrift',
    source: { text: 'Saira, The Saira Project Authors', url: 'https://fontsource.org/fonts/saira-semi-condensed' },
    license: licenseText('saira.txt', 'SIL Open Font License'),
  },
];
