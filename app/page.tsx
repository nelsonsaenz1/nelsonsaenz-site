import Plain from "@/components/Plain";
import Ride from "@/components/ride/Ride";
import { jobStage } from "@/lib/content";

/* Rebuilt a few times a day so the job wording changes on the right date without a deploy. */
export const revalidate = 21600;

export default function Home() {
  const stage = jobStage(new Date());
  return <Ride stage={stage} fallback={<Plain stage={stage} />} />;
}
