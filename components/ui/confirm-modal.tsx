"use client";

import { AlertCircle, X, Loader2 } from "lucide-react";

type ConfirmModalVariant = "danger" | "warning" | "success";

type Props = {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmModalVariant;
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const VARIANT_STYLES: Record<
  ConfirmModalVariant,
  { iconBg: string; iconColor: string; button: string }
> = {
  danger: {
    iconBg: "bg-red-100",
    iconColor: "text-red-600",
    button: "bg-red-600 hover:bg-red-700",
  },
  warning: {
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
    button: "bg-amber-600 hover:bg-amber-700",
  },
  success: {
    iconBg: "bg-green-100",
    iconColor: "text-green-600",
    button: "bg-green-600 hover:bg-green-700",
  },
};

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  variant = "danger",
  isPending = false,
  onConfirm,
  onCancel,
}: Props) {
  if (!isOpen) return null;
  const styles = VARIANT_STYLES[variant];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black bg-opacity-50"
        onClick={onCancel}
      ></div>
      <div className="relative bg-white rounded-xl shadow-lg w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>
        <div className="text-center space-y-4">
          <div
            className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full ${styles.iconBg}`}
          >
            <AlertCircle className={`h-6 w-6 ${styles.iconColor}`} />
          </div>
          <div className="text-sm text-gray-500">{message}</div>
        </div>
        <div className="flex justify-end space-x-3 mt-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className={`inline-flex items-center px-4 py-2 text-white rounded-md text-sm font-medium disabled:opacity-50 ${styles.button}`}
          >
            {isPending && <Loader2 className="animate-spin mr-2 h-4 w-4" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
