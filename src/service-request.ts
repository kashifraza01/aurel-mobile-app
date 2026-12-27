// A sleeping CloudHike function can answer with a temporary 503 and Retry-After.
// Respect the caller's timeout and never automatically replay a write.
export async function serviceRequest(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  if (init.method !== "GET" || response.status !== 503) return response;
  const seconds = Number(response.headers.get("Retry-After"));
  if (!(seconds > 0 && seconds <= 15)) return response;
  const { signal } = init;
  if (signal?.aborted) return response;
  await new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, seconds * 1000);
    signal?.addEventListener("abort", finish, { once: true });
  });
  if (signal?.aborted) return response;
  return fetch(url, init);
}
