/**
 * Valour seed catalogue — the twelve pieces from the "Valour — Store Website" design,
 * with Mongolian copy added. Imported only by `prisma/seed.ts`; the running app always
 * reads the catalogue from PostgreSQL.
 */

export type SeedGender = "MEN" | "WOMEN" | "UNISEX";
export type SeedAvailability = "READY_STOCK" | "PRE_ORDER";

export interface SeedColor {
  key: string;
  nameEn: string;
  nameMn: string;
  hex: string;
}

export interface SeedProduct {
  slug: string;
  styleCode: string;
  nameEn: string;
  nameMn: string;
  descriptionEn: string;
  descriptionMn: string;
  priceMnt: number;
  collection: "gorpcore" | "old-money" | "street";
  category: string;
  gender: SeedGender;
  availability: SeedAvailability;
  isNew: boolean;
  isFeatured: boolean;
  inDrop: boolean;
  sizes: readonly string[];
  colors: readonly SeedColor[];
  tags: readonly string[];
  soldCount: number;
}

const MEN_SIZES = ["S", "M", "L", "XL"] as const;
const WOMEN_SIZES = ["XS", "S", "M", "L"] as const;
const ONE_SIZE = ["One size"] as const;

export const SEED_BRAND = {
  slug: "valour",
  name: "Valour",
  description: "Ulaanbaatar store for people who dress with intent.",
  logoUrl: "/images/valour/logo.svg",
};

export const SEED_COLLECTIONS = [
  {
    slug: "gorpcore",
    nameEn: "Gorpcore",
    nameMn: "Горпкор",
    kickerEn: "Outdoor / technical",
    kickerMn: "Гадаа / техникийн",
    taglineEn: "Technical layers for the mountain and the commute.",
    taglineMn: "Уул болон хотын замд зориулсан техникийн давхарга.",
    heroImage: "/images/valour/products/alpine-shell-jacket-moss.svg",
    sortOrder: 1,
  },
  {
    slug: "old-money",
    nameEn: "Old Money",
    nameMn: "Олд Мани",
    kickerEn: "Timeless style",
    kickerMn: "Цаг хугацаанаас үл хамаарах",
    taglineEn: "Quiet knitwear and tailoring that never dates.",
    taglineMn: "Хэзээ ч хуучрахгүй нам гүм сүлжмэл, оёдол.",
    heroImage: "/images/valour/products/cable-knit-crewneck-cream.svg",
    sortOrder: 2,
  },
  {
    slug: "street",
    nameEn: "Street",
    nameMn: "Стрит",
    kickerEn: "Street style",
    kickerMn: "Гудамжны хэв маяг",
    taglineEn: "Heavyweight basics and loud graphics, built to be lived in.",
    taglineMn: "Өдөр тутам өмсөхөд зориулсан зузаан суурь хувцас, тод график.",
    heroImage: "/images/valour/products/heavyweight-hoodie-black.svg",
    sortOrder: 3,
  },
] as const;

/** Parent categories first, then children (seed relies on this order). */
export const SEED_CATEGORIES = [
  { slug: "clothing", nameEn: "Clothing", nameMn: "Хувцас", parent: null, sortOrder: 1 },
  { slug: "accessories", nameEn: "Accessories", nameMn: "Дагалдах хэрэгсэл", parent: null, sortOrder: 2 },
  { slug: "outerwear", nameEn: "Outerwear", nameMn: "Гадуур хувцас", parent: "clothing", sortOrder: 1 },
  { slug: "knitwear", nameEn: "Knitwear", nameMn: "Сүлжмэл", parent: "clothing", sortOrder: 2 },
  { slug: "tops", nameEn: "Tops", nameMn: "Цамц", parent: "clothing", sortOrder: 3 },
  { slug: "trousers", nameEn: "Trousers", nameMn: "Өмд", parent: "clothing", sortOrder: 4 },
  { slug: "skirts", nameEn: "Skirts", nameMn: "Банзал", parent: "clothing", sortOrder: 5 },
  { slug: "bags", nameEn: "Bags", nameMn: "Цүнх", parent: "accessories", sortOrder: 1 },
  { slug: "footwear", nameEn: "Footwear", nameMn: "Гутал", parent: "accessories", sortOrder: 2 },
  { slug: "headwear", nameEn: "Headwear", nameMn: "Малгай", parent: "accessories", sortOrder: 3 },
] as const;

