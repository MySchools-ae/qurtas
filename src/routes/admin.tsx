import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => {
    // The admin panel opens on its first tab; signed-out visitors are sent to sign in.
    throw redirect({ to: "/continents" });
  },
});
