import { createFetchWithTimeout } from '../../src/services/supabase/fetchWithTimeout';
import { isNetworkError } from '../../src/utils/errors';

const realFetch = global.fetch;
const fetchMock = jest.fn();

/** A fetch that never answers, and rejects like the real one when it is aborted. */
function hang(_url: unknown, init?: RequestInit) {
  return new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      const error = new Error('Aborted');
      error.name = 'AbortError';
      reject(error);
    });
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});
afterEach(() => {
  jest.useRealTimers();
  global.fetch = realFetch;
});

describe('createFetchWithTimeout', () => {
  it('returns the response of a request that answers in time', async () => {
    const response = { ok: true } as Response;
    fetchMock.mockResolvedValue(response);
    const result = await createFetchWithTimeout(1000)('https://x/y', { method: 'POST' });
    expect(result).toBe(response);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST' });
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it('fails a request that never answers, with an error the app treats as offline', async () => {
    fetchMock.mockImplementation(hang);
    const request = createFetchWithTimeout(1000)('https://x/y');
    const result = request.catch((error: unknown) => error);
    await jest.advanceTimersByTimeAsync(1000);
    const error = await result;
    expect((error as Error).message).toBe('Network request timed out');
    expect(isNetworkError(error)).toBe(true);
  });

  it('does not fail early', async () => {
    fetchMock.mockImplementation(hang);
    let settled = false;
    createFetchWithTimeout(1000)('https://x/y').catch(() => (settled = true));
    await jest.advanceTimersByTimeAsync(999);
    expect(settled).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect(settled).toBe(true);
  });

  it('passes other errors through unchanged', async () => {
    const failure = new TypeError('Network request failed');
    fetchMock.mockRejectedValue(failure);
    await expect(createFetchWithTimeout(1000)('https://x/y')).rejects.toBe(failure);
  });

  it('still stops when the caller cancels, and does not call that a timeout', async () => {
    fetchMock.mockImplementation(hang);
    const caller = new AbortController();
    const result = createFetchWithTimeout(1000)('https://x/y', { signal: caller.signal }).catch(
      (error: unknown) => error,
    );
    caller.abort();
    const error = await result;
    expect((error as Error).name).toBe('AbortError');
  });

  it('stops immediately for a signal that is already cancelled', async () => {
    fetchMock.mockImplementation((_url: unknown, init?: RequestInit) =>
      init?.signal?.aborted
        ? Promise.reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }))
        : hang(_url, init),
    );
    const caller = new AbortController();
    caller.abort();
    await expect(
      createFetchWithTimeout(1000)('https://x/y', { signal: caller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('clears its timer after a successful request', async () => {
    fetchMock.mockResolvedValue({ ok: true } as Response);
    await createFetchWithTimeout(1000)('https://x/y');
    expect(jest.getTimerCount()).toBe(0);
  });
});
