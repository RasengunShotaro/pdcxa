"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import type { ReverificationMethod } from "../components/reverification-dialog";
import {
  type 中断した再確認,
  type 再確認した人,
  再確認した人を見分ける,
  再確認してから実行する,
  type 再確認つきの操作,
  type 再確認の結果,
} from "../reverification";
import type { FetchSignedInUserId } from "./use-signed-in-user-id";

interface UseReverificationInput {
  readonly currentUserId: string;
  readonly fetchSignedInUserId: FetchSignedInUserId;
  readonly signOutUnverifiedUser: (userId: string | null) => void;
}

interface PendingReverification {
  readonly requestedBy: string;
  readonly outcome: Promise<再確認の結果>;
  readonly settle: (outcome: 再確認の結果) => void;
}

export type RunWithReverification = <T>(
  input: 再確認つきの操作<T>,
) => Promise<T | 中断した再確認>;

export interface Reverification {
  readonly run: RunWithReverification;
  readonly dialog: {
    readonly isOpen: boolean;
    readonly onSignedIn: (
      method: ReverificationMethod,
    ) => Promise<再確認した人>;
    readonly onCancel: () => void;
  };
}

const startPending = (requestedBy: string): PendingReverification => {
  const { promise, resolve } = Promise.withResolvers<再確認の結果>();
  return { requestedBy, outcome: promise, settle: resolve };
};

export const useReverification = ({
  currentUserId,
  fetchSignedInUserId,
  signOutUnverifiedUser,
}: UseReverificationInput): Reverification => {
  const pendingRef = useRef<PendingReverification | null>(null);
  const isSessionUnidentifiedRef = useRef(false);
  const hasLeftRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);

  const finish = (outcome: 再確認の結果) => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    isSessionUnidentifiedRef.current = false;
    setIsOpen(false);
    pending?.settle(outcome);
  };

  const rejectSession = (userId: string | null) => {
    signOutUnverifiedUser(userId);
    finish("different-user");
  };

  const rejectWhenLeaving = useEffectEvent(() => {
    if (isSessionUnidentifiedRef.current) {
      rejectSession(null);
    }
  });

  useEffect(() => {
    hasLeftRef.current = false;
    return () => {
      hasLeftRef.current = true;
      rejectWhenLeaving();
    };
  }, []);

  const requestReverification = () => {
    const pending = pendingRef.current ?? startPending(currentUserId);
    pendingRef.current = pending;
    setIsOpen(true);
    return pending.outcome;
  };

  const identify = async (
    method: ReverificationMethod,
  ): Promise<再確認した人> => {
    const pending = pendingRef.current;
    if (!pending) {
      return "unknown";
    }
    const signedInUserId = await fetchSignedInUserId().catch(() => null);
    const person = 再確認した人を見分ける({
      操作を始めた人のID: pending.requestedBy,
      再確認した人のID: signedInUserId,
    });
    if (person === "unknown") {
      isSessionUnidentifiedRef.current = true;
      if (hasLeftRef.current) {
        rejectSession(null);
      }
      return person;
    }
    if (person === "different") {
      rejectSession(signedInUserId);
      return person;
    }
    if (method === "passkey") {
      パスキーの印.付ける();
    }
    finish("done");
    return person;
  };

  return {
    run: (input) =>
      再確認してから実行する({ ...input, 再確認する: requestReverification }),
    dialog: {
      isOpen,
      onSignedIn: identify,
      onCancel: () => {
        if (isSessionUnidentifiedRef.current) {
          rejectSession(null);
          return;
        }
        finish("cancelled");
      },
    },
  };
};
