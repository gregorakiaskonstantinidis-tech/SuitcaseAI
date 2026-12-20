import { activitiesList, initialWardrobe } from './data'
import { activityFit } from './activityFeatures'
import type { Clothing, InteractionItem, OutfitInteraction } from './types'

const firstNames = ['Avery', 'Bailey', 'Cameron', 'Charlie', 'Dakota', 'Ellis', 'Emerson', 'Finley', 'Harper', 'Jamie', 'Jordan', 'Kai', 'Logan', 'Morgan', 'Parker', 'Quinn', 'Reese', 'Riley', 'Rowan', 'Taylor']
const lastNames = ['Adams', 'Bennett', 'Brooks', 'Carter', 'Foster', 'Hayes', 'Morgan', 'Parker', 'Reed', 'Turner']
const destinations = [
  { name: 'Lisbon, Portugal', hemisphere: 'north', latitude: 38 },
  { name: 'Copenhagen, Denmark', hemisphere: 'north', latitude: 56 },
  { name: 'Kyoto, Japan', hemisphere: 'north', latitude: 35 },
  { name: 'Marrakech, Morocco', hemisphere: 'north', latitude: 32 },
  { name: 'Vancouver, Canada', hemisphere: 'north', latitude: 49 },
  { name: 'Mexico City, Mexico', hemisphere: 'north', latitude: 19 },
  { name: 'Reykjavik, Iceland', hemisphere: 'north', latitude: 64 },
  { name: 'Barcelona, Spain', hemisphere: 'north', latitude: 41 },
  { name: 'Cape Town, South Africa', hemisphere: 'south', latitude: -34 },
  { name: 'Melbourne, Australia', hemisphere: 'south', latitude: -38 },
  { name: 'Buenos Aires, Argentina', hemisphere: 'south', latitude: -35 },
  { name: 'Auckland, New Zealand', hemisphere: 'south', latitude: -37 },
  { name: 'Bangkok, Thailand', hemisphere: 'north', latitude: 14 },
  { name: 'Amsterdam, Netherlands', hemisphere: 'north', latitude: 52 },
  { name: 'New York, USA', hemisphere: 'north', latitude: 41 },
  { name: 'Rome, Italy', hemisphere: 'north', latitude: 42 },
  { name: 'Edinburgh, Scotland', hemisphere: 'north', latitude: 56 },
  { name: 'Maui, Hawaii', hemisphere: 'north', latitude: 20 },
  { name: 'Seoul, South Korea', hemisphere: 'north', latitude: 37 },
  { name: 'São Paulo, Brazil', hemisphere: 'south', latitude: -23 },
]
const stylePalettes = [
  { colors: ['Black', 'White', 'Ivory', 'Navy', 'Charcoal'], categories: ['Shirts', 'Trousers', 'Jeans', 'Shoes'] },
  { colors: ['Sage', 'Olive', 'Sand', 'Oatmeal', 'Cream'], categories: ['T-shirts', 'Shirts', 'Shorts', 'Jackets'] },
  { colors: ['Coral', 'Terracotta', 'Rust', 'Burgundy', 'Cream'], categories: ['Dresses', 'Shirts', 'Skirts', 'Shoes'] },
  { colors: ['Blue', 'Sky blue', 'Indigo', 'White', 'Navy'], categories: ['Shirts', 'Jeans', 'T-shirts', 'Shoes'] },
  { colors: ['Black', 'Lavender', 'Burgundy', 'Blue', 'Coral'], categories: ['Dresses', 'Skirts', 'Shirts', 'Shoes'] },
  { colors: ['Cream', 'Tan', 'Brown', 'Camel', 'Oatmeal'], categories: ['Trousers', 'Dresses', 'Jackets', 'Shoes'] },
  { colors: ['Navy', 'Grey', 'Black', 'Forest green', 'Blue'], categories: ['T-shirts', 'Shorts', 'Jeans', 'Shoes'] },
]
const warmColors = new Set(['White', 'Ivory', 'Cream', 'Sand', 'Oatmeal', 'Tan', 'Coral', 'Sky blue'])
const neutralColors = new Set(['Black', 'White', 'Ivory', 'Cream', 'Navy', 'Indigo', 'Sand', 'Tan', 'Oatmeal', 'Stone', 'Grey', 'Charcoal'])

function randomGenerator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]
}

function pickWeighted<T>(items: T[], random: () => number, weight: (item: T) => number): T {
  const weights = items.map((item) => Math.max(0.1, weight(item)))
  const total = weights.reduce((sum, value) => sum + value, 0)
  let target = random() * total
  for (let index = 0; index < items.length; index += 1) {
    target -= weights[index]
    if (target <= 0) return items[index]
  }
  return items[items.length - 1]
}

