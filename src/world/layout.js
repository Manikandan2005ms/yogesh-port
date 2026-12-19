// Picks the active map. Every map has the same shape of data, see maps/*.js.
import { island, FORT, riverX } from './maps/island.js';
import { city } from './maps/city.js';
import { moon } from './maps/moon.js';

export const MAPS = { island, city, moon };
const wanted = typeof location === 'undefined' ? globalThis.process?.env?.MAP : new URLSearchParams(location.search).get('map');
export const WORLD = MAPS[wanted] || island;

export const SIZE = 240;
export const SEG = 256;
export const WATER = WORLD.water;
export const CAM_YAW = 0.5; // default camera yaw, readable things face it
export const ROADS = WORLD.roads, BRIDGES = WORLD.bridges, CLEARINGS = WORLD.clearings, PADDIES = WORLD.paddies, ZONES = WORLD.zones;
export { FORT, riverX };