export const SEED_TAGS = [
  { slug: "waterproof", nameEn: "Waterproof", nameMn: "Ус нэвтрүүлдэггүй" },
  { slug: "insulated", nameEn: "Insulated", nameMn: "Дулаалгатай" },
  { slug: "wool", nameEn: "Wool", nameMn: "Ноос" },
  { slug: "heavyweight", nameEn: "Heavyweight", nameMn: "Зузаан" },
  { slug: "leather", nameEn: "Leather", nameMn: "Арьс" },
  { slug: "denim", nameEn: "Denim", nameMn: "Жинс" },
  { slug: "layering", nameEn: "Layering", nameMn: "Давхарлах" },
] as const;

/** Drop 005 is live; Drop 006 lands 12 December 2026, 20:00 Ulaanbaatar (UTC+8). */
export const SEED_DROPS = [
  {
    number: 5,
    slug: "drop-005-altitude",
    nameEn: "Altitude",
    nameMn: "Өндөрлөг",
    season: "FW26",
    ledeEn:
      "Ulaanbaatar sits at 1,350 metres, and winter here doesn’t ask permission. Drop 005 is built for that — shells that cut the wind, knits that hold heat, and pieces that still look right when you get where you’re going.",
    ledeMn:
      "Улаанбаатар далайн түвшнээс 1,350 метрт оршдог бөгөөд энд өвөл зөвшөөрөл асуудаггүй. Drop 005 яг үүнд зориулагдсан — салхи нэвтрүүлдэггүй куртик, дулаан хадгалах сүлжмэл, очих газартаа хүрсэн ч гоё харагдах хувцаснууд.",
    status: "LIVE" as const,
    releaseAt: new Date("2026-11-14T12:00:00.000Z"),
  },
  {
    number: 6,
    slug: "drop-006",
    nameEn: "Drop 006",
    nameMn: "Drop 006",
    season: "FW26",
    ledeEn: null,
    ledeMn: null,
    status: "UPCOMING" as const,
    releaseAt: new Date("2026-12-12T12:00:00.000Z"),
  },
] as const;

