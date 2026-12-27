import { cn } from "@/lib/utils";
import styles from "./login-scene.module.css";

export const LOGIN_FIELD_CLASS = cn(
  styles.inner,
  styles.field,
  "h-10 border-foreground/60 placeholder:text-foreground/70",
);

export const LOGIN_TEXTAREA_CLASS = cn(
  styles.inner,
  styles.field,
  "max-h-40 min-h-24 border-foreground/60 placeholder:text-foreground/70",
);

export const LOGIN_OTP_SLOT_CLASS = cn(
  styles.otpSlot,
  "h-12 w-auto flex-1 border-foreground/60 text-base",
);

export const LOGIN_SUBMIT_CLASS = cn(
  styles.inner,
  "h-10 w-full border border-white/70 bg-primary-700 hover:bg-primary-800",
);

export const LOGIN_SECONDARY_CLASS = cn(
  styles.inner,
  "h-10 w-full border-foreground/60 bg-(--field-fill) hover:bg-accent dark:border-foreground/60 dark:bg-(--field-fill) dark:hover:bg-accent",
);

export const LOGIN_ALERT_CLASS = cn(styles.inner, styles.field);

export const LOGIN_LABEL_CLASS = "px-1";