function seasonFor(month: number, hemisphere: string) {
  const northern = month <= 2 || month === 12 ? 'Winter'
    : month <= 5 ? 'Spring'
      : month <= 8 ? 'Summer' : 'Autumn'
  if (hemisphere === 'south') {
    return ({ Winter: 'Summer', Spring: 'Autumn', Summer: 'Winter', Autumn: 'Spring' } as const)[northern]
  }
  return northern
}

function makeWeather(latitude: number, season: string, random: () => number) {
  const temperature = Math.abs(latitude) < 23
    ? 26 + Math.round(random() * 5)
    : season === 'Summer' ? 23 + Math.round(random() * 9)
      : season === 'Winter' ? 2 + Math.round(random() * 13)
        : 12 + Math.round(random() * 12)
  const rainChance = Math.round(random() * 75)
  const category = rainChance >= 58 ? 'Rainy'
    : temperature >= 24 ? 'Warm & sunny'
      : temperature <= 14 ? 'Cool & crisp'
        : 'Mild & mixed'
  const low = temperature - 7
  const high = temperature + 3
  return {
    category,
    description: `${category} · ${low}–${high}°C · ${rainChance}% rain chance`,
    temperature,
  }
}

function eligibleItems(wardrobe: Clothing[], category: string) {
  return wardrobe.filter((item) => item.category === category)
}

function makeOutfit(wardrobe: Clothing[], activity: string, weatherCategory: string, palette: typeof stylePalettes[number], random: () => number): InteractionItem[] {
  const preferredCategories = activityFit[activity.toLowerCase()] ?? []
  const activityWeight = (item: Clothing) => preferredCategories.includes(item.category) ? 1.8 : 0.7
  const preferenceWeight = (item: Clothing, colorWeight = 2.4) => (palette.colors.includes(item.color) ? colorWeight : 1) * activityWeight(item)
  const dresses = eligibleItems(wardrobe, 'Dresses')
  const dressOccasion = /formal|nightlife|beach|relax/i.test(activity)
  const useDress = dresses.length > 0 && (dressOccasion ? random() < 0.48 : random() < 0.18)
  const items: Clothing[] = useDress
    ? [pickWeighted(dresses, random, preferenceWeight)]
    : [
      pickWeighted(wardrobe.filter((item) => ['T-shirts', 'Shirts'].includes(item.category)), random, preferenceWeight),
      pickWeighted(wardrobe.filter((item) => ['Trousers', 'Jeans', 'Shorts', 'Skirts'].includes(item.category)), random, preferenceWeight),
    ]

  const shoes = eligibleItems(wardrobe, 'Shoes')
  if (shoes.length) items.push(pickWeighted(shoes, random, (item) => preferenceWeight(item, 2)))

  const jackets = eligibleItems(wardrobe, 'Jackets')
  if (jackets.length && (weatherCategory === 'Rainy' || weatherCategory === 'Cool & crisp' || random() < 0.18)) {
    items.push(pickWeighted(jackets, random, (item) => {
      const suitable = weatherCategory === 'Rainy' ? /shell|trench|rain/i.test(item.name)
        : weatherCategory === 'Cool & crisp' ? /coat|puffer|wool|cardigan|knit/i.test(item.name)
          : true
      return (suitable ? 2.2 : 1) * (palette.colors.includes(item.color) ? 1.4 : 1) * activityWeight(item)
    }))
  }
  return items.map(({ name, category, color }) => ({ name, category, color }))
}

