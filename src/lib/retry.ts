export function retryDelaySeconds(attempt: number) { return Math.min(1800, 30 * 2 ** Math.max(0, attempt - 1)); }
export function isRetryableIngestionError(message: string) { return /rate limit|returned an error \(5\d\d\)|fetch failed|network|temporarily unavailable|timeout/i.test(message); }
