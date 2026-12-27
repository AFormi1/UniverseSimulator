// Downloads the galaxy catalogues and writes the small extracts the app ships with.
// Only needed when a catalogue or a selection changes: node scripts/prepare-cosmos-data.mjs
import { download, fromGalactic, LIGHT_YEARS_PER_PARSEC, round, writeRows } from './catalog-tools.mjs';

const DWARF_GALAXIES_URL =
  'https://raw.githubusercontent.com/apace7/local_volume_database/v1.1.3/data/dwarf_all.csv';
// further out the catalogue is not complete
const MAX_DISTANCE_KILOPARSECS = 3000;
// where the size or the brightness has not been measured
const TYPICAL_RADIUS_PARSECS = 300;
const TYPICAL_MAGNITUDE = -8;
// they turn together with the Milky Way in the app
const MILKY_WAY_HOSTS = ['mw', 'lmc'];
// drawn one by one, see src/levels/cosmos/data/galaxies.ts
const NAMED_GALAXIES = [
  'lmc', 'smc', 'fornax_1', 'leo_1', 'm_032', 'ngc_0205', 'ngc_0147', 'ngc_0185', 'ic_0010', 'ngc_6822', 'ic_1613', 'wlm',
];

// position, half-light radius in light-years, absolute magnitude, 1 with gas for new stars, 1 near the Milky Way
function parseDwarfGalaxies(csv) {
  const [header, ...lines] = csv.trim().split('\n').map((line) => line.trim().split(','));
  const galaxies = lines.map((fields) => Object.fromEntries(header.map((name, index) => [name, fields[index]])));
  const missingName = NAMED_GALAXIES.find((key) => !galaxies.some((galaxy) => galaxy.key === key));
  if (missingName) throw new Error(`${missingName} is not in the catalogue`);
  return galaxies
    .filter(
      ({ key, confirmed_galaxy, distance }) =>
        confirmed_galaxy === '1' &&
        distance !== '' &&
        Number(distance) < MAX_DISTANCE_KILOPARSECS &&
        !NAMED_GALAXIES.includes(key),
    )
    .map((galaxy) => [
      ...fromGalactic(Number(galaxy.ll), Number(galaxy.bb), Number(galaxy.distance) * 1e3).map((value) => round(value, 0)),
      round((Number(galaxy.rhalf_physical) || TYPICAL_RADIUS_PARSECS) * LIGHT_YEARS_PER_PARSEC, 0),
      round(Number(galaxy.M_V) || TYPICAL_MAGNITUDE, 1),
      Number(galaxy.mass_HI !== ''),
      Number(MILKY_WAY_HOSTS.includes(galaxy.host)),
    ]);
}

const dwarfGalaxies = await download(DWARF_GALAXIES_URL);
await writeRows('cosmos/data/dwarf-galaxies.json', parseDwarfGalaxies(dwarfGalaxies.toString()), 140);
