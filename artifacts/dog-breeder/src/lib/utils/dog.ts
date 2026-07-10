export function formatAge(ageValue: number, ageUnit: string = "months"): string {
  const unit = ageUnit || "months";
  if (ageValue === 1) return `1 ${unit.replace(/s$/, "")} old`;
  return `${ageValue} ${unit} old`;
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
  let hash = 0;
  for (let i = 0; i < breed.length; i++) {
    hash = breed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue1 = Math.abs(hash % 360);
  const hue2 = (hue1 + 40) % 360;
  return `linear-gradient(135deg, hsl(${hue1}, 40%, 80%), hsl(${hue2}, 50%, 70%))`;
}

export const COLOR_OPTIONS = [
  "Black", "White", "Blue", "Lilac", "Chocolate", "Fawn", "Red", "Cream",
  "Brindle", "Merle", "Tri", "Pied", "Multi-color", "Tan points", "Black mask", "Other",
] as const;

export const PUP_BACK_PICK_OPTIONS = [
  "1st pick", "2nd pick", "3rd pick", "Breeder's choice", "Seller's choice",
  "Negotiable", "Other",
] as const;
