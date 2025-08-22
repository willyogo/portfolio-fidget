import { pgTable, text, serial, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Zerion API related schemas
export const zerionAssetSchema = z.object({
  id: z.string(),
  type: z.string(),
  attributes: z.object({
    name: z.string(),
    symbol: z.string(),
    decimals: z.number(),
    implementations: z.record(z.object({
      address: z.string(),
      balance: z.string(),
      price: z.object({
        value: z.number(),
      }).optional(),
    })),
    icon: z.object({
      url: z.string(),
    }).optional(),
    price: z.object({
      value: z.number(),
      relative_change_24h: z.number().optional(),
    }),
  }),
});

export const zerionPortfolioSchema = z.object({
  total_value: z.number(),
  total_value_change_24h: z.number(),
  assets: z.array(zerionAssetSchema),
});

export const zerionHistoricalValueSchema = z.object({
  timestamp: z.number(),
  value: z.number(),
});

export type ZerionAsset = z.infer<typeof zerionAssetSchema>;
export type ZerionPortfolio = z.infer<typeof zerionPortfolioSchema>;
export type ZerionHistoricalValue = z.infer<typeof zerionHistoricalValueSchema>;
