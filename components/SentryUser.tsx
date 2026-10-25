"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

/**
 * Tells error tracking which account an error happened to, by id only (never an email or a name), so one bug that hits ten
 * learners can be told apart from ten bugs. Renders nothing.
 */
export function SentryUser({ id }: { id: string }) {
  useEffect(() => {
    Sentry.setUser({ id });
    return () => Sentry.setUser(null);
  }, [id]);
  return null;
}
