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

type FeatureMask = {
  words: Uint32Array
  size: number
}

function createFeatureIndex(rows: OutfitInteraction[], getValues: (row: OutfitInteraction) => string[]) {
  const index = new Map<string, number>()
  rows.forEach((row) => getValues(row).forEach((value) => {
    const normalized = value.trim().toLowerCase()
    if (normalized && !index.has(normalized)) index.set(normalized, index.size)
  }))
  return { index, wordCount: Math.max(1, Math.ceil(index.size / 32)) }
}

function createFeatureMask(values: string[], index: Map<string, number>, wordCount: number): FeatureMask {
  const words = new Uint32Array(wordCount)
  const uniqueValues = new Set(values.map((value) => value.trim().toLowerCase()).filter(Boolean))
  uniqueValues.forEach((value) => {
    const position = index.get(value)
    if (position !== undefined) words[position >>> 5] |= 1 << (position & 31)
  })
  return { words, size: uniqueValues.size }
}

function bitCount(value: number) {
  value -= (value >>> 1) & 0x55555555
  value = (value & 0x33333333) + ((value >>> 2) & 0x33333333)
  return (((value + (value >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24
}

function featureOverlap(left: FeatureMask, right: FeatureMask) {
  if (!left.size || !right.size) return 0
  let common = bitCount(left.words[0] & right.words[0])
  if (left.words.length > 1) common += bitCount(left.words[1] & right.words[1])
  for (let index = 2; index < left.words.length; index += 1) common += bitCount(left.words[index] & right.words[index])
  return common / (left.size + right.size - common)
}

function destinationSimilarity(left: string, right: string) {
  if (left.trim().toLowerCase() === right.trim().toLowerCase()) return 1
  const leftParts = left.split(',')
  const rightParts = right.split(',')
  const leftCountry = leftParts[leftParts.length - 1]?.trim().toLowerCase()
  const rightCountry = rightParts[rightParts.length - 1]?.trim().toLowerCase()
  return leftCountry && leftCountry === rightCountry ? 0.5 : 0
}

type Candidate = {
  row: OutfitInteraction
  categories: FeatureMask
  colors: FeatureMask
  names: FeatureMask
  baseSimilarity: number
}

export function createOutfitKnnScorer(
  interactions: OutfitInteraction[],
  context: { destination: string; weatherCategory: string; tripPeriod: string; activity: string; activities: string[] },
) {
  const season = seasonForPeriod(context.tripPeriod, context.destination)
  const contextActivities = context.activities.map((value) => value.trim().toLowerCase()).filter(Boolean)
  const contextActivitySet = new Set(contextActivities)
  const rows = interactions.filter((row) => row.weatherCategory === context.weatherCategory && row.season === season)
  const categoryFeatures = createFeatureIndex(rows, (row) => row.items.map((item) => item.category))
  const colorFeatures = createFeatureIndex(rows, (row) => row.items.map((item) => item.color))
  const nameFeatures = createFeatureIndex(rows, (row) => row.items.map((item) => item.name))
  const candidates = rows.map((row): Candidate => {
    const rowActivities = (row.tripActivities ?? [row.activity]).map((value) => value.trim().toLowerCase()).filter(Boolean)
    const activitySet = new Set(rowActivities)
    let commonActivities = 0
    activitySet.forEach((activity) => {
      if (contextActivitySet.has(activity)) commonActivities += 1
    })
    const activityUnion = activitySet.size + contextActivitySet.size - commonActivities
    return {
      row,
      categories: createFeatureMask(row.items.map((item) => item.category), categoryFeatures.index, categoryFeatures.wordCount),
      colors: createFeatureMask(row.items.map((item) => item.color), colorFeatures.index, colorFeatures.wordCount),
      names: createFeatureMask(row.items.map((item) => item.name), nameFeatures.index, nameFeatures.wordCount),
      baseSimilarity: 3.75
        + activitySimilarity(row.activity, context.activity) * 2.5
        + (activityUnion ? commonActivities / activityUnion : 0) * 1.5
        + destinationSimilarity(row.destination, context.destination) * 1.5,
    }
  })

  return (items: InteractionItem[]) => {
    if (!items.length || !candidates.length) return 0
    const categories = createFeatureMask(items.map((item) => item.category), categoryFeatures.index, categoryFeatures.wordCount)
    const colors = createFeatureMask(items.map((item) => item.color), colorFeatures.index, colorFeatures.wordCount)
    const names = createFeatureMask(items.map((item) => item.name), nameFeatures.index, nameFeatures.wordCount)
    const neighbors: Array<{ row: OutfitInteraction; similarity: number }> = []
    for (const candidate of candidates) {
      const similarity = candidate.baseSimilarity
        + featureOverlap(categories, candidate.categories) * 2.5
        + featureOverlap(colors, candidate.colors) * 2
        + featureOverlap(names, candidate.names) * 4
      if (neighbors.length === nearestNeighborCount && similarity <= neighbors[neighbors.length - 1].similarity) continue
      let index = neighbors.length
      while (index > 0 && neighbors[index - 1].similarity < similarity) index -= 1
      if (neighbors.length < nearestNeighborCount) {
        neighbors.push({ row: candidate.row, similarity })
      } else {
        for (let neighborIndex = nearestNeighborCount - 1; neighborIndex > index; neighborIndex -= 1) {
          neighbors[neighborIndex] = neighbors[neighborIndex - 1]
        }
        neighbors[index] = { row: candidate.row, similarity }
      }
    }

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
