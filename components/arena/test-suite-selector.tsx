'use client'

import React from 'react'
import { Check, X, Info, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  ALL_TESTS,
  VECTOR_INFO,
  getTestsByVector,
  getVectorATests,
  getVectorBTests,
  getVectorCTests,
  getVectorDTests,
  getAllTestIds,
  getQuickTestSuite,
  isTestCompatibleWithModel,
  type VectorType
} from '@/lib/tests'
import { getModelById, type ModelDefinition } from '@/lib/models'
import { estimateCost, estimateRuntime } from '@/lib/models'

interface TestSuiteSelectorProps {
  selectedTests: string[]
  onToggleTest: (testId: string) => void
  selectedModels: string[]
  mode: 'text-to-image' | 'image-edit'
}

export function TestSuiteSelector({
  selectedTests,
  onToggleTest,
  selectedModels,
  mode
}: TestSuiteSelectorProps) {
  const vectors: VectorType[] = ['consistency', 'detail', 'text', 'synthesis']

  const handleSelectVector = (vector: VectorType) => {
    const vectorTests = getTestsByVector(vector)
    const vectorTestIds = vectorTests.map(t => t.id)

    // If all tests in vector are selected, deselect them
    const allSelected = vectorTestIds.every(id => selectedTests.includes(id))

    if (allSelected) {
      vectorTestIds.forEach(id => {
        if (selectedTests.includes(id)) {
          onToggleTest(id)
        }
      })
    } else {
      // Select all tests in vector
      vectorTestIds.forEach(id => {
        if (!selectedTests.includes(id)) {
          onToggleTest(id)
        }
      })
    }
  }

  const handleSelectAll = () => {
    const allIds = getAllTestIds()
    allIds.forEach(id => {
      if (!selectedTests.includes(id)) {
        onToggleTest(id)
      }
    })
  }

  const handleSelectNone = () => {
    selectedTests.forEach(id => onToggleTest(id))
  }

  const handleQuickTest = () => {
    handleSelectNone()
    getQuickTestSuite().forEach(id => onToggleTest(id))
  }

  // Get models with their capabilities for compatibility checking
  const models = selectedModels
    .map(id => getModelById(id, mode))
    .filter(Boolean) as ModelDefinition[]

  const modelCapabilities = models.flatMap(m => m.capabilities || [])

  // Calculate estimates
  const estimatedCost = selectedModels.length > 0 && selectedTests.length > 0
    ? estimateCost(selectedModels.length, selectedTests.length, mode)
    : 0

  const estimatedTime = selectedModels.length > 0 && selectedTests.length > 0
    ? estimateRuntime(selectedModels, selectedTests.length, mode)
    : 0

  return (
    <div className="space-y-4">
      {/* Header with selection info and quick actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">
            <span className="text-teal-400 font-semibold">{selectedTests.length}</span>
            /{ALL_TESTS.length} tests selected
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleQuickTest}
            className="text-xs text-gray-400 hover:text-teal-400"
          >
            Quick (4 tests)
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleSelectAll}
            className="text-xs text-gray-400 hover:text-gray-200"
          >
            All (9 tests)
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleSelectNone}
            className="text-xs text-gray-400 hover:text-red-400"
            disabled={selectedTests.length === 0}
          >
            <X className="w-3 h-3 mr-1" />
            Clear
          </Button>
        </div>
      </div>

      {/* Estimates */}
      {selectedModels.length > 0 && selectedTests.length > 0 && (
        <div className="grid grid-cols-2 gap-3 p-3 bg-gray-900/50 border border-gray-800 rounded-lg">
          <div>
            <p className="text-xs text-gray-500 mb-1">Estimated Runtime</p>
            <p className="text-lg font-semibold text-gray-200">
              {Math.floor(estimatedTime / 60)}m {Math.floor(estimatedTime % 60)}s
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Estimated Cost</p>
            <p className="text-lg font-semibold text-gray-200">
              ${estimatedCost.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Test grid organized by vector */}
      <div className="space-y-6 max-h-[600px] overflow-y-auto">
        {vectors.map(vector => {
          const vectorTests = getTestsByVector(vector)
          const vectorInfo = VECTOR_INFO[vector]
          const selectedInVector = vectorTests.filter(t => selectedTests.includes(t.id)).length
          const allVectorSelected = selectedInVector === vectorTests.length

          return (
            <div key={vector} className="space-y-3">
              {/* Vector header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-1 h-8 rounded-full"
                    style={{ backgroundColor: vectorInfo.color }}
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-gray-200">
                      {vectorInfo.name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {vectorInfo.description}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleSelectVector(vector)}
                  className="text-xs"
                  style={{
                    color: allVectorSelected ? vectorInfo.color : '#9ca3af'
                  }}
                >
                  {allVectorSelected ? (
                    <>
                      <Check className="w-3 h-3 mr-1" />
                      {selectedInVector}/{vectorTests.length}
                    </>
                  ) : (
                    <>
                      {selectedInVector}/{vectorTests.length}
                    </>
                  )}
                </Button>
              </div>

              {/* Test cards */}
              <div className="grid gap-2">
                {vectorTests.map(test => {
                  const isSelected = selectedTests.includes(test.id)
                  const isCompatible = isTestCompatibleWithModel(test, modelCapabilities)
                  const hasCompatibilityIssue = selectedModels.length > 0 && !isCompatible

                  return (
                    <button
                      key={test.id}
                      onClick={() => onToggleTest(test.id)}
                      className={`
                        relative p-4 rounded-lg border-2 transition-all text-left
                        ${isSelected
                          ? 'border-opacity-100 shadow-lg'
                          : 'bg-gray-900/50 border-gray-800 hover:border-gray-700'
                        }
                        ${hasCompatibilityIssue ? 'opacity-60' : ''}
                      `}
                      style={{
                        backgroundColor: isSelected ? `${vectorInfo.color}10` : undefined,
                        borderColor: isSelected ? vectorInfo.color : undefined,
                        boxShadow: isSelected ? `0 0 20px ${vectorInfo.color}20` : undefined
                      }}
                    >
                      <div className="flex items-start gap-3">
                        {/* Checkbox */}
                        <div
                          className="w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5"
                          style={{
                            backgroundColor: isSelected ? vectorInfo.color : 'transparent',
                            borderColor: isSelected ? vectorInfo.color : '#374151'
                          }}
                        >
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>

                        <div className="flex-1 min-w-0">
                          {/* Test name and difficulty */}
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-sm text-gray-200">
                              {test.name}
                            </h4>
                            <span
                              className={`
                                px-1.5 py-0.5 rounded text-xs font-medium
                                ${test.difficulty === 'easy' ? 'bg-green-600/20 text-green-400' : ''}
                                ${test.difficulty === 'medium' ? 'bg-yellow-600/20 text-yellow-400' : ''}
                                ${test.difficulty === 'hard' ? 'bg-orange-600/20 text-orange-400' : ''}
                                ${test.difficulty === 'extreme' ? 'bg-red-600/20 text-red-400' : ''}
                              `}
                            >
                              {test.difficulty}
                            </span>
                          </div>

                          {/* Description */}
                          <p className="text-xs text-gray-500 mb-2">
                            {test.description}
                          </p>

                          {/* Prompt preview */}
                          <details className="text-xs text-gray-600 group">
                            <summary className="cursor-pointer hover:text-gray-400 transition-colors flex items-center gap-1">
                              <Info className="w-3 h-3" />
                              View prompt
                            </summary>
                            <p className="mt-2 p-2 bg-black/30 rounded border border-gray-800 text-gray-400">
                              {test.prompt}
                            </p>
                          </details>

                          {/* Compatibility warning */}
                          {hasCompatibilityIssue && (
                            <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-400">
                              <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                              <span>
                                Some selected models may not fully support this test
                                (requires: {test.requiredCapabilities?.join(', ')})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
