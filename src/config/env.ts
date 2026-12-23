function resolveApiUrl(): string {
  const raw = ((import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000/api/v1')
    .trim()
    .replace(/\/+$/, '');
  return raw.endsWith('/api/v1') ? raw : `${raw}/api/v1`;
}

export const env = {
  apiUrl: resolveApiUrl(),
  appName: (import.meta.env.VITE_APP_NAME as string | undefined) || 'SpendWise',
};
