import { CONTAINER } from "@/components/layout/container";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { Hero } from "@/features/landing/Hero";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { LightTable } from "@/features/landing/LightTable";
import { MESH_POINT_COUNT, MeshArt } from "@/features/landing/MeshArt";
import { MeshScan } from "@/features/landing/MeshScan";
import { PrivacyPromise } from "@/features/landing/PrivacyPromise";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { loadRecommendData } from "@/lib/recommend";

/**
 * Landing page (SPEC §3, §13; M7.5): promise + upload with the face-mesh scan, the light table,
 * how it works, the privacy promise. The scan art and the engine's metal rankings are made here
 * on the server, so neither the mesh data nor the data schemas ship as JavaScript.
 */
export default function Home() {
  const rankings = rankingsByUndertone(loadRecommendData());
  return (
    <MotionRoot>
      <div className={CONTAINER}>
        <Hero art={<MeshScan art={<MeshArt id="hero-mesh" />} count={MESH_POINT_COUNT} />} />
        <LightTable rankings={rankings} />
        <HowItWorks />
      </div>
      <PrivacyPromise />
    </MotionRoot>
  );
}
