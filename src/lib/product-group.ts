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
  canned:     { key: "canned",     label: "שימורים",       emoji: "🥫", order: 9 },
  healthfood: { key: "healthfood", label: "מזון בריאות",   emoji: "🌱", order: 10 },
  snacks:     { key: "snacks",     label: "חטיפים ומתוקים", emoji: "🍫", order: 11 },
  frozen:     { key: "frozen",     label: "קפואים",        emoji: "🧊", order: 12 },
  cleaning:   { key: "cleaning",   label: "כלי ניקיון",    emoji: "🧼", order: 13 },
  personal:   { key: "personal",   label: "פארם וטיפוח",   emoji: "🧴", order: 14 },
  paper:      { key: "paper",      label: "נייר וחד״פ",    emoji: "🧻", order: 15 },
  baby:       { key: "baby",       label: "תינוקות",       emoji: "🍼", order: 16 },
  pets:       { key: "pets",       label: "חיות מחמד",     emoji: "🐾", order: 17 },
  other:      { key: "other",      label: "שונות",         emoji: "🛒", order: 99 },
};

// Order matters: specific tokens BEFORE generic ones, and specific groups
// (cheese, canned, healthfood) before broader ones (dairy, vegetables, pantry).
const RULES: [string, string][] = [
  // ============ שימורים (לפני ירקות / קטניות / עגבניות) ============
  ["שימור", "canned"], ["שימורי", "canned"],
  ["רסק עגבניות", "canned"], ["מחית עגבניות", "canned"],
  ["עגבניות מרוסקות", "canned"], ["עגבניות חתוכות", "canned"],
  ["עגבניות שלמות", "canned"], ["עגבניות קלופות", "canned"],
  ["לבבות דקל", "canned"], ["ארטישוק בקופסה", "canned"],
  ["תירס מתוק", "canned"], ["פטריות בקופסה", "canned"],
  ["זיתים בקופסה", "canned"], ["טונה בשמן", "canned"], ["טונה במים", "canned"],
  ["סרדינים", "canned"], ["פילה הרינג", "canned"],

  // ============ מוצרי שתייה ============
  ["קוקה קולה", "drinks"], ["קוקה־קולה", "drinks"], ["קולה", "drinks"],
  ["פפסי", "drinks"], ["ספרייט", "drinks"], ["פאנטה", "drinks"], ["פנטה", "drinks"],
  ["שוופס", "drinks"], ["קינלי", "drinks"], ["ספרינג", "drinks"], ["קריסטל", "drinks"],
  ["בירה", "drinks"], ["יין", "drinks"], ["וודקה", "drinks"], ["ויסקי", "drinks"],
  ["שמפניה", "drinks"], ["ערק", "drinks"], ["ליקר", "drinks"], ["טקילה", "drinks"],
  ["מיץ", "drinks"], ["מיצי", "drinks"], ["נקטר", "drinks"], ["לימונדה", "drinks"],
  ["מי עדן", "drinks"], ["מים מינרלים", "drinks"], ["מים מינרליים", "drinks"],
  ["מים מוגזים", "drinks"], ["מי מעיין", "drinks"], ["נביעות", "drinks"],
  ["בקבוק מים", "drinks"], ["סודה", "drinks"], ["סודהסטרים", "drinks"],
  ["משקה אנרגיה", "drinks"], ["רד בול", "drinks"], ["מונסטר", "drinks"], ["XL", "drinks"],
  ["איזוטוני", "drinks"], ["גטורייד", "drinks"], ["פאוורייד", "drinks"],
  ["איס טי", "drinks"], ["פיוז טי", "drinks"], ["נסטי", "drinks"],
  ["פריגת", "drinks"], ["תפוזינה", "drinks"], ["טרופית", "drinks"],
  ["קפה", "drinks"], ["נס קפה", "drinks"], ["נסקפה", "drinks"], ["אספרסו", "drinks"],
  ["קפסולת קפה", "drinks"], ["קפסולות קפה", "drinks"], ["פולי קפה", "drinks"],
  ["תה ", "drinks"], ["חליטה", "drinks"], ["חליטת", "drinks"], ["שקית תה", "drinks"],
  ["שוקו", "drinks"], ["שוקולית", "drinks"],
  ["משקה סויה", "drinks"], ["משקה שקדים", "drinks"], ["משקה שיבולת שועל", "drinks"],
  ["משקה אורז", "drinks"], ["משקה קוקוס", "drinks"],
  ["תרכיז", "drinks"], ["סירופ פטל", "drinks"], ["סירופ לימון", "drinks"],
  ["אבקת שוקו", "drinks"], ["אבקת קקאו", "drinks"],
  ["משקה", "drinks"], ["שתיה", "drinks"], ["שתייה", "drinks"], ["מים", "drinks"],

  // ============ גבינות (לפני חלב) ============
  ["גבינה", "cheese"], ["גבינות", "cheese"], ["גבינת", "cheese"],
  ["קוטג", "cheese"], ["מוצרלה", "cheese"], ["בוראטה", "cheese"],
  ["צהובה", "cheese"], ["צהובות", "cheese"],
  ["פטה", "cheese"], ["בולגרית", "cheese"], ["צפתית", "cheese"],
  ["ריקוטה", "cheese"], ["מסקרפונה", "cheese"],
  ["פרמזן", "cheese"], ["פרמז", "cheese"], ["פקורינו", "cheese"], ["גרנה פדאנו", "cheese"],
  ["קממבר", "cheese"], ["ברי ", "cheese"], ["רוקפור", "cheese"],
  ["גורגונזולה", "cheese"], ["סטילטון", "cheese"],
  ["גאודה", "cheese"], ["צ'דר", "cheese"], ["צדר", "cheese"], ["קשקבל", "cheese"],
  ["אמנטל", "cheese"], ["גרוייר", "cheese"], ["מנצ'גו", "cheese"],
  ["פרובולונה", "cheese"], ["חלומי", "cheese"], ["לאבנה", "cheese"],
  ["סימפוניה", "cheese"], ["נפוליאון", "cheese"], ["סקי ", "cheese"],
  ["פילדלפיה", "cheese"], ["הפרה הצוחקת", "cheese"],

  // ============ מזון בריאות (לפני מזווה) ============
  ["אורגני", "healthfood"], ["טבעוני", "healthfood"], ["ללא גלוטן", "healthfood"],
  ["ללא סוכר", "healthfood"], ["ללא לקטוז", "healthfood"], ["דל פחמימה", "healthfood"],
  ["קטו", "healthfood"], ["סופרפוד", "healthfood"], ["מזון על", "healthfood"],
  ["גרנולה", "healthfood"], ["מוזלי", "healthfood"], ["קוואקר", "healthfood"],
  ["שיבולת שועל", "healthfood"], ["קינואה", "healthfood"], ["כוסמת", "healthfood"],
  ["אמרנט", "healthfood"], ["טף ", "healthfood"], ["דוחן", "healthfood"],
  ["צ'יה", "healthfood"], ["פשתן", "healthfood"], ["פסיליום", "healthfood"],
  ["ספירולינה", "healthfood"], ["כלורלה", "healthfood"], ["מאקה", "healthfood"],
  ["אסאי", "healthfood"], ["קקאו נא", "healthfood"], ["ניבס קקאו", "healthfood"],
  ["מורינגה", "healthfood"], ["עשב חיטה", "healthfood"], ["עשב שעורה", "healthfood"],
  ["טופו", "healthfood"], ["טמפה", "healthfood"], ["סייטן", "healthfood"],
  ["חמאת בוטנים", "healthfood"], ["חמאת שקדים", "healthfood"], ["חמאת קשיו", "healthfood"],
  ["טחינה גולמית", "healthfood"], ["סילאן", "healthfood"], ["סטיביה", "healthfood"],
  ["סירופ אגבה", "healthfood"], ["סוכר קוקוס", "healthfood"], ["סירופ מייפל", "healthfood"],
  ["אבקת חלבון", "healthfood"], ["חלבון מי גבינה", "healthfood"], ["חלבון אפונה", "healthfood"],
  ["קולגן", "healthfood"], ["גוג'י ברי", "healthfood"],

  // ============ מוצרי חלב ============
  ["חלב", "dairy"], ["שמנת", "dairy"], ["יוגורט", "dairy"], ["לבן ", "dairy"],
  ["אשל", "dairy"], ["דנונה", "dairy"], ["מעדן", "dairy"], ["מילקי", "dairy"],
  ["חמאה", "dairy"], ["מרגרינה", "dairy"], ["ביצים", "dairy"], ["ביצה", "dairy"],

  // ============ לחם ומאפים ============
  ["לחם", "bakery"], ["פיתה", "bakery"], ["פיתות", "bakery"], ["חלה", "bakery"],
  ["לחמניה", "bakery"], ["לחמנייה", "bakery"], ["לחמניות", "bakery"],
  ["בגט", "bakery"], ["טוסט", "bakery"], ["קרואסון", "bakery"],
  ["בורקס", "bakery"], ["מאפה", "bakery"], ["רוגלך", "bakery"],
  ["עוגה", "bakery"], ["עוגיות", "bakery"], ["בייגל ", "bakery"],
  ["מצות", "bakery"], ["מצה", "bakery"],

  // ============ בשר ודגים ============
  // בשר בקר
  ["אנטרקוט", "meat"], ["סינטה", "meat"], ["פילה בקר", "meat"], ["פילה", "meat"],
  ["שייטל", "meat"], ["פיקניה", "meat"], ["אסאדו", "meat"],
  ["צלעות בקר", "meat"], ["אונטריב", "meat"], ["שריר", "meat"],
  ["בריסקט", "meat"], ["אוסובוקו", "meat"], ["בקר", "meat"],
  // עוף
  ["חזה עוף", "meat"], ["שניצל", "meat"], ["פרגית", "meat"], ["פרגיות", "meat"],
  ["כרעיים", "meat"], ["כרע", "meat"], ["ירך עוף", "meat"], ["שוק עוף", "meat"],
  ["כנפיים", "meat"], ["כנף עוף", "meat"], ["עוף שלם", "meat"], ["עוף", "meat"],
  ["כבד עוף", "meat"], ["לבבות", "meat"], ["קורקבן", "meat"], ["גרונות", "meat"],
  // הודו
  ["חזה הודו", "meat"], ["שווארמה", "meat"], ["פסטרמה", "meat"], ["הודו", "meat"],
  // כבש/טלה/עגל/חזיר
  ["כבש", "meat"], ["טלה", "meat"], ["עגל", "meat"], ["אסקלופ", "meat"],
  ["חזיר", "meat"], ["בייקון", "meat"], ["האם ", "meat"],
  // כללי
  ["בשר טחון", "meat"], ["בשר ", "meat"], ["טחון", "meat"],
  ["המבורגר", "meat"], ["קבב", "meat"], ["קציצה", "meat"], ["שיפוד", "meat"],
  ["נקניק", "meat"], ["נקניקי", "meat"], ["נקניקיה", "meat"], ["נקניקייה", "meat"],
  ["קבנוס", "meat"], ["סלמי", "meat"], ["רוסטביף", "meat"], ["קורנביף", "meat"],
  ["סטייק", "meat"], ["קותל", "meat"],
  // דגים
  ["סלמון", "meat"], ["טונה טרי", "meat"], ["דניס", "meat"], ["מושט", "meat"],
  ["בורי", "meat"], ["לברק", "meat"], ["פילה דג", "meat"], ["דגים", "meat"], ["דג ", "meat"],

  // ============ ירקות ============
  ["עגבניות שרי", "vegetables"], ["עגבניית שרי", "vegetables"],
  ["עגבני", "vegetables"], ["מלפפון", "vegetables"], ["מלפפוני", "vegetables"],
  ["פלפל", "vegetables"], ["פלפלים", "vegetables"], ["צ'ילי", "vegetables"], ["צילי", "vegetables"],
  ["חציל", "vegetables"], ["חצילים", "vegetables"],
  ["קישוא", "vegetables"], ["קישואים", "vegetables"],
  ["דלעת", "vegetables"], ["דלורית", "vegetables"], ["דלוריות", "vegetables"],
  ["בצל", "vegetables"], ["בצלים", "vegetables"],
  ["שום", "vegetables"], ["ראשי שום", "vegetables"],
  ["כרישה", "vegetables"], ["שאלוט", "vegetables"],
  ["תפוח אדמה", "vegetables"], ["תפוחי אדמה", "vegetables"],
  ["תפו״א", "vegetables"], ['תפו"א', "vegetables"], ["תפוא", "vegetables"],
  ["בטטה", "vegetables"], ["בטטות", "vegetables"],
  ["גזר", "vegetables"], ["גזרים", "vegetables"],
  ["צנון", "vegetables"], ["צנונית", "vegetables"], ["סלק", "vegetables"], ["לפת", "vegetables"],
  ["שורש סלרי", "vegetables"], ["סלרי", "vegetables"],
  ["שומר", "vegetables"], ["קולורבי", "vegetables"],
  ["כרוב", "vegetables"], ["כרובים", "vegetables"], ["כרובית", "vegetables"],
  ["ברוקולי", "vegetables"], ["רומנסקו", "vegetables"],
  ["חסה", "vegetables"], ["חסות", "vegetables"],
  ["עלי בייבי", "vegetables"], ["תרד", "vegetables"], ["מנגולד", "vegetables"],
  ["קייל", "vegetables"], ["רוקט", "vegetables"], ["ארוגולה", "vegetables"],
  ["פטרוזיליה", "vegetables"], ["כוסברה", "vegetables"], ["שמיר", "vegetables"],
  ["נענע", "vegetables"], ["בזיליקום", "vegetables"], ["אורגנו", "vegetables"],
  ["טימין", "vegetables"], ["רוזמרין", "vegetables"], ["מרווה", "vegetables"],
  ["עירית", "vegetables"], ["זעתר", "vegetables"], ["חוביזה", "vegetables"],
  ["שעועית ירוקה", "vegetables"], ["שעועית צהובה", "vegetables"],
  ["אפונה", "vegetables"], ["אפונת שלג", "vegetables"], ["פול ", "vegetables"],
  ["תירס", "vegetables"], ["במיה", "vegetables"], ["ארטישוק", "vegetables"],
  ["אספרגוס", "vegetables"], ["כרפס", "vegetables"], ["עולש", "vegetables"], ["אנדיב", "vegetables"],
  ["ג'ינג'ר", "vegetables"], ["זנגביל", "vegetables"], ["כורכום טרי", "vegetables"],
  ["חזרת", "vegetables"], ["קסאווה", "vegetables"], ["טארו", "vegetables"], ["אוקרה", "vegetables"],
  ["פטריות", "vegetables"], ["פטרייה", "vegetables"],
  ["ירק", "vegetables"], ["ירקות", "vegetables"],

  // ============ פירות ============
  ["תפוח עץ", "fruits"], ["תפוחי עץ", "fruits"], ["תפוחים", "fruits"],
  ["אגס", "fruits"], ["אגסים", "fruits"],
  ["בננה", "fruits"], ["בננות", "fruits"],
  ["תפוז", "fruits"], ["תפוזים", "fruits"],
  ["קלמנטינ", "fruits"], ["מנדרינ", "fruits"],
  ["אשכולית", "fruits"], ["אשכוליות", "fruits"], ["פומלה", "fruits"], ["פומלית", "fruits"],
  ["לימון", "fruits"], ["ליים", "fruits"], ["אתרוג", "fruits"], ["יוזו", "fruits"],
  ["רימון", "fruits"], ["רימונים", "fruits"],
  ["ענב", "fruits"], ["ענבים", "fruits"],
  ["אבטיח", "fruits"], ["מלון", "fruits"], ["מלוני", "fruits"],
  ["אפרסק", "fruits"], ["נקטרינה", "fruits"], ["נקטרינות", "fruits"],
  ["שזיף", "fruits"], ["שזיפים", "fruits"], ["משמש", "fruits"],
  ["דובדבן", "fruits"], ["גודגדן", "fruits"],
  ["תאנה", "fruits"], ["תאנים", "fruits"],
  ["תמר", "fruits"], ["תמרים", "fruits"], ["מג'הול", "fruits"], ["מגהול", "fruits"],
  ["אפרסמון", "fruits"], ["חזרזר", "fruits"],
  ["קיווי", "fruits"], ["אננס", "fruits"], ["מנגו", "fruits"],
  ["פפאיה", "fruits"], ["פסיפלורה", "fruits"], ["ליצ'י", "fruits"], ["ליצי", "fruits"],
  ["רמבוטן", "fruits"], ["פיטאיה", "fruits"], ["קרמבולה", "fruits"],
  ["גויאבה", "fruits"], ["שסק", "fruits"], ["חבוש", "fruits"],
  ["תות שדה", "fruits"], ["תותים", "fruits"], ["תות ", "fruits"],
  ["אוכמני", "fruits"], ["פטל", "fruits"], ["אוסנה", "fruits"],
  ["דומדמני", "fruits"], ["חמוצית", "fruits"], ["חמוציות", "fruits"],
  ["סמבוק", "fruits"], ["קקטוס", "fruits"], ["סברס", "fruits"], ["צבר", "fruits"],
  ["קוקוס", "fruits"], ["אגוז קוקוס", "fruits"],
  ["אבוקדו", "fruits"], ["זית", "fruits"], ["זיתים", "fruits"],
  ["חרוב", "fruits"], ["פיג'ויה", "fruits"], ["פיגויה", "fruits"],
  ["פירות", "fruits"], ["פרי", "fruits"], ["תפוח", "fruits"],

  // ============ מזווה ============
  ["אורז", "pantry"], ["פסטה", "pantry"], ["ספגטי", "pantry"], ["קוסקוס", "pantry"],
  ["בורגול", "pantry"], ["פתיתים", "pantry"], ["עדשים", "pantry"], ["חומוס", "pantry"],
  ["גרגירים", "pantry"], ["שעועית", "pantry"], ["קמח", "pantry"], ["סוכר", "pantry"],
  ["מלח", "pantry"], ["פלפל שחור", "pantry"], ["פפריקה", "pantry"], ["כמון", "pantry"],
  ["תבלין", "pantry"], ["שמן זית", "pantry"], ["שמן קנולה", "pantry"], ["שמן ", "pantry"],
  ["חומץ", "pantry"], ["רוטב", "pantry"], ["קטשופ", "pantry"], ["מיונז", "pantry"],
  ["חרדל", "pantry"], ["טחינה", "pantry"], ["דבש", "pantry"], ["ריבה", "pantry"],
  ["ממרח", "pantry"], ["נוטלה", "pantry"], ["רסק", "pantry"], ["קורנפלור", "pantry"],
  ["אבקת אפיה", "pantry"], ["שמרים", "pantry"], ["סודה לשתייה", "pantry"],

  // ============ חטיפים ומתוקים ============
  ["ביסלי", "snacks"], ["במבה", "snacks"], ["במבות", "snacks"],
  ["תפוצ'יפס", "snacks"], ["תפוציפס", "snacks"],
  ["צ'יפס", "snacks"], ["צ'יפסים", "snacks"], ["ציפס", "snacks"],
  ["דוריטוס", "snacks"], ["נאצ'וס", "snacks"], ["נאצוס", "snacks"],
  ["אפרופו", "snacks"], ["צ'יטוס", "snacks"], ["צ'יפסי", "snacks"],
  ["דובונים", "snacks"], ["פופקו", "snacks"], ["פרינגלס", "snacks"],
  ["פופקורן", "snacks"],
  ["בייגלה", "snacks"], ["מקלות מלוחים", "snacks"], ["מקלות שומשום", "snacks"],
  ["קרקר", "snacks"], ["קריספי", "snacks"],
  ["חטיף", "snacks"], ["סוכריה", "snacks"], ["סוכריות", "snacks"], ["גומי", "snacks"],
  ["שוקולד", "snacks"], ["וופל", "snacks"], ["מקופלת", "snacks"], ["קליק", "snacks"],
  ["גלידה", "snacks"], ["ארטיק", "snacks"], ["מסטיק", "snacks"],
  ["בוטנים", "snacks"], ["שקדים קלוי", "snacks"], ["קשיו", "snacks"],
  ["פיסטוק", "snacks"], ["פקאן", "snacks"], ["מקדמיה", "snacks"],
  ["גרעינים", "snacks"], ["גרעיני חמנייה", "snacks"], ["גרעיני דלעת", "snacks"],
  ["אגוז", "snacks"], ["אגוזי", "snacks"], ["פיצוחים", "snacks"],
  ["צימוק", "snacks"], ["פירות יבשים", "snacks"], ["משמש מיובש", "snacks"],

  // ============ קפואים ============
  ["קפוא", "frozen"], ["בצק עלים", "frozen"], ["פילו", "frozen"],
  ["פיצה קפואה", "frozen"], ["מוצרי בצק", "frozen"],

  // ============ ניקיון ============
  ["אקונומיקה", "cleaning"], ["כלור ", "cleaning"], ["אמוניה", "cleaning"],
  ["סודה קאוסטית", "cleaning"],
  ["אבקת כביסה", "cleaning"], ["ג׳ל כביסה", "cleaning"], ["ג'ל כביסה", "cleaning"],
  ["קפסולת כביסה", "cleaning"], ["קפסולות כביסה", "cleaning"],
  ["מרכך כביסה", "cleaning"], ["מסיר כתמים", "cleaning"], ["מלבין כביסה", "cleaning"],
  ["מבשם כביסה", "cleaning"], ["כביסה", "cleaning"],
  ["נוזל כלים", "cleaning"], ["סבון כלים", "cleaning"], ["פיירי", "cleaning"],
  ["טבליה למדיח", "cleaning"], ["טבליות למדיח", "cleaning"], ["טבליית מדיח", "cleaning"],
  ["ג'ל למדיח", "cleaning"], ["אבקה למדיח", "cleaning"], ["מלח למדיח", "cleaning"],
  ["הברקה למדיח", "cleaning"], ["מנקה מדיח", "cleaning"], ["מדיח", "cleaning"],
  ["נוזל לרצפה", "cleaning"], ["סבון רצפה", "cleaning"], ["ריצפה", "cleaning"], ["רצפה", "cleaning"],
  ["פוליש", "cleaning"], ["ווקס לרצפה", "cleaning"],
  ["מנקה אסלה", "cleaning"], ["ג'ל אסלות", "cleaning"], ["אסלה", "cleaning"],
  ["מנקה אמבטיה", "cleaning"], ["מנקה מקלחת", "cleaning"], ["מנקה כיור", "cleaning"],
  ["מנקה ברז", "cleaning"], ["מנקה קרמיקה", "cleaning"],
  ["מנקה תנור", "cleaning"], ["מנקה כיריים", "cleaning"], ["מנקה נירוסטה", "cleaning"],
  ["מנקה מקרר", "cleaning"], ["מנקה מיקרוגל", "cleaning"], ["מנקה שיש", "cleaning"],
  ["מנקה זכוכית", "cleaning"], ["מנקה חלונות", "cleaning"], ["מנקה מראות", "cleaning"],
  ["ספוג", "cleaning"], ["סקוץ", "cleaning"], ["מטלית", "cleaning"], ["מטליות", "cleaning"],
  ["מיקרופייבר", "cleaning"], ["מגבון ניקוי", "cleaning"], ["מגבון חיטוי", "cleaning"],
  ["סמרטוט", "cleaning"], ["מטאטא", "cleaning"], ["יעה", "cleaning"], ["מגב", "cleaning"],
  ["דלי ", "cleaning"], ["כפפת ניקוי", "cleaning"], ["כפפות גומי", "cleaning"],
  ["מברשת ניקוי", "cleaning"], ["מברשת אסלה", "cleaning"], ["מברשת כלים", "cleaning"],
  ["נוצה לאבק", "cleaning"], ["מנקה אבק", "cleaning"],
  ["שקית אשפה", "cleaning"], ["שקיות אשפה", "cleaning"], ["שקית זבל", "cleaning"], ["שקית לפח", "cleaning"],
  ["מטהר אוויר", "cleaning"], ["מבשם חדר", "cleaning"], ["מבשם אוויר", "cleaning"],
  ["מפיץ ריח", "cleaning"], ["ספריי מבשם", "cleaning"],
  ["מסיר שומנים", "cleaning"], ["מסיר אבנית", "cleaning"], ["מסיר חלודה", "cleaning"],
  ["מסיר עובש", "cleaning"], ["חומר חיטוי", "cleaning"], ["מחטא", "cleaning"],
  ["מנקה", "cleaning"], ["ניקוי", "cleaning"], ["ג׳אווה", "cleaning"], ["ג'אווה", "cleaning"],

  // ============ פארם וטיפוח ============
  ["שמפו", "personal"], ["מרכך שיער", "personal"], ["מסכת שיער", "personal"],
  ["סרום שיער", "personal"], ["שמן לשיער", "personal"], ["קרם לשיער", "personal"],
  ["ג'ל לשיער", "personal"], ["ווקס לשיער", "personal"], ["מוס לשיער", "personal"],
  ["ספריי לשיער", "personal"], ["צבע לשיער", "personal"], ["צבע שיער", "personal"],
  ["סבון", "personal"], ["אל סבון", "personal"], ["ג'ל רחצה", "personal"], ["ג׳ל רחצה", "personal"],
  ["שמן רחצה", "personal"], ["קצף אמבט", "personal"], ["פילינג", "personal"], ["ליפה", "personal"],
  ["קרם פנים", "personal"], ["קרם לחות", "personal"], ["קרם לילה", "personal"], ["קרם יום", "personal"],
  ["סרום פנים", "personal"], ["מי פנים", "personal"], ["ניקוי פנים", "personal"],
  ["מסכת פנים", "personal"], ["קרם עיניים", "personal"],
  ["מסיר איפור", "personal"], ["מים מיסלריים", "personal"],
  ["קרם גוף", "personal"], ["קרם ידיים", "personal"], ["קרם רגליים", "personal"],
  ["חמאת גוף", "personal"], ["שמן גוף", "personal"],
  ["סכין גילוח", "personal"], ["סכיני גילוח", "personal"], ["ראש גילוח", "personal"],
  ["קצף גילוח", "personal"], ["ג'ל גילוח", "personal"], ["אפטר שייב", "personal"], ["גילוח", "personal"],
  ["דאודורנט", "personal"], ["בושם", "personal"], ["מי בושם", "personal"], ["מי קולון", "personal"],
  ["משחת שיניים", "personal"], ["מברשת שיניים", "personal"], ["חוט דנטלי", "personal"],
  ["קיסם דנטלי", "personal"], ["מי פה", "personal"], ["מנקה לשון", "personal"],
  ["תחבושת היגיינית", "personal"], ["תחבושות היגייניות", "personal"],
  ["טמפון", "personal"], ["טמפונים", "personal"], ["מגן תחתון", "personal"],
  ["גביעונית", "personal"], ["פד ", "personal"],
  ["קרם הגנה", "personal"], ["ספריי הגנה", "personal"], ["אלוורה", "personal"],
  ["פלסטר", "personal"], ["תחבושת", "personal"], ["גזה", "personal"],
  ["צמר גפן", "personal"], ["מקלוני אוזניים", "personal"], ["מקלון אוזניים", "personal"],
  ["אלכוהול רפואי", "personal"], ["מי חמצן", "personal"], ["יוד ", "personal"],
  ["מדחום", "personal"], ["מסכה רפואית", "personal"], ["כפפה חד פעמית", "personal"],
  ["ויטמין", "personal"], ["מולטי ויטמין", "personal"], ["אומגה 3", "personal"],
  ["מגנזיום", "personal"], ["אבץ", "personal"], ["ברזל", "personal"],
  ["פרוביוטיקה", "personal"], ["תוסף תזונה", "personal"],
  ["קרם", "personal"], ["שמן שיער", "personal"],

  // ============ נייר וחד״פ ============
  ["נייר טואלט", "paper"], ["מגבונים", "paper"], ["מגבות נייר", "paper"],
  ["נייר סופג", "paper"], ["ממחטות", "paper"], ["צלחות חד", "paper"],
  ["כוסות חד", "paper"], ["סכום חד", "paper"], ["מפיות", "paper"],
  ["שקיות", "paper"], ["שקית", "paper"], ["נייר אפייה", "paper"],
  ["נייר כסף", "paper"], ["ניילון נצמד", "paper"],

  // ============ תינוקות ============
  ["חיתולים", "baby"], ["חיתול", "baby"], ["מוצץ", "baby"], ["תמ״ל", "baby"],
  ["תמל", "baby"], ["מטרנה", "baby"], ["סימילאק", "baby"], ["מחית", "baby"],

  // ============ חיות ============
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
