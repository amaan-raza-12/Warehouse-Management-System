import { InteractiveMap } from "@/components/warehouse/InteractiveMap";
import { Sidebar } from "@/components/dashboard/Sidebar";

export default function MapPage() {
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col h-full bg-black/20">
        <InteractiveMap />
      </main>
    </div>
  );
}
