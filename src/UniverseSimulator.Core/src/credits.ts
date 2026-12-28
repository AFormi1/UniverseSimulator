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
    usedFor: 'Supernova-Reste, Pulsare, planetarische Nebel und besondere Sterne',
    source: { text: 'Wikipedia (englisch), Artikel der einzelnen Objekte', url: 'https://en.wikipedia.org' },
    remark: 'Nur Messwerte: Orte, Entfernungen und Größen, gerundet. Texte und Aussehen sind von uns.',
  },
  {
    usedFor: 'Zwerggalaxien',
    source: { text: 'Local Volume Database von A. B. Pace', url: 'https://github.com/apace7/local_volume_database' },
    license: CC_0,
    remark: 'Version 1.1.3, Auswahl, umgerechnet. Studie: Pace 2025, arXiv 2411.07424.',
  },
  {
    usedFor: 'Galaxien im nahen Universum',
    source: {
      text: '2MASS Redshift Survey, Huchra u. a. 2012, ApJS 199, 26, über NASA HEASARC',
      url: 'https://heasarc.gsfc.nasa.gov/W3Browse/all/twomassrsc.html',
    },
    license: { text: 'Werk der US-Regierung', url: 'https://www.usa.gov/government-works' },
    remark:
      'Umgerechnet in Orte. This research has made use of data and/or software provided by the High Energy Astrophysics Science Archive Research Center (HEASARC), which is a service of the Astrophysics Science Division at NASA/GSFC.',
  },
  {
    usedFor: 'Entfernungen von Galaxien',
    source: {
      text: 'R. B. Tully u. a. 2023, „Cosmicflows-4“, ApJ 944, 94',
      url: 'https://doi.org/10.3847/1538-4357/ac94d8',
    },
    license: CC_BY,
    remark: 'Mit den Rotverschiebungen verrechnet. Tabellen über VizieR, CDS, Straßburg (DOI 10.26093/cds/vizier).',
  },
  {
    usedFor: 'Laniakea',
    source: { text: 'R. B. Tully u. a. 2014, Nature 513, 71', url: 'https://arxiv.org/abs/1409.0880' },
    remark: 'Nur Mitte und Größe. Form und Linien sind von uns.',
  },
  {
    usedFor: 'Galaxien im kosmischen Netz und Quasare',
    source: { text: 'Sloan Digital Sky Survey (SDSS), Data Release 18', url: 'https://www.sdss.org' },
    license: licenseText('sdss.txt', 'Gemeinfrei, mit Danksagung'),
    remark:
      'Auswahl, umgerechnet in Orte. Die violetten Teile sind gedrehte Kopien und keine Messung. Funding for the SDSS and SDSS-II has been provided by the Alfred P. Sloan Foundation, the Participating Institutions, the National Science Foundation, the U.S. Department of Energy, the National Aeronautics and Space Administration, the Japanese Monbukagakusho, the Max Planck Society, and the Higher Education Funding Council for England.',
  },
  {
    usedFor: 'Karte der Hintergrundstrahlung',
    source: { text: 'ESA und die Planck-Kollaboration', url: 'https://www.esa.int/ESA_Multimedia/Images/2013/03/Planck_CMB' },
    license: { text: 'CC BY-SA 3.0 IGO', url: 'https://creativecommons.org/licenses/by-sa/3.0/igo/deed.de' },
    remark: 'Stärker komprimiert und auf eine Kugel gelegt. Unsere Fassung steht unter derselben Lizenz.',
  },
  {
    usedFor: 'Fernste Objekte',
    source: { text: 'Naidu u. a. 2025 (MoM-z14)', url: 'https://arxiv.org/abs/2505.11263' },
    remark: 'Quasar J0313−1806: Wang u. a. 2021, arXiv 2101.03179. Nur Messwerte.',
  },
  {
    usedFor: 'Alpha Centauri',
    source: { text: 'Akeson u. a. 2021', url: 'https://arxiv.org/abs/2104.10086' },
    remark: 'Bahn von A und B. Ort von Proxima: Kervella u. a. 2017, arXiv 1611.03495. Nur Messwerte.',
  },
  {
    usedFor: 'Asteroidengürtel, Kuipergürtel und Oortsche Wolke',
    source: { text: 'NASA Science', url: 'https://science.nasa.gov/solar-system/' },
    remark: 'Nur Zahlen, gerundet. Texte und Aussehen sind von uns.',
  },
  {
    usedFor: 'Positionen der Planeten',
    source: { text: 'Astronomy Engine von Don Cross', url: 'https://github.com/cosinekitty/astronomy' },
    license: licenseText('astronomy-engine.txt', 'MIT-Lizenz'),
  },
  {
    usedFor: 'Bahnen von Voyager 1 und 2',
    source: { text: 'NASA/JPL Horizons, Solar System Dynamics Group', url: 'https://ssd.jpl.nasa.gov/horizons/' },
    remark:
      'Auswahl von Punkten, nahe den Planeten an unsere Planetenpositionen angepasst. Laut JPL anfangs nur grob genau (Voyager 1 bis 1981, Voyager 2 bis 1989). Das Aussehen der Sonden ist von uns.',
  },
  {
    usedFor: 'Bahnen von ISS und Hubble',
    source: { text: 'NASA/JPL Horizons, Solar System Dynamics Group', url: 'https://ssd.jpl.nasa.gov/horizons/' },
    remark:
      'Mittelwerte aus den Positionen vom 18. bis 28. Dezember 2026. Größen und weitere Zahlen: NASA (nasa.gov, science.nasa.gov). Texte und Aussehen sind von uns.',
  },
  {
    usedFor: 'Landestellen auf Mond und Mars',
    source: { text: 'Wikipedia (englisch), Artikel der einzelnen Missionen', url: 'https://en.wikipedia.org' },
    remark:
      'Nur Messwerte: Koordinaten, Daten, Zeiten und Strecken, gerundet. Apollo-Koordinaten verglichen mit NASA NSSDC (nssdc.gsfc.nasa.gov). Texte und Aussehen sind von uns.',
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
  {
    usedFor: 'Android-App',
    source: { text: 'AndroidX, The Android Open Source Project', url: 'https://developer.android.com/jetpack/androidx' },
    license: licenseText('apache-2.0.txt', 'Apache-Lizenz 2.0'),
    remark: 'Dazu Kotlin und kotlinx.coroutines von JetBrains, unter derselben Lizenz.',
  },
];
