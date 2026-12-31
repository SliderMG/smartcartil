export function addedProductMessage(finishedAt: string | null) {
  return finishedAt
    ? "הקניות כבר הסתיימו. המוצר נוסף לרשימה לקנייה הבאה."
    : "המוצר נוסף";
}