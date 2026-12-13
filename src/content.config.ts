import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({
    base: "./src/content/blog",
    pattern: "**/*.{md,mdx}",
  }),

  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),

    heroImage: z.string().optional(),
    posterImage: z.string().optional(),
    tmdbTitle: z.string().trim().optional(),
    articleType: z.enum(["artigo", "critica"]).optional(),

    author: z.string().default("Equipe PagoMeia"),
    category: z.string().default("PagoMeia"),
    tags: z.array(z.string()).default([]),
    readingTime: z.string().default("5 min"),
    rating: z.preprocess((value) => {
      if (value === null || value === "") return undefined;
      return typeof value === "string" ? Number(value.replace(",", ".")) : value;
    }, z.number().min(1).max(5).multipleOf(0.5).optional()),
    featured: z.boolean().default(false),
	youtube: z.string().optional(),
  }),
});

export const collections = { blog };