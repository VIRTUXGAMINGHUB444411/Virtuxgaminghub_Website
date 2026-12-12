import { StationVisit } from "@/components/hub/Visit";

export default async function StationPage({ params }: { params: Promise<{ stationId: string }> }) {
  const { stationId } = await params;
  return <StationVisit stationId={stationId} />;
}
