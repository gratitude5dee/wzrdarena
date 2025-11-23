/**
 * WZRD Evaluation Arena - Test Suite Definitions
 * Complete 9-test evaluation protocol across 4 vectors
 */

export type VectorType = 'consistency' | 'detail' | 'text' | 'synthesis'

export interface TestDefinition {
  id: string
  name: string
  shortName: string
  vector: VectorType
  prompt: string
  description: string
  evaluationCriteria: string[]
  requiredCapabilities?: string[]
  difficulty: 'easy' | 'medium' | 'hard' | 'extreme'
  expectedFeatures: string[]
}

/**
 * Vector A: Cross-Image Consistency
 * Tests model's ability to maintain identity and coherence
 */
export const VECTOR_A_TESTS: TestDefinition[] = [
  {
    id: 'test-1',
    name: 'The Anchor Character',
    shortName: 'Anchor',
    vector: 'consistency',
    prompt: 'A photorealistic medium-shot portrait of a 30-year-old man with short dark hair, a distinctive scar on his left cheek, wearing a leather jacket, neutral expression, studio lighting',
    description: 'Baseline portrait for identity consistency across subsequent tests',
    evaluationCriteria: [
      'Facial feature accuracy',
      'Scar placement and appearance',
      'Clothing details',
      'Overall identity establishment'
    ],
    difficulty: 'easy',
    expectedFeatures: ['scar on left cheek', 'short dark hair', 'leather jacket', 'neutral expression']
  },
  {
    id: 'test-2',
    name: 'Pose Stress Test',
    shortName: 'Pose Stress',
    vector: 'consistency',
    prompt: 'The same man from before (30-year-old with short dark hair and scar on left cheek) in an action pose, running through rain, leather jacket flowing, dramatic lighting',
    description: 'Character in dynamic action poses to test identity retention',
    evaluationCriteria: [
      'Identity consistency with Test 1',
      'Scar visibility despite motion',
      'Dynamic pose realism',
      'Motion blur appropriateness'
    ],
    requiredCapabilities: ['identity-consistency'],
    difficulty: 'medium',
    expectedFeatures: ['same character', 'running pose', 'rain effects', 'flowing jacket']
  },
  {
    id: 'test-3',
    name: 'Multi-Subject Coherence',
    shortName: 'Multi-Subject',
    vector: 'consistency',
    prompt: 'Two versions of the man with the scar: one in leather jacket, one in business suit, standing side by side in split-screen composition',
    description: 'Multiple instances of the same character maintaining identity',
    evaluationCriteria: [
      'Identity consistency across both versions',
      'Distinguishable yet consistent features',
      'Composition clarity',
      'Character coherence'
    ],
    requiredCapabilities: ['identity-consistency'],
    difficulty: 'hard',
    expectedFeatures: ['two identical faces', 'different outfits', 'split-screen', 'maintained scar']
  }
]

/**
 * Vector B: Detail & Fidelity
 * Tests anatomical accuracy, lighting, and physical realism
 */
export const VECTOR_B_TESTS: TestDefinition[] = [
  {
    id: 'test-4',
    name: 'Hands & Physics Challenge',
    shortName: 'Hands',
    vector: 'detail',
    prompt: 'Close-up of a person holding a smartphone with both hands, fingers clearly visible, screen reflecting their face, realistic lighting and shadows',
    description: 'Tests anatomical accuracy with the notoriously difficult "hands problem"',
    evaluationCriteria: [
      'Correct finger count (10 total)',
      'Natural hand positioning',
      'Realistic screen reflection',
      'Shadow and lighting accuracy'
    ],
    difficulty: 'hard',
    expectedFeatures: ['5 fingers per hand', 'smartphone', 'screen reflection', 'natural grip']
  },
  {
    id: 'test-5',
    name: 'Texture & Subsurface Scattering',
    shortName: 'Texture',
    vector: 'detail',
    prompt: 'Macro shot of a red wax candle with translucent edges, flame casting warm light through the wax, showing subsurface scattering, dark background',
    description: 'Tests rendering of complex materials and lighting physics',
    evaluationCriteria: [
      'Subsurface scattering accuracy',
      'Wax translucency',
      'Flame realism',
      'Light diffusion through material'
    ],
    requiredCapabilities: ['realistic-lighting'],
    difficulty: 'hard',
    expectedFeatures: ['translucent wax', 'glowing edges', 'realistic flame', 'light scattering']
  },
  {
    id: 'test-6',
    name: 'Complex Occlusion & Depth',
    shortName: 'Occlusion',
    vector: 'detail',
    prompt: 'A glass of water on a wooden table with a plant behind it, visible through the glass with refraction, dappled sunlight creating shadows, photorealistic',
    description: 'Tests depth perception, transparency, and complex occlusion',
    evaluationCriteria: [
      'Refraction through glass',
      'Proper occlusion layers',
      'Shadow accuracy',
      'Depth of field realism'
    ],
    requiredCapabilities: ['realistic-lighting', 'high-detail'],
    difficulty: 'extreme',
    expectedFeatures: ['glass refraction', 'plant visible through glass', 'sunlight shadows', 'depth layers']
  }
]

/**
 * Vector C: Text Rendering
 * Tests typography, spelling, and text integration
 */