export const SEED_PRODUCTS: readonly SeedProduct[] = [
  {
    slug: "alpine-shell-jacket",
    styleCode: "VLR-G01-FW26",
    nameEn: "Alpine Shell Jacket",
    nameMn: "Альпийн хамгаалалтын куртик",
    descriptionEn:
      "Waterproof hooded shell with taped seams, laminated chest zips and adjustable cuffs. Cut roomy enough to layer over knitwear.",
    descriptionMn:
      "Оёдол нь битүүмжилсэн, цээжиндээ ламинатан цахилгаантай, ханцуйн тохируулгатай, ус нэвтрүүлдэггүй малгайтай куртик. Сүлжмэл дээгүүр давхарлаж өмсөхөөр чөлөөтэй эсгүүртэй.",
    priceMnt: 389000,
    collection: "gorpcore",
    category: "outerwear",
    gender: "UNISEX",
    availability: "READY_STOCK",
    isNew: true,
    isFeatured: true,
    inDrop: true,
    sizes: MEN_SIZES,
    colors: [
      { key: "graphite", nameEn: "Graphite", nameMn: "Графит", hex: "#2E3135" },
      { key: "glacier", nameEn: "Glacier", nameMn: "Мөстлөг", hex: "#C6D0D3" },
      { key: "moss", nameEn: "Moss", nameMn: "Хөвд", hex: "#5F6651" },
    ],
    tags: ["waterproof", "layering"],
    soldCount: 64,
  },
  {
    slug: "trail-cargo-pant",
    styleCode: "VLR-G02-FW26",
    nameEn: "Trail Cargo Pant",
    nameMn: "Аяллын карго өмд",
    descriptionEn:
      "Ripstop cargo trouser with articulated knees, bellows pockets and cinch-cord hems.",
    descriptionMn:
      "Өвдөгний хэлбэржүүлэлттэй, томсдог халаастай, шагайндаа татуургатай рипстоп карго өмд.",
    priceMnt: 219000,
    collection: "gorpcore",
    category: "trousers",
    gender: "MEN",
    availability: "READY_STOCK",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: MEN_SIZES,
    colors: [
      { key: "olive", nameEn: "Olive", nameMn: "Чидун", hex: "#5A5D46" },
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#1E1E1E" },
      { key: "stone", nameEn: "Stone", nameMn: "Чулуун", hex: "#BEB6A4" },
    ],
    tags: [],
    soldCount: 41,
  },
  {
    slug: "cropped-down-puffer",
    styleCode: "VLR-G03-FW26",
    nameEn: "Cropped Down Puffer",
    nameMn: "Богино өдөн куртик",
    descriptionEn:
      "Boxy cropped puffer with a high stand collar. Warm, light and easy to pack.",
    descriptionMn:
      "Өндөр босоо захтай, хайрцаг хэлбэрийн богино өдөн куртик. Дулаан, хөнгөн, багцлахад амар.",
    priceMnt: 459000,
    collection: "gorpcore",
    category: "outerwear",
    gender: "WOMEN",
    availability: "PRE_ORDER",
    isNew: false,
    isFeatured: true,
    inDrop: true,
    sizes: WOMEN_SIZES,
    colors: [
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#1C1C1D" },
      { key: "ice", nameEn: "Ice", nameMn: "Мөс", hex: "#DDE3E5" },
      { key: "sand", nameEn: "Sand", nameMn: "Элс", hex: "#CDBEA3" },
    ],
    tags: ["insulated"],
    soldCount: 37,
  },
  {
    slug: "ripstop-sling-bag",
    styleCode: "VLR-G04-FW26",
    nameEn: "Ripstop Sling Bag",
    nameMn: "Рипстоп мөрний цүнх",
    descriptionEn:
      "Hands-free sling with two zip compartments and a quick-release buckle.",
    descriptionMn:
      "Хоёр цахилгаантай тасалгаа, хурдан тайлдаг тэврэлттэй, гар чөлөөтэй мөрний цүнх.",
    priceMnt: 129000,
    collection: "gorpcore",
    category: "bags",
    gender: "UNISEX",
    availability: "READY_STOCK",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: ONE_SIZE,
    colors: [
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#232323" },
      { key: "sage", nameEn: "Sage", nameMn: "Ногоовтор", hex: "#8C9784" },
      { key: "signal", nameEn: "Signal", nameMn: "Дохио улбар", hex: "#D96A2B" },
    ],
    tags: [],
    soldCount: 58,
  },
  {
    slug: "cable-knit-crewneck",
    styleCode: "VLR-O01-FW26",
    nameEn: "Cable Knit Crewneck",
    nameMn: "Сүлжмэл хээтэй свитер",
    descriptionEn:
      "Heavy cable knit in a relaxed fit, finished with a ribbed collar, cuffs and hem.",
    descriptionMn:
      "Сул эсгүүртэй, зузаан сүлжмэл хээтэй свитер. Зах, ханцуй, энгэр нь резинэн сүлжээстэй.",
    priceMnt: 249000,
    collection: "old-money",
    category: "knitwear",
    gender: "UNISEX",
    availability: "READY_STOCK",
    isNew: true,
    isFeatured: true,
    inDrop: true,
    sizes: MEN_SIZES,
    colors: [
      { key: "cream", nameEn: "Cream", nameMn: "Цөцгий", hex: "#EDE6D5" },
      { key: "navy", nameEn: "Navy", nameMn: "Хар хөх", hex: "#26324A" },
      { key: "bottle", nameEn: "Bottle", nameMn: "Шилэн ногоон", hex: "#2F4A3B" },
    ],
    tags: ["wool", "layering"],
    soldCount: 72,
  },
  {
    slug: "pleated-wool-trouser",
    styleCode: "VLR-O02-FW26",
    nameEn: "Pleated Wool Trouser",
    nameMn: "Хуниастай ноосон өмд",
    descriptionEn:
      "Double-pleated wool-blend trouser with pressed creases and turn-ups.",
    descriptionMn:
      "Давхар хуниастай, индүүдсэн зураастай, шуумагтай ноос холимог өмд.",
    priceMnt: 229000,
    collection: "old-money",
    category: "trousers",
    gender: "MEN",
    availability: "READY_STOCK",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: MEN_SIZES,
    colors: [
      { key: "charcoal", nameEn: "Charcoal", nameMn: "Нүүрсэн саарал", hex: "#3B3C3F" },
      { key: "taupe", nameEn: "Taupe", nameMn: "Бор саарал", hex: "#8E8474" },
      { key: "navy", nameEn: "Navy", nameMn: "Хар хөх", hex: "#283247" },
    ],
    tags: ["wool"],
    soldCount: 29,
  },
  {
    slug: "pleated-midi-skirt",
    styleCode: "VLR-O03-FW26",
    nameEn: "Pleated Midi Skirt",
    nameMn: "Хуниастай миди банзал",
    descriptionEn: "Knife-pleated midi skirt that moves when you do.",
    descriptionMn: "Таныг хөдлөхөд хамт хөдөлдөг нарийн хуниастай миди банзал.",
    priceMnt: 199000,
    collection: "old-money",
    category: "skirts",
    gender: "WOMEN",
    availability: "READY_STOCK",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: WOMEN_SIZES,
    colors: [
      { key: "camel", nameEn: "Camel", nameMn: "Тэмээн шаргал", hex: "#B8905F" },
      { key: "cream", nameEn: "Cream", nameMn: "Цөцгий", hex: "#EAE3D2" },
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#1D1D1D" },
    ],
    tags: [],
    soldCount: 33,
  },
  {
    slug: "penny-loafer",
    styleCode: "VLR-O04-FW26",
    nameEn: "Penny Loafer",
    nameMn: "Пенни лофер",
    descriptionEn: "Leather penny loafer on a stacked heel.",
    descriptionMn: "Давхарласан өсгийтэй арьсан пенни лофер гутал.",
    priceMnt: 299000,
    collection: "old-money",
    category: "footwear",
    gender: "UNISEX",
    availability: "PRE_ORDER",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: ["39", "40", "41", "42", "43", "44"],
    colors: [
      { key: "brown", nameEn: "Brown", nameMn: "Бор", hex: "#4A3326" },
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#1A1A1A" },
      { key: "tan", nameEn: "Tan", nameMn: "Шаргал бор", hex: "#8E5D3A" },
    ],
    tags: ["leather"],
    soldCount: 18,
  },
  {
    slug: "heavyweight-hoodie",
    styleCode: "VLR-S01-FW26",
    nameEn: "Heavyweight Hoodie",
    nameMn: "Зузаан малгайтай цамц",
    descriptionEn:
      "Brushed heavyweight fleece in a boxy fit with a double-layer hood.",
    descriptionMn:
      "Давхар малгайтай, хайрцаг эсгүүртэй, дотроо хөвөнтэй зузаан флийс цамц.",
    priceMnt: 169000,
    collection: "street",
    category: "tops",
    gender: "UNISEX",
    availability: "READY_STOCK",
    isNew: true,
    isFeatured: true,
    inDrop: true,
    sizes: MEN_SIZES,
    colors: [
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#1C1C1C" },
      { key: "heather", nameEn: "Heather", nameMn: "Цайвар саарал", hex: "#B8B8B4" },
      { key: "washed", nameEn: "Washed", nameMn: "Угаасан", hex: "#6F6A62" },
    ],
    tags: ["heavyweight"],
    soldCount: 96,
  },
  {
    slug: "boxy-logo-tee",
    styleCode: "VLR-S02-FW26",
    nameEn: "Boxy Logo Tee",
    nameMn: "Логотой футболк",
    descriptionEn:
      "Heavy cotton tee with a dropped shoulder and a small Valour chest logo.",
    descriptionMn:
      "Унжсан мөртэй, цээжиндээ жижиг Valour логотой зузаан хөвөн футболк.",
    priceMnt: 89000,
    collection: "street",
    category: "tops",
    gender: "UNISEX",
    availability: "READY_STOCK",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: MEN_SIZES,
    colors: [
      { key: "white", nameEn: "White", nameMn: "Цагаан", hex: "#F3F3F0" },
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#1C1C1C" },
      { key: "washed", nameEn: "Washed", nameMn: "Угаасан", hex: "#8D8C88" },
    ],
    tags: ["heavyweight"],
    soldCount: 121,
  },
  {
    slug: "baggy-denim",
    styleCode: "VLR-S03-FW26",
    nameEn: "Baggy Denim",
    nameMn: "Өргөн жинсэн өмд",
    descriptionEn: "Wide-leg rigid denim cut long, so it stacks at the hem.",
    descriptionMn: "Шагайндаа нугардаг урт, өргөн хөлтэй хатуу жинсэн өмд.",
    priceMnt: 199000,
    collection: "street",
    category: "trousers",
    gender: "WOMEN",
    availability: "READY_STOCK",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: WOMEN_SIZES,
    colors: [
      { key: "indigo", nameEn: "Indigo", nameMn: "Индиго", hex: "#2F3D5A" },
      { key: "mid-wash", nameEn: "Mid Wash", nameMn: "Дунд угаалга", hex: "#7D8FA8" },
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#232323" },
    ],
    tags: ["denim"],
    soldCount: 47,
  },
  {
    slug: "ribbed-beanie",
    styleCode: "VLR-S04-FW26",
    nameEn: "Ribbed Beanie",
    nameMn: "Сүлжмэл малгай",
    descriptionEn: "Fine-rib beanie with a deep turn-up and a woven label.",
    descriptionMn: "Гүн эргүүлгэтэй, нэхмэл шошготой нарийн сүлжмэл малгай.",
    priceMnt: 59000,
    collection: "street",
    category: "headwear",
    gender: "UNISEX",
    availability: "READY_STOCK",
    isNew: false,
    isFeatured: false,
    inDrop: false,
    sizes: ONE_SIZE,
    colors: [
      { key: "black", nameEn: "Black", nameMn: "Хар", hex: "#1D1D1D" },
      { key: "acid", nameEn: "Acid", nameMn: "Хүчиллэг ногоон", hex: "#C8D63B" },
      { key: "grey", nameEn: "Grey", nameMn: "Саарал", hex: "#9A9A96" },
    ],
    tags: [],
    soldCount: 88,
  },
];

