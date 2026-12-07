import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/banknotes/$slug")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/qurtapedia/$slug",
      params: { slug: params.slug },
      replace: true,
    });
  },
});
