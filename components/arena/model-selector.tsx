'use client'

import React from 'react'
import { Check, X, Sparkles, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  ALL_MODELS,
  getModelById,
  getRecommendedModels,
  getPremiumModels,
  type ModelDefinition
} from '@/lib/models'

interface ModelSelectorProps {
  mode: 'text-to-image' | 'image-edit'
  selectedModels: string[]
  onToggleModel: (modelId: string) => void
  maxModels?: number
}

export function ModelSelector({
  mode,
  selectedModels,
  onToggleModel,
  maxModels = 10
}: ModelSelectorProps) {
  const models = Object.values(ALL_MODELS[mode])
  const recommendedModels = getRecommendedModels(mode)
  const premiumModels = getPremiumModels(mode)

  const handleSelectAll = () => {
    const allIds = models.map(m => m.id)
    allIds.forEach(id => {
      if (!selectedModels.includes(id)) {
        onToggleModel(id)
      }
    })
  }

  const handleSelectNone = () => {
    selectedModels.forEach(id => onToggleModel(id))
  }

  const handleSelectRecommended = () => {
    handleSelectNone()
    recommendedModels.forEach(id => onToggleModel(id))
  }

  const handleSelectPremium = () => {
    handleSelectNone()
    premiumModels.forEach(id => onToggleModel(id))
  }

  const isMaxReached = selectedModels.length >= maxModels

  // Group models by family for better organization
  const modelsByFamily = models.reduce((acc, model) => {
    if (!acc[model.family]) {
      acc[model.family] = []
    }
    acc[model.family].push(model)
    return acc
  }, {} as Record<string, ModelDefinition[]>)

  return (
    <div className="space-y-4">
      {/* Header with selection info and quick actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">
            <span className="text-teal-400 font-semibold">{selectedModels.length}</span>
            /{models.length} selected
          </span>
          {selectedModels.length > 5 && (
            <span className="text-xs text-amber-400 flex items-center gap-1">
              <span className="text-amber-400">⚠</span>
              Large comparison may be slow
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleSelectRecommended}
            className="text-xs text-gray-400 hover:text-teal-400"
          >
            <Sparkles className="w-3 h-3 mr-1" />
            Recommended
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleSelectPremium}
            className="text-xs text-gray-400 hover:text-amber-400"
          >
            <Zap className="w-3 h-3 mr-1" />
            Premium
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleSelectAll}
            className="text-xs text-gray-400 hover:text-gray-200"
          >
            Select All
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleSelectNone}
            className="text-xs text-gray-400 hover:text-red-400"
            disabled={selectedModels.length === 0}
          >
            <X className="w-3 h-3 mr-1" />
            Clear
          </Button>
        </div>
      </div>

      {/* Quick selection chips for selected models */}
      {selectedModels.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-2 border-b border-gray-800">
          {selectedModels.map(id => {
            const model = getModelById(id, mode)
            if (!model) return null
            return (
              <button
                key={id}
                onClick={() => onToggleModel(id)}
                className="px-3 py-1 bg-teal-600/20 border border-teal-600 rounded-md text-xs text-teal-300 hover:bg-teal-600/30 transition-colors flex items-center gap-1.5"
              >
                {model.name}
                <X className="w-3 h-3" />
              </button>
            )
          })}
        </div>
      )}

      {/* Model grid grouped by family */}
      <div className="space-y-4 max-h-[500px] overflow-y-auto">
        {Object.entries(modelsByFamily).map(([family, familyModels]) => (
          <div key={family} className="space-y-2">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {family}
            </h4>
            <div className="grid gap-2">
              {familyModels.map(model => {
                const isSelected = selectedModels.includes(model.id)
                const canSelect = !isMaxReached || isSelected
                const isRecommended = recommendedModels.includes(model.id)

                return (
                  <button
                    key={model.id}
                    onClick={() => canSelect && onToggleModel(model.id)}
                    disabled={!canSelect}
                    className={`
                      relative p-4 rounded-lg border-2 transition-all text-left
                      ${isSelected
                        ? 'bg-teal-600/10 border-teal-600 shadow-lg shadow-teal-600/20'
                        : 'bg-gray-900/50 border-gray-800 hover:border-gray-700'
                      }
                      ${!canSelect ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                    `}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <div
                            className={`
                              w-5 h-5 rounded border-2 flex items-center justify-center
                              ${isSelected
                                ? 'bg-teal-600 border-teal-600'
                                : 'border-gray-700'
                              }
                            `}
                          >
                            {isSelected && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <h3 className="font-semibold text-sm text-gray-200">
                            {model.name}
                          </h3>
                          {isRecommended && (
                            <span className="text-xs text-teal-400 flex items-center gap-0.5">
                              <Sparkles className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-500 font-mono mb-2">
                          {model.falId}
                        </p>

                        <div className="flex items-center gap-3 text-xs">
                          {/* Tier badge */}
                          <span
                            className={`
                              px-2 py-0.5 rounded font-medium
                              ${model.tier === 'premium'
                                ? 'bg-amber-600/20 text-amber-400 border border-amber-600/30'
                                : model.tier === 'standard'
                                ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
                                : 'bg-purple-600/20 text-purple-400 border border-purple-600/30'
                              }
                            `}
                          >
                            {model.tier}
                          </span>

                          {/* Quality rating */}
                          {model.qualityRating && (
                            <span className="text-amber-400">
                              {'⭐'.repeat(model.qualityRating)}
                            </span>
                          )}

                          {/* Speed indicator */}
                          {model.avgSpeed && (
                            <span className="text-gray-500">
                              ~{(model.avgSpeed / 1000).toFixed(1)}s
                            </span>
                          )}
                        </div>

                        {/* Capabilities */}
                        {model.capabilities && model.capabilities.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {model.capabilities.slice(0, 3).map(cap => (
                              <span
                                key={cap}
                                className="px-1.5 py-0.5 bg-gray-800 text-gray-400 rounded text-xs"
                              >
                                {cap}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Warning for max selection */}
      {isMaxReached && (
        <div className="p-3 bg-amber-600/10 border border-amber-600/30 rounded-lg">
          <p className="text-xs text-amber-400">
            Maximum of {maxModels} models can be compared at once. Deselect a model to choose another.
          </p>
        </div>
      )}
    </div>
  )
}
