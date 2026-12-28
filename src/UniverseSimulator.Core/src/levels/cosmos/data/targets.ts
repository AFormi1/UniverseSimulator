import { CLUSTER_TARGETS } from './clusters';
import { DISTANT_OBJECTS } from './distant-objects';
import { GALAXIES, type CosmosTarget } from './galaxies';

export const COSMOS_TARGETS: readonly CosmosTarget[] = [...GALAXIES, ...CLUSTER_TARGETS, ...DISTANT_OBJECTS];
