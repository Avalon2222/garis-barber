import { Barbers } from "@/components/home/Barbers";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Marquee } from "@/components/home/Marquee";
import { Faq, FinalCta, OwnerTeaser, Reviews, Visit } from "@/components/home/Rest";
import { Services } from "@/components/home/Services";

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <Services />
      <Barbers />
      <HowItWorks />
      <OwnerTeaser />
      <Reviews />
      <Visit />
      <Faq />
      <FinalCta />
    </>
  );
}
