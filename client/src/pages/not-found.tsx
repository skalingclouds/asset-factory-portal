import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20" data-testid="not-found">
      <AlertCircle className="h-10 w-10 text-muted-foreground/50 mb-3" />
      <h1 className="text-xl font-semibold text-foreground mb-1">404 — Page Not Found</h1>
      <p className="text-sm text-muted-foreground">
        This page doesn't exist. Check the URL or navigate using the sidebar.
      </p>
    </div>
  );
}
