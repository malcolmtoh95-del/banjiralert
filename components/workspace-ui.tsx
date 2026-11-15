"use client";
import type { ReactNode } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
export function ErrorNotice({ message }: { message: string }) {
  return message ? (
    <div role="alert" className="notice error">
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  ) : null;
}
export function Busy({ children }: { children: ReactNode }) {
  return (
    <span className="inline-status" role="status">
      <Loader2 size={16} className="animate-spin" />
      {children}
    </span>
  );
}
export function ScreenHeading({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="screen-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="subtext">{children}</p>
      </div>
      {action}
    </header>
  );
}
