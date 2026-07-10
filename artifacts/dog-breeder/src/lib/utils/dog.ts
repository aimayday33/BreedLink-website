export function formatAge(months: number): string {
  if (months < 12) {
    return `${months} month${months === 1 ? '' : 's'}`;
  }
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  if (remainingMonths === 0) {
    return `${years} year${years === 1 ? '' : 's'}`;
  }
  return `${years} yr${years === 1 ? '' : 's'} ${remainingMonths} mo${remainingMonths === 1 ? '' : 's'}`;
}

export function getListingTypeColor(type: string): string {
  switch (type) {
    case "Puppy for Sale":
      return "bg-primary text-primary-foreground";
    case "Adult Dog for Sale":
      return "bg-secondary text-secondary-foreground";
    case "Stud Service":
      return "bg-amber-600 text-white";
    case "Female for Breeding":
      return "bg-rose-600 text-white";
    case "Upcoming Litter":
      return "bg-indigo-600 text-white";
    case "Pair for Sale":
      return "bg-teal-600 text-white";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function getDogPlaceholderGradient(breed: string): string {
  // Simple deterministic hash to pick a gradient
  let hash = 0;
  for (let i = 0; i < breed.length; i++) {
    hash = breed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue1 = Math.abs(hash % 360);
  const hue2 = (hue1 + 40) % 360;
  return `linear-gradient(135deg, hsl(${hue1}, 40%, 80%), hsl(${hue2}, 50%, 70%))`;
}
