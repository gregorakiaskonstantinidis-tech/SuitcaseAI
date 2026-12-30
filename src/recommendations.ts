import type { Clothing, LearningProfile, Outfit, OutfitInteraction, OutfitSuggestion, PackingItem, Trip } from './types'
import { defaultChecklist } from './data'
import { learnedItemScore, initialLearningProfile } from './learning'
import { createOutfitKnnScorer } from './knn'
import { activityFit } from './activityFeatures'
import { syntheticInteractions } from './syntheticDataset'

const topCategories = new Set(['T-shirts', 'Shirts', 'Cover-ups'])
const bottomCategories = new Set(['Trousers', 'Jeans', 'Shorts', 'Skirts'])

function activityScore(item: Clothing, activities: string[]) {
  const category = item.category
  const text = `${item.name} ${category}`.toLowerCase()
  const activityTags = item.activityTags?.map((activity) => activity.toLowerCase()) ?? []
  return activities.reduce((score, activity) => {
    const key = activity.toLowerCase()
    if (activityTags.length) return score + (activityTags.includes(key) ? 5 : -1)
    const match = Object.keys(activityFit).find((knownActivity) => key.includes(knownActivity) || knownActivity.includes(key))
    if (match) return score + (activityFit[match].includes(category) ? 3 : 0)
    if (/business|meeting|formal|office|interview/.test(text)) return score + (/business|formal|dinner/.test(key) ? 3 : 0)
    if (/sport|hiking|trail|active/.test(text)) return score + (/sport|hiking|outdoor/.test(key) ? 3 : 0)
    if (/swim|beach|linen|short/.test(text)) return score + (/beach|relax|warm/.test(key) ? 2 : 0)
    return score + (['T-shirts', 'Shirts', 'Jeans', 'Trousers', 'Shoes'].includes(category) ? 1 : 0)
  }, 0)
}

function weatherScore(item: Clothing, weather: string) {
  const name = item.name.toLowerCase()
  if (weather === 'Warm & sunny') {
    if (['Shorts', 'Dresses', 'T-shirts', 'Swimwear', 'Cover-ups'].includes(item.category) || /linen|lightweight|cotton/.test(name)) return 3
    if (item.category === 'Jackets' || /wool|heavy|winter/.test(name)) return -3
    return 1
  }
  if (weather === 'Cool & crisp') {
    if (['Jackets', 'Trousers', 'Jeans'].includes(item.category)) return 4
    if (['Shorts', 'Swimwear'].includes(item.category)) return -3
    return 1
  }
  if (weather === 'Rainy') {
    if (item.category === 'Jackets' || /waterproof|rain|boot/i.test(name)) return 4
    if (['Shorts', 'Swimwear'].includes(item.category)) return -2
    return 1
  }
  return 2
}

function colorHarmony(items: Clothing[]) {
  const colors = new Set(items.map((item) => item.color.toLowerCase()))
  if (colors.size < 2) return 1
  const neutrals = ['black', 'white', 'ivory', 'cream', 'navy', 'indigo', 'sand', 'tan', 'oatmeal', 'stone', 'grey', 'gray']
  return [...colors].filter((color) => neutrals.some((neutral) => color.includes(neutral))).length > 0 ? 2 : 0
}

function itemScore(item: Clothing, activities: string[], weather: string, learning: LearningProfile) {
  return activityScore(item, activities) + weatherScore(item, weather) + learnedItemScore(item, learning)
}

function estimatedLitres(item: Clothing) {
  if (item.category === 'Shoes') return 2.2
  if (item.category === 'Jackets') return 3.5
  if (item.category === 'Dresses') return 1.6
  if (item.category === 'Swimwear' || item.category === 'Cover-ups') return 0.6
  if (bottomCategories.has(item.category)) return 1.2
  if (item.category === 'Accessories') return 0.6
  return 0.7
}

