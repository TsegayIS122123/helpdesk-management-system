function toSearchParams(current: URLSearchParams | string): URLSearchParams {
  return typeof current === 'string' ? new URLSearchParams(current) : new URLSearchParams(current);
}

export function buildQuery(
  current: URLSearchParams | string,
  updates: Record<string, string | null | undefined>,
  options: { resetPage?: boolean } = {},
): string {
  const params = toSearchParams(current);

  for (const [key, value] of Object.entries(updates)) {
    const trimmed = value?.trim() ?? '';
    if (trimmed) {
      params.set(key, trimmed);
    } else {
      params.delete(key);
    }
  }

  if (options.resetPage !== false) {
    params.delete('page');
  }

  return params.toString();
}

export function readValues(
  params: URLSearchParams | string,
  names: string[],
): Record<string, string> {
  const searchParams = toSearchParams(params);
  return Object.fromEntries(names.map((name) => [name, searchParams.get(name) ?? '']));
}
