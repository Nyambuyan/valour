import type { LocalizedText } from "@/types";

/**
 * Storefront copy from the "Valour — Store Website" design canvas (English),
 * with Mongolian translations. Brand words (Gorpcore, Old Money, Street, Drop 005)
 * stay in Latin script on purpose — they are product names, not prose.
 */
type Copy = Record<string, LocalizedText>;

const t = (en: string, mn: string): LocalizedText => ({ en, mn });

export const ANNOUNCEMENTS: readonly LocalizedText[] = [
  t("Drop 005 — Altitude is live", "Drop 005 — Altitude худалдаанд гарлаа"),
  t("Next drop 12.12 — 20:00 UB", "Дараагийн drop 12.12 — 20:00 УБ"),
  t("Pay with QPay & SocialPay", "QPay болон SocialPay-ээр төлөөрэй"),
  t("Ready stock & pre-order", "Бэлэн бараа ба урьдчилсан захиалга"),
  t("Бэлэн зарагдаж байна", "Бэлэн зарагдаж байна"),
];

export const HEADER_COPY = {
  openMenu: t("Open menu", "Цэс нээх"),
  closeMenu: t("Close menu", "Цэс хаах"),
  backToTop: t("Valour — back to top", "Valour — дээш буцах"),
  bag: t("Bag", "Сагс"),
  language: t("Language", "Хэл"),
} satisfies Copy;

export const HERO_COPY = {
  ariaLabel: t("New drop", "Шинэ drop"),
  kicker: t("New drop", "Шинэ drop"),
  tagline: t(
    "Built for the mountain, worn in the city.",
    "Ууланд зориулж бүтээсэн, хотод өмсөхөд төгс.",
  ),
  shopDrop: t("Shop the drop", "Drop-ийг үзэх"),
  explore: t("Explore the store", "Дэлгүүрээр аялах"),
  locationLine1: t("Ulaanbaatar, MN", "Улаанбаатар, MN"),
  locationLine2: t("Alt. 1,350 m", "Өндөр 1,350 м"),
  styles: t("Gorpcore · Old Money · Street", "Gorpcore · Old Money · Street"),
} satisfies Copy;

export const DROP_COPY = {
  eyebrow: t("(01) — New drop", "(01) — Шинэ drop"),
  viewAll: t("View the full store", "Бүх барааг үзэх"),
  nextDrop: t("Next drop", "Дараагийн drop"),
  timerLabel: t("Time until the next drop", "Дараагийн drop хүртэлх хугацаа"),
  days: t("Days", "Өдөр"),
  hours: t("Hrs", "Цаг"),
  minutes: t("Min", "Мин"),
  seconds: t("Sec", "Сек"),
  isLive: t("is live", "худалдаанд гарлаа"),
  notifyMe: t("Notify me", "Мэдэгдэл авах"),
} satisfies Copy;

export const WARDROBE_COPY = {
  eyebrow: t("(02) — The wardrobes", "(02) — Хувцасны шүүгээ"),
  titleA: t("Three ways to dress.", "Хувцаслах гурван арга."),
  titleB: t("One name.", "Нэг нэр."),
  body: t(
    "Shop by the way you dress. Every wardrobe carries men’s, women’s and accessories — edited into small drops, not endless racks.",
    "Өөрийн хувцаслалтын хэв маягаар сонгоорой. Шүүгээ бүрт эрэгтэй, эмэгтэй хувцас болон дагалдах хэрэгсэл бий — эцэс төгсгөлгүй тавиур биш, цөөн тоотой drop болгон шигшсэн.",
  ),
  pieces: t("pieces", "бараа"),
  men: t("Men", "Эрэгтэй"),
  women: t("Women", "Эмэгтэй"),
  accessories: t("Accessories", "Дагалдах"),
} satisfies Copy;

export const STORE_COPY = {
  eyebrow: t("(03) — The store", "(03) — Дэлгүүр"),
  title: t("The Store", "Дэлгүүр"),
  wardrobeGroup: t("Wardrobe", "Шүүгээ"),
  departmentGroup: t("Department", "Хэсэг"),
  all: t("All", "Бүгд"),
  men: t("Men", "Эрэгтэй"),
  women: t("Women", "Эмэгтэй"),
  accessories: t("Accessories", "Дагалдах"),
  emptyTitle: t("Nothing here yet.", "Одоохондоо бараа алга."),
  emptyBody: t("The next drop lands", "Дараагийн drop ирэх өдөр"),
} satisfies Copy;

