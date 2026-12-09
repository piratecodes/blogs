import NotFoundView from "@/components/shared/NotFoundView";

export default function DeskNotFound() {
  return (
    <NotFoundView
      homeHref="/desk"
      homeLabel="Return to Owner Desk"
    />
  );
}
