import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const docs = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: "./src/content/repos",
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    lang: z.string().optional(),
    order: z.number().optional(),
  }),
});

export const collections = { docs };
