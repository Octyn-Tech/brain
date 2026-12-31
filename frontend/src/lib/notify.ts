import { toast, type ExternalToast } from "sonner";

function extractMessage(error: unknown, fallback: string): string {
  if (typeof error === "string" && error.trim()) return error;
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export const notify = {
  success(message: string, options?: ExternalToast) {
    return toast.success(message, options);
  },
  info(message: string, options?: ExternalToast) {
    return toast.info(message, options);
  },
  warning(message: string, options?: ExternalToast) {
    return toast.warning(message, options);
  },
  error(error: unknown, fallback = "Something went wrong.", options?: ExternalToast) {
    const message = extractMessage(error, fallback);
    return toast.error(message, { duration: 5000, ...options });
  },
  loading(message: string, options?: ExternalToast) {
    return toast.loading(message, options);
  },
  promise: toast.promise,
  dismiss: toast.dismiss,
};
