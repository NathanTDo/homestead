/** How long a request may take before it is given up, in milliseconds. */
export const REQUEST_TIMEOUT_MS = 20000;

/**
 * Wraps `fetch` so a request that gets no answer (a server that is down, or an address that
 * no longer exists) fails after a while instead of hanging. The error message contains
 * "timed out", which the app treats as the device being unable to reach the server, so
 * screens show their offline message with a retry button.
 */
export function createFetchWithTimeout(timeoutMs = REQUEST_TIMEOUT_MS): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    // Still honor a signal the caller passed in, such as a cancelled request.
    const callerSignal = init?.signal;
    const forwardAbort = () => controller.abort();
    if (callerSignal?.aborted) controller.abort();
    else callerSignal?.addEventListener('abort', forwardAbort);

    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } catch (error) {
      if (timedOut) throw new Error('Network request timed out');
      throw error;
    } finally {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', forwardAbort);
    }
  };
}
