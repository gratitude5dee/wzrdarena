'use client'

import React, { useState } from 'react'
import { ZoomIn } from 'lucide-react'
import Image from 'next/image'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { type MultiModelJudgeResult } from '@/lib/judge'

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
  judge_result?: MultiModelJudgeResult
}

interface ResultsMatrixProps {
  results: TestResult[]
  selectedModels: string[]
}

interface ExpandedImage {
  testName: string
  modelName: string
  imageUrl: string
  score?: number
  reasoning?: string
  generationTime: number
}

export function ResultsMatrix({ results, selectedModels }: ResultsMatrixProps) {
  const [expandedImage, setExpandedImage] = useState<ExpandedImage | null>(null)

  if (results.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No results yet. Run an evaluation to see the matrix.
      </div>
    )
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'bg-green-600/20 text-green-400 border-green-600/30'
    if (score >= 6) return 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30'
    return 'bg-red-600/20 text-red-400 border-red-600/30'
  }

  const getScoreBadge = (score: number) => {
    if (score >= 8) return '🟢'
    if (score >= 6) return '🟡'
    return '🔴'
  }

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-200 mb-2">
          Comprehensive Results Matrix
        </h2>
        <p className="text-sm text-gray-500">
          Test results across all models • Click to expand images
        </p>
      </div>

      {/* Color Legend */}
      <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          🟢 Excellent (≥8/10)
        </span>
        <span className="flex items-center gap-1">
          🟡 Good (6-8/10)
        </span>
        <span className="flex items-center gap-1">
          🔴 Needs Improvement (&lt;6/10)
        </span>
      </div>

      {/* Scrollable Matrix Table */}
      <div className="border-2 border-gray-800 rounded-lg overflow-hidden bg-gray-900/50">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-gray-900 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-r-2 border-gray-800 sticky left-0 bg-gray-900 z-20 min-w-[200px]">
                  Test
                </th>
                {selectedModels.map((modelId) => {
                  // Get model name from first result
                  const modelName = results[0]?.model_results.find(r => r.model_id === modelId)?.model_name || modelId

                  return (
                    <th
                      key={modelId}
                      className="px-3 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider border-r border-gray-800 min-w-[160px]"
                    >
                      <div className="truncate" title={modelName}>
                        {modelName}
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {results.map((testResult) => (
                <tr key={testResult.test_id} className="hover:bg-gray-900/30 transition-colors">
                  {/* Test Name (Sticky) */}
                  <td className="px-4 py-3 border-r-2 border-gray-800 sticky left-0 bg-gray-900/95 z-10">
                    <div className="font-semibold text-sm text-gray-200">
                      {testResult.test_name}
                    </div>
                  </td>

                  {/* Model Results */}
                  {selectedModels.map((modelId) => {
                    const modelResult = testResult.model_results.find(
                      r => r.model_id === modelId
                    )

                    const score = testResult.judge_result?.model_scores[modelId]?.score
                    const isWinner = testResult.judge_result?.winner === modelId

                    if (!modelResult || modelResult.error) {
                      return (
                        <td
                          key={modelId}
                          className="px-3 py-3 text-center border-r border-gray-800"
                        >
                          <div className="text-xs text-red-400">
                            {modelResult?.error || 'Failed'}
                          </div>
                        </td>
                      )
                    }

                    return (
                      <td
                        key={modelId}
                        className="px-3 py-3 border-r border-gray-800"
                      >
                        <div className="flex flex-col items-center gap-2">
                          {/* Score Badge */}
                          {score !== undefined && (
                            <div
                              className={`
                                px-2 py-1 rounded font-bold text-sm border
                                ${getScoreColor(score)}
                                ${isWinner ? 'ring-2 ring-amber-400' : ''}
                              `}
                            >
                              {getScoreBadge(score)} {score.toFixed(1)}/10
                              {isWinner && ' 🏆'}
                            </div>
                          )}

                          {/* Image Thumbnail */}
                          {modelResult.image_url && (
                            <button
                              onClick={() => setExpandedImage({
                                testName: testResult.test_name,
                                modelName: modelResult.model_name,
                                imageUrl: modelResult.image_url,
                                score,
                                reasoning: testResult.judge_result?.model_scores[modelId]?.reasoning,
                                generationTime: modelResult.generation_time_ms
                              })}
                              className="relative w-32 h-32 rounded overflow-hidden border-2 border-gray-700 hover:border-teal-600 transition-all group"
                            >
                              <Image
                                src={modelResult.image_url}
                                alt={`${modelResult.model_name} - ${testResult.test_name}`}
                                fill
                                className="object-cover"
                                sizes="128px"
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                                <ZoomIn className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </button>
                          )}

                          {/* Generation Time */}
                          <div className="text-xs text-gray-500">
                            {(modelResult.generation_time_ms / 1000).toFixed(1)}s
                          </div>
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expanded Image Dialog */}
      <Dialog open={!!expandedImage} onOpenChange={() => setExpandedImage(null)}>
        <DialogContent className="max-w-4xl bg-gray-900 border-gray-800">
          <DialogTitle className="text-xl font-bold text-gray-200">
            {expandedImage?.testName} - {expandedImage?.modelName}
          </DialogTitle>

          {expandedImage && (
            <div className="space-y-4">
              {/* Score and Metadata */}
              {expandedImage.score !== undefined && (
                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Judge Score</p>
                    <p className={`text-3xl font-bold ${expandedImage.score >= 8 ? 'text-green-400' : expandedImage.score >= 6 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {expandedImage.score.toFixed(1)}/10
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Generation Time</p>
                    <p className="text-lg text-gray-200">
                      {(expandedImage.generationTime / 1000).toFixed(2)}s
                    </p>
                  </div>
                </div>
              )}

              {/* Full Image */}
              <div className="relative w-full aspect-square rounded-lg overflow-hidden border-2 border-gray-800">
                <Image
                  src={expandedImage.imageUrl}
                  alt={`${expandedImage.modelName} - ${expandedImage.testName}`}
                  fill
                  className="object-contain"
                  sizes="(max-width: 896px) 100vw, 896px"
                />
              </div>

              {/* Judge Reasoning */}
              {expandedImage.reasoning && (
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <p className="text-sm text-gray-400 mb-2 font-semibold">
                    VLM Judge Analysis
                  </p>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    {expandedImage.reasoning}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
