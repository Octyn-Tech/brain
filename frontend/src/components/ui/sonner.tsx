import type { CSSProperties } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  Loader2Icon,
  XIcon,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import { useSystemTheme, useTheme } from "@/lib/theme";

const DARK_VARS = {
  "--normal-bg": "#0a0a0a",
  "--normal-text": "#f5f5f5",
  "--normal-border": "rgba(255, 255, 255, 0.12)",
  "--error-bg": "#120707",
  "--error-text": "#fecaca",
  "--error-border": "rgba(239, 68, 68, 0.32)",
  "--success-bg": "#06110c",
  "--success-text": "#d1fae5",
  "--success-border": "rgba(16, 185, 129, 0.28)",
  "--warning-bg": "#130b05",
  "--warning-text": "#fed7aa",
  "--warning-border": "rgba(249, 115, 22, 0.32)",
  "--info-bg": "#0a0a0a",
  "--info-text": "#e5e5e5",
  "--info-border": "rgba(255, 255, 255, 0.12)",
  "--border-radius": "0.625rem",
} as CSSProperties;

const LIGHT_VARS = {
  "--normal-bg": "#ffffff",
  "--normal-text": "#09090b",
  "--normal-border": "rgba(0, 0, 0, 0.1)",
  "--error-bg": "#fef2f2",
  "--error-text": "#991b1b",
  "--error-border": "rgba(239, 68, 68, 0.28)",
  "--success-bg": "#ecfdf5",
  "--success-text": "#065f46",
  "--success-border": "rgba(16, 185, 129, 0.28)",
  "--warning-bg": "#fff7ed",
  "--warning-text": "#9a3412",
  "--warning-border": "rgba(249, 115, 22, 0.28)",
  "--info-bg": "#ffffff",
  "--info-text": "#18181b",
  "--info-border": "rgba(0, 0, 0, 0.1)",
  "--border-radius": "0.625rem",
} as CSSProperties;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme();
  const systemTheme = useSystemTheme();
  const { pathname } = useLocation();
  const activeTheme = pathname === "/login" ? systemTheme : theme;
  const isDark = activeTheme === "dark";

  return (
    <Sonner
      theme={activeTheme}
      position="bottom-right"
      closeButton
      visibleToasts={4}
      gap={10}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon
            className={isDark ? "size-4 text-emerald-400" : "size-4 text-emerald-600"}
          />
        ),
        info: (
          <InfoIcon
            className={isDark ? "size-4 text-neutral-300" : "size-4 text-neutral-600"}
          />
        ),
        warning: (
          <TriangleAlertIcon
            className={isDark ? "size-4 text-orange-400" : "size-4 text-orange-600"}
          />
        ),
        error: (
          <CircleAlertIcon
            className={isDark ? "size-4 text-red-400" : "size-4 text-red-600"}
          />
        ),
        loading: (
          <Loader2Icon
            className={
              isDark
                ? "size-4 animate-spin text-orange-400"
                : "size-4 animate-spin text-orange-600"
            }
          />
        ),
        close: <XIcon className="size-3.5" />,
      }}
      style={isDark ? DARK_VARS : LIGHT_VARS}
      toastOptions={{
        duration: 4000,
        classNames: {
          toast:
            "cn-toast font-sans shadow-xl shadow-black/10 dark:shadow-2xl dark:shadow-black/80 backdrop-blur-md",
          title: "text-[13px] font-medium leading-snug",
          description:
            "text-[12px] text-neutral-600 dark:text-neutral-400 leading-relaxed",
          closeButton: "cn-toast-close",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
