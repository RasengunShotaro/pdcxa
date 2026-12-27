"use client";

import { useSyncExternalStore } from "react";
import { ログイン方法の変更を知らせる期間か } from "../method-change-period";

const 変化を購読しない = () => () => {};

const 判定できるまでの見立て = (): boolean => false;

export const useMethodChangePeriod = (now: () => Date): boolean =>
  useSyncExternalStore(
    変化を購読しない,
    () => ログイン方法の変更を知らせる期間か(now()),
    判定できるまでの見立て,
  );