export const ABOUT_COPY = {
  eyebrow: t("(04) — About the store", "(04) — Бидний тухай"),
  title: t(
    "Valour is an Ulaanbaatar store for people who dress with intent.",
    "Valour бол зорилготойгоор хувцасладаг хүмүүст зориулсан Улаанбаатарын дэлгүүр.",
  ),
  titleEm: t("Courage, worn well.", "Зориг, зөв өмсөхөд."),
  body1: t(
    "We curate three wardrobes under one name — technical pieces for the mountain, timeless pieces for the table, and street pieces for everything in between. For men and women, in small drops.",
    "Бид нэг нэрийн дор гурван шүүгээг бүрдүүлдэг — уулын техникийн хувцас, ширээний ард өмсөх цаг үеэс үл хамаарах хувцас, тэдгээрийн хооронд бүх зүйлд зориулсан гудамжны хувцас. Эрэгтэй, эмэгтэй хүнд, цөөн тоотой drop-оор.",
  ),
  body2: t(
    "Quality you can reach, not luxury you can’t.",
    "Хүрэх боломжгүй тансаг биш, хүртээмжтэй чанар.",
  ),
  p1Title: t("Curated, not crowded", "Олон биш, шилдэг"),
  p1Body: t(
    "Every drop is edited down to pieces we’d wear ourselves.",
    "Drop бүрийг бид өөрсдөө өмсөх хувцаснуудаар л шигшдэг.",
  ),
  p2Title: t("Ready stock & pre-order", "Бэлэн ба урьдчилсан захиалга"),
  p2Body: t(
    "Buy what’s on the rail today, or reserve the next drop with a deposit — clear timelines, honest shipment updates.",
    "Өнөөдөр тавиур дээр байгааг аваарай, эсвэл дараагийн drop-ийг урьдчилгаа төлбөрөөр захиалаарай — тодорхой хугацаа, шударга хүргэлтийн мэдээлэл.",
  ),
  p3Title: t("Pay the local way", "Танил аргаар төлөөрэй"),
  p3Body: t(
    "QPay and SocialPay at checkout, and real people in our Instagram DMs when you need a hand.",
    "Төлбөрөө QPay, SocialPay-ээр, тусламж хэрэгтэй үед Instagram DM-ээр жинхэнэ хүмүүс хариулна.",
  ),
} satisfies Copy;

export const DROPLIST_COPY = {
  eyebrow: t("(05) — The drop list", "(05) — Drop жагсаалт"),
  emailLabel: t("Email address", "И-мэйл хаяг"),
  placeholder: t("Enter your email address…", "И-мэйл хаягаа оруулна уу…"),
  submit: t("Join the list", "Жагсаалтад нэгдэх"),
  submitting: t("Joining…", "Нэгдэж байна…"),
  consent: t(
    "I agree to receive drop alerts from Valour.",
    "Valour-оос drop-ийн мэдэгдэл авахыг зөвшөөрч байна.",
  ),
  invalidEmail: t("Enter a valid email address", "Зөв и-мэйл хаяг оруулна уу"),
  needConsent: t("Tick the box to join the list", "Нэгдэхийн тулд зөвшөөрлөө тэмдэглэнэ үү"),
  serverError: t(
    "Something went wrong — please try again",
    "Алдаа гарлаа — дахин оролдоно уу",
  ),
  doneTitle: t("You’re on the list.", "Та жагсаалтад нэгдлээ."),
  doneBody: t("We’ll message you before", "Бид танд мэдэгдэх болно —"),
} satisfies Copy;

export const FOOTER_COPY = {
  shop: t("Shop", "Дэлгүүр"),
  newDrop: t("New drop", "Шинэ drop"),
  accessories: t("Accessories", "Дагалдах хэрэгсэл"),
  help: t("Help", "Тусламж"),
  sizeGuide: t("Size guide", "Хэмжээний заавар"),
  delivery: t("Delivery & returns", "Хүргэлт ба буцаалт"),
  preorderTerms: t("Pre-order terms", "Урьдчилсан захиалгын нөхцөл"),
  contact: t("Contact", "Холбоо барих"),
  follow: t("Follow", "Дагах"),
  dropList: t("Drop list", "Drop жагсаалт"),
  store: t("Store", "Дэлгүүр"),
  city: t("Ulaanbaatar, Mongolia", "Улаанбаатар, Монгол"),
  shipping: t("Shipping to: Mongolia (MNT ₮)", "Хүргэлт: Монгол улс (MNT ₮)"),
  payments: t("Payments: QPay · SocialPay", "Төлбөр: QPay · SocialPay"),
  backToTop: t("Back to top", "Дээш буцах"),
} satisfies Copy;

