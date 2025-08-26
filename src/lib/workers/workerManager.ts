import { existsSync } from 'fs';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import { Worker } from 'worker_threads';
import constValues from '../constVals';

const setupWorkerListeners = (worker: Worker, name: string) => {
  worker.on('message', (msg) => {
    if (constValues.logWorkerMessages) console.log(`${name} message : ${msg}`);
  });

  worker.on('error', (err) => {
    console.error(`${name} Error: `, err);
  });

  worker.on('exit', (code) => {
    if (code !== 0) {
      console.log(`${name} stopped with exit code ${code}`);
    }
  });
};

export const runWorkers = async () => {
  console.log('Starting Workers');

  const currDir = dirname(fileURLToPath(import.meta.url));
  console.log(currDir);

  const rootDir = process.cwd();
  console.log('Project Root:', rootDir);

  const outputDir = path.join(rootDir, 'builtWorkers');

  const casualWorkerExists = existsSync(
    path.join(outputDir, 'casualWorker.js')
  );
  if (!casualWorkerExists) {
    throw Error(
      "Casual Worker doesn't exists! Try running node buildWorkers.js in /builtWorkers folder at the project root!"
    );
  }

  const rankedWorkerExists = existsSync(
    path.join(outputDir, 'casualWorker.js')
  );
  if (!rankedWorkerExists) {
    throw Error(
      "Ranked Worker doesn't exists! Try running node buildWorkers.js in /builtWorkers folder at the project root!"
    );
  }

  const casualWorker12p = new Worker(path.join(outputDir, 'casualWorker.js'));
  const casualWorker24p = new Worker(path.join(outputDir, 'casualWorker.js'));
  const rankedWorker12p = new Worker(path.join(outputDir, 'rankedWorker.js'));
  const rankedWorker24p = new Worker(path.join(outputDir, 'rankedWorker.js'));

  //const casual24pWorker = new Worker('./src/lib/workers/casual24p.js');

  setupWorkerListeners(casualWorker12p, 'Casual12p Worker');
  setupWorkerListeners(casualWorker24p, 'Casual24p Worker');
  setupWorkerListeners(rankedWorker12p, 'Ranked12p Worker');
  setupWorkerListeners(rankedWorker24p, 'Ranked24p Worker');

  setInterval(async () => {
    await sleep(1000);
    casualWorker12p.postMessage('start12');
    await sleep(1000);
    casualWorker24p.postMessage('start24');
    await sleep(1000);
    rankedWorker12p.postMessage('start12');
    await sleep(1000);
    rankedWorker24p.postMessage('start24');
    await sleep(1000);
  }, 5000);
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
