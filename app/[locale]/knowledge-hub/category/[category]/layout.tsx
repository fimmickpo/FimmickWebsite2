import type { ReactNode } from "react";
import { SegmentShell } from "@/components/shell/SegmentShell";

export default function Layout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  return (
    <SegmentShell params={params} segments={["knowledge-hub","category",":category"]}>
      {children}
    </SegmentShell>
  );
}
