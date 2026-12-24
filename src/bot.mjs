const E = await import(new URL('../.cache/first-snow/challenge.js', import.meta.url).href);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const normalizeAngle = (angle) => {
  let result = angle;
  while (result > Math.PI) result -= Math.PI * 2;
  while (result < -Math.PI) result += Math.PI * 2;
  return result;
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

class MinHeap {
  constructor() { this.items = []; }
  push(item) {
    this.items.push(item);
    let index = this.items.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent].priority <= item.priority) break;
      this.items[index] = this.items[parent];
      index = parent;
    }
    this.items[index] = item;
  }
  pop() {
    const root = this.items[0];
    const last = this.items.pop();
    if (this.items.length && last) {
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        if (left >= this.items.length) break;
        let child = left;
        if (right < this.items.length && this.items[right].priority < this.items[left].priority) child = right;
        if (this.items[child].priority >= last.priority) break;
        this.items[index] = this.items[child];
        index = child;
      }
      this.items[index] = last;
    }
    return root;
  }
  get length() { return this.items.length; }
}

const mainWaypoints = [
  { x: 236, y: 456, speed: 90 },
  { x: 132, y: 456, speed: 80, radius: 16 },
  { x: 260, y: 460, speed: 100, radius: 14 },
  { x: 356, y: 460, speed: 80, radius: 14 },
  { x: 356, y: 428, speed: 55, radius: 12 },
  { x: 356, y: 292, speed: 55, radius: 12 },
  { x: 388, y: 292, speed: 55, radius: 12 },
  { x: 612, y: 292, speed: 55, radius: 12 },
  { x: 612, y: 186, speed: 55, radius: 12 },
  { x: 612, y: 118, speed: 55, radius: 12 },
  { x: 722, y: 118, speed: 55, radius: 12 },
  { x: 812, y: 118, speed: 100, radius: 16 },
];

const contractRoutes = [
  [{ x: 654, y: 285 }, { x: 777, y: 285 }],
  [{ x: 823, y: 312 }, { x: 823, y: 431 }],
];

function blocked(round, x, y) {
  if (x < 15 || x > E.WIDTH - 15 || y < 15 || y > E.HEIGHT - 15) return true;
  if (round.busDeparture === null && Math.abs(x - E.busStop.x) < 30 && Math.abs(y - E.busStop.y) < 15) return true;
  if (round.rescue.state === 'active' && Math.abs(x - E.rescue.x) < 17 && Math.abs(y - E.rescue.y) < 26) return true;
  if (Math.abs(x - E.fireUnimog.x) < 31 && Math.abs(y - E.fireUnimog.y) < 17) return true;
  if (E.parked.some(([px, py, angle]) => Math.abs(x - px) < (angle ? 17 : 24) && Math.abs(y - py) < (angle ? 24 : 17))) return true;
  if (E.roadworks.some(site => Math.abs(x - site.x) < 16 && Math.abs(y - site.y) < 21)) return true;
  return E.buildings.some(([bx, by, w, h]) => x > bx - 14 && x < bx + w + 14 && y > by - 14 && y < by + h + 24);
}

function lineVisible(round, a, b) {
  const length = distance(a, b);
  const steps = Math.ceil(length / 2);
  for (let index = 1; index < steps; index++) {
    const ratio = index / steps;
    if (blocked(round, a.x + (b.x - a.x) * ratio, a.y + (b.y - a.y) * ratio)) return false;
  }
  return true;
}

function nearestPassable(round, point) {
  const cell = 8;
  const baseX = Math.floor(point.x / cell);
  const baseY = Math.floor(point.y / cell);
  for (let radius = 0; radius < 12; radius++) {
    let best = null;
    let bestDistance = Infinity;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (radius > 0 && Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const x = (baseX + dx + 0.5) * cell;
        const y = (baseY + dy + 0.5) * cell;
        if (x < 0 || x > E.WIDTH || y < 0 || y > E.HEIGHT || blocked(round, x, y)) continue;
        const currentDistance = distance(point, { x, y });
        if (currentDistance < bestDistance) {
          best = { x, y };
          bestDistance = currentDistance;
        }
      }
    }
    if (best) return best;
  }
  return { ...point };
}

