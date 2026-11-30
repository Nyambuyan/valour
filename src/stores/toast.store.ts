"use client";

import { create } from "zustand";
import type { ToastItem, ToastTone } from "@/types";

interface AddToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastState {
  toasts: ToastItem[];
  pushToast: (input: AddToastInput) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
}

const MAX_VISIBLE_TOASTS = 4;
const DEFAULT_TOAST_DURATION_MS = 4000;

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
  }) => {
    const id = generateToastId();
    const item: ToastItem = {
      id,
      title,
      description,
      tone,
      durationMs,
    };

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

export const toast = {
  success: (title: string, description?: string) =>
    useToastStore.getState().pushToast({ title, description, tone: "success" }),
  error: (title: string, description?: string) =>
    useToastStore.getState().pushToast({ title, description, tone: "error" }),
  info: (title: string, description?: string) =>
    useToastStore.getState().pushToast({ title, description, tone: "info" }),
  warning: (title: string, description?: string) =>
    useToastStore.getState().pushToast({ title, description, tone: "warning" }),
};
