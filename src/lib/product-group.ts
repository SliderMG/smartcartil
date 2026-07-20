// Classifies a product name into a broad shopping group (drinks, dairy, ...).
// Matching is case-insensitive, substring-based. First match wins, so order
// specific keywords before generic ones.

export type ProductGroup = {
  key: string;
  label: string;
  emoji: string;
  order: number;
};

const GROUPS: Record<string, ProductGroup> = {
  drinks:     { key: "drinks",     label: "מוצרי שתייה",   emoji: "🥤", order: 1 },
  dairy:      { key: "dairy",      label: "מוצרי חלב",     emoji: "🥛", order: 2 },
  cheese:     { key: "cheese",     label: "גבינות",        emoji: "🧀", order: 3 },
  bakery:     { key: "bakery",     label: "לחם ומאפים",    emoji: "🍞", order: 4 },
  meat:       { key: "meat",       label: "בשר ודגים",     emoji: "🥩", order: 5 },
  vegetables: { key: "vegetables", label: "ירקות",         emoji: "🥬", order: 6 },
  fruits:     { key: "fruits",     label: "פירות",         emoji: "🍎", order: 7 },
  pantry:     { key: "pantry",     label: "מזווה ויסודות", emoji: "🍚", order: 8 },
  snacks:     { key: "snacks",     label: "חטיפים ומתוקים", emoji: "🍫", order: 9 },
  frozen:     { key: "frozen",     label: "קפואים",        emoji: "🧊", order: 10 },
  cleaning:   { key: "cleaning",   label: "כלי ניקיון",    emoji: "🧼", order: 11 },
  personal:   { key: "personal",   label: "טיפוח אישי",    emoji: "🧴", order: 12 },
  paper:      { key: "paper",      label: "נייר וחד״פ",    emoji: "🧻", order: 13 },
  baby:       { key: "baby",       label: "תינוקות",       emoji: "🍼", order: 14 },
  pets:       { key: "pets",       label: "חיות מחמד",     emoji: "🐾", order: 15 },
  other:      { key: "other",      label: "שונות",         emoji: "🛒", order: 99 },
};