function findPath(round, start, goal) {
  const cell = 8;
  const cols = Math.ceil(E.WIDTH / cell);
  const rows = Math.ceil(E.HEIGHT / cell);
  const startPoint = nearestPassable(round, start);
  const goalPoint = nearestPassable(round, goal);
  const toCell = point => ({ x: Math.floor(point.x / cell), y: Math.floor(point.y / cell) });
  const toPoint = key => ({ x: (key.x + 0.5) * cell, y: (key.y + 0.5) * cell });
  const keyOf = (x, y) => `${x},${y}`;
  const startCell = toCell(startPoint);
  const goalCell = toCell(goalPoint);
  const startKey = keyOf(startCell.x, startCell.y);
  const goalKey = keyOf(goalCell.x, goalCell.y);
  const open = new MinHeap();
  const gScore = new Map([[startKey, 0]]);
  const cameFrom = new Map();
  open.push({ x: startCell.x, y: startCell.y, priority: distance(startPoint, goalPoint) });
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let found = false;

  while (open.length) {
    const current = open.pop();
    const currentKey = keyOf(current.x, current.y);
    if (currentKey === goalKey) { found = true; break; }
    const currentPoint = toPoint(current);
    const currentG = gScore.get(currentKey);
    for (const [dx, dy] of directions) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nextPoint = toPoint({ x: nx, y: ny });
      if (blocked(round, nextPoint.x, nextPoint.y)) continue;
      if (dx && dy && (blocked(round, toPoint({ x: current.x + dx, y: current.y }).x, toPoint({ x: current.x + dx, y: current.y }).y)
        || blocked(round, toPoint({ x: current.x, y: current.y + dy }).x, toPoint({ x: current.x, y: current.y + dy }).y))) continue;
      const step = Math.hypot(dx, dy) * (E.onRoad(nextPoint.x, nextPoint.y) ? 1 : 2.2);
      const nextG = currentG + step;
      const nextKey = keyOf(nx, ny);
      if (nextG >= (gScore.get(nextKey) ?? Infinity)) continue;
      gScore.set(nextKey, nextG);
      cameFrom.set(nextKey, currentKey);
      open.push({ x: nx, y: ny, priority: nextG + distance(nextPoint, goalPoint) });
    }
  }

  if (!found) return [goal];
  const keys = [goalKey];
  let currentKey = goalKey;
  while (currentKey !== startKey) {
    currentKey = cameFrom.get(currentKey);
    if (!currentKey) break;
    keys.push(currentKey);
  }
  keys.reverse();
  const rawPath = keys.map(key => {
    const [x, y] = key.split(',').map(Number);
    return toPoint({ x, y });
  });
  rawPath[0] = { ...start };
  rawPath[rawPath.length - 1] = { ...goal };

  const smoothed = [];
  let anchor = 0;
  while (anchor < rawPath.length - 1) {
    let next = rawPath.length - 1;
    while (next > anchor + 1 && !lineVisible(round, rawPath[anchor], rawPath[next])) next--;
    smoothed.push(rawPath[next]);
    anchor = next;
  }
  return smoothed.length ? smoothed : [goal];
}

function remainingCells(round, predicate) {
  return E.snowCells.filter((cell, index) => predicate(cell) && !round.snow[index]);
}

