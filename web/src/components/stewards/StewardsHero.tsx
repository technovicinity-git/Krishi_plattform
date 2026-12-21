import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { Pill } from "@/components/ui/Pill";
import type { Hero as HeroContent } from "@/lib/cms/content";

/** Hero section. Content comes from the CMS (hero of this page). */
export function StewardsHero({ hero }: { hero: HeroContent }) {

  return (
    <section className="bg-cream">
      <Container>
        <div className="grid grid-cols-1 gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_520px] lg:items-center lg:gap-20 lg:py-[100px] lg:pb-[120px]">
          <div className="flex flex-col gap-8">
            <Pill>{hero.tag}</Pill>

            <Heading as="h1" size="hero">
              {hero.headingLines.map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
            </Heading>

            <p className="max-w-[680px] text-[15px] leading-[1.65] text-ink-secondary md:text-[16px]">
              {hero.paragraph}
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <Link
                href={hero.ctaPrimaryHref}
                className="inline-flex items-center justify-center rounded-[5px] bg-brand px-7 py-4 text-[15px] font-bold leading-none text-white transition-colors hover:bg-brand-hover"
              >
                {hero.ctaPrimaryLabel}
              </Link>
              <Link
                href={hero.ctaSecondaryHref}
                className="inline-flex items-center justify-center rounded-[5px] border border-border-light px-7 py-4 text-[15px] font-medium leading-none text-ink-nav transition-colors hover:bg-stone"
              >
                {hero.ctaSecondaryLabel}
              </Link>
            </div>
          </div>

          <div className="relative aspect-[520/560] w-full overflow-hidden rounded-2xl">
            <Image
              src={hero.imageUrl}
              alt={hero.imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 520px, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}