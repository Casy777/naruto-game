import { driveFull } from './bot.mjs';

const [vehicle = 'u430', attachment = 'tarron', roundId = '12345670'] = process.argv.slice(2);
const showControls = process.argv.includes('--controls');
const result = driveFull(vehicle, attachment, roundId);

if (showControls) console.log(JSON.stringify(result, null, 2));
else {
  const { controls, trace, ...summary } = result;
  console.log(JSON.stringify(summary, null, 2));
}
