/**
 * WZRD Evaluation Arena - Model Definitions
 * Comprehensive catalog of text-to-image and image-editing models
 */

export interface ModelDefinition {
  id: string
  name: string
  falId: string
  tier: 'premium' | 'standard' | 'experimental'
  family: 'flux' | 'nanobanana' | 'reve' | 'seedream' | 'huanyuan' | 'dreamina' | 'qwen' | 'other'
  avgSpeed?: number // milliseconds
  qualityRating?: number // 1-5 stars
  capabilities?: string[]
}

export interface ModelCategory {
  'text-to-image': Record<string, ModelDefinition>
  'image-edit': Record<string, ModelDefinition>
}

/**
 * Text-to-Image Models
 */
export const TEXT_TO_IMAGE_MODELS: Record<string, ModelDefinition> = {
  'nb-pro': {
    id: 'nb-pro',
    name: 'NanoBanana Pro',
    falId: 'fal-ai/nano-banana-pro',
    tier: 'premium',
    family: 'nanobanana',
    avgSpeed: 2500,
    qualityRating: 5,
    capabilities: ['high-detail', 'text-rendering', 'identity-consistency']
  },
  'flux-alpha': {
    id: 'flux-alpha',
    name: 'Flux Alpha',
    falId: 'fal-ai/alpha-image-232/text-to-image',
    tier: 'premium',
    family: 'flux',
    avgSpeed: 1800,
    qualityRating: 5,
    capabilities: ['speed', 'detail-fidelity', 'realistic-lighting']
  },
  'flux-beta': {
    id: 'flux-beta',
    name: 'Flux Beta',
    falId: 'fal-ai/flux-beta',
    tier: 'premium',
    family: 'flux',
    avgSpeed: 2000,
    qualityRating: 4,
    capabilities: ['balanced', 'versatile']
  },
  'reve': {
    id: 'reve',
    name: 'Reve',
    falId: 'fal-ai/reve',
    tier: 'standard',
    family: 'reve',
    avgSpeed: 2200,
    qualityRating: 4,
    capabilities: ['artistic', 'stylized']
  },
  'seedream': {
    id: 'seedream',
    name: 'Seedream',
    falId: 'fal-ai/seedream',
    tier: 'standard',
    family: 'seedream',
    avgSpeed: 1500,
    qualityRating: 3,
    capabilities: ['fast', 'efficient']
  },
  'huanyuan': {
    id: 'huanyuan',
    name: 'Huanyuan Image',
    falId: 'fal-ai/huanyuan',
    tier: 'standard',
    family: 'huanyuan',
    avgSpeed: 3000,
    qualityRating: 4,
    capabilities: ['multilingual', 'asian-aesthetics']
  },
  'dreamina': {
    id: 'dreamina',
    name: 'Dreamina',
    falId: 'fal-ai/dreamina',
    tier: 'experimental',
    family: 'dreamina',
    avgSpeed: 3500,
    qualityRating: 3,
    capabilities: ['experimental', 'creative']
  }
}

/**
 * Image-Editing Models
 */
export const IMAGE_EDIT_MODELS: Record<string, ModelDefinition> = {
  'nb-pro-edit': {
    id: 'nb-pro-edit',
    name: 'NanoBanana Pro (Edit)',
    falId: 'fal-ai/nano-banana-pro/edit',
    tier: 'premium',
    family: 'nanobanana',
    avgSpeed: 1200,
    qualityRating: 5,
    capabilities: ['precise-edits', 'content-aware', 'high-quality']
  },
  'flux-alpha-edit': {
    id: 'flux-alpha-edit',
    name: 'Flux Alpha Edit',
    falId: 'fal-ai/alpha-image-232/edit-image',
    tier: 'premium',
    family: 'flux',
    avgSpeed: 800,
    qualityRating: 5,
    capabilities: ['fast-edits', 'natural-blending']
  },
  'flux-beta-edit': {
    id: 'flux-beta-edit',
    name: 'Flux Beta Edit',
    falId: 'fal-ai/flux-beta/edit',
    tier: 'premium',
    family: 'flux',
    avgSpeed: 1000,
    qualityRating: 4,
    capabilities: ['balanced', 'reliable']
  },
  'reve-edit': {
    id: 'reve-edit',
    name: 'Reve Edit',
    falId: 'fal-ai/reve/edit',
    tier: 'standard',
    family: 'reve',
    avgSpeed: 1100,
    qualityRating: 4,
    capabilities: ['artistic-edits', 'style-preservation']
  },
  'seedream-edit': {
    id: 'seedream-edit',
    name: 'Seedream Edit',
    falId: 'fal-ai/seedream/edit',
    tier: 'standard',
    family: 'seedream',
    avgSpeed: 900,
    qualityRating: 3,
    capabilities: ['quick-edits', 'efficient']
  },
  'qwen-edit': {
    id: 'qwen-edit',
    name: 'Qwen Image Edit',
    falId: 'fal-ai/qwen/edit',
    tier: 'standard',
    family: 'qwen',
    avgSpeed: 1500,
    qualityRating: 3,
    capabilities: ['multilingual', 'context-aware']
  },
  'flux-pro-ko-edit': {
    id: 'flux-pro-ko-edit',
    name: 'Flux Pro Ko Ma',
    falId: 'fal-ai/flux-pro-ko/edit',
    tier: 'premium',
    family: 'flux',
    avgSpeed: 1300,
    qualityRating: 4,
    capabilities: ['professional', 'high-fidelity']
  }
}

/**
 * Unified model catalog
 */
export const ALL_MODELS: ModelCategory = {
  'text-to-image': TEXT_TO_IMAGE_MODELS,
  'image-edit': IMAGE_EDIT_MODELS
}

/**
 * Helper functions
 */
export function getModelById(modelId: string, mode: 'text-to-image' | 'image-edit'): ModelDefinition | undefined {
  return ALL_MODELS[mode][modelId]
}

export function getModelsByFamily(family: string, mode: 'text-to-image' | 'image-edit'): ModelDefinition[] {
  return Object.values(ALL_MODELS[mode]).filter(m => m.family === family)
}

export function getModelsByTier(tier: string, mode: 'text-to-image' | 'image-edit'): ModelDefinition[] {
  return Object.values(ALL_MODELS[mode]).filter(m => m.tier === tier)
}

export function getRecommendedModels(mode: 'text-to-image' | 'image-edit'): string[] {
  // Return top 3 balanced models for quick testing
  if (mode === 'text-to-image') {
    return ['nb-pro', 'flux-alpha', 'reve']
  }
  return ['nb-pro-edit', 'flux-alpha-edit', 'reve-edit']
}

export function getPremiumModels(mode: 'text-to-image' | 'image-edit'): string[] {
  return Object.values(ALL_MODELS[mode])
    .filter(m => m.tier === 'premium')
    .map(m => m.id)
}

/**
 * Cost estimation (placeholder - adjust based on actual pricing)
 */
export function estimateCost(numModels: number, numTests: number, mode: 'text-to-image' | 'image-edit'): number {
  const baseRate = mode === 'text-to-image' ? 0.05 : 0.03 // per generation
  return numModels * numTests * baseRate
}

/**
 * Time estimation
 */
export function estimateRuntime(
  modelIds: string[],
  numTests: number,
  mode: 'text-to-image' | 'image-edit'
): number {
  // Assume parallel execution per test, sequential tests
  const models = modelIds.map(id => getModelById(id, mode)).filter(Boolean) as ModelDefinition[]
  const maxSpeedPerTest = Math.max(...models.map(m => m.avgSpeed || 2000))
  return (maxSpeedPerTest * numTests) / 1000 // return in seconds
}