export const SEED_COUPONS = [
  {
    code: "WELCOME10",
    description: "10% off a first order over 100,000₮",
    type: "PERCENTAGE" as const,
    value: 10,
    minSubtotalMnt: 100000,
    maxDiscountMnt: 50000,
    perUserLimit: 1,
    usageLimit: null,
    expiresAt: new Date("2027-06-30T15:59:59.000Z"),
  },
  {
    code: "ALTITUDE20K",
    description: "20,000₮ off Drop 005 orders over 300,000₮",
    type: "FIXED" as const,
    value: 20000,
    minSubtotalMnt: 300000,
    maxDiscountMnt: null,
    perUserLimit: 1,
    usageLimit: 200,
    expiresAt: new Date("2026-12-31T15:59:59.000Z"),
  },
] as const;

/** Demo accounts. Passwords come from SEED_ADMIN_PASSWORD / SEED_CUSTOMER_PASSWORD in .env. */
export const SEED_USERS = [
  { email: "admin@valour.mn", name: "Valour Admin", role: "ADMIN" as const },
  { email: "temuulen@example.com", name: "Тэмүүлэн Б.", role: "CUSTOMER" as const },
  { email: "anu@example.com", name: "Ану Г.", role: "CUSTOMER" as const },
  { email: "sara@example.com", name: "Sara K.", role: "CUSTOMER" as const },
] as const;

