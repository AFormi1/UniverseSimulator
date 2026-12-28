import type { Fact, FocusTarget } from '../../../engine/level';

export type SiteModel = 'apollo' | 'apollo-with-car' | 'capsule' | 'lunokhod' | 'lander' | 'rover';

// a place on another world where something from the Earth has landed
export interface Site extends FocusTarget {
  readonly parentId: string;
  readonly model: SiteModel;
  readonly latitudeDeg: number;
  // positive to the east
  readonly longitudeDeg: number;
  readonly landingMs: number;
  readonly facts: readonly Fact[];
}

type SiteEntry = Omit<Site, 'parentId' | 'color' | 'isOnGround' | 'landingMs' | 'facts'> & {
  // in UTC
  readonly landing: string;
  readonly facts: Readonly<Record<string, string>>;
};

const sitesOn = (parentId: string, color: string, entries: readonly SiteEntry[]): Site[] =>
  entries.map(({ landing, facts, ...entry }) => ({
    ...entry,
    parentId,
    color,
    isOnGround: true,
    landingMs: Date.parse(landing),
    facts: Object.entries(facts).map(([label, value]) => ({ label, value })),
  }));

const CREWED = 'Landestelle (Menschen)';

export const SITES: readonly Site[] = [
  ...sitesOn('Moon', '#fff0c2', [
    {
      id: 'Apollo11', name: 'Apollo 11', type: CREWED, model: 'apollo',
      latitudeDeg: 0.6742, longitudeDeg: 23.4731, landing: '1969-07-20T20:17Z',
      description: 'Hier hat zum ersten Mal ein Mensch den Mond betreten. Die Fußspuren sind noch da, denn es gibt keinen Wind.',
      facts: { 'Auf dem Mond': 'Armstrong, Aldrin', 'Draußen': '2 h 32 min' },
    },
    {
      id: 'Apollo12', name: 'Apollo 12', type: CREWED, model: 'apollo',
      latitudeDeg: -3.0124, longitudeDeg: -23.4216, landing: '1969-11-19T06:54Z',
      description: 'Eine Punktlandung gleich neben der älteren Sonde Surveyor 3, von der die beiden Teile mitnahmen.',
      facts: { 'Auf dem Mond': 'Conrad, Bean', 'Draußen': '7 h 45 min' },
    },
    {
      id: 'Apollo14', name: 'Apollo 14', type: CREWED, model: 'apollo',
      latitudeDeg: -3.6453, longitudeDeg: -17.4714, landing: '1971-02-05T09:18Z',
      description: 'Alan Shepard schlug hier zwei Golfbälle über den Mond.',
      facts: { 'Auf dem Mond': 'Shepard, Mitchell', 'Draußen': '9 h 23 min' },
    },
    {
      id: 'Apollo15', name: 'Apollo 15', type: CREWED, model: 'apollo-with-car',
      latitudeDeg: 26.1322, longitudeDeg: 3.6339, landing: '1971-07-30T22:16Z',
      description: 'Zum ersten Mal war ein Auto dabei. Es steht noch immer dort, neben hohen Bergen und einer tiefen Rille.',
      facts: { 'Auf dem Mond': 'Scott, Irwin', 'Mit dem Auto': '27,9 km' },
    },
    {
      id: 'Apollo16', name: 'Apollo 16', type: CREWED, model: 'apollo-with-car',
      latitudeDeg: -8.973, longitudeDeg: 15.5002, landing: '1972-04-21T02:23Z',
      description: 'Die einzige Landung mitten im hellen Hochland des Mondes.',
      facts: { 'Auf dem Mond': 'Young, Duke', 'Mit dem Auto': '26,7 km' },
    },
    {
      id: 'Apollo17', name: 'Apollo 17', type: CREWED, model: 'apollo-with-car',
      latitudeDeg: 20.1908, longitudeDeg: 30.7717, landing: '1972-12-11T19:55Z',
      description: 'Der letzte Besuch des Apollo-Programms, mit den meisten Stunden draußen und der längsten Fahrt.',
      facts: { 'Auf dem Mond': 'Cernan, Schmitt', 'Mit dem Auto': '35,7 km' },
    },
    {
      id: 'Luna9', name: 'Luna 9', type: 'Landesonde', model: 'capsule',
      latitudeDeg: 7.13, longitudeDeg: -64.37, landing: '1966-02-03T18:45Z',
      description: 'Die erste weiche Landung auf dem Mond, und die ersten Fotos von seinem Boden.',
      facts: { Land: 'Sowjetunion' },
    },
    {
      id: 'Lunokhod1', name: 'Lunochod 1', type: 'Rover', model: 'lunokhod',
      latitudeDeg: 38.2378, longitudeDeg: -35.0017, landing: '1970-11-17T03:47Z',
      description: 'Das erste Fahrzeug auf einer anderen Welt, von der Erde aus gesteuert.',
      facts: { Land: 'Sowjetunion', Gefahren: '10,5 km' },
    },
    {
      id: 'Lunokhod2', name: 'Lunochod 2', type: 'Rover', model: 'lunokhod',
      latitudeDeg: 25.85, longitudeDeg: 30.45, landing: '1973-01-15T23:35Z',
      description: 'Fuhr in vier Monaten weiter als jeder andere Rover auf dem Mond.',
      facts: { Land: 'Sowjetunion', Gefahren: '39 km' },
    },
    {
      id: 'Change4', name: "Chang'e 4", type: 'Landesonde', model: 'lander',
      latitudeDeg: -45.444, longitudeDeg: 177.599, landing: '2019-01-03T02:26Z',
      description: 'Die erste Landung auf der Rückseite des Mondes. Von dort sieht man die Erde nie.',
      facts: { Land: 'China', Rover: 'Yutu-2' },
    },
    {
      id: 'Chandrayaan3', name: 'Chandrayaan-3', type: 'Landesonde', model: 'lander',
      latitudeDeg: -69.373, longitudeDeg: 32.319, landing: '2023-08-23T12:33Z',
      description: 'Indiens erste Mondlandung, näher am Südpol als alle davor.',
      facts: { Land: 'Indien', Rover: 'Pragyan, 101 m gefahren' },
    },
  ]),
  ...sitesOn('Mars', '#ffd9a8', [
    {
      id: 'Viking1', name: 'Viking 1', type: 'Landesonde', model: 'lander',
      latitudeDeg: 22.697, longitudeDeg: -47.967, landing: '1976-07-20T11:53Z',
      description: 'Schickte das erste scharfe Foto vom Boden des Mars und suchte nach Leben.',
      facts: { Land: 'USA', 'Letzter Kontakt': 'November 1982' },
    },
    {
      id: 'Viking2', name: 'Viking 2', type: 'Landesonde', model: 'lander',
      latitudeDeg: 48.269, longitudeDeg: 134.01, landing: '1976-09-03T22:38Z',
      description: 'Sah im Winter Reif auf dem Marsboden.',
      facts: { Land: 'USA', 'Letzter Kontakt': 'April 1980' },
    },
    {
      id: 'Pathfinder', name: 'Pathfinder', type: 'Landesonde', model: 'lander',
      latitudeDeg: 19.13, longitudeDeg: -33.22, landing: '1997-07-04T16:57Z',
      description: 'Landete in Luftkissen und brachte mit Sojourner den ersten Rover auf den Mars.',
      facts: { Land: 'USA', Rover: 'Sojourner, rund 100 m gefahren' },
    },
    {
      id: 'Spirit', name: 'Spirit', type: 'Rover', model: 'rover',
      latitudeDeg: -14.5684, longitudeDeg: 175.4726, landing: '2004-01-04T04:35Z',
      description: 'Für drei Monate gebaut, sechs Jahre in Betrieb. Dann blieb er im Sand stecken.',
      facts: { Land: 'USA', Gefahren: '7,7 km', 'Letzter Kontakt': 'März 2010' },
    },
    {
      id: 'Opportunity', name: 'Opportunity', type: 'Rover', model: 'rover',
      latitudeDeg: -1.9462, longitudeDeg: -5.5266, landing: '2004-01-25T05:05Z',
      description: 'Fuhr über 14 Jahre lang, mehr als einen Marathon. Ein Staubsturm nahm ihm zuletzt das Licht.',
      facts: { Land: 'USA', Gefahren: '45,2 km', 'Letzter Kontakt': 'Juni 2018' },
    },
    {
      id: 'Phoenix', name: 'Phoenix', type: 'Landesonde', model: 'lander',
      latitudeDeg: 68.2188, longitudeDeg: -125.7492, landing: '2008-05-25T23:54Z',
      description: 'Fand hoch im Norden Wassereis knapp unter dem Boden.',
      facts: { Land: 'USA', 'Letzter Kontakt': 'November 2008' },
    },
    {
      id: 'Curiosity', name: 'Curiosity', type: 'Rover', model: 'rover',
      latitudeDeg: -4.5895, longitudeDeg: 137.4417, landing: '2012-08-06T05:18Z',
      description: 'So groß wie ein Auto. Erforscht den Krater Gale, in dem es früher einen See gab.',
      facts: { Land: 'USA', Gefahren: 'rund 38 km', Status: 'in Betrieb (Ende 2026)' },
    },
    {
      id: 'InSight', name: 'InSight', type: 'Landesonde', model: 'lander',
      latitudeDeg: 4.5024, longitudeDeg: 135.6234, landing: '2018-11-26T19:53Z',
      description: 'Horchte in den Mars hinein und spürte Hunderte Marsbeben.',
      facts: { Land: 'USA', 'Letzter Kontakt': 'Dezember 2022' },
    },
    {
      id: 'Perseverance', name: 'Perseverance', type: 'Rover', model: 'rover',
      latitudeDeg: 18.4446, longitudeDeg: 77.4509, landing: '2021-02-18T20:55Z',
      description: 'Sucht in einem alten Flussdelta nach Spuren von Leben. Mit dabei war Ingenuity, der erste Hubschrauber auf dem Mars.',
      facts: { Land: 'USA', Gefahren: 'rund 45 km', Status: 'in Betrieb (Ende 2026)' },
    },
    {
      id: 'Zhurong', name: 'Zhurong', type: 'Rover', model: 'rover',
      latitudeDeg: 25.102, longitudeDeg: 109.914, landing: '2021-05-14T12:00Z',
      description: 'Chinas erster Rover auf dem Mars. Seit Mai 2022 ist er im Winterschlaf und nicht mehr aufgewacht.',
      facts: { Land: 'China', Gefahren: '1,9 km' },
    },
  ]),
];
