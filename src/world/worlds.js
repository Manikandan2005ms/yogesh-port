// What gets built on each map, in order.
import { landing, bridges, career, roadside } from './zones-centre.js';
import { farm, certificateLab, taskHub } from './zones-projects.js';
import { fort, skillYard, awards, harbour } from './zones-about.js';
import { islandLife } from './ambient.js';
import { CITY } from './zones-city.js';
import { MOON } from './zones-moon.js';

export const BUILD = {
  island: [landing, bridges, career, farm, certificateLab, taskHub, fort, (k) => skillYard(k), (k) => awards(k), harbour, roadside, (k) => k.foliage.scatter(), islandLife],
  city: CITY,
  moon: MOON,
};
