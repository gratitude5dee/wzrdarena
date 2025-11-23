'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ModelSelector } from '@/components/arena/model-selector'
import { TestSuiteSelector } from '@/components/arena/test-suite-selector'
import { ResultsLeaderboard } from '@/components/arena/results-leaderboard'
import { ResultsMatrix } from '@/components/arena/results-matrix'
import { ExportResults } from '@/components/arena/export-results'
import { Button } from '@/components/ui/button'
import { PlayCircle, Settings } from 'lucide-react'
import { getRecommendedModels } from '@/lib/models'
import { getQuickTestSuite } from '@/lib/tests'

interface TestResult {
  test_id: string
  test_name: string
  model_results: Array<{
    model_id: string
    model_name: string
    image_url: string
    generation_time_ms: number
    error?: string
  }>
  judge_result?: any
}

interface LeaderboardEntry {
  model_id: string
  model_name: string
  avg_score: number
  tests_won: number
  rank: number
  total_generation_time_ms: number
}

interface BatchEvaluationResponse {
  run_id: string
  status: 'running' | 'complete' | 'failed'
  progress: number
  results: TestResult[]
  leaderboard: LeaderboardEntry[]
  error?: string
}

type ViewMode = 'leaderboard' | 'matrix'

export default function ArenaPage() {
  const [mode, setMode] = useState<'text-to-image' | 'image-edit'>('text-to-image')
  const [selectedModels, setSelectedModels] = useState<string[]>(getRecommendedModels('text-to-image'))
  const [selectedTests, setSelectedTests] = useState<string[]>(getQuickTestSuite())
  const [baseImageUrl, setBaseImageUrl] = useState('')

  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<BatchEvaluationResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [viewMode, setViewMode] = useState<ViewMode>('leaderboard')
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Generation parameters
  const [seed, setSeed] = useState<number | undefined>(undefined)
  const [resolution, setResolution] = useState('1024x1024')
  const [guidanceScale, setGuidanceScale] = useState(3.5)
  const [steps, setSteps] = useState(30)

  // Handle mode change
  const handleModeChange = (newMode: 'text-to-image' | 'image-edit') => {
    setMode(newMode)
    // Reset models to recommended for new mode
    setSelectedModels(getRecommendedModels(newMode))
    // Reset results
    setResult(null)
    setError(null)
  }

  // Toggle model selection
  const handleToggleModel = (modelId: string) => {
    setSelectedModels(prev =>
      prev.includes(modelId)
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId]
    )
  }

  // Toggle test selection
  const handleToggleTest = (testId: string) => {
    setSelectedTests(prev =>
      prev.includes(testId)
        ? prev.filter(id => id !== testId)
        : [...prev, testId]
    )
  }

  // Run batch evaluation
  const handleRunEvaluation = async () => {
    if (selectedModels.length === 0) {
      setError('Please select at least one model')
      return
    }

    if (selectedTests.length === 0) {
      setError('Please select at least one test')
      return
    }

    if (mode === 'image-edit' && !baseImageUrl) {
      setError('Please provide a base image URL for image editing mode')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setProgress(0)

    try {
      const response = await fetch('/api/run-batch-eval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          test_ids: selectedTests,
          model_ids: selectedModels,
          mode,
          parameters: {
            seed,
            resolution,
            guidance_scale: guidanceScale,
            steps: mode === 'text-to-image' ? steps : 4
          },
          base_image_url: mode === 'image-edit' ? baseImageUrl : undefined
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to run evaluation')
      }

      const data = await response.json()
      setResult(data)
      setProgress(100)
    } catch (err: any) {
      console.error('Evaluation error:', err)
      setError(err.message || 'An error occurred during evaluation')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      {/* Header */}
      <header className="border-b-2 border-gray-800 bg-gray-900/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-200">
                WZRD Evaluation Arena
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Multi-Model Image Generation Testing Suite
              </p>
            </div>

            <div className="flex items-center gap-3">
              {result && (
                <ExportResults
                  results={result.results}
                  leaderboard={result.leaderboard}
                  runId={result.run_id}
                />
              )}
              <Link
                href="/"
                className="text-gray-400 hover:text-teal-400 transition-colors text-sm"
              >
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Mode Selector */}
        <section className="bg-gray-900/50 border-2 border-gray-800 rounded-lg p-6">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-400 uppercase tracking-wider">
              Mode:
            </label>
            <div className="flex bg-black rounded-lg p-1 border border-gray-800">
              <button
                onClick={() => handleModeChange('text-to-image')}
                className={`px-6 py-2 rounded-md text-sm font-semibold transition-all ${
                  mode === 'text-to-image'
                    ? 'bg-teal-600 text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                Text-to-Image
              </button>
              <button
                onClick={() => handleModeChange('image-edit')}
                className={`px-6 py-2 rounded-md text-sm font-semibold transition-all ${
                  mode === 'image-edit'
                    ? 'bg-teal-600 text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                Image Edit
              </button>
            </div>
          </div>

          {mode === 'image-edit' && (
            <div className="mt-4 space-y-2">
              <label className="text-sm font-medium text-gray-400">
                Base Image URL:
              </label>
              <input
                type="text"
                value={baseImageUrl}
                onChange={(e) => setBaseImageUrl(e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="w-full bg-black border border-gray-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
              />
            </div>
          )}
        </section>

        {/* Step 1: Select Models */}
        <section className="bg-gray-900/50 border-2 border-gray-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 bg-gray-900 border-b-2 border-gray-800 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-200">
              Step 1: Select Models
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-sm text-teal-400 font-semibold">
                {selectedModels.length} selected
              </span>
              {selectedModels.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedModels([])}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          <div className="p-6">
            <ModelSelector
              mode={mode}
              selectedModels={selectedModels}
              onToggleModel={handleToggleModel}
              maxModels={10}
            />
          </div>
        </section>

        {/* Step 2: Select Tests */}
        <section className="bg-gray-900/50 border-2 border-gray-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 bg-gray-900 border-b-2 border-gray-800 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-200">
              Step 2: Select Tests
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-sm text-teal-400 font-semibold">
                {selectedTests.length} selected
              </span>
              {selectedTests.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedTests([])}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          <div className="p-6">
            <TestSuiteSelector
              selectedTests={selectedTests}
              onToggleTest={handleToggleTest}
              selectedModels={selectedModels}
              mode={mode}
            />
          </div>
        </section>

        {/* Step 3: Advanced Configuration (Optional) */}
        <section className="bg-gray-900/50 border-2 border-gray-800 rounded-lg overflow-hidden">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full px-6 py-4 bg-gray-900 flex items-center justify-between hover:bg-gray-800/50 transition-colors"
          >
            <h2 className="text-lg font-semibold text-gray-200 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Step 3: Advanced Configuration (Optional)
            </h2>
            <span className="text-gray-500">
              {showAdvanced ? '▼' : '▶'}
            </span>
          </button>

          {showAdvanced && (
            <div className="p-6 border-t-2 border-gray-800">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">
                    Seed (Optional)
                  </label>
                  <input
                    type="number"
                    value={seed ?? ''}
                    onChange={(e) => setSeed(e.target.value ? parseInt(e.target.value) : undefined)}
                    placeholder="Auto"
                    className="w-full bg-black border border-gray-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">
                    Resolution
                  </label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="w-full bg-black border border-gray-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  >
                    <option value="1024x1024">1024×1024</option>
                    <option value="896x1152">896×1152 (Portrait)</option>
                    <option value="1152x896">1152×896 (Landscape)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">
                    Guidance Scale
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={guidanceScale}
                    onChange={(e) => setGuidanceScale(parseFloat(e.target.value))}
                    className="w-full bg-black border border-gray-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>

                {mode === 'text-to-image' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">
                      Steps
                    </label>
                    <input
                      type="number"
                      value={steps}
                      onChange={(e) => setSteps(parseInt(e.target.value))}
                      className="w-full bg-black border border-gray-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Run Evaluation Button */}
        <div className="bg-gray-900/50 border-2 border-gray-800 rounded-lg p-6">
          <Button
            onClick={handleRunEvaluation}
            disabled={loading || selectedModels.length === 0 || selectedTests.length === 0}
            className="w-full py-6 text-lg font-bold bg-teal-600 hover:bg-teal-700 disabled:bg-gray-800 disabled:text-gray-600 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-3">
                <span className="animate-spin">⏳</span>
                Running Evaluation... {progress}%
              </span>
            ) : (
              <span className="flex items-center justify-center gap-3">
                <PlayCircle className="w-6 h-6" />
                Run Evaluation ({selectedModels.length} models × {selectedTests.length} tests)
              </span>
            )}
          </Button>

          {loading && (
            <div className="mt-4 w-full bg-gray-800 rounded-full h-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-600 to-teal-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 bg-red-900/30 border border-red-800 text-red-200 rounded-lg text-sm">
              <strong>Error:</strong> {error}
            </div>
          )}
        </div>

        {/* Results Section */}
        {result && result.results.length > 0 && (
          <section className="space-y-6">
            {/* View Toggle */}
            <div className="flex items-center justify-center gap-2 bg-gray-900/50 border-2 border-gray-800 rounded-lg p-2">
              <button
                onClick={() => setViewMode('leaderboard')}
                className={`px-6 py-2 rounded-md text-sm font-semibold transition-all ${
                  viewMode === 'leaderboard'
                    ? 'bg-teal-600 text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                🏆 Leaderboard
              </button>
              <button
                onClick={() => setViewMode('matrix')}
                className={`px-6 py-2 rounded-md text-sm font-semibold transition-all ${
                  viewMode === 'matrix'
                    ? 'bg-teal-600 text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                📊 Matrix View
              </button>
            </div>

            {/* Results Display */}
            <div className="bg-gray-900/50 border-2 border-gray-800 rounded-lg p-8">
              {viewMode === 'leaderboard' && (
                <ResultsLeaderboard
                  leaderboard={result.leaderboard}
                  totalTests={selectedTests.length}
                />
              )}

              {viewMode === 'matrix' && (
                <ResultsMatrix
                  results={result.results}
                  selectedModels={selectedModels}
                />
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
