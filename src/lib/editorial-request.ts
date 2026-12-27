export async function loadEditorialContent<T>(request: Promise<T>, timeoutMs = 4000): Promise<T> {
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        deadline = setTimeout(() => reject(new Error("Editorial content request timed out")), timeoutMs);
      }),
    ]);
  } finally {
    if (deadline) clearTimeout(deadline);
  }
}

// All languages read the same public record. Only share overlapping reads,
// so the next visit after a CMS update or unpublish always checks the database.
export function createEditorialDetailLoader<T>(read: (slug: string) => Promise<T>, timeoutMs = 8000) {
  const pending = new Map<string, Promise<T>>();
  return (slug: string) => {
    const existing = pending.get(slug);
    if (existing) return existing;
    const request = loadEditorialContent(read(slug), timeoutMs).finally(() => pending.delete(slug));
    pending.set(slug, request);
    return request;
  };
}