export const MENU_COPY = {
  newDrop: t("New Drop", "Шинэ Drop"),
  accessories: t("Accessories", "Дагалдах"),
  about: t("About", "Бидний тухай"),
  aboutCaption: t("About Valour", "Valour-ын тухай"),
  newPieces: t("new pieces", "шинэ бараа"),
  pieces: t("pieces", "бараа"),
  timeless: t("Old Money — Timeless style", "Old Money — Мөнхийн хэв маяг"),
  streetStyle: t("Street style", "Гудамжны хэв маяг"),
  mainNav: t("Main", "Үндсэн цэс"),
} satisfies Copy;

export const PRODUCT_COPY = {
  quickView: t("Quick view", "Дэлгэрэнгүй"),
  quickAdd: t("Quick add", "Шууд нэмэх"),
  add: t("Add", "Нэмэх"),
  new: t("New", "Шинэ"),
  preOrder: t("Pre-order", "Урьдчилсан"),
  readyStock: t("Ready stock", "Бэлэн байгаа"),
  soldOut: t("Sold out", "Дууссан"),
  lowStock: t("Few left", "Цөөн үлдсэн"),
  unisex: t("Unisex", "Хүйс харгалзахгүй"),
  men: t("Men", "Эрэгтэй"),
  women: t("Women", "Эмэгтэй"),
  accessories: t("Accessories", "Дагалдах"),
  colour: t("Colour", "Өнгө"),
  size: t("Size", "Хэмжээ"),
  sizeGuide: t("Size guide", "Хэмжээний заавар"),
  chooseSize: t("Choose a size first", "Эхлээд хэмжээгээ сонгоно уу"),
  selectSize: t("Select a size", "Хэмжээ сонгох"),
  addToBag: t("Add to bag", "Сагсанд нэмэх"),
  adding: t("Adding…", "Нэмж байна…"),
  added: t("Added to your bag", "Сагсанд нэмэгдлээ"),
  addedSuffix: t("added", "нэмэгдлээ"),
  payNote: t("QPay · SocialPay at checkout", "Төлбөр: QPay · SocialPay"),
  close: t("Close product details", "Дэлгэрэнгүйг хаах"),
  detailsLabel: t("Product details", "Барааны дэлгэрэнгүй"),
  in: t("in", "—"),
  size_: t("size", "хэмжээ"),
  fitTitle: t("Size & fit", "Хэмжээ ба тохирц"),
  fitBody: t(
    "Fits true to size. Between sizes? Send us your height on Instagram and we’ll help you choose.",
    "Хэмжээ нь стандартын дагуу. Хоёр хэмжээний дунд байвал Instagram-аар өндрөө илгээгээрэй, бид сонгоход тань тусална.",
  ),
  deliveryTitle: t("Delivery & pre-order", "Хүргэлт ба урьдчилсан захиалга"),
  deliveryBody: t(
    "Ready-stock pieces ship from Ulaanbaatar. Pre-order pieces are secured with a deposit, with a clear arrival window and shipment updates along the way.",
    "Бэлэн бараа Улаанбаатараас илгээгдэнэ. Урьдчилсан захиалгын барааг урьдчилгаа төлбөрөөр баталгаажуулж, ирэх хугацаа болон хүргэлтийн мэдээллийг тогтмол хүргэнэ.",
  ),
  paymentTitle: t("Payment", "Төлбөр"),
  paymentBody: t(
    "Pay with QPay or SocialPay at checkout.",
    "Захиалга баталгаажуулахдаа QPay эсвэл SocialPay-ээр төлнө.",
  ),
} satisfies Copy;

