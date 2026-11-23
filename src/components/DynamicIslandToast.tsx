import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  ToastContext,
  type ToastController,
  type ToastInput,
  type ToastKind,
} from "./toastContext";

interface ToastState {
  id: number;
  kind: ToastKind;
  message: string;
  duration: number;
}

const DEFAULT_DISMISS_MS = 2800;
const EXIT_ANIMATION_MS = 260;

const DynamicIslandToast = ({
  toast,
  isLeaving,
  onDismiss,
}: {
  toast: ToastState;
  isLeaving: boolean;
  onDismiss: () => void;
}) => {
  const pointerStartY = useRef<number | null>(null);

  const Icon =
    toast.kind === "success"
      ? CheckCircle2
      : toast.kind === "error"
        ? AlertCircle
        : LoaderCircle;

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    pointerStartY.current = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (
      pointerStartY.current !== null &&
      event.clientY - pointerStartY.current < -24
    ) {
      onDismiss();
    }
    pointerStartY.current = null;
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="dynamic-island-layer"
      aria-live={toast.kind === "error" ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <button
        type="button"
        className={`dynamic-island dynamic-island--${toast.kind}${
          isLeaving ? " is-leaving" : ""
        }`}
        onClick={onDismiss}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerEnd}
        onPointerCancel={() => {
          pointerStartY.current = null;
        }}
        aria-label={`Dismiss notification: ${toast.message}`}
      >
        <span className="dynamic-island-icon" aria-hidden="true">
          <Icon
            size={18}
            className={toast.kind === "loading" ? "dynamic-island-spinner" : ""}
          />
        </span>
        <span className="dynamic-island-message">{toast.message}</span>
      </button>
    </div>,
    document.body,
  );
};

export const DynamicIslandToastProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const toastId = useRef(0);
  const toastRef = useRef<ToastState | null>(null);
  const isLeavingRef = useRef(false);
  const dismissTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (dismissTimer.current !== null) {
      window.clearTimeout(dismissTimer.current);
      dismissTimer.current = null;
    }
    if (exitTimer.current !== null) {
      window.clearTimeout(exitTimer.current);
      exitTimer.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    const currentToast = toastRef.current;
    if (!currentToast || isLeavingRef.current) return;

    if (dismissTimer.current !== null) {
      window.clearTimeout(dismissTimer.current);
      dismissTimer.current = null;
    }
    isLeavingRef.current = true;
    setIsLeaving(true);
    const dismissedId = currentToast.id;
    exitTimer.current = window.setTimeout(() => {
      setToast((renderedToast) => {
        if (renderedToast?.id !== dismissedId) return renderedToast;
        toastRef.current = null;
        return null;
      });
      isLeavingRef.current = false;
      setIsLeaving(false);
      exitTimer.current = null;
    }, EXIT_ANIMATION_MS);
  }, []);

  const showToast = useCallback(
    ({ type, message, duration }: ToastInput) => {
      clearTimers();
      isLeavingRef.current = false;
      setIsLeaving(false);
      const nextToast = {
        id: ++toastId.current,
        kind: type,
        message,
        duration: duration ?? (type === "loading" ? 0 : DEFAULT_DISMISS_MS),
      };
      toastRef.current = nextToast;
      setToast(nextToast);
    },
    [clearTimers],
  );

  useEffect(() => {
    if (!toast || toast.duration <= 0 || isLeaving) return;

    dismissTimer.current = window.setTimeout(dismissToast, toast.duration);
    return () => {
      if (dismissTimer.current !== null) {
        window.clearTimeout(dismissTimer.current);
        dismissTimer.current = null;
      }
    };
  }, [dismissToast, isLeaving, toast]);

  useEffect(() => clearTimers, [clearTimers]);

  const controller = useMemo<ToastController>(
    () => ({
      showToast,
      dismissToast,
    }),
    [dismissToast, showToast],
  );

  return (
    <ToastContext.Provider value={controller}>
      {children}
      {toast && (
        <DynamicIslandToast
          toast={toast}
          isLeaving={isLeaving}
          onDismiss={dismissToast}
        />
      )}
    </ToastContext.Provider>
  );
};
