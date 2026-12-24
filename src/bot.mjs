const engine = await import(new URL('../.cache/first-snow/challenge.js', import.meta.url).href);
const E = engine;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const normalizeAngle = (angle) => {
  let result = angle;
  while (result > Math.PI) result -= Math.PI * 2;
  while (result < -Math.PI) result += Math.PI * 2;
  return result;
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const waypoints = [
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

const remainingRouteCells = (round) => E.snowCells.filter((cell, index) => cell.route && !round.snow[index]);

export function driveFull(vehicleId = 'u430', attachmentId = 'tarron', roundId = '12345670') {
  const round = E.createRound(vehicleId, attachmentId, roundId, E.VERSION);
  const vehicle = E.vehicles[vehicleId];
  const attachment = E.equipment[attachmentId];
  const stats = E.drivingStats(vehicle, attachment);
  let waypointIndex = 0;
  let routeDone = false;
  const controls = [];

  while (round.tick < round.endTick && round.points.busArrival === 0) {
    const truck = round.truck;
    let target = null;
    let throttle = 0;
    let steering = 0;

    if (routeDone) {
      const remaining = remainingRouteCells(round);
      if (remaining.length) {
        remaining.sort((a, b) => distance(a, truck) - distance(b, truck));
        target = { ...remaining[0], speed: 55 };
      }
    } else {
      target = waypoints[waypointIndex];
      let targetDistance = distance(truck, target);
      while (targetDistance < (target.radius ?? 18) && waypointIndex < waypoints.length - 1) {
        waypointIndex++;
        target = waypoints[waypointIndex];
        targetDistance = distance(truck, target);
      }
      if (waypointIndex === waypoints.length - 1 && targetDistance < target.radius) routeDone = true;
    }

    if (target) {
      const desiredHeading = Math.atan2(target.y - truck.y, target.x - truck.x);
      const headingError = normalizeAngle(desiredHeading - truck.heading);
      const maxSpeed = E.onRoad(truck.x, truck.y) ? stats.speed : vehicle.offRoad;
      let desiredSpeed = Math.min(target.speed ?? 100, maxSpeed);
      if (Math.abs(headingError) > 0.65) desiredSpeed = Math.min(desiredSpeed, 38);
      else if (Math.abs(headingError) > 0.3) desiredSpeed = Math.min(desiredSpeed, 70);
      steering = clamp(headingError * 170, -100, 100);
      throttle = clamp((desiredSpeed / maxSpeed) * 100 + (desiredSpeed - Math.abs(truck.speed)) * 2.2, -100, 100);
    }

    const roundedThrottle = Math.round(throttle);
    const roundedSteering = Math.round(steering);
    controls.push([roundedThrottle, roundedSteering]);
    E.tickRound(round, roundedThrottle, roundedSteering);
    if (round.mealPending) E.chooseMeal(round, 'leberkas');
  }

  return {
    score: round.score,
    tick: round.tick,
    clearedRoute: round.clearedRoute,
    routeGoal: E.routeGoal,
    points: round.points,
    remainingRoute: remainingRouteCells(round).length,
    controls,
  };
}
