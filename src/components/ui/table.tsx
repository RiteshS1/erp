import type { ComponentProps, ReactNode } from "react";
import { EmptyCarton } from "@/components/art/spot-art";
import { cn } from "./cn";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px] leading-5 [&_tbody_td:first-child]:min-w-40 [&_tbody_tr:last-child_td]:border-b-0">
        {children}
      </table>
    </div>
  );
}

export function Th({ className, align, ...props }: ComponentProps<"th"> & { align?: "right" }) {
  return (
    <th
      className={cn(
        "border-line-strong text-muted border-b px-4 py-2.5 text-left font-medium whitespace-nowrap",
        align === "right" && "text-right",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, align, ...props }: ComponentProps<"td"> & { align?: "right" }) {
  return (
    <td
      className={cn(
        "border-line border-b px-4 py-2.5 align-top",
        align === "right" && "text-right tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

/** Second line inside a cell. */
export function Sub({ children }: { children: ReactNode }) {
  return <div className="text-faint text-xs">{children}</div>;
}

export function Tr(props: ComponentProps<"tr">) {
  return <tr className="hover:bg-canvas transition-colors duration-100" {...props} />;
}

/** The totals block under order lines. */
export function TotalRow({
  label,
  value,
  strong,
  span,
}: {
  label: ReactNode;
  value: string;
  strong?: boolean;
  span: number;
}) {
  const cls = cn("border-b-0 py-1.5", strong && "pb-4 text-base font-semibold");
  return (
    <tr className="first:[&_td]:border-line-strong first:[&_td]:border-t first:[&_td]:pt-4">
      <Td colSpan={span} align="right" className={cn(cls, !strong && "text-muted")}>
        {label}
      </Td>
      <Td align="right" className={cls}>
        {value}
      </Td>
    </tr>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="text-muted px-4 py-12 text-center">
        <EmptyCarton className="mx-auto mb-4 h-20" />
        {children}
      </td>
    </tr>
  );
}
