import brightStarsUrl from '../shared/bright-stars.json?url';
import type { CatalogPosition } from './coordinates';
import globularClustersUrl from './data/globular-clusters.json?url';
import openClustersUrl from './data/open-clusters.json?url';
import starFormingRegionsUrl from './data/star-forming-regions.json?url';

// position, magnitude, colour index B-V, Hipparcos number
export type CatalogStar = readonly [...CatalogPosition, magnitude: number, colorIndex: number, hipparcosId: number];

export interface Catalogs {
  readonly brightStars: readonly CatalogStar[];
  readonly globularClusters: readonly CatalogPosition[];
  readonly openClusters: readonly CatalogPosition[];
  readonly starFormingRegions: readonly CatalogPosition[];
}

async function fetchRows<Row>(url: string): Promise<Row[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response.json();
}

// written by scripts/prepare-galaxy-data.mjs
export async function loadCatalogs(): Promise<Catalogs> {
  const [brightStars, globularClusters, openClusters, starFormingRegions] = await Promise.all([
    fetchRows<CatalogStar>(brightStarsUrl),
    fetchRows<CatalogPosition>(globularClustersUrl),
    fetchRows<CatalogPosition>(openClustersUrl),
    fetchRows<CatalogPosition>(starFormingRegionsUrl),
  ]);
  return { brightStars, globularClusters, openClusters, starFormingRegions };
}
