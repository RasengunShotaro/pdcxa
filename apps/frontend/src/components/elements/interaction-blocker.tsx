"use client";

import { Content, Overlay, Portal, Root, Title } from "@radix-ui/react-dialog";
import { useRef } from "react";

interface InteractionBlockerProps {
  open: boolean;
  label: string;
}

export function InteractionBlocker({ open, label }: InteractionBlockerProps) {
  const lastFocusedRef = useRef<Element | null>(null);

  const rememberFocus = () => {
    lastFocusedRef.current = document.activeElement;
  };

  const restoreFocus = (event: Event) => {
    event.preventDefault();
    if (lastFocusedRef.current instanceof HTMLElement) {
      lastFocusedRef.current.focus({ preventScroll: true });
    }
  };

  return (
    <Root open={open}>
      <Portal>
        <Overlay className="fixed inset-0 z-50" />
        <Content
          aria-describedby={undefined}
          className="sr-only"
          onCloseAutoFocus={restoreFocus}
          onOpenAutoFocus={rememberFocus}
        >
          <Title>{label}</Title>
        </Content>
      </Portal>
    </Root>
  );
}
