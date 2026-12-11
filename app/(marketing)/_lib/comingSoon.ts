import { redirect } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/fetch";
import { SETTINGS_QUERY } from "@/sanity/lib/queries";

/** Where every page except the home page sends visitors while the Coming Soon page is on. */
export const COMING_SOON_DESTINATION = "/assessment";

/**
 * Call at the top of every marketing page except the home page.
 * While "Show the Coming Soon page" is on in Site settings, it sends the visitor to the assessment.
 * In Draft Mode it reads the draft settings, so turning the switch off in a draft lets Ryan preview pages.
 */
export async function redirectIfComingSoon() {
  const settings = await sanityFetch({ query: SETTINGS_QUERY, tags: ["siteSettings"], stega: false });
  if (settings?.comingSoon?.enabled) redirect(COMING_SOON_DESTINATION);
}