export const SEED_REVIEWS = [
  { product: "alpine-shell-jacket", user: "temuulen@example.com", rating: 5, title: "Салхинд үнэхээр тэсвэртэй", body: "Зайсан дээр -20 хэмд өмсөж үзсэн — свитер дээгүүр өмсөхөд яг таарч байна." },
  { product: "alpine-shell-jacket", user: "sara@example.com", rating: 4, title: "Great shell, runs roomy", body: "Took my usual M and it fits over a thick knit. Sleeves are a touch long." },
  { product: "heavyweight-hoodie", user: "anu@example.com", rating: 5, title: "Маш зузаан, чанартай", body: "Угаасны дараа агшаагүй. Хар өнгө нь бүдгэрэхгүй байна." },
  { product: "heavyweight-hoodie", user: "temuulen@example.com", rating: 5, title: "Хамгийн их өмсдөг цамц", body: "Хайрцаг эсгүүр нь гоё харагддаг." },
  { product: "cable-knit-crewneck", user: "sara@example.com", rating: 5, title: "Proper heavy knit", body: "Warm enough on its own for October in UB. The cream is beautiful." },
  { product: "boxy-logo-tee", user: "anu@example.com", rating: 4, title: "Сайхан даавуутай", body: "Мөр нь унжсан, гоё эсгүүртэй. Хэмжээ нь жаахан том." },
] as const;

