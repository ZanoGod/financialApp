import { createContext, useContext } from "react";

export type ToastKind = "success" | "error" | "loading";

export interface ToastOptions {
  duration?: number;
}

export interface ToastInput extends ToastOptions {
  type: ToastKind;
  message: string;
}

export interface ToastController {
  showToast: (toast: ToastInput) => void;
  dismissToast: () => void;
}

export const ToastContext = createContext<ToastController | null>(null);

export const useToast = () => {
  const toast = useContext(ToastContext);
  if (!toast) {
    throw new Error("useToast must be used within DynamicIslandToastProvider.");
  }
  return toast;
};
