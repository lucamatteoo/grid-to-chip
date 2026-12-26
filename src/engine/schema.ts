import { z } from 'zod';
import rawData from '../data/architectures.json';

export const stageLocationSchema = z.enum(['outdoor', 'indoor']);

export const conversionStageSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    shortName: z.string().min(1),
    voltageConversion: z.string().min(1),
    defaultEfficiency: z.number().gt(0.5).lte(1),
    minEfficiency: z.number().gt(0.5).lte(1),
    maxEfficiency: z.number().gt(0.5).lte(1),
    location: stageLocationSchema,
    technology: z.string().min(1),
    note: z.string().min(1),
  })
  .refine(
    (stage) =>
      stage.minEfficiency <= stage.defaultEfficiency &&
      stage.defaultEfficiency <= stage.maxEfficiency,
    {
      message: 'Stage defaultEfficiency must lie within [minEfficiency, maxEfficiency].',
    },
  );

export const architectureSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  category: z.enum(['legacy', 'modern-ac', 'hvdc-800v', 'custom']),
  rackBusVoltageV: z.number().positive(),
  copperKgPerMW: z.number().positive(),
  semiconductorStack: z.string().min(1),
  summary: z.string().min(1),
  references: z.array(z.string().min(1)).min(1),
  stages: z.array(conversionStageSchema).min(2),
});

export const scalePresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  targetMW: z.number().positive(),
  rackPowerKW: z.number().positive(),
  coolingOverheadFactor: z.number().min(0).max(1.5),
});

export const regionPresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  currency: z.enum(['EUR', 'USD']),
  currencySymbol: z.enum(['€', '$']),
  electricityPricePerKWh: z.number().positive(),
  gridCarbonGPerKWh: z.number().min(0),
});

export const architectureCatalogSchema = z.object({
  version: z.string().min(1),
  disclaimer: z.string().min(1),
  architectures: z.array(architectureSchema).min(2),
  scalePresets: z.array(scalePresetSchema).min(1),
  regionPresets: z.array(regionPresetSchema).min(1),
});

export type StageLocation = z.infer<typeof stageLocationSchema>;
export type ConversionStage = z.infer<typeof conversionStageSchema>;
export type PowerArchitecture = z.infer<typeof architectureSchema>;
export type ScalePreset = z.infer<typeof scalePresetSchema>;
export type RegionPreset = z.infer<typeof regionPresetSchema>;
export type ArchitectureCatalog = z.infer<typeof architectureCatalogSchema>;

export function parseArchitectureCatalog(input: unknown): ArchitectureCatalog {
  return architectureCatalogSchema.parse(input);
}

export const CATALOG: ArchitectureCatalog = parseArchitectureCatalog(rawData);
