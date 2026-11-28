
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accept Invitation",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AcceptInviteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