function likeProbability(items: InteractionItem[], activity: string, weatherCategory: string, palette: typeof stylePalettes[number], random: () => number) {
  const colorMatches = items.filter((item) => palette.colors.includes(item.color)).length
  const categoryMatches = items.filter((item) => palette.categories.includes(item.category)).length
  const colors = new Set(items.map((item) => item.color))
  const harmony = colors.size <= 1 || [...colors].some((color) => neutralColors.has(color)) ? 0.1 : -0.07
  const weatherFit = items.some((item) =>
    weatherCategory === 'Warm & sunny' ? ['Shorts', 'Dresses', 'T-shirts'].includes(item.category) || warmColors.has(item.color)
      : weatherCategory === 'Cool & crisp' ? ['Jackets', 'Trousers', 'Jeans'].includes(item.category)
        : weatherCategory === 'Rainy' ? /shell|trench|rain|water-resistant/i.test(item.name)
          : true) ? 0.1 : -0.13
  const preferredCategories = activityFit[activity.toLowerCase()] ?? []
  const activityMatchRate = items.filter((item) => preferredCategories.includes(item.category)).length / Math.max(1, items.length)
  const activitySignal = (activityMatchRate - 0.5) * 0.22
  const probability = 0.14 + colorMatches * 0.1 + categoryMatches * 0.035 + harmony + weatherFit + activitySignal + random() * 0.12
  return Math.max(0.08, Math.min(0.94, probability))
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

function generateInteractions(): OutfitInteraction[] {
  const random = randomGenerator(20260517)
  const interactions: OutfitInteraction[] = []
  for (let userIndex = 0; userIndex < 200; userIndex += 1) {
    const userName = `${firstNames[userIndex % firstNames.length]} ${lastNames[Math.floor(userIndex / firstNames.length)]}`
    const palette = stylePalettes[userIndex % stylePalettes.length]
    for (let tripIndex = 0; tripIndex < 10; tripIndex += 1) {
      const destination = pick(destinations, random)
      const year = 2022 + Math.floor(random() * 4)
      const month = 1 + Math.floor(random() * 12)
      const day = 1 + Math.floor(random() * 20)
      const duration = 3 + Math.floor(random() * 6)
      const start = new Date(Date.UTC(year, month - 1, day))
      const end = new Date(start)
      end.setUTCDate(end.getUTCDate() + duration - 1)
      const season = seasonFor(month, destination.hemisphere)
      const weather = makeWeather(destination.latitude, season, random)
      const tripActivityCount = 1 + Math.floor(random() * 3)
      const tripActivities: string[] = []
      while (tripActivities.length < tripActivityCount) {
        const activity = pick(activitiesList, random)
        if (!tripActivities.includes(activity)) tripActivities.push(activity)
      }
      const tripPeriod = `${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`
      const seenOutfits = new Set<string>()
      while (seenOutfits.size < 5) {
        const activity = tripActivities[seenOutfits.size % tripActivities.length]
        const items = makeOutfit(initialWardrobe, activity, weather.category, palette, random)
        const signature = items.map((item) => item.name).sort().join('|')
        if (seenOutfits.has(signature)) continue
        seenOutfits.add(signature)
        const probability = likeProbability(items, activity, weather.category, palette, random)
        interactions.push({
          userName,
          destination: destination.name,
          weather: weather.description,
          weatherCategory: weather.category,
          tripPeriod,
          activity,
          tripActivities,
          season,
          items,
          choice: random() < probability ? 'like' : 'dislike',
        })
      }
    }
  }
  return interactions
}

export const syntheticInteractions = generateInteractions()

export function syntheticDatasetCsv(interactions: OutfitInteraction[] = syntheticInteractions) {
  const headers = [
    'user_name',
    'destination',
    'weather',
    'weather_category',
    'selected_period',
    'activity',
    'selected_activities',
    'season',
    'outfit_recommended',
    'item_categories',
    'item_colors',
    'choice',
  ]
  const rows = interactions.map((row) => [
    row.userName,
    row.destination,
    row.weather,
    row.weatherCategory,
    row.tripPeriod,
    row.activity,
    (row.tripActivities ?? [row.activity]).join(' + '),
    row.season,
    row.items.map((item) => item.name).join(' + '),
    row.items.map((item) => item.category).join(' + '),
    row.items.map((item) => item.color).join(' + '),
    row.choice,
  ].map(csvCell).join(','))
  return [headers.join(','), ...rows].join('\n')
}

export function createOutfitInteraction(userName: string, destination: string, weather: string, tripPeriod: string, activity: string, items: Clothing[], choice: OutfitInteraction['choice'], tripActivities: string[] = [activity]): OutfitInteraction {
  const month = Number(tripPeriod.slice(5, 7)) || 6
  const hemisphere = /\b(australia|new zealand|south africa|argentina|brazil|chile|uruguay|cape town|melbourne|buenos aires|auckland|são paulo|sao paulo)\b/i.test(destination) ? 'south' : 'north'
  const weatherCategory = ['Warm & sunny', 'Cool & crisp', 'Rainy', 'Mild & mixed'].find((category) => weather.includes(category)) ?? 'Mild & mixed'
  return {
    userName,
    destination,
    weather,
    weatherCategory,
    tripPeriod,
    activity,
    tripActivities,
    season: seasonFor(month, hemisphere),
    items: items.map(({ name, category, color }) => ({ name, category, color })),
    choice,
  }
}
