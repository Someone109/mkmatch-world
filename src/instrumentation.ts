//import { runWorkers } from './lib/workers/workerManager';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // await runWorkers();

    //TODO: Make this not just fetch a internal api route, which is scuffed as hell
    //Even though I specified the nodejs runtime, it still seems to not find the worker_thread stuff from node/bun during build...

    // await new Promise((r) => setTimeout(r, 2000));
    // fetch('http://localhost:3000/api/worker').then(() =>
    //   console.log('pinged worker')
    // );
    const { runWorkers } = await import('./lib/workers/workerManager');
    runWorkers();
  }
}
