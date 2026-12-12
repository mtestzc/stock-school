import type { Cleanup } from '../main';
import * as l1 from './labs1';
import * as l2 from './labs2';
import * as l3 from './labs3';

export type LabFn = (el: HTMLElement) => Cleanup;

export const LABS: Record<string, LabFn> = { ...l1, ...l2, ...l3 } as Record<string, LabFn>;
