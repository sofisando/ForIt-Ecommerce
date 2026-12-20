import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export function Table({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
      <table
        className={cn("w-full border-collapse text-left text-sm", className)}
      >
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-ink-50/70 text-xs uppercase tracking-wide text-ink-500">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function TableRow({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <tr className={cn("border-t border-line/80", className)}>{children}</tr>
  );
}

export function TableHeaderCell({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <th className={cn("px-4 py-3 font-semibold", className)}>{children}</th>
  );
}

export function TableCell({
  className,
  children,
  colSpan,
}: {
  className?: string;
  children: ReactNode;
  colSpan?: number;
}) {
  return (
    <td className={cn("px-4 py-3 align-middle", className)} colSpan={colSpan}>
      {children}
    </td>
  );
}
