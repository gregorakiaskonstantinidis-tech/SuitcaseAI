import { activitiesList, initialWardrobe } from './data'
import { cityDestinations } from './cityDestinations'
import { activityFit } from './activityFeatures'
import type { Clothing, InteractionItem, OutfitInteraction } from './types'

const firstNames = ['Avery', 'Bailey', 'Cameron', 'Charlie', 'Dakota', 'Ellis', 'Emerson', 'Finley', 'Harper', 'Jamie', 'Jordan', 'Kai', 'Logan', 'Morgan', 'Parker', 'Quinn', 'Reese', 'Riley', 'Rowan', 'Taylor']
const lastNames = ['Adams', 'Bennett', 'Brooks', 'Carter', 'Foster', 'Hayes', 'Morgan', 'Parker', 'Reed', 'Turner']
const stylePalettes = [
  { colors: ['Black', 'White', 'Ivory', 'Navy', 'Charcoal'] },
  { colors: ['Sage', 'Olive', 'Sand', 'Oatmeal', 'Cream'] },
  { colors: ['Coral', 'Terracotta', 'Rust', 'Burgundy', 'Cream'] },
  { colors: ['Blue', 'Sky blue', 'Indigo', 'White', 'Navy'] },
  { colors: ['Black', 'Lavender', 'Burgundy', 'Blue', 'Coral'] },
  { colors: ['Cream', 'Tan', 'Brown', 'Camel', 'Oatmeal'] },
  { colors: ['Navy', 'Grey', 'Black', 'Forest green', 'Blue'] },
]

function randomGenerator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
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

function makeOutfit(wardrobe: Clothing[], activity: string, weatherCategory: string, palette: typeof stylePalettes[number], random: () => number, excludeActivity?: string): InteractionItem[] {
  const activityKey = activity.toLowerCase()
  const excludedActivityKey = excludeActivity?.toLowerCase()
  const preferredCategories = activityFit[activityKey] ?? []
  const activityWeight = (item: Clothing) => {
    const tags = item.activityTags?.map((tag) => tag.toLowerCase()) ?? []
    if (tags.length) return tags.includes(activityKey) ? 4 : 0.1
    return preferredCategories.includes(item.category) ? 1.8 : 0.7
  }
  const preferenceWeight = (item: Clothing, colorWeight = 2.4) => (palette.colors.includes(item.color) ? colorWeight : 1) * activityWeight(item)
  const choose = (items: Clothing[], colorWeight = 2.4) => {
    const compatibleItems = items.filter((item) => !excludedActivityKey || !item.activityTags?.some((tag) => tag.toLowerCase() === excludedActivityKey))
    const availableItems = compatibleItems.length ? compatibleItems : items
    const activityItems = availableItems.filter((item) => item.activityTags?.some((tag) => tag.toLowerCase() === activityKey))
    return pickWeighted(activityItems.length ? activityItems : availableItems, random, (item) => preferenceWeight(item, colorWeight))
  }
  const dresses = eligibleItems(wardrobe, 'Dresses')
  const activityDresses = dresses.filter((item) => item.activityTags?.some((tag) => tag.toLowerCase() === activityKey))
  const swimwear = eligibleItems(wardrobe, 'Swimwear')
  const coverUps = eligibleItems(wardrobe, 'Cover-ups')
  const dressOccasion = /formal|nightlife|beach|relax/i.test(activity)
  const useDress = dresses.length > 0 && (activityDresses.length
    ? random() < (dressOccasion ? 0.48 : 0.18)
    : !/beach/i.test(activity) && dressOccasion && random() < 0.48)
  const items: Clothing[] = useDress
    ? [choose(dresses)]
    : activityKey === 'beach' && swimwear.length
      ? [choose(swimwear), ...(coverUps.length ? [choose(coverUps)] : [])]
    : [
      choose(wardrobe.filter((item) => ['T-shirts', 'Shirts'].includes(item.category))),
      choose(wardrobe.filter((item) => ['Trousers', 'Jeans', 'Shorts', 'Skirts'].includes(item.category))),
    ]

  const shoes = eligibleItems(wardrobe, 'Shoes')
  if (shoes.length) items.push(choose(shoes, 2))

  const jackets = eligibleItems(wardrobe, 'Jackets')
  if (jackets.length && (weatherCategory === 'Rainy' || weatherCategory === 'Cool & crisp' || random() < 0.18)) {
    const suitableJackets = jackets.filter((item) => {
      const suitable = weatherCategory === 'Rainy' ? /shell|trench|rain/i.test(item.name)
        : weatherCategory === 'Cool & crisp' ? /coat|puffer|wool|cardigan|knit/i.test(item.name)
          : true
      return suitable
    })
    items.push(choose(suitableJackets.length ? suitableJackets : jackets))
  }
  return items.map(({ name, category, color }) => ({ name, category, color }))
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

function generateInteractions(): OutfitInteraction[] {
  const random = randomGenerator(20260517)
  const interactions: OutfitInteraction[] = []
  const mismatchedActivities: Record<string, string> = {
    Sightseeing: 'Sports',
    'City exploration': 'Formal dinners',
    Beach: 'Business meetings',
    'Business meetings': 'Beach',
    'Formal dinners': 'Hiking',
    Nightlife: 'Relaxation',
    Hiking: 'Formal dinners',
    Sports: 'Formal dinners',
    Shopping: 'Hiking',
    Relaxation: 'Sports',
  }
  for (let destinationIndex = 0; destinationIndex < cityDestinations.length; destinationIndex += 1) {
    const [destination, latitude] = cityDestinations[destinationIndex]
    for (let variant = 0; variant < 2; variant += 1) {
      const userIndex = (destinationIndex * 2 + variant) % 200
      const userName = `${firstNames[userIndex % firstNames.length]} ${lastNames[Math.floor(userIndex / firstNames.length)]}`
      const palette = stylePalettes[userIndex % stylePalettes.length]
      const activity = activitiesList[(destinationIndex + variant * 5) % activitiesList.length]
      const matched = variant === 0
      const outfitActivity = matched ? activity : mismatchedActivities[activity]
      const year = 2022 + Math.floor(random() * 4)
      const month = 1 + Math.floor(random() * 12)
      const day = 1 + Math.floor(random() * 27)
      const duration = 3 + Math.floor(random() * 6)
      const start = new Date(Date.UTC(year, month - 1, day))
      const end = new Date(start)
      end.setUTCDate(end.getUTCDate() + duration - 1)
      const season = seasonFor(month, latitude < 0 ? 'south' : 'north')
      const weather = makeWeather(latitude, season, random)
      const tripActivities = [activity]
      const tripPeriod = `${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`
      const items = makeOutfit(initialWardrobe, outfitActivity, weather.category, palette, random, matched ? undefined : activity)
      interactions.push({
        userName,
        destination,
        weather: weather.description,
        weatherCategory: weather.category,
        tripPeriod,
        activity,
        tripActivities,
        activityMatch: matched ? 'matched' : 'mismatched',
        season,
        items,
        choice: matched ? 'like' : 'dislike',
      })
    }
  }
  return interactions
}

export const syntheticInteractions = generateInteractions()
export const syntheticDatasetStats = {
  rows: syntheticInteractions.length,
  destinations: new Set(syntheticInteractions.map((interaction) => interaction.destination)).size,
}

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
    'activity_fit',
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
    row.activityMatch ?? 'user_feedback',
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
