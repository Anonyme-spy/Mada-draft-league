export function shouldRegisterServiceWorker(
  nodeEnv: string | undefined,
  serviceWorkerSupported: boolean
): boolean {
  return nodeEnv === "production" && serviceWorkerSupported;
}