export function recommendOutfits(
  wardrobe: Clothing[],
  trip: Pick<Trip, 'activities' | 'preferences' | 'weather' | 'weatherEstimate' | 'destination' | 'departure' | 'returnDate'>,
  learning: LearningProfile = initialLearningProfile,
  bagCapacity = 38,
  interactions: OutfitInteraction[] = syntheticInteractions,
): Outfit[] {
  const count = Math.max(1, Math.min(trip.preferences.outfitCount, 8))
  const activities = trip.activities.length ? trip.activities : ['Sightseeing']
  const scoreWithNeighbors = new Map(activities.map((activity) => [activity, createOutfitKnnScorer(interactions, {
    destination: trip.destination,
    weatherCategory: trip.weather,
    tripPeriod: `${trip.departure} to ${trip.returnDate}`,
    activity,
    activities,
  })]))
  const tops = wardrobe.filter((item) => topCategories.has(item.category))
  const bottoms = wardrobe.filter((item) => bottomCategories.has(item.category))
  const dresses = wardrobe.filter((item) => item.category === 'Dresses')
  const swimwear = wardrobe.filter((item) => item.category === 'Swimwear')
  const coverUps = wardrobe.filter((item) => item.category === 'Cover-ups')
  const shoes = wardrobe.filter((item) => item.category === 'Shoes')
  const candidates: Array<{ items: Clothing[]; activity: string; score: number; hybridActivity?: string }> = []
  const coldTrip = (trip.weatherEstimate?.minTemp ?? Number.POSITIVE_INFINITY) <= 8
  const jackets = wardrobe.filter((item) => item.category === 'Jackets')
  const weatherLayer = trip.weather === 'Rainy'
    ? jackets.find((item) => /waterproof|rain|trench/i.test(item.name))
    : coldTrip
      ? jackets.find((item) => /puffer|wool|heavy|winter|insulated|coat/i.test(item.name))
      : trip.weather === 'Cool & crisp'
        ? [...jackets].sort((a, b) => weatherScore(b, trip.weather) - weatherScore(a, trip.weather))[0]
        : undefined
  const combinations: Clothing[][] = tops.length && bottoms.length
    ? tops.flatMap((top) => bottoms.flatMap((bottom) => shoes.length
      ? shoes.map((shoe) => [top, bottom, shoe])
      : [[top, bottom]]))
    : dresses.length
      ? dresses.flatMap((dress) => shoes.length ? shoes.map((shoe) => [dress, shoe]) : [[dress]])
      : tops.length
        ? tops.flatMap((top) => shoes.length ? shoes.map((shoe) => [top, shoe]) : [[top]])
        : bottoms.flatMap((bottom) => shoes.length ? shoes.map((shoe) => [bottom, shoe]) : [[bottom]])

  if (swimwear.length) {
    const beachShoes: Array<Clothing | undefined> = shoes.length ? shoes : [undefined]
    const beachCoverUps: Array<Clothing | undefined> = coverUps.length ? coverUps : [undefined]
    combinations.push(...swimwear.flatMap((swimsuit) =>
      beachCoverUps.flatMap((coverUp) => beachShoes.map((shoe) =>
        [swimsuit, coverUp, shoe].filter((item): item is Clothing => Boolean(item)),
      )),
    ))
  }

  for (const items of combinations) {
    if (new Set(items.map((item) => item.id)).size !== items.length) continue
    for (const activity of activities) {
      const score = items.reduce((total, item) => total + itemScore(item, [activity], trip.weather, learning), 0)
        + colorHarmony(items)
        + (scoreWithNeighbors.get(activity)?.(weatherLayer && !items.some((item) => item.id === weatherLayer.id) ? [...items, weatherLayer] : items) ?? 0)
      const hybridActivity = activities.find((other) => other !== activity && items.reduce((total, item) => total + activityScore(item, [other]), 0) >= 5)
      candidates.push({ items, activity, score: score + (hybridActivity ? 2 : 0), hybridActivity })
    }
  }

  const selected: typeof candidates = []
  const used = new Set<string>()
  const packedItems = new Set<string>()
  const clothingSpaceBudget = Math.max(4, bagCapacity * 0.68)
  let estimatedClothingSpace = 0
  const rankedCandidates = [...candidates].sort((a, b) => b.score - a.score)
  while (selected.length < count) {
    const available = rankedCandidates.filter(({ items }) => {
      const comboKey = items.map((item) => item.id).sort().join('|')
      if (used.has(comboKey)) return false
      const addedSpace = items.filter((item) => !packedItems.has(item.id)).reduce((space, item) => space + estimatedLitres(item), 0)
      return estimatedClothingSpace + addedSpace <= clothingSpaceBudget
    })
    const reusePenalty = trip.preferences.reuse ? 0 : 4
    const candidate = available.sort((a, b) => {
      const adjusted = (outfit: typeof a) => outfit.score - outfit.items.reduce((score, item) =>
        score + (selected.some((previous) => previous.items.some((previousItem) => previousItem.id === item.id)) ? reusePenalty : 0), 0)
      return adjusted(b) - adjusted(a)
    })[0] ?? rankedCandidates[selected.length % Math.max(1, rankedCandidates.length)] ?? {
      items: [],
      activity: activities[selected.length % activities.length],
      score: 0,
    }
    used.add(candidate.items.map((item) => item.id).sort().join('|'))
    selected.push(candidate)
    candidate.items.forEach((item) => {
      if (packedItems.has(item.id)) return
      packedItems.add(item.id)
      estimatedClothingSpace += estimatedLitres(item)
    })
  }

  return selected.map(({ items: baseItems, activity, hybridActivity }, index) => {
    const items = weatherLayer && !baseItems.some((item) => item.id === weatherLayer.id)
      ? [...baseItems, weatherLayer]
      : baseItems
    const suggestions = recommendMissingItems(items, wardrobe, trip.weather, trip.weatherEstimate?.minTemp)
    const dress = items.find((item) => item.category === 'Dresses')
    const top = items.find((item) => topCategories.has(item.category))
    const bottom = items.find((item) => bottomCategories.has(item.category))
    const isHybrid = trip.preferences.hybrid && Boolean(hybridActivity)
    return {
      id: `outfit-${index + 1}`,
      name: dress?.name ?? `${top?.color ?? 'Easy'} + ${bottom?.color ?? 'everyday'}`,
      occasion: activity,
      items,
      suggestions,
      hybrid: isHybrid,
      note: isHybrid ? `A versatile match for ${activity.toLowerCase()} and ${hybridActivity?.toLowerCase()}.` : undefined,
      reason: `Matched to ${activity.toLowerCase()}, ${trip.weather.toLowerCase()} weather, and ${learning.feedbackCount ? 'your past outfit ratings' : 'versatile pieces in your wardrobe'}.${suggestions.length ? ` Recommended to take: ${suggestions.map((suggestion) => suggestion.name).join(', ')}.` : ''}`,
    }
  })
}

