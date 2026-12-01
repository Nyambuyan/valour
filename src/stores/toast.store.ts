"use client";

import { create } from "zustand";
import type { ToastAction, ToastItem, ToastTone } from "@/types";

interface AddToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
  action?: ToastAction;
}

interface ToastState {
  toasts: ToastItem[];
  pushToast: (input: AddToastInput) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
}

const MAX_VISIBLE_TOASTS = 4;
/** Matches the design's 2.8s pill toast. */
const DEFAULT_TOAST_DURATION_MS = 2800;

function generateToastId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  pushToast: ({
    title,
    description,
    tone = "info",
    durationMs = DEFAULT_TOAST_DURATION_MS,
    action,
  }) => {
    const id = generateToastId();
    const item: ToastItem = { id, title, description, tone, durationMs, action };

    set((state) => ({
      toasts: [...state.toasts.slice(-(MAX_VISIBLE_TOASTS - 1)), item],
    }));

    return id;
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
  clearToasts: () => set({ toasts: [] }),
}));

type ToastOptions = Pick<AddToastInput, "description" | "action" | "durationMs">;

export const toast = {
  success: (title: string, options?: ToastOptions) =>
    useToastStore.getState().pushToast({ title, tone: "success", ...options }),
  error: (title: string, options?: ToastOptions) =>
    useToastStore.getState().pushToast({ title, tone: "error", ...options }),
  info: (title: string, options?: ToastOptions) =>
    useToastStore.getState().pushToast({ title, tone: "info", ...options }),
  warning: (title: string, options?: ToastOptions) =>
    useToastStore.getState().pushToast({ title, tone: "warning", ...options }),
};