const RULES: [string, string][] = [
  // שתייה
  ["קולה", "drinks"], ["פפסי", "drinks"], ["ספרייט", "drinks"], ["פנטה", "drinks"],
  ["בירה", "drinks"], ["יין", "drinks"], ["וודקה", "drinks"], ["ויסקי", "drinks"],
  ["שמפניה", "drinks"], ["ערק", "drinks"], ["מיץ", "drinks"], ["נקטר", "drinks"],
  ["מי עדן", "drinks"], ["מים מינרלים", "drinks"], ["מים ", "drinks"], ["בקבוק מים", "drinks"],
  ["סודה", "drinks"], ["משקה", "drinks"], ["שתיה", "drinks"], ["שתייה", "drinks"],
  ["קפה", "drinks"], ["נס קפה", "drinks"], ["תה ", "drinks"], ["חליטה", "drinks"],
  ["אנרגיה", "drinks"], ["רד בול", "drinks"], ["איס טי", "drinks"], ["פריגת", "drinks"],
  ["טרופית", "drinks"], ["XL", "drinks"],

  // גבינות (לפני חלב)
  ["גבינה", "cheese"], ["גבינת", "cheese"], ["קוטג", "cheese"], ["מוצרלה", "cheese"],
  ["צהובה", "cheese"], ["פטה", "cheese"], ["בולגרית", "cheese"], ["ריקוטה", "cheese"],
  ["פרמז", "cheese"], ["קממבר", "cheese"], ["ברי ", "cheese"],

  // מוצרי חלב
  ["חלב", "dairy"], ["שמנת", "dairy"], ["יוגורט", "dairy"], ["לבן", "dairy"],
  ["אשל", "dairy"], ["דנונה", "dairy"], ["מעדן", "dairy"], ["חמאה", "dairy"],
  ["מרגרינה", "dairy"], ["ביצים", "dairy"], ["ביצה", "dairy"],

  // לחם ומאפים
  ["לחם", "bakery"], ["פיתה", "bakery"], ["פיתות", "bakery"], ["חלה", "bakery"],
  ["לחמניה", "bakery"], ["לחמניות", "bakery"], ["בגט", "bakery"], ["טוסט", "bakery"],
  ["קרואסון", "bakery"], ["בורקס", "bakery"], ["מאפה", "bakery"], ["רוגלך", "bakery"],
  ["עוגה", "bakery"], ["עוגיות", "bakery"], ["בייגל", "bakery"], ["מצות", "bakery"],
  ["מצה", "bakery"], ["קרקר", "bakery"],

  // בשר ודגים
  ["עוף", "meat"], ["הודו", "meat"], ["שניצל", "meat"], ["פרגית", "meat"],
  ["כנפיים", "meat"], ["שוקיים", "meat"], ["חזה", "meat"], ["כבד", "meat"],
  ["בשר", "meat"], ["טחון", "meat"], ["המבורגר", "meat"], ["קבב", "meat"],
  ["סטייק", "meat"], ["נקניק", "meat"], ["סלמון", "meat"], ["טונה", "meat"],
  ["דג", "meat"], ["דגים", "meat"], ["דניס", "meat"], ["מושט", "meat"],
  ["פסטרמה", "meat"], ["קותל", "meat"],

  // ירקות
  ["עגבני", "vegetables"], ["מלפפון", "vegetables"], ["חסה", "vegetables"],
  ["גזר", "vegetables"], ["תפוח אדמה", "vegetables"], ["תפו״א", "vegetables"],
  ["תפוא", "vegetables"], ["בטטה", "vegetables"], ["בצל", "vegetables"],
  ["שום", "vegetables"], ["פלפל", "vegetables"], ["חציל", "vegetables"],
  ["ברוקולי", "vegetables"], ["כרובית", "vegetables"], ["כרוב", "vegetables"],
  ["תירס", "vegetables"], ["פטרוזיליה", "vegetables"], ["כוסברה", "vegetables"],
  ["שמיר", "vegetables"], ["נענע", "vegetables"], ["בזיליקום", "vegetables"],
  ["פטריות", "vegetables"], ["זית", "vegetables"], ["אבוקדו", "vegetables"],
  ["דלעת", "vegetables"], ["דלורית", "vegetables"], ["קישוא", "vegetables"],
  ["צנון", "vegetables"], ["סלק", "vegetables"], ["בטטות", "vegetables"],
  ["ירק", "vegetables"], ["ירקות", "vegetables"],

  // פירות
  ["תפוח עץ", "fruits"], ["תפוחי עץ", "fruits"], ["בננה", "fruits"], ["ענבים", "fruits"],
  ["תות", "fruits"], ["אבטיח", "fruits"], ["מלון", "fruits"], ["תפוז", "fruits"],
  ["קלמנטינ", "fruits"], ["לימון", "fruits"], ["אגס", "fruits"], ["אפרסק", "fruits"],
  ["נקטרינה", "fruits"], ["שזיף", "fruits"], ["דובדבן", "fruits"], ["מנגו", "fruits"],
  ["אננס", "fruits"], ["קיווי", "fruits"], ["רימון", "fruits"], ["אפרסמון", "fruits"],
  ["פירות", "fruits"], ["פרי", "fruits"], ["תפוח", "fruits"],

  // מזווה
  ["אורז", "pantry"], ["פסטה", "pantry"], ["ספגטי", "pantry"], ["קוסקוס", "pantry"],
  ["בורגול", "pantry"], ["פתיתים", "pantry"], ["עדשים", "pantry"], ["חומוס", "pantry"],
  ["גרגירים", "pantry"], ["שעועית", "pantry"], ["קמח", "pantry"], ["סוכר", "pantry"],
  ["מלח", "pantry"], ["פלפל שחור", "pantry"], ["פפריקה", "pantry"], ["כמון", "pantry"],
  ["תבלין", "pantry"], ["שמן", "pantry"], ["חומץ", "pantry"], ["רוטב", "pantry"],
  ["קטשופ", "pantry"], ["מיונז", "pantry"], ["חרדל", "pantry"], ["טחינה", "pantry"],
  ["דבש", "pantry"], ["ריבה", "pantry"], ["ממרח", "pantry"], ["שוקולד למריחה", "pantry"],
  ["נוטלה", "pantry"], ["שימורים", "pantry"], ["רסק", "pantry"], ["קורנפלור", "pantry"],
  ["אבקת אפיה", "pantry"], ["שמרים", "pantry"], ["סודה לשתייה", "pantry"],

  // חטיפים ומתוקים
  ["ביסלי", "snacks"], ["במבה", "snacks"], ["צ׳יפס", "snacks"], ["צ'יפס", "snacks"],
  ["חטיף", "snacks"], ["סוכריה", "snacks"], ["סוכריות", "snacks"], ["גומי", "snacks"],
  ["שוקולד", "snacks"], ["וופל", "snacks"], ["מקופלת", "snacks"], ["קליק", "snacks"],
  ["פרינגלס", "snacks"], ["דוריטוס", "snacks"], ["גלידה", "snacks"], ["ארטיק", "snacks"],
  ["מסטיק", "snacks"], ["פופקורן", "snacks"],

  // קפואים
  ["קפוא", "frozen"], ["מאפינס", "frozen"], ["בצק עלים", "frozen"], ["פילו", "frozen"],
  ["פיצה קפואה", "frozen"], ["מוצרי בצק", "frozen"],

  // ניקיון
  ["אקונומיקה", "cleaning"], ["מרכך כביסה", "cleaning"], ["אבקת כביסה", "cleaning"],
  ["כביסה", "cleaning"], ["ג׳ל כביסה", "cleaning"], ["ג'ל כביסה", "cleaning"],
  ["נוזל כלים", "cleaning"], ["סבון כלים", "cleaning"], ["ספוג", "cleaning"],
  ["מטליות", "cleaning"], ["סמרטוט", "cleaning"], ["מגב", "cleaning"],
  ["מנקה", "cleaning"], ["ריצפה", "cleaning"], ["רצפה", "cleaning"],
  ["חלונות", "cleaning"], ["שירותים", "cleaning"], ["מטהר", "cleaning"],
  ["ניקוי", "cleaning"], ["ג׳אווה", "cleaning"], ["פיירי", "cleaning"],

  // טיפוח אישי
  ["שמפו", "personal"], ["מרכך שיער", "personal"], ["סבון", "personal"],
  ["ג׳ל רחצה", "personal"], ["ג'ל רחצה", "personal"], ["משחת שיניים", "personal"],
  ["מברשת שיניים", "personal"], ["דאודורנט", "personal"], ["בושם", "personal"],
  ["קרם", "personal"], ["תחבושות", "personal"], ["טמפונים", "personal"],
  ["גילוח", "personal"], ["סכיני גילוח", "personal"], ["מי פה", "personal"],

  // נייר וחד״פ
  ["נייר טואלט", "paper"], ["מגבונים", "paper"], ["מגבות נייר", "paper"],
  ["נייר סופג", "paper"], ["ממחטות", "paper"], ["צלחות חד", "paper"],
  ["כוסות חד", "paper"], ["סכום חד", "paper"], ["מפיות", "paper"],
  ["שקיות", "paper"], ["שקית", "paper"], ["נייר אפייה", "paper"],
  ["נייר כסף", "paper"], ["ניילון נצמד", "paper"],

  // תינוקות
  ["חיתולים", "baby"], ["חיתול", "baby"], ["מוצץ", "baby"], ["תמ״ל", "baby"],
  ["תמל", "baby"], ["מטרנה", "baby"], ["סימילאק", "baby"], ["מחית", "baby"],

  // חיות
  ["חתול", "pets"], ["כלב", "pets"], ["מזון לחתול", "pets"], ["מזון לכלב", "pets"],
  ["חול לחתול", "pets"],
];

export function getProductGroup(name: string): ProductGroup {
  const n = name.trim().toLowerCase();
  if (!n) return GROUPS.other;
  for (const [key, groupKey] of RULES) {
    if (n.includes(key.toLowerCase())) return GROUPS[groupKey];
  }
  return GROUPS.other;
}
