import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  variant?: "icon" | "full";
  className?: string;
}

export function ThemeToggle({ variant = "icon", className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  if (variant === "full") {
    return (
      <button
        onClick={toggleTheme}
        aria-label="Toggle theme"
        data-testid="button-theme-toggle"
        className={cn(
          "flex items-center gap-3 w-full px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent rounded-md transition-colors",
          className,
        )}
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        <span>{isDark ? "Light mode" : "Dark mode"}</span>
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      data-testid="button-theme-toggle"
      className={cn(
        "inline-flex items-center justify-center w-9 h-9 rounded-md border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent transition-colors",
        className,
      )}
    >
      <Sun className={cn("w-4 h-4 transition-all", isDark ? "scale-0 rotate-90 absolute" : "scale-100 rotate-0")} />
      <Moon className={cn("w-4 h-4 transition-all", isDark ? "scale-100 rotate-0" : "scale-0 -rotate-90 absolute")} />
    </button>
  );
}
