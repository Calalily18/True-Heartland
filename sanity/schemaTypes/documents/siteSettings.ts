import { CogIcon } from "@sanity/icons/Cog";
import { defineArrayMember, defineField, defineType } from "sanity";

// Singleton: one document with the fixed ID "siteSettings" (see sanity/structure.ts).
export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  icon: CogIcon,
  fields: [
    defineField({
      name: "title",
      title: "Site name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Default search description",
      type: "text",
      rows: 3,
      validation: (rule) => rule.max(160).warning("Keep it under 160 characters"),
    }),
    defineField({
      name: "navigation",
      type: "array",
      of: [defineArrayMember({ type: "callToAction", title: "Menu link" })],
    }),
    defineField({
      name: "headerCta",
      title: "Header button",
      type: "callToAction",
      description: 'The highlighted button at the end of the menu, for example "Book a call".',
    }),
    defineField({
      name: "contactEmail",
      title: "Contact email",
      type: "string",
      validation: (rule) => rule.email(),
    }),
    defineField({ name: "footerText", type: "text", rows: 2 }),
    defineField({
      name: "comingSoon",
      title: "Coming Soon page",
      type: "object",
      description:
        "While this is on, the home page shows the logo and this message, and every other page goes to the Readiness Assessment. Your other pages stay saved for relaunch.",
      options: { collapsible: true, collapsed: false },
      fields: [
        defineField({
          name: "enabled",
          title: "Show the Coming Soon page",
          type: "boolean",
          initialValue: false,
        }),
        defineField({
          name: "heading",
          type: "string",
          validation: (rule) =>
            rule.custom((value, context) => {
              const parent = context.parent as { enabled?: boolean } | undefined;
              return parent?.enabled && !value ? "Add a heading before turning this on" : true;
            }),
        }),
        defineField({ name: "message", type: "text", rows: 4 }),
        defineField({
          name: "cta",
          title: "Button",
          type: "callToAction",
          description: 'For example "Take the Readiness Assessment", linking to /assessment.',
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
