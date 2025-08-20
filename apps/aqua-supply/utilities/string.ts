// humanise string
export function humanise(str: string): string {
  return str
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase());
}

export function humaniseSnakeCase(str: string): string {
  return str
    .replace(/_/g, " ") // Replace underscores with spaces
    .replace(/\b\w/g, (char) => char.toUpperCase()); // Capitalize the first letter of each word
}

export function capitalizeFirstOnly(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function isNumber(value: string | number): boolean {
  return !isNaN(Number(value)) && String(value).trim() !== "";
}