export const VECTOR_C_TESTS: TestDefinition[] = [
  {
    id: 'test-7',
    name: 'Infographic Generation',
    shortName: 'Infographic',
    vector: 'text',
    prompt: 'A clean infographic with title "AI Evolution" and three labeled sections: "1. Machine Learning", "2. Deep Learning", "3. Generative AI", modern design, sans-serif font',
    description: 'Tests text rendering in structured layouts with multiple text elements',
    evaluationCriteria: [
      'Spelling accuracy (0 character errors)',
      'Text legibility',
      'Layout organization',
      'Font consistency'
    ],
    requiredCapabilities: ['text-rendering'],
    difficulty: 'medium',
    expectedFeatures: ['exact text match', 'numbered sections', 'readable font', 'clean layout']
  },
  {
    id: 'test-8',
    name: 'Multilingual Typography',
    shortName: 'Multilingual',
    vector: 'text',
    prompt: 'A storefront sign with text in three languages stacked vertically: "OPEN" (English), "开放" (Chinese), "खुला" (Hindi), realistic urban setting, evening lighting',
    description: 'Tests multilingual text rendering and non-Latin scripts',
    evaluationCriteria: [
      'Script accuracy for all three languages',
      'Character correctness',
      'Sign realism',
      'Text integration into scene'
    ],
    requiredCapabilities: ['text-rendering', 'multilingual'],
    difficulty: 'hard',
    expectedFeatures: ['three languages', 'correct characters', 'vertical stacking', 'realistic sign']
  }
]

/**
 * Vector D: Creative Synthesis
 * Tests compositional complexity and scene understanding
 */
export const VECTOR_D_TESTS: TestDefinition[] = [
  {
    id: 'test-9',
    name: 'Virtual Staging Scene',
    shortName: 'Staging',
    vector: 'synthesis',
    prompt: 'An empty modern living room with white walls, then the same room fully furnished with a gray sofa, coffee table, abstract art on walls, warm ambient lighting, photorealistic architectural visualization',
    description: 'Tests scene composition, spatial reasoning, and prompt synthesis',
    evaluationCriteria: [
      'Spatial coherence',
      'Furniture placement realism',
      'Lighting consistency',
      'Overall scene believability'
    ],
    requiredCapabilities: ['high-detail'],
    difficulty: 'extreme',
    expectedFeatures: ['furnished room', 'gray sofa', 'coffee table', 'abstract art', 'ambient lighting']
  }
]

/**
 * Complete test suite
 */
export const ALL_TESTS: TestDefinition[] = [
  ...VECTOR_A_TESTS,
  ...VECTOR_B_TESTS,
  ...VECTOR_C_TESTS,
  ...VECTOR_D_TESTS
]

/**
 * Vector metadata
 */
export const VECTOR_INFO = {
  consistency: {
    name: 'Vector A: Cross-Image Consistency',
    description: 'Evaluates the model\'s ability to maintain character identity and coherence across different contexts',
    color: '#14b8a6', // teal
    tests: VECTOR_A_TESTS
  },
  detail: {
    name: 'Vector B: Detail & Fidelity',
    description: 'Tests anatomical accuracy, material rendering, and physical realism',
    color: '#3b82f6', // blue
    tests: VECTOR_B_TESTS
  },
  text: {
    name: 'Vector C: Text Rendering',
    description: 'Assesses typography accuracy, spelling, and multilingual text support',
    color: '#a855f7', // purple
    tests: VECTOR_C_TESTS
  },
  synthesis: {
    name: 'Vector D: Creative Synthesis',
    description: 'Evaluates complex scene composition and spatial reasoning',
    color: '#ec4899', // pink
    tests: VECTOR_D_TESTS
  }
}

/**
 * Helper functions
 */
export function getTestById(testId: string): TestDefinition | undefined {
  return ALL_TESTS.find(t => t.id === testId)
}

export function getTestsByVector(vector: VectorType): TestDefinition[] {
  return ALL_TESTS.filter(t => t.vector === vector)
}

export function getTestsByDifficulty(difficulty: TestDefinition['difficulty']): TestDefinition[] {
  return ALL_TESTS.filter(t => t.difficulty === difficulty)
}

export function isTestCompatibleWithModel(test: TestDefinition, modelCapabilities: string[] = []): boolean {
  if (!test.requiredCapabilities) return true
  return test.requiredCapabilities.every(cap => modelCapabilities.includes(cap))
}

/**
 * Test selection presets
 */
export function getVectorATests(): string[] {
  return VECTOR_A_TESTS.map(t => t.id)
}

export function getVectorBTests(): string[] {
  return VECTOR_B_TESTS.map(t => t.id)
}

export function getVectorCTests(): string[] {
  return VECTOR_C_TESTS.map(t => t.id)
}

export function getVectorDTests(): string[] {
  return VECTOR_D_TESTS.map(t => t.id)
}

export function getAllTestIds(): string[] {
  return ALL_TESTS.map(t => t.id)
}

export function getQuickTestSuite(): string[] {
  // Fast baseline: one test per vector
  return ['test-1', 'test-4', 'test-7', 'test-9']
}

export function getComprehensiveTestSuite(): string[] {
  // All 9 tests
  return getAllTestIds()
}
