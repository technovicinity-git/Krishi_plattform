import { getLocale } from "next-intl/server";
import { getHero, toLang } from "@/lib/cms/content";
import { AboutHero } from "@/components/about/AboutHero";
import { WhyKrishiExists } from "@/components/about/WhyKrishiExists";
import { ConnectedJourney } from "@/components/about/ConnectedJourney";
import { InvestmentLifecycle } from "@/components/about/InvestmentLifecycle";
import { Transparency } from "@/components/about/Transparency";
import { ClearRoles } from "@/components/about/ClearRoles";
import { InvestmentAllocation } from "@/components/about/InvestmentAllocation";
import { RealLivestock } from "@/components/about/RealLivestock";
import { Principles } from "@/components/about/Principles";
import { HonestReturns } from "@/components/about/HonestReturns";
import { IsIsNot } from "@/components/about/IsIsNot";
import { MeetStewardsCta } from "@/components/about/MeetStewardsCta";
import { AboutFinalCta } from "@/components/about/AboutFinalCta";
import { RevealOnScroll } from "@/components/home/RevealOnScroll";

export default async function AboutPage() {
  const hero = await getHero("about", toLang(await getLocale()));
  return (
    <>
      <AboutHero hero={hero} />
      <WhyKrishiExists />
      <ConnectedJourney />
      <InvestmentLifecycle />
      <Transparency />
      <ClearRoles />
      <InvestmentAllocation />
      <RealLivestock />
      <Principles />
      <HonestReturns />
      <IsIsNot />
      <MeetStewardsCta />
      <AboutFinalCta />
      <RevealOnScroll auto />
    </>
  );
}