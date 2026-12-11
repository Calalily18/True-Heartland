import { getImageProps } from "next/image";

/** The horizontal logo, switching to the white-wordmark version in dark mode. */
export function BrandLogo({ alt, priority = false }: { alt: string; priority?: boolean }) {
  const common = { alt, width: 798, height: 329, sizes: "(max-width: 560px) 102px, 126px", priority };
  const { props: dark } = getImageProps({ ...common, src: "/brand/logo-horizontal-transparent-dark.webp" });
  const { props: light } = getImageProps({ ...common, src: "/brand/logo-horizontal-transparent.webp" });
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={dark.srcSet} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt is in light */}
      <img {...light} />
    </picture>
  );
}
