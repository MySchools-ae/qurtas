import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/banknotes/")({
  beforeLoad: () => {
    throw redirect({ to: "/qurtapedia", search: true, replace: true });
  },
});
