"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/28 data-[state=open]:animate-[fade-in_var(--dur-fast)_var(--ease-ios)]" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-[28px] bg-surface shadow-[var(--shadow-3)] outline-none sm:inset-0 sm:bottom-auto sm:top-[8vh] sm:rounded-[28px]">
          <div className="flex justify-center pt-3 sm:hidden" aria-hidden>
            <div className="h-1.5 w-10 rounded-full bg-[color-mix(in_srgb,var(--text)_18%,transparent)]" />
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-separator">
            <Dialog.Title className="type-title-3 text-text">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="inline-flex size-11 items-center justify-center rounded-full text-text-secondary hover:bg-bg-subtle">
              <X className="size-5" strokeWidth={1.5} />
            </Dialog.Close>
          </div>
          <div className="overflow-auto px-5 py-5">{children}</div>
          {footer ? <div className="border-t border-separator px-5 py-4">{footer}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
