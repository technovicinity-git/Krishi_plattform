import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import type { Legal } from "@/lib/cms/content";
import { parseLegalBody } from "@/lib/cms/legal-body";

export function LegalView({ page, updatedLabel }: { page: Legal; updatedLabel: string | null }) {
  const blocks = parseLegalBody(page.body);
  return (
    <section className="bg-cream">
      <Container>
        <div className="mx-auto flex max-w-[760px] flex-col gap-6 py-14 md:py-20">
          <Heading as="h1" size="hero">
            {page.title}
          </Heading>
          {page.intro && <p className="text-[16px] leading-[1.65] text-ink-secondary">{page.intro}</p>}
          {updatedLabel && <p className="text-[13px] text-ink-muted">{updatedLabel}</p>}
          <div className="mt-4 flex flex-col gap-4 border-t border-border-light pt-8">
            {blocks.map((b, i) =>
              b.kind === "h" ? (
                <h2 key={i} className="mt-4 font-serif text-[22px] leading-[1.3] text-ink first:mt-0">
                  {b.text}
                </h2>
              ) : b.kind === "h3" ? (
                <h3 key={i} className="mt-2 text-[16px] font-semibold leading-[1.4] text-ink">
                  {b.text}
                </h3>
              ) : b.kind === "ul" ? (
                <ul key={i} className="flex list-disc flex-col gap-2 pl-6 text-[15px] leading-[1.7] text-ink-secondary">
                  {b.items.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={i} className="text-[15px] leading-[1.7] text-ink-secondary">
                  {b.text}
                </p>
              ),
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
