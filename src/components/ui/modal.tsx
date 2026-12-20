"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Modal({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/28" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(100%-32px,640px)] -translate-x-1/2 -translate-y-1/2 rounded-[28px] bg-surface p-0 shadow-[var(--shadow-3)] outline-none">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-separator">
            <Dialog.Title className="type-title-3">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="inline-flex size-11 items-center justify-center rounded-full text-text-secondary hover:bg-bg-subtle">
              <X className="size-5" strokeWidth={1.5} />
            </Dialog.Close>
          </div>
          <div className="px-5 py-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
