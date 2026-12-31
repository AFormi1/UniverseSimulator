# Licences of the data files

The program code is not covered by these terms, only the files listed here. The data files are extracts, most of them written by
`scripts/prepare-galaxy-data.mjs`, `scripts/prepare-cosmos-data.mjs`, `scripts/prepare-cosmic-web.mjs`, `scripts/prepare-quasars.mjs` and `scripts/prepare-probes.mjs`: rows were
selected, distances turned into positions in light-years (AU for space probes) and rounded.

| File | Source | Terms |
|---|---|---|
| `shared/bright-stars.json` | [HYG 4.4](https://codeberg.org/astronexus/hyg) by David Nash (astronexus.com) | This extract is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), like the original |
| `milky-way/data/open-clusters.json` | [Hunt & Reffert 2023](https://doi.org/10.26093/cds/vizier/bc-n1/lbbe) via CDS/VizieR, based on ESA/Gaia/DPAC data | Gaia data: [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/), **no commercial use** |
| `milky-way/data/globular-clusters.json` | [Harris 1996 (2010 edition)](https://physics.mcmaster.ca/~harris/mwgc.dat) | Free of charge for everybody, the website has to be named as the source |
| `milky-way/data/star-forming-regions.json` | [Reid et al. 2019](https://arxiv.org/abs/1910.03357), table 1 | Measured values, the study is cited |
| `cosmos/data/dwarf-galaxies.json` | [Local Volume Database 1.1.3](https://github.com/apace7/local_volume_database), [Pace 2025](https://arxiv.org/abs/2411.07424) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), the study is cited |
| `cosmos/data/nearby-galaxies.bin`, `cosmos/data/laniakea-flow.bin` | Redshifts: [2MASS Redshift Survey](https://heasarc.gsfc.nasa.gov/W3Browse/all/twomassrsc.html), Huchra et al. 2012, table served by NASA HEASARC | [U.S. government work](https://catalog.data.gov/dataset/2mass-redshift-survey-2mrs-catalog) according to data.gov, HEASARC is acknowledged |
| the same files | Distances: [Cosmicflows-4](https://doi.org/10.3847/1538-4357/ac94d8), Tully et al. 2023, tables via VizieR | Article: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). VizieR names CC BY-NC for tables of AAS journals, **so no commercial use** |
| `cosmos/data/cosmic-web.bin` | [Sloan Digital Sky Survey](https://www.sdss.org), DR18, galaxies of the Legacy survey | [Public domain](https://www.sdss.org/collaboration/), acknowledged as asked for |
| `cosmos/data/cosmic-web-filling.bin` | Turned copies of the same galaxies where SDSS did not measure, **not real places** | As above |
| `cosmos/data/quasars.bin` | [Sloan Digital Sky Survey](https://www.sdss.org), DR18, quasars | [Public domain](https://www.sdss.org/collaboration/), acknowledged as asked for |
| `cosmos/data/quasars-filling.bin` | Turned copies of the same quasars where SDSS did not measure, **not real places** | As above |
| `solar-system/data/voyager-1.json`, `voyager-2.json` | [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), Solar System Dynamics Group, shifted near the planets to fit the planets of Astronomy Engine | JPL names **no licence** for this data (checked on 2026-12-28), it is freely accessible and the source is named |
| `solar-system/textures/*.jpg` | [Solar System Scope](https://www.solarsystemscope.com/textures/), scaled down and adapted | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `solar-system/data/constellations.json` | [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn, shortened | BSD, the text is in `public/licenses/d3-celestial.txt` |
| `cosmos/textures/planck-cmb.jpg` | [Planck CMB](https://www.esa.int/ESA_Multimedia/Images/2013/03/Planck_CMB), ESA and the Planck Collaboration, compressed further | This version is licensed under [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/), like the original |
