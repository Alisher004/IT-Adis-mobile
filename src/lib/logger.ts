type SafeErrorMetadata = {
  name?: string;
  code?: string;
};

type ErrorReporter = (message: string, metadata?: SafeErrorMetadata) => void;

let errorReporter: ErrorReporter | undefined;

function getSafeErrorMetadata(error: unknown): SafeErrorMetadata | undefined {
  if (typeof error !== "object" || error === null) return undefined;

  const candidate = error as { name?: unknown; code?: unknown };
  return {
    ...(typeof candidate.name === "string" && { name: candidate.name }),
    ...(typeof candidate.code === "string" && { code: candidate.code }),
  };
}

export const logger = {
  info(message: string) {
    if (__DEV__) console.info(`[IT-Adis] ${message}`);
  },
  warn(message: string) {
    if (__DEV__) console.warn(`[IT-Adis] ${message}`);
  },
  error(message: string, error?: unknown) {
    const metadata = getSafeErrorMetadata(error);
    if (__DEV__) console.error(`[IT-Adis] ${message}`, metadata ?? "");
    errorReporter?.(message, metadata);
  },
};

export function setErrorReporter(reporter: ErrorReporter | undefined) {
  errorReporter = reporter;
}

export function logNetworkError(operation: string, error: unknown) {
  logger.error(`Network operation failed: ${operation}`, error);
}

export function logSupabaseError(operation: string, error: unknown) {
  logger.error(`Supabase operation failed: ${operation}`, error);
}

export function installGlobalErrorHandlers() {
  const runtime = globalThis as typeof globalThis & {
    ErrorUtils?: {
      getGlobalHandler: () => (error: Error, isFatal?: boolean) => void;
      setGlobalHandler: (
        handler: (error: Error, isFatal?: boolean) => void,
      ) => void;
    };
    addEventListener?: (
      type: string,
      listener: (event: { reason?: unknown }) => void,
    ) => void;
  };

  const errorUtils = runtime.ErrorUtils;
  if (errorUtils) {
    const previousHandler = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error, isFatal) => {
      logger.error(
        isFatal ? "Fatal JavaScript error" : "JavaScript error",
        error,
      );
      previousHandler(error, isFatal);
    });
  }

  runtime.addEventListener?.("unhandledrejection", (event) => {
    logger.error("Unhandled promise rejection", event.reason);
  });
}
