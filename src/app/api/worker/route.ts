import { runWorkers } from '@/lib/workers/workerManager';

let worker: null | 'running' = null;

export async function GET(): Promise<Response> {
  if (!worker) {
    try {
      await runWorkers();
      worker = 'running';
      return new Response('Workers Started', { status: 200 });
    } catch {
      worker = null;
      return new Response('Unexpected Issue when starting workers', {
        status: 500,
      });
    }
  } else {
    return new Response('Worker is already running!', { status: 409 });
  }
}
