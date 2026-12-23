// Long simulations hold the thread. A turn of the event loop after each test
// lets Vitest hear from its worker, which it otherwise gives up on after a
// minute ("Timeout calling onTaskUpdate") on a slow machine.
import { afterEach } from 'vitest';

afterEach(() => new Promise<void>((done) => setImmediate(done)));