export function recommendMissingItems(items: Clothing[], wardrobe: Clothing[], weather: string, minTemp?: number): OutfitSuggestion[] {
  const suggestions: OutfitSuggestion[] = []
  const hasDress = wardrobe.some((item) => item.category === 'Dresses')
  const hasTop = wardrobe.some((item) => topCategories.has(item.category))
  const hasBottom = wardrobe.some((item) => bottomCategories.has(item.category))
  const hasShoes = wardrobe.some((item) => item.category === 'Shoes')

  if (!hasTop && !hasDress) {
    suggestions.push({
      name: weather === 'Warm & sunny' ? 'Lightweight breathable top' : 'Versatile top',
      category: 'Tops',
      reason: 'complete the outfit with a comfortable top',
    })
  }
  if (!hasBottom && !hasDress) {
    suggestions.push({
      name: weather === 'Warm & sunny' ? 'Lightweight bottoms' : 'Comfortable trousers',
      category: 'Bottoms',
      reason: 'complete the outfit with a suitable bottom layer',
    })
  }
  if (!hasShoes) {
    suggestions.push({
      name: 'Comfortable walking shoes',
      category: 'Shoes',
      reason: 'make the look practical for getting around',
    })
  }

  if (weather === 'Rainy' && !items.some((item) => item.category === 'Jackets' && /waterproof|rain|trench/i.test(item.name))) {
    suggestions.push({ name: 'Waterproof jacket', category: 'Outerwear', reason: 'help keep you dry in rainy weather' })
  }
  if (minTemp !== undefined && minTemp <= 8 && !items.some((item) => item.category === 'Jackets' && /puffer|wool|heavy|winter|insulated|coat/i.test(item.name))) {
    suggestions.push({ name: 'Puffer jacket', category: 'Outerwear', reason: 'provide warmth in the colder forecast' })
  } else if (weather === 'Cool & crisp' && !items.some((item) => item.category === 'Jackets')) {
    suggestions.push({ name: 'Warm jacket', category: 'Outerwear', reason: 'add a warm layer for cool weather' })
  }

  return suggestions
}

export function recommendPacking(wardrobe: Clothing[], outfits: Outfit[], days: number, laundry: boolean, _weather = 'Mild & mixed'): PackingItem[] {
  const recommendedIds = new Set(outfits.flatMap((outfit) => outfit.items.map((item) => item.id)))
  const clothing: PackingItem[] = [...recommendedIds].flatMap((id) => {
    const item = wardrobe.find((entry) => entry.id === id)
    if (!item) return []
    return [{ id: `wardrobe-${item.id}`, name: item.name, category: item.category, quantity: 1, packed: false, wardrobeId: item.id }]
  })
  const suggestions = new Map<string, OutfitSuggestion>()
  outfits.forEach((outfit) => outfit.suggestions?.forEach((suggestion) => {
    suggestions.set(suggestion.name, suggestion)
  }))
  const recommendedClothing: PackingItem[] = [...suggestions.values()].map((suggestion) => ({
    id: `recommended-${suggestion.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: suggestion.name,
    category: 'Recommended for this trip',
    quantity: 1,
    packed: false,
    recommendationReason: suggestion.reason,
  }))
  const basics = defaultChecklist(days).filter((item) => item.category === 'Clothing basics')
  const multiplier = laundry ? 0.6 : 1
  return [
    ...clothing,
    ...recommendedClothing,
    ...basics.map((item) => ({ ...item, quantity: Math.max(1, Math.ceil(item.quantity * multiplier)) })),
  ]
}

export function usageEstimate(packing: PackingItem[], capacity: number) {
  const estimatedLitres = packing.reduce((total, item) => {
    if (item.wardrobeId || item.recommendationReason) return total + item.quantity * 3.8
    if (item.category === 'Clothing basics') {
      const basicVolume = item.id === 'sleepwear' ? 1.2 : item.id === 'underwear' || item.id === 'socks' ? 0.22 : 0.7
      return total + item.quantity * basicVolume
    }
    return total + item.quantity * 0.7
  }, 0)
  return Math.min(96, Math.round((estimatedLitres / Math.max(capacity, 1)) * 100))
}
