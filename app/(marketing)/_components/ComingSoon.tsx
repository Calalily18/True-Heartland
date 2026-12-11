import { stegaClean } from "next-sanity";
import { getImageProps } from "next/image";
import { CtaLink } from "./CtaLink";

type ComingSoonFields = {
  heading?: string | null;
  message?: string | null;
  cta?: { label?: string | null; href?: string | null } | null;
};

const LOGO_ALT = "True Heartland Consulting";
// Both files are 798 x 329 with transparent backgrounds; the dark one has a white wordmark.
const LOGO_SIZE = { width: 798, height: 329 };

/** Logo that swaps to the white-wordmark version when the visitor's device is in dark mode. */
function Logo() {
  const common = { alt: LOGO_ALT, ...LOGO_SIZE, priority: true, sizes: "(max-width: 600px) 90vw, 520px" };
  const { props: dark } = getImageProps({ ...common, src: "/brand/logo-horizontal-transparent-dark.png" });
  const { props: light } = getImageProps({ ...common, src: "/brand/logo-horizontal-transparent.webp" });
  return (
    <picture className="coming-soon-logo">
      <source media="(prefers-color-scheme: dark)" srcSet={dark.srcSet} sizes={dark.sizes} />
      <img {...light} alt={LOGO_ALT} />
    </picture>
  );
}

export function ComingSoon({ content, contactEmail }: { content: ComingSoonFields; contactEmail?: string | null }) {
  return (
    <section className="coming-soon">
      <div className="wrap coming-soon-inner">
        <Logo />
        {content.heading && <h1>{content.heading}</h1>}
        {content.message && <p className="coming-soon-message">{content.message}</p>}
        {content.cta && (
          <div className="coming-soon-actions">
            <CtaLink cta={content.cta} />
          </div>
        )}
        {contactEmail && (
          <p className="coming-soon-contact">
            Questions? <a href={`mailto:${stegaClean(contactEmail)}`}>{contactEmail}</a>
          </p>
        )}
      </div>
    </section>
  );
}
