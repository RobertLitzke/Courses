// Every figure a lesson can use, by the id core/lessons.ts names it with.

import type { FigureId } from '../../core/lessons';
import { burnOffDiagram, dayNightDiagram, densityDiagram, fogStratusDiagram, inversionDiagram, jarFigure, kettleDiagram, moleculesDiagram, nightFigure, radiatorsDiagram, specksDiagram } from './fog';
import { barographDiagram, barometerDiagram, buysBallotDiagram, crossedWindsDiagram, frontPassFigure, frontRadarFigure, lowMapDiagram, occlusionDiagram, radarMapDiagram, rainShadowFigure, twoFrontsDiagram, veerDiagram } from './front';
import { billowFigure, stormRadarDiagram, waveFigure } from './giants';
import { latentDiagram, stormFigure, tropopauseDiagram } from './storm-life';
import { chargeDiagram, flashFigure, mammaFigure } from './thunder';
import { expandDiagram, heapDiagram, nudgeFigure, parcelFigure, stabilityDiagram, thermalsFigure } from './heaps';
import { brightBandFigure, escapeDiagram, freezeSeedsDiagram, frontFigure, haloSightDiagram, iceGrowthFigure, radarEchoFigure, snowToRainDiagram } from './ice-realm';
import { haloFigure } from './halo';
import { prismFigure, streaksFigure } from './ice-light';
import { collideDiagram, depthDiagram, dropsFigure, layerKindsDiagram, millionDiagram, spreadFigure, subsidenceDiagram } from './low-sky';
import { glideDiagram } from './middle-sky';
import { edgesDiagram, freezingFigure, nameGridDiagram, overturnDiagram } from './floors';
import { handFigure } from './hand';
import { shadowFigure, sunThroughDiagram } from './sun-through';
import { checkFigure, lookAlikeDiagram, namesFigure, sortFigure } from './quizzes';
import { agentRangeDiagram, coldBoxFigure, dryIceDiagram, fallstreakDiagram, iceShortageDiagram, iceStealDiagram, latticeDiagram, mountainSeedDiagram, seedLayerFigure } from './seeding';
import { cloudWaterDiagram, conveyorDiagram, fairTestDiagram, fogHoleDiagram, seedLinesDiagram, seedWindowDiagram, trialFigure } from './seeding-limits';
import { slopeFigure } from './slope';
import { soundingFigure } from './sounding';
import { jetStreamDiagram, lowHighDiagram, pressureMapDiagram, spinLatitudeDiagram } from './wind-map';
import { turntableFigure, windBalanceFigure } from './wind-turn';
import { coastSoundingFigure, marineLayerFigure, pacificHighDiagram, upwellingFigure } from './coast';
import { acrossWashingtonDiagram, atmosphericRiverDiagram, convergenceZoneDiagram, snowLevelFigure, stormTrackFigure, windwardFigure } from './rivers';
import { hailstoneFigure } from './hail';
import { capDayFigure, fuelSoundingFigure, stormRecipeDiagram, stormSorterFigure } from './violent';
import { efScaleDiagram, hookEchoDiagram, shearRollFigure, skaterFigure, supercellDiagram } from './tornado';
import { heatEngineFigure } from './heat-engine';
import { hurricaneBeltDiagram, shipThroughFigure, surgeFigure, tradeWindsDiagram } from './hurricane';
import { coldPoolFigure, fogMakerFigure, iceLayersFigure, rimeDiagram } from './winter-fog';
import { downslopeFigure, dustWallFigure, gorgeGapFigure, santaAnaDiagram } from './east-wind';
import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import { asset } from '../asset';
import { COL, type FigureFactory } from './kit';

