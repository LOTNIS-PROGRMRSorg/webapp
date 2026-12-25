export { PageHeader } from '@/components/ui';
export const errText = (e: unknown, fallback = 'Something went wrong') => (e instanceof Error ? e.message : fallback);
export const copy = (text: string) => navigator.clipboard?.writeText(text).catch(() => {});