export const BAG_COPY = {
  label: t("Shopping bag", "Худалдан авалтын сагс"),
  title: t("Bag", "Сагс"),
  close: t("Close bag", "Сагс хаах"),
  closePanel: t("Close panel", "Цонх хаах"),
  emptyTitle: t("Your bag is empty.", "Таны сагс хоосон байна."),
  emptyBody: t("is live — start there.", "худалдаанд гарсан — эндээс эхлээрэй."),
  subtotal: t("Subtotal", "Дүн"),
  note: t(
    "Delivery and payment at checkout — QPay · SocialPay",
    "Хүргэлт ба төлбөрийг дараагийн алхамд — QPay · SocialPay",
  ),
  checkout: t("Checkout", "Захиалах"),
  continue: t("Continue shopping", "Үргэлжлүүлэн үзэх"),
  remove: t("Remove", "Хасах"),
  decrease: t("Decrease quantity", "Тоог хасах"),
  increase: t("Increase quantity", "Тоог нэмэх"),
  viewBag: t("View bag", "Сагс үзэх"),
  unavailable: t("No longer available", "Худалдаанд байхгүй болсон"),
  checkoutSoon: t(
    "Checkout with QPay & SocialPay is the next build step",
    "QPay ба SocialPay төлбөр дараагийн шатанд холбогдоно",
  ),
} satisfies Copy;

export const LISTING_COPY = {
  allEyebrow: t("(—) The store", "(—) Дэлгүүр"),
  allTitle: t("Everything", "Бүх бараа"),
  allLede: t(
    "Every piece across Gorpcore, Old Money and Street — ready stock and pre-order.",
    "Gorpcore, Old Money, Street — бэлэн болон урьдчилсан захиалгын бүх бараа.",
  ),
  results: t("pieces", "бараа"),
  filters: t("Filters", "Шүүлтүүр"),
  hideFilters: t("Hide filters", "Шүүлтүүр хаах"),
  clear: t("Clear all", "Бүгдийг арилгах"),
  sort: t("Sort", "Эрэмбэ"),
  size: t("Size", "Хэмжээ"),
  colour: t("Colour", "Өнгө"),
  price: t("Price", "Үнэ"),
  availability: t("Availability", "Бэлэн байдал"),
  inStock: t("In stock only", "Зөвхөн бэлэн"),
  rating: t("Rating", "Үнэлгээ"),
  fourUp: t("4★ & up", "4★ ба дээш"),
  under: t("Under", "Доош"),
  over: t("and up", "ба дээш"),
  department: t("Department", "Хэсэг"),
  all: t("All", "Бүгд"),
  men: t("Men", "Эрэгтэй"),
  women: t("Women", "Эмэгтэй"),
  accessories: t("Accessories", "Дагалдах"),
  empty: t("Nothing matches those filters.", "Шүүлтүүрт тохирох бараа алга."),
  emptyHint: t("Try removing a filter or two.", "Нэг хоёр шүүлтүүр хасаад үзээрэй."),
  prev: t("Previous", "Өмнөх"),
  next: t("Next", "Дараах"),
  page: t("Page", "Хуудас"),
  of: t("of", "/"),
  sortNewest: t("Newest", "Шинэ"),
  sortPopular: t("Most popular", "Эрэлттэй"),
  sortPriceAsc: t("Price: low to high", "Үнэ: багаас их"),
  sortPriceDesc: t("Price: high to low", "Үнэ: ихээс бага"),
  sortRating: t("Top rated", "Өндөр үнэлгээтэй"),
  breadcrumbHome: t("Home", "Нүүр"),
  breadcrumbStore: t("Store", "Дэлгүүр"),
} satisfies Copy;

export const WISHLIST_COPY = {
  title: t("Wishlist", "Хадгалсан"),
  eyebrow: t("(—) Saved pieces", "(—) Хадгалсан бараа"),
  lede: t("Pieces you’ve saved for later.", "Дараа авахаар хадгалсан бараанууд."),
  add: t("Save to wishlist", "Хадгалах"),
  remove: t("Remove from wishlist", "Хадгалснаас хасах"),
  saved: t("saved", "хадгалагдлаа"),
  removed: t("removed from wishlist", "хадгалснаас хасагдлаа"),
  view: t("View", "Үзэх"),
  failed: t("Couldn’t update your wishlist — try again", "Хадгалж чадсангүй — дахин оролдоно уу"),
  empty: t("Nothing saved yet.", "Одоохондоо хадгалсан зүйл алга."),
  emptyHint: t("Tap the heart on any piece to keep it here.", "Дуртай бараан дээрх зүрхийг дарж хадгалаарай."),
} satisfies Copy;

