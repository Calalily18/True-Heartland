/**
 * While true, the Readiness Assessment is the whole public site:
 * - "/" serves the assessment (app/(assessment)/assessment);
 * - /assessment, /about, /services and /blog pages redirect to "/";
 * - the header shows the logo only, with no menu.
 * Ryan's pages and content stay saved in Sanity. Set this to false to bring the full site back.
 */
export const ASSESSMENT_HOME = true;
