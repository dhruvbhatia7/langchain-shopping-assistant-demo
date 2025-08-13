"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type PropsWithChildren<P = {}> = React.PropsWithChildren<P>;

type SidebarContextValue = {
  isOpen: boolean;
  toggle: () => void;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) {
    throw new Error("useSidebar must be used within <SidebarProvider>");
  }
  return ctx;
}

export function SidebarProvider({ children }: PropsWithChildren) {
  const [isOpen, setIsOpen] = React.useState(true);
  const toggle = React.useCallback(() => setIsOpen((v) => !v), []);

  const value = React.useMemo(() => ({ isOpen, toggle }), [isOpen, toggle]);
  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
}

export function Sidebar({ className, children }: PropsWithChildren<{ className?: string }>) {
  const { isOpen } = useSidebar();
  return (
    <aside
      className={cn(
        "bg-sidebar text-sidebar-foreground border-r border-sidebar-border h-dvh sticky top-0",
        isOpen ? "w-[264px]" : "w-[64px]",
        "transition-[width] duration-200 ease-in-out",
        className
      )}
    >
      <div className="flex h-full flex-col">{children}</div>
    </aside>
  );
}

export function SidebarHeader({ className, children }: PropsWithChildren<{ className?: string }>) {
  return (
    <div className={cn("px-3 py-3", className)}>
      <div className="text-sm font-semibold tracking-tight">{children}</div>
    </div>
  );
}

export function SidebarContent({ className, children }: PropsWithChildren<{ className?: string }>) {
  return <div className={cn("flex-1 overflow-y-auto px-2", className)}>{children}</div>;
}

export function SidebarFooter({ className, children }: PropsWithChildren<{ className?: string }>) {
  return <div className={cn("px-2 py-3 border-t border-sidebar-border", className)}>{children}</div>;
}

export function SidebarGroup({ className, children }: PropsWithChildren<{ className?: string }>) {
  return <div className={cn("py-2", className)}>{children}</div>;
}

export function SidebarGroupLabel({ className, children }: PropsWithChildren<{ className?: string }>) {
  return (
    <div className={cn("px-2 pb-1 text-xs font-medium text-muted-foreground", className)}>
      {children}
    </div>
  );
}

export function SidebarMenu({ className, children }: PropsWithChildren<{ className?: string }>) {
  return <ul className={cn("grid gap-1", className)}>{children}</ul>;
}

export function SidebarMenuItem({ className, children }: PropsWithChildren<{ className?: string }>) {
  return <li className={cn(className)}>{children}</li>;
}

export function SidebarMenuButton({
  className,
  asChild,
  isActive,
  children,
  ...props
}: PropsWithChildren<{
  className?: string;
  asChild?: boolean;
  isActive?: boolean;
}> & React.HTMLAttributes<HTMLButtonElement | HTMLAnchorElement>) {
  const { isOpen } = useSidebar();
  const Comp: any = (props as any).href ? "a" : "button";
  return (
    <Comp
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
        !isOpen && "justify-center",
        className
      )}
      {...props}
    >
      {children}
    </Comp>
  );
}

export function SidebarSeparator({ className }: { className?: string }) {
  return <div className={cn("my-2 h-px bg-sidebar-border", className)} />;
}

export function SidebarRail({ className }: { className?: string }) {
  const { isOpen } = useSidebar();
  return (
    <div
      className={cn(
        "absolute right-[-1px] top-0 h-full w-1 border-r border-transparent",
        !isOpen && "border-sidebar-border",
        className
      )}
    />
  );
}

export function SidebarInset({ className, children }: PropsWithChildren<{ className?: string }>) {
  return <div className={cn("flex min-h-dvh flex-1 flex-col", className)}>{children}</div>;
}

export function SidebarTrigger({
  className,
  children,
  ...props
}: PropsWithChildren<{ className?: string }> & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { toggle } = useSidebar();
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
        className
      )}
      {...props}
    >
      {children ?? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 12h18" />
          <path d="M3 6h18" />
          <path d="M3 18h18" />
        </svg>
      )}
    </button>
  );
}