export const SEARCH_COPY = {
  open: t("Search", "Хайх"),
  close: t("Close search", "Хайлт хаах"),
  placeholder: t("Search jackets, knitwear, denim…", "Куртик, свитер, жинс хайх…"),
  label: t("Search the store", "Дэлгүүрээс хайх"),
  eyebrow: t("(—) Search", "(—) Хайлт"),
  resultsFor: t("Results for", "Хайлтын үр дүн:"),
  none: t("No pieces match", "Тохирох бараа олдсонгүй:"),
  noneHint: t("Check the spelling or try a broader word like “jacket” or “knit”.", "Үгээ шалгах эсвэл “куртик”, “свитер” гэх мэт ерөнхий үгээр хайна уу."),
  viewAll: t("See all results", "Бүх үр дүнг харах"),
  popular: t("Popular", "Түгээмэл"),
  typeMore: t("Type at least 2 letters", "Дор хаяж 2 үсэг бичнэ үү"),
} satisfies Copy;

export const PDP_COPY = {
  buyNow: t("Buy now", "Шууд авах"),
  specs: t("Details", "Дэлгэрэнгүй"),
  reviews: t("Reviews", "Сэтгэгдэл"),
  noReviews: t("No reviews yet.", "Сэтгэгдэл алга."),
  noReviewsHint: t("Customers can review pieces after their order arrives.", "Захиалга хүргэгдсэний дараа сэтгэгдэл үлдээх боломжтой."),
  verified: t("Verified purchase", "Баталгаажсан худалдан авалт"),
  basedOn: t("based on", "нийт"),
  reviewsCount: t("reviews", "сэтгэгдэл"),
  related: t("You may also like", "Танд таалагдаж магадгүй"),
  recentlyViewed: t("Recently viewed", "Сүүлд үзсэн"),
  deposit: t("Pre-order — pay a deposit now, the rest before dispatch", "Урьдчилсан захиалга — одоо урьдчилгаа, үлдэгдлийг илгээхээс өмнө"),
  depositPct: t("deposit", "урьдчилгаа"),
  zoomHint: t("Hover to zoom", "Томруулж харах"),
  styleCode: t("Style", "Загварын код"),
} satisfies Copy;

export const CART_COPY = {
  discount: t("Discount", "Хөнгөлөлт"),
  total: t("Total", "Нийт"),
  couponLabel: t("Promo code", "Промо код"),
  couponPlaceholder: t("Promo code", "Промо код"),
  apply: t("Apply", "Ашиглах"),
  removeCoupon: t("Remove code", "Кодыг хасах"),
  applied: t("applied", "хэрэглэгдлээ"),
  checking: t("Updating…", "Шинэчилж байна…"),
  onlyLeft: t("Only {n} left — quantity updated", "Зөвхөн {n} үлдсэн — тоог шинэчиллээ"),
  unavailable: t("Sold out — remove to continue", "Дууссан — үргэлжлүүлэхийн тулд хасна уу"),
  preorder: t("Pre-order", "Урьдчилсан захиалга"),
  maxReached: t("No more in stock", "Үлдэгдэл хүрэлцэхгүй"),
  priceError: t("Couldn’t update prices — check your connection", "Үнийг шинэчилж чадсангүй — холболтоо шалгана уу"),
  rateLimited: t("Too many code attempts — try again in a few minutes", "Хэт олон оролдлого — хэдэн минутын дараа дахин оролдоно уу"),
  couponReasons: {
    not_found: t("That code doesn’t exist", "Ийм код байхгүй байна"),
    inactive: t("That code is no longer active", "Энэ код идэвхгүй болсон"),
    not_started: t("That code isn’t active yet", "Энэ код хараахан идэвхжээгүй"),
    expired: t("That code has expired", "Энэ кодын хугацаа дууссан"),
    usage_limit: t("That code has been fully used", "Энэ кодыг ашиглах эрх дууссан"),
    already_used: t("You’ve already used this code", "Та энэ кодыг аль хэдийн ашигласан"),
    min_subtotal: t("Spend {amount} to use this code", "Энэ кодыг ашиглахын тулд {amount}-с дээш худалдан авна уу"),
  } satisfies Record<string, LocalizedText>,
} as const;