/** A type alias (not an interface) so it satisfies Prisma's JSON input type. */
export type SeedSpec = {
  labelEn: string;
  labelMn: string;
  valueEn: string;
  valueMn: string;
};

const spec = (labelEn: string, labelMn: string, valueEn: string, valueMn: string): SeedSpec => ({
  labelEn,
  labelMn,
  valueEn,
  valueMn,
});

const MATERIAL = ["Material", "Материал"] as const;
const FIT = ["Fit", "Эсгүүр"] as const;
const CARE = ["Care", "Арчилгаа"] as const;
const ORIGIN = ["Made in", "Үйлдвэрлэсэн"] as const;

const WASH_COLD = spec(...CARE, "Machine wash cold, hang dry", "Хүйтэн усаар угааж, дэлгэж хатаана");
const DRY_CLEAN = spec(...CARE, "Dry clean only", "Зөвхөн хими цэвэрлэгээ");
const SPOT_CLEAN = spec(...CARE, "Spot clean", "Толбыг цэвэрлэнэ");

/** Detail-page spec rows per product slug. */
export const SEED_SPECS: Record<string, SeedSpec[]> = {
  "alpine-shell-jacket": [spec(...MATERIAL, "3-layer nylon, 20K/20K membrane", "3 давхар нейлон, 20K/20K мембран"), spec(...FIT, "Relaxed — size down for a closer fit", "Чөлөөтэй — ойр эсгүүрт нэг хэмжээ бага"), WASH_COLD, spec(...ORIGIN, "South Korea", "Өмнөд Солонгос")],
  "trail-cargo-pant": [spec(...MATERIAL, "Cotton–nylon ripstop", "Хөвөн–нейлон рипстоп"), spec(...FIT, "Straight, mid rise", "Шулуун, дунд бэлхүүс"), WASH_COLD, spec(...ORIGIN, "Vietnam", "Вьетнам")],
  "cropped-down-puffer": [spec(...MATERIAL, "Nylon shell, 90/10 duck down", "Нейлон гадар, 90/10 нугасны өд"), spec(...FIT, "Boxy, cropped at the waist", "Хайрцаг хэлбэр, бэлхүүс хүртэл"), DRY_CLEAN, spec(...ORIGIN, "China", "Хятад")],
  "ripstop-sling-bag": [spec(...MATERIAL, "Water-resistant ripstop nylon", "Ус тэсвэртэй рипстоп нейлон"), spec("Size", "Хэмжээ", "32 × 16 × 8 cm, 4 L", "32 × 16 × 8 см, 4 л"), SPOT_CLEAN, spec(...ORIGIN, "Vietnam", "Вьетнам")],
  "cable-knit-crewneck": [spec(...MATERIAL, "70% Mongolian yak wool, 30% merino", "70% монгол сарлагийн ноос, 30% мерино"), spec(...FIT, "Relaxed", "Чөлөөтэй"), spec(...CARE, "Hand wash cold, dry flat", "Хүйтэн усаар гараар угааж, дэлгэж хатаана"), spec(...ORIGIN, "Mongolia", "Монгол")],
  "pleated-wool-trouser": [spec(...MATERIAL, "60% wool, 40% polyester", "60% ноос, 40% полиэстр"), spec(...FIT, "High rise, tapered leg", "Өндөр бэлхүүс, нарийссан хөл"), DRY_CLEAN, spec(...ORIGIN, "Turkey", "Турк")],
  "pleated-midi-skirt": [spec(...MATERIAL, "Polyester crepe", "Полиэстр креп"), spec(...FIT, "Elastic back waist, midi length", "Ар талдаа резинтэй, миди урт"), WASH_COLD, spec(...ORIGIN, "Turkey", "Турк")],
  "penny-loafer": [spec(...MATERIAL, "Polished calf leather, leather sole", "Өнгөлсөн тугалын арьс, арьсан ул"), spec(...FIT, "True to EU size", "EU хэмжээгээр"), spec(...CARE, "Polish regularly, use shoe trees", "Тогтмол тосолж, хэлбэржүүлэгч хэрэглэнэ"), spec(...ORIGIN, "Portugal", "Португал")],
  "heavyweight-hoodie": [spec(...MATERIAL, "480 gsm brushed cotton fleece", "480 гр/м² хөвөн флийс"), spec(...FIT, "Boxy, dropped shoulder", "Хайрцаг эсгүүр, унжсан мөр"), WASH_COLD, spec(...ORIGIN, "Mongolia", "Монгол")],
  "boxy-logo-tee": [spec(...MATERIAL, "260 gsm cotton jersey", "260 гр/м² хөвөн трикотаж"), spec(...FIT, "Boxy, dropped shoulder", "Хайрцаг эсгүүр, унжсан мөр"), WASH_COLD, spec(...ORIGIN, "Mongolia", "Монгол")],
  "baggy-denim": [spec(...MATERIAL, "14 oz rigid cotton denim", "14 oz хатуу хөвөн жинс"), spec(...FIT, "Wide leg, long inseam", "Өргөн хөл, урт"), spec(...CARE, "Wash inside out, cold", "Дотор талаар нь хүйтэн усаар угаана"), spec(...ORIGIN, "China", "Хятад")],
  "ribbed-beanie": [spec(...MATERIAL, "Merino wool blend", "Мерино ноос холимог"), spec(...FIT, "One size, deep turn-up", "Нэг хэмжээ, гүн эргүүлэгтэй"), spec(...CARE, "Hand wash cold", "Хүйтэн усаар гараар угаана"), spec(...ORIGIN, "Mongolia", "Монгол")],
};
