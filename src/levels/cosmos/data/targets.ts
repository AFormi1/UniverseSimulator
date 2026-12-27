import { CLUSTER_TARGETS } from './clusters';
import { GALAXIES, type CosmosTarget } from './galaxies';

export const COSMOS_TARGETS: readonly CosmosTarget[] = [...GALAXIES, ...CLUSTER_TARGETS];
