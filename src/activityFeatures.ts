export const activityFit: Record<string, string[]> = {
  sightseeing: ['T-shirts', 'Shirts', 'Jeans', 'Trousers', 'Shoes', 'Accessories'],
  'city exploration': ['T-shirts', 'Shirts', 'Jeans', 'Trousers', 'Shoes', 'Accessories'],
  beach: ['Swimwear', 'Cover-ups', 'Shorts', 'Dresses', 'T-shirts', 'Shoes', 'Accessories'],
  'business meetings': ['Shirts', 'Trousers', 'Shoes', 'Jackets', 'Dresses'],
  'formal dinners': ['Shirts', 'Trousers', 'Shoes', 'Dresses', 'Jackets'],
  nightlife: ['Shirts', 'Trousers', 'Dresses', 'Shoes', 'Accessories'],
  hiking: ['T-shirts', 'Trousers', 'Shorts', 'Shoes', 'Jackets'],
  sports: ['T-shirts', 'Trousers', 'Shorts', 'Shoes', 'Jackets'],
  shopping: ['T-shirts', 'Shirts', 'Jeans', 'Trousers', 'Shoes', 'Accessories'],
  relaxation: ['T-shirts', 'Cover-ups', 'Shorts', 'Dresses', 'Shoes'],
}

const relatedActivities = [
  ['sightseeing', 'city exploration', 'shopping'],
  ['business meetings', 'formal dinners'],
  ['beach', 'relaxation'],
  ['hiking', 'sports'],
]

export function activitySimilarity(left: string, right: string) {
  const leftActivity = left.trim().toLowerCase()
  const rightActivity = right.trim().toLowerCase()
  if (leftActivity === rightActivity) return 1
  return relatedActivities.some((group) => group.includes(leftActivity) && group.includes(rightActivity)) ? 0.5 : 0
}
