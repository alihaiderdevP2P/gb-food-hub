import { cn } from "@/lib/cn";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-bold transition disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-brand-orange text-white shadow-soft hover:bg-brand-burnt",
        variant === "secondary" && "border border-brand-line bg-white text-brand-burnt hover:bg-brand-sand",
        variant === "ghost" && "text-brand-burnt hover:bg-orange-50",
        variant === "danger" && "bg-red-600 text-white hover:bg-red-700",
        size === "sm" && "px-4 py-2 text-sm",
        size === "md" && "px-6 py-3",
        size === "lg" && "px-8 py-4",
        className
      )}
      {...props}
    />
  );
}
