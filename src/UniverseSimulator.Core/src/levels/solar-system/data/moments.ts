import type { Moment } from '../../../engine/level';

const moment = (date: string, title: string, targetId: string): Moment => ({
  timeMs: Date.parse(date),
  title,
  targetId,
});

export const HISTORIC_MOMENTS: readonly Moment[] = [
  moment('1781-03-13T22:00Z', 'Herschel entdeckt den Uranus', 'Uranus'),
  moment('1969-07-20T20:17Z', 'Apollo 11 landet auf dem Mond', 'Apollo11'),
  moment('1977-08-20T14:29Z', 'Voyager 2 startet zu den Riesenplaneten', ''),
  moment('1986-02-09T11:00Z', 'Halley im sonnennächsten Punkt', 'Halley'),
  moment('1990-04-24T12:33Z', 'Hubble startet ins All', 'Hubble'),
  moment('1998-11-20T06:40Z', 'Das erste Teil der ISS startet', 'ISS'),
  moment('1999-08-11T11:03Z', 'Totale Sonnenfinsternis, auch über Österreich', 'Earth'),
  moment('2012-06-06T01:30Z', 'Venus zieht vor der Sonne vorbei', 'Venus'),
  moment('2020-12-21T18:20Z', 'Jupiter und Saturn als Doppelstern', ''),
  moment('2061-07-28T17:00Z', 'Halley kommt zurück', 'Halley'),
];
