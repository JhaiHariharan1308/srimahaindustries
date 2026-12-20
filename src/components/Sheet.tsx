"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function Sheet({
  open,
  onClose,
  side,
  label,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  side: "left" | "right" | "bottom" | "center" | "full";
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`sheet sheet-${side} ${className}`}
    >
      {open && children}
    </dialog>
  );
}

export function SheetHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line py-2 pl-5 pr-2">
      <h2 className="display text-lg">{title}</h2>
      <button type="button" onClick={onClose} className="icon-btn hover:bg-light-grey" aria-label="Close">
        <X className="size-5" />
      </button>
    </div>
  );
}
