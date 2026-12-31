import type { CSSProperties } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react";
import { useTheme } from "@/lib/theme";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme();
  const sonnerTheme: ToasterProps["theme"] = theme === "dark" ? "dark" : "dark";

  return (
    <Sonner
      theme={sonnerTheme}
      position="bottom-right"
      closeButton
      visibleToasts={4}
      gap={10}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-emerald-400" />,
        info: <InfoIcon className="size-4 text-neutral-300" />,
        warning: <TriangleAlertIcon className="size-4 text-orange-400" />,
        error: <OctagonXIcon className="size-4 text-red-400" />,
        loading: <Loader2Icon className="size-4 animate-spin text-orange-400" />,
      }}
      style={
        {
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
        } as CSSProperties
      }
      toastOptions={{
        duration: 4000,
        classNames: {
          toast:
            "cn-toast font-sans shadow-2xl shadow-black/80 backdrop-blur-md",
          title: "text-[13px] font-medium leading-snug",
          description: "text-[12px] text-neutral-400 leading-relaxed",
          closeButton:
            "!border-white/12 !bg-[#111111] !text-neutral-400 hover:!bg-[#1a1a1a] hover:!text-white",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
