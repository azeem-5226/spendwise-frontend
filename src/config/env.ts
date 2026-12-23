export const env = {
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000/api/v1',
  appName: (import.meta.env.VITE_APP_NAME as string | undefined) || 'SpendWise',
};
