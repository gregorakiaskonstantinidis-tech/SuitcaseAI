import type { InteractionItem, OutfitInteraction } from './types'
import { activitySimilarity } from './activityFeatures'

const nearestNeighborCount = 15

function seasonForPeriod(period: string, destination: string) {
  const month = Number(period.match(/\d{4}-(\d{2})/)?.[1])
  if (!month) return 'Unknown'
  const northernSeason = month <= 2 || month === 12 ? 'Winter'
    : month <= 5 ? 'Spring'
      : month <= 8 ? 'Summer' : 'Autumn'
  if (!/\b(australia|new zealand|south africa|argentina|brazil|chile|uruguay|cape town|melbourne|buenos aires|auckland|são paulo|sao paulo)\b/i.test(destination)) {
    return northernSeason
  }
  return ({ Winter: 'Summer', Spring: 'Autumn', Summer: 'Winter', Autumn: 'Spring' } as const)[northernSeason]
}

function overlap(left: string[], right: string[]) {
  const leftSet = new Set(left.map((value) => value.trim().toLowerCase()).filter(Boolean))
  const rightSet = new Set(right.map((value) => value.trim().toLowerCase()).filter(Boolean))
  if (!leftSet.size || !rightSet.size) return 0
  const common = [...leftSet].filter((value) => rightSet.has(value)).length
  return common / new Set([...leftSet, ...rightSet]).size
}

function destinationSimilarity(left: string, right: string) {
  if (left.trim().toLowerCase() === right.trim().toLowerCase()) return 1
  const leftParts = left.split(',')
  const rightParts = right.split(',')
  const leftCountry = leftParts[leftParts.length - 1]?.trim().toLowerCase()
  const rightCountry = rightParts[rightParts.length - 1]?.trim().toLowerCase()
  return leftCountry && leftCountry === rightCountry ? 0.5 : 0
}

export function createOutfitKnnScorer(
  interactions: OutfitInteraction[],
  context: { destination: string; weatherCategory: string; tripPeriod: string; activity: string; activities: string[] },
) {
  const season = seasonForPeriod(context.tripPeriod, context.destination)
  const candidates = interactions
    .filter((row) => row.weatherCategory === context.weatherCategory && row.season === season)
    .map((row) => ({
      row,
      categories: row.items.map((item) => item.category),
      colors: row.items.map((item) => item.color),
      names: row.items.map((item) => item.name),
    }))

  return (items: InteractionItem[]) => {
    if (!items.length || !candidates.length) return 0
    const categories = items.map((item) => item.category)
    const colors = items.map((item) => item.color)
    const names = items.map((item) => item.name)
    const neighbors = candidates.map((candidate) => {
      const { row } = candidate
      const similarity = 2.5
        + 1.25
        + activitySimilarity(row.activity, context.activity) * 2.5
        + overlap(row.tripActivities ?? [row.activity], context.activities) * 1.5
        + destinationSimilarity(row.destination, context.destination) * 1.5
        + overlap(categories, candidate.categories) * 2.5
        + overlap(colors, candidate.colors) * 2
        + overlap(names, candidate.names) * 4
      return { row, similarity }
    }).sort((left, right) => right.similarity - left.similarity).slice(0, nearestNeighborCount)

    let weightedLikes = 0
    let totalWeight = 0
    neighbors.forEach(({ row, similarity }) => {
      const weight = similarity ** 2
      weightedLikes += (row.choice === 'like' ? 1 : 0) * weight
      totalWeight += weight
    })
    if (!totalWeight) return 0
    return (weightedLikes / totalWeight - 0.5) * 12
  }
}
