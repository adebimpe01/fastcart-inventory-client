import { AuthProvider } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";
import { ConfirmProvider } from "@/components/ui/ConfirmDialog";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <AppShell>{children}</AppShell>
      </ConfirmProvider>
    </AuthProvider>
  );
}