export function driveFull(vehicleId = 'u535', attachmentId = 'tarron', roundId = '12345670', verbose = false) {
  const round = E.createRound(vehicleId, attachmentId, roundId, E.VERSION);
  const vehicle = E.vehicles[vehicleId];
  const attachment = E.equipment[attachmentId];
  const stats = E.drivingStats(vehicle, attachment);
  let mainWaypoint = 0;
  let mainRouteDone = false;
  let phase = 'main';
  let contractIndex = 0;
  let contractPoint = 0;
  let parcelExit = 0;
  let departStart = 0;
  let travelPath = [];
  let travelTarget = null;
  let stuckTicks = 0;
  let reverseTicks = 0;
  let cleanupTarget = null;
  let cleanupQueue = [];
  const cleanupIgnored = new Set();
  let cleanupStuckKey = null;
  let cleanupStuckPos = null;
  let cleanupStuckTicks = 0;
  const trace = [];
  const controls = [];

  const cleanupCells = () => {
    const cells = [];
    for (let index = 0; index < E.snowCells.length; index++) {
      if (round.snow[index] || cleanupIgnored.has(`cell-${index}`)) continue;
      const cell = E.snowCells[index];
      if (blocked(round, cell.x, cell.y)) continue;
      cells.push({ x: cell.x, y: cell.y, index });
    }
    return cells;
  };

  const bandOrder = (cells) => {
    const bandHeight = round.tick < round.spreadUntil ? 44 : 28;
    const cellsByBand = new Map();
    for (const cell of cells) {
      const bandKey = Math.floor(cell.y / bandHeight);
      if (!cellsByBand.has(bandKey)) cellsByBand.set(bandKey, []);
      cellsByBand.get(bandKey).push(cell);
    }
    const bandKeys = [...cellsByBand.keys()].sort((a, b) =>
      Math.abs(a * bandHeight + bandHeight / 2 - round.truck.y) - Math.abs(b * bandHeight + bandHeight / 2 - round.truck.y));
    const firstBand = cellsByBand.get(bandKeys[0]).sort((a, b) => a.x - b.x);
    const firstAscending = round.truck.x <= (firstBand[0].x + firstBand[firstBand.length - 1].x) / 2;
    const ordered = [];
    bandKeys.forEach((bandKey, bandIndex) => {
      const band = cellsByBand.get(bandKey).sort((a, b) => a.x - b.x);
      const ascending = bandIndex === 0 ? firstAscending : (bandIndex % 2 === 1) !== firstAscending;
      if (!ascending) band.reverse();
      ordered.push(...band.map(cell => cell.index));
    });
    return ordered;
  };

  const refillCleanupQueue = () => {
    const cellsByRegion = new Map();
    for (const cell of cleanupCells()) {
      const regionKey = `${Math.floor(cell.x / 240)},${Math.floor(cell.y / 192)}`;
      if (!cellsByRegion.has(regionKey)) cellsByRegion.set(regionKey, []);
      cellsByRegion.get(regionKey).push(cell);
    }
    cleanupQueue = [];
    let regionCells = null;
    let regionDistance = Infinity;
    for (const cells of cellsByRegion.values()) {
      const currentDistance = Math.min(...cells.map(cell => distance(cell, round.truck)));
      if (currentDistance < regionDistance) {
        regionDistance = currentDistance;
        regionCells = cells;
      }
    }
    if (regionCells) cleanupQueue = bandOrder(regionCells);
  };

  const setTravelTarget = (target) => {
    if (!travelTarget || distance(travelTarget, target) > 1) {
      travelTarget = { ...target };
      travelPath = findPath(round, round.truck, target);
    }
  };

  while (round.tick < round.endTick) {
    const truck = round.truck;
    let target = null;
    let desiredSpeed = 100;
    let idle = false;

    if (phase === 'main') {
      if (round.clearedRoute >= E.routeGoal && round.busDeparture !== null) {
        phase = 'badge';
      } else if (!mainRouteDone) {
        target = mainWaypoints[mainWaypoint];
        let targetDistance = distance(truck, target);
        while (targetDistance < (target.radius ?? 18) && mainWaypoint < mainWaypoints.length - 1) {
          mainWaypoint++;
          target = mainWaypoints[mainWaypoint];
          targetDistance = distance(truck, target);
        }
        if (mainWaypoint === mainWaypoints.length - 1 && targetDistance < target.radius) mainRouteDone = true;
        desiredSpeed = target.speed ?? 100;
      } else {
        const remaining = remainingCells(round, cell => cell.route);
        if (remaining.length) {
          remaining.sort((a, b) => distance(a, truck) - distance(b, truck));
          target = { ...remaining[0], speed: 55 };
          desiredSpeed = 55;
        }
      }
    }

    if (phase === 'badge') {
      if (round.collected.has('henne-badge')) phase = round.rescue.state === 'done' ? 'contracts' : 'parts';
      else { target = E.henneBadge; desiredSpeed = 120; }
    }
    if (phase === 'parts') {
      if (round.spare) phase = 'rescue';
      else { target = E.stops.find(stop => stop.id === 'parts'); desiredSpeed = 90; }
    }
    if (phase === 'rescue') {
      if (round.rescue.state === 'done') {
        phase = round.parcel.state === 'delivered' ? 'contracts' : 'parcel';
        if (phase === 'parcel') parcelExit = 1;
      } else if (round.spare && distance(truck, E.rescue) < E.rescue.radius) idle = true;
      else { target = { x: E.rescue.x + 26, y: E.rescue.y }; desiredSpeed = 70; }
    }
    if (phase === 'parcel') {
      if (round.parcel.state === 'delivered') { phase = 'depart'; parcelExit = 0; departStart = round.tick; }
      else if (round.parcel.state === 'dropped') {
        if (distance(truck, round.parcel) > 18) { target = round.parcel; desiredSpeed = 30; }
        else idle = true;
      } else if (parcelExit === 1) {
        target = { x: 620, y: 285 };
        desiredSpeed = 60;
        if (distance(truck, target) < 24) parcelExit = 2;
      } else if (parcelExit === 2) {
        target = { x: 360, y: 285 };
        desiredSpeed = 90;
        if (distance(truck, target) < 24) parcelExit = 0;
      } else { target = E.stops.find(stop => stop.id === 'bauhof'); desiredSpeed = 120; }
    }
    if (phase === 'depart') {
      target = { x: 170, y: 283 };
      desiredSpeed = 45;
      if (Math.abs(normalizeAngle(truck.heading)) < 0.6 || round.tick - departStart > 240) phase = 'contracts';
    }
    if (phase === 'contracts') {
      while (contractIndex < E.contracts.length && round.completedContracts.has(contractIndex)) contractIndex++;
      if (contractIndex >= E.contracts.length) phase = 'stars';
      else {
        const route = contractRoutes[contractIndex];
        target = route[contractPoint];
        desiredSpeed = 90;
        if (distance(truck, target) < 18) {
          contractPoint = (contractPoint + 1) % route.length;
          target = route[contractPoint];
        }
      }
    }
    if (phase === 'stars') {
      const remainingStars = round.festival.stars.filter(star => !round.festival.found.has(star));
      if (remainingStars.length === 0) phase = 'tree';
      else {
        remainingStars.sort((a, b) => distance(a, truck) - distance(b, truck));
        target = remainingStars[0];
        desiredSpeed = 110;
      }
    }
    if (phase === 'tree') {
      if (round.festival.showAt !== null) phase = 'done';
      else { target = { x: 897, y: 321 }; desiredSpeed = 100; }
    }
    if (phase === 'done') {
      const schmidt = E.spreaders.schmidt;
      if (!round.collected.has('schmidt') && round.endTick - round.tick > 600) {
        cleanupTarget = null;
        target = { x: schmidt.x, y: schmidt.y };
        desiredSpeed = 90;
      } else {
        if (cleanupTarget) {
          const cleared = cleanupTarget.drift !== null
            ? round.clearedDrifts.has(cleanupTarget.drift)
            : round.snow[cleanupTarget.index] === 1;
          if (cleared) {
            if (cleanupTarget.drift === null && cleanupQueue[0] === cleanupTarget.index) cleanupQueue.shift();
            cleanupTarget = null;
          }
        }
        if (!cleanupTarget) {
          const activeDrifts = E.drifts
            .map((drift, index) => ({ ...drift, index }))
            .filter(drift => round.tick >= drift.appearsAt && !round.clearedDrifts.has(drift.index) && !cleanupIgnored.has(`drift-${drift.index}`));
          if (activeDrifts.length) {
            activeDrifts.sort((a, b) => distance(a, truck) - distance(b, truck));
            cleanupTarget = { x: activeDrifts[0].x, y: activeDrifts[0].y, index: null, drift: activeDrifts[0].index };
          } else {
            while (cleanupQueue.length && (round.snow[cleanupQueue[0]] || cleanupIgnored.has(`cell-${cleanupQueue[0]}`))) cleanupQueue.shift();
            if (!cleanupQueue.length) refillCleanupQueue();
            if (cleanupQueue.length) {
              const cell = E.snowCells[cleanupQueue[0]];
              cleanupTarget = { x: cell.x, y: cell.y, index: cleanupQueue[0], drift: null };
            }
          }
        }
        if (cleanupTarget) {
          target = { x: cleanupTarget.x, y: cleanupTarget.y };
          desiredSpeed = 60;
          const key = cleanupTarget.drift !== null ? `drift-${cleanupTarget.drift}` : `cell-${cleanupTarget.index}`;
          if (key === cleanupStuckKey) {
            if (cleanupStuckPos && distance(truck, cleanupStuckPos) < 12) cleanupStuckTicks++;
            else { cleanupStuckTicks = 0; cleanupStuckPos = { ...truck }; }
            if (cleanupStuckTicks > 90) {
              cleanupIgnored.add(key);
              if (cleanupTarget.drift === null && cleanupQueue[0] === cleanupTarget.index) cleanupQueue.shift();
              cleanupTarget = null;
              cleanupStuckKey = null;
              cleanupStuckTicks = 0;
            }
          } else {
            cleanupStuckKey = key;
            cleanupStuckPos = { ...truck };
            cleanupStuckTicks = 0;
          }
        } else idle = true;
      }
    }

    let throttle = 0;
    let steering = 0;
    if (!idle && target) {
      if (!['main', 'badge', 'parts', 'rescue', 'parcel', 'depart', 'contracts', 'stars', 'tree', 'done'].includes(phase)) target = null;
      if (target && phase !== 'main' && phase !== 'depart') {
        setTravelTarget(target);
        if (travelPath.length && !lineVisible(round, truck, travelPath[0])) travelPath = findPath(round, truck, travelTarget);
        while (travelPath.length > 1 && distance(truck, travelPath[0]) < 14) travelPath.shift();
        target = travelPath[0];
      }
      const desiredHeading = Math.atan2(target.y - truck.y, target.x - truck.x);
      const headingError = normalizeAngle(desiredHeading - truck.heading);
      const maxSpeed = E.onRoad(truck.x, truck.y) ? stats.speed : vehicle.offRoad;
      desiredSpeed = Math.min(desiredSpeed, maxSpeed);
      if (Math.abs(headingError) > 0.65) desiredSpeed = Math.min(desiredSpeed, 36);
      else if (Math.abs(headingError) > 0.3) desiredSpeed = Math.min(desiredSpeed, 60);
      steering = clamp(headingError * 170, -100, 100);
      throttle = clamp((desiredSpeed / maxSpeed) * 100 + (desiredSpeed - Math.abs(truck.speed)) * 2.2, -100, 100);
    }

    if (reverseTicks > 0) {
      throttle = -60;
      steering = 0;
      reverseTicks--;
    } else if (Math.abs(truck.speed) < 8 && Math.abs(throttle) > 40) {
      stuckTicks++;
      if (stuckTicks > 30) { reverseTicks = 120; stuckTicks = 0; }
    } else stuckTicks = 0;

    const roundedThrottle = Math.round(throttle);
    const roundedSteering = Math.round(steering);
    controls.push([roundedThrottle, roundedSteering]);
    if (verbose && round.tick % 60 === 0) {
      trace.push({ tick: round.tick, phase, x: Math.round(truck.x), y: Math.round(truck.y), speed: Math.round(truck.speed), cleared: round.clearedRoute, score: round.score, target: target ? { x: Math.round(target.x), y: Math.round(target.y) } : null });
    }
    E.tickRound(round, roundedThrottle, roundedSteering);
    if (round.mealPending) E.chooseMeal(round, 'leberkas');
  }

  return {
    score: round.score,
    tick: round.tick,
    phase,
    points: round.points,
    clearedRoute: round.clearedRoute,
    routeGoal: E.routeGoal,
    contracts: [...round.completedContracts],
    stars: round.festival.found.size,
    rescue: round.rescue.state,
    parcel: round.parcel.state,
    wear: round.wear,
    truck: { x: Math.round(round.truck.x), y: Math.round(round.truck.y) },
    remainingRoute: remainingCells(round, cell => cell.route).length,
    clearedSnow: round.snow.reduce((sum, value) => sum + value, 0),
    remainingSnow: E.snowCells.length - round.snow.reduce((sum, value) => sum + value, 0),
    clearedDrifts: round.clearedDrifts.size,
    trace,
    controls,
  };
}
