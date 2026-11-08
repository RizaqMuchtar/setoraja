import { cn } from "@/lib/utils";

/**
 * Bingkai mobile: selebar ponsel, tetap di tengah walau dibuka di desktop.
 */
export default function MobileFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="h-dvh w-full bg-slate-100 flex justify-center overflow-hidden">
      <div
        className={cn(
          "w-full max-w-[420px] h-dvh bg-white shadow-xl flex flex-col overflow-hidden",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}