export const FIGURES: Record<FigureId, FigureFactory> = {
  // Timelines, trees, scale comparisons and labelled plates, drawn from the lesson's JSON.
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset }),
  jar: jarFigure,
  parcel: parcelFigure,
  freezing: freezingFigure,
  iceGrowth: iceGrowthFigure,
  thermals: thermalsFigure,
  sounding: soundingFigure,
  nudge: nudgeFigure,
  night: nightFigure,
  spread: spreadFigure,
  drops: dropsFigure,
  sunThrough: sunThroughDiagram,
  hand: handFigure,
  shadow: shadowFigure,
  streaks: streaksFigure,
  prism: prismFigure,
  halo: haloFigure,
  front: frontFigure,
  storm: stormFigure,
  flash: flashFigure,
  wave: waveFigure,
  billow: billowFigure,
  mamma: mammaFigure,
  sort: sortFigure,
  names: namesFigure,
  lookAlike: lookAlikeDiagram,
  check: checkFigure,
  molecules: moleculesDiagram,
  expand: expandDiagram,
  stability: stabilityDiagram,
  heap: heapDiagram,
  dayNight: dayNightDiagram,
  radiators: radiatorsDiagram,
  fogStratus: fogStratusDiagram,
  edges: edgesDiagram,
  nameGrid: nameGridDiagram,
  layerKinds: layerKindsDiagram,
  subsidence: subsidenceDiagram,
  million: millionDiagram,
  collide: collideDiagram,
  depth: depthDiagram,
  specks: specksDiagram,
  inversion: inversionDiagram,
  burnOff: burnOffDiagram,
  latent: latentDiagram,
  kettle: kettleDiagram,
  density: densityDiagram,
  glide: glideDiagram,
  overturn: overturnDiagram,
  freezeSeeds: freezeSeedsDiagram,
  haloSight: haloSightDiagram,
  escape: escapeDiagram,
  snowToRain: snowToRainDiagram,
  tropopause: tropopauseDiagram,
  charge: chargeDiagram,
  lowMap: lowMapDiagram,
  barometer: barometerDiagram,
  frontPass: frontPassFigure,
  slope: slopeFigure,
  crossedWinds: crossedWindsDiagram,
  rainShadow: rainShadowFigure,
  buysBallot: buysBallotDiagram,
  barograph: barographDiagram,
  veer: veerDiagram,
  twoFronts: twoFrontsDiagram,
  occlusion: occlusionDiagram,
  coldBox: coldBoxFigure,
  dryIce: dryIceDiagram,
  lattice: latticeDiagram,
  seedLayer: seedLayerFigure,
  cloudWater: cloudWaterDiagram,
  seedWindow: seedWindowDiagram,
  trial: trialFigure,
  iceSteal: iceStealDiagram,
  iceShortage: iceShortageDiagram,
  agentRange: agentRangeDiagram,
  fallstreak: fallstreakDiagram,
  mountainSeed: mountainSeedDiagram,
  conveyor: conveyorDiagram,
  fogHole: fogHoleDiagram,
  fairTest: fairTestDiagram,
  radarEcho: radarEchoFigure,
  brightBand: brightBandFigure,
  stormRadar: stormRadarDiagram,
  radarMap: radarMapDiagram,
  frontRadar: frontRadarFigure,
  seedLines: seedLinesDiagram,
  pressureMap: pressureMapDiagram,
  turntable: turntableFigure,
  spinLatitude: spinLatitudeDiagram,
  windBalance: windBalanceFigure,
  lowHigh: lowHighDiagram,
  jetStream: jetStreamDiagram,
  upwelling: upwellingFigure,
  pacificHigh: pacificHighDiagram,
  marineLayer: marineLayerFigure,
  coastSounding: coastSoundingFigure,
  stormTrack: stormTrackFigure,
  atmosphericRiver: atmosphericRiverDiagram,
  windward: windwardFigure,
  acrossWashington: acrossWashingtonDiagram,
  snowLevel: snowLevelFigure,
  convergenceZone: convergenceZoneDiagram,
  fuelSounding: fuelSoundingFigure,
  capDay: capDayFigure,
  stormSorter: stormSorterFigure,
  hailstone: hailstoneFigure,
  stormRecipe: stormRecipeDiagram,
  shearRoll: shearRollFigure,
  skater: skaterFigure,
  supercell: supercellDiagram,
  hookEcho: hookEchoDiagram,
  efScale: efScaleDiagram,
  tradeWinds: tradeWindsDiagram,
  heatEngine: heatEngineFigure,
  shipThrough: shipThroughFigure,
  hurricaneBelt: hurricaneBeltDiagram,
  surge: surgeFigure,
  coldPool: coldPoolFigure,
  fogMaker: fogMakerFigure,
  rime: rimeDiagram,
  iceLayers: iceLayersFigure,
  dustWall: dustWallFigure,
  downslope: downslopeFigure,
  gorgeGap: gorgeGapFigure,
  santaAna: santaAnaDiagram,
};
