import type { Unit } from '@inv/shared';

// Dev demo data for sub-PRD 03. SKUs are PRD-000001 and up, in this order. Prices are whole Toman and
// cost is below price (a few cost 0). Quantity is not here: every product starts at 0 until task 04.
export interface SeedProduct {
  title: string;
  /** Title of a seeded category. */
  category: string;
  unit: Unit;
  price: number;
  cost: number;
  /** Name of a seeded supplier; omitted for products without a default supplier. */
  supplier?: string;
  /** Gets a generated placeholder image. */
  image?: true;
}

const STATIONERY = 'لوازم التحریر';
const FOOD = 'مواد غذایی';
const CLEANING = 'شوینده‌ها';
const TOOLS = 'ابزارآلات';
const ELECTRIC = 'لوازم برقی';
const PACKAGING = 'بسته‌بندی';
const DRINKS = 'نوشیدنی‌ها';
const HYGIENE = 'بهداشتی';

const PARS = 'لوازم‌اداری پارس';
const ALBORZ = 'شرکت پخش البرز';
const NOVIN = 'بازرگانی نوین';
const SEPEHR = 'پخش سپهر';
const ARIA = 'گروه صنعتی آریا';
const NOSHINE = 'شرکت نوشینه';
const DELPAZIR = 'پخش دلپذیر';
const ABZAR = 'ابزار ایران';
const BARGH = 'برق‌آوران';
const MANDEGAR = 'بسته‌بندی ماندگار';
const BEHDASHT = 'بهداشت‌گستر';

export const SEED_PRODUCTS: readonly SeedProduct[] = [
  // لوازم التحریر
  {
    title: 'دفتر ۱۰۰ برگ سیمی',
    category: STATIONERY,
    unit: 'pcs',
    price: 45_000,
    cost: 32_000,
    supplier: PARS,
    image: true,
  },
  { title: 'خودکار آبی بیک', category: STATIONERY, unit: 'pcs', price: 8_000, cost: 5_500, supplier: PARS },
  { title: 'مداد مشکی HB', category: STATIONERY, unit: 'pcs', price: 6_000, cost: 4_000, supplier: PARS },
  {
    title: 'کاغذ A4 بسته ۵۰۰ برگی',
    category: STATIONERY,
    unit: 'box',
    price: 320_000,
    cost: 270_000,
    supplier: PARS,
    image: true,
  },
  {
    title: 'ماژیک وایت‌برد قرمز',
    category: STATIONERY,
    unit: 'pcs',
    price: 22_000,
    cost: 15_000,
    supplier: PARS,
  },
  { title: 'منگنه متوسط', category: STATIONERY, unit: 'pcs', price: 55_000, cost: 38_000 },
  { title: 'چسب مایع ۵۰ گرمی', category: STATIONERY, unit: 'pcs', price: 12_000, cost: 0, supplier: PARS },
  {
    title: 'پوشه زونکن A4',
    category: STATIONERY,
    unit: 'pcs',
    price: 38_000,
    cost: 26_000,
    supplier: ALBORZ,
  },
  // مواد غذایی
  {
    title: 'برنج ایرانی هاشمی',
    category: FOOD,
    unit: 'kg',
    price: 185_000,
    cost: 160_000,
    supplier: SEPEHR,
    image: true,
  },
  { title: 'شکر سفید', category: FOOD, unit: 'kg', price: 52_000, cost: 46_000, supplier: SEPEHR },
  { title: 'عدس درجه یک', category: FOOD, unit: 'kg', price: 98_000, cost: 85_000, supplier: SEPEHR },
  { title: 'نخود', category: FOOD, unit: 'kg', price: 88_000, cost: 75_000, supplier: SEPEHR },
  { title: 'لپه', category: FOOD, unit: 'kg', price: 92_000, cost: 80_000, supplier: SEPEHR },
  {
    title: 'چای سیاه ممتاز',
    category: FOOD,
    unit: 'kg',
    price: 450_000,
    cost: 390_000,
    supplier: DELPAZIR,
    image: true,
  },
  { title: 'خرما مضافتی', category: FOOD, unit: 'kg', price: 260_000, cost: 220_000, supplier: DELPAZIR },
  { title: 'پسته اکبری', category: FOOD, unit: 'kg', price: 1_450_000, cost: 1_250_000 },
  { title: 'روغن مایع ۱ لیتری', category: FOOD, unit: 'pcs', price: 95_000, cost: 82_000, supplier: ALBORZ },
  { title: 'ماکارونی ۵۰۰ گرمی', category: FOOD, unit: 'pcs', price: 28_000, cost: 22_000, supplier: ALBORZ },
  {
    title: 'رب گوجه‌فرنگی ۸۰۰ گرمی',
    category: FOOD,
    unit: 'pcs',
    price: 65_000,
    cost: 52_000,
    supplier: ALBORZ,
  },
  {
    title: 'تن ماهی کنسرو',
    category: FOOD,
    unit: 'pcs',
    price: 78_000,
    cost: 63_000,
    supplier: NOVIN,
    image: true,
  },
  {
    title: 'بیسکویت ساقه‌طلایی (کارتن)',
    category: FOOD,
    unit: 'box',
    price: 540_000,
    cost: 460_000,
    supplier: NOVIN,
  },
  // شوینده‌ها
  {
    title: 'مایع ظرفشویی ۱ لیتری',
    category: CLEANING,
    unit: 'pcs',
    price: 58_000,
    cost: 44_000,
    supplier: ALBORZ,
    image: true,
  },
  {
    title: 'پودر لباسشویی ۳ کیلویی',
    category: CLEANING,
    unit: 'pcs',
    price: 190_000,
    cost: 150_000,
    supplier: ALBORZ,
  },
  {
    title: 'مایع دستشویی ۵۰۰ میلی‌لیتر',
    category: CLEANING,
    unit: 'pcs',
    price: 42_000,
    cost: 30_000,
    supplier: ALBORZ,
  },
  {
    title: 'شیشه‌پاک‌کن ۵۰۰ میلی‌لیتر',
    category: CLEANING,
    unit: 'pcs',
    price: 36_000,
    cost: 25_000,
    supplier: ALBORZ,
  },
  { title: 'سفیدکننده ۴ لیتری', category: CLEANING, unit: 'pcs', price: 72_000, cost: 55_000 },
  {
    title: 'اسکاچ ظرفشویی بسته ۱۰ تایی',
    category: CLEANING,
    unit: 'box',
    price: 85_000,
    cost: 60_000,
    supplier: ALBORZ,
  },
  {
    title: 'دستمال کاغذی (کارتن ۲۰ تایی)',
    category: CLEANING,
    unit: 'box',
    price: 420_000,
    cost: 350_000,
    supplier: BEHDASHT,
    image: true,
  },
  // ابزارآلات
  { title: 'پیچ‌گوشتی دوسو', category: TOOLS, unit: 'pcs', price: 48_000, cost: 33_000, supplier: ABZAR },
  {
    title: 'آچار فرانسه ۱۲ اینچ',
    category: TOOLS,
    unit: 'pcs',
    price: 185_000,
    cost: 140_000,
    supplier: ABZAR,
    image: true,
  },
  { title: 'چکش ۵۰۰ گرمی', category: TOOLS, unit: 'pcs', price: 120_000, cost: 90_000, supplier: ABZAR },
  { title: 'انبردست', category: TOOLS, unit: 'pcs', price: 95_000, cost: 70_000, supplier: ABZAR },
  { title: 'متر ۵ متری', category: TOOLS, unit: 'pcs', price: 65_000, cost: 0, supplier: ABZAR },
  {
    title: 'دریل شارژی ۱۲ ولت',
    category: TOOLS,
    unit: 'pcs',
    price: 2_350_000,
    cost: 1_900_000,
    supplier: ARIA,
    image: true,
  },
  {
    title: 'مجموعه مته ۱۵ عددی',
    category: TOOLS,
    unit: 'box',
    price: 380_000,
    cost: 290_000,
    supplier: ARIA,
  },
  { title: 'نوار چسب برق', category: TOOLS, unit: 'pcs', price: 15_000, cost: 10_000 },
  // لوازم برقی
  {
    title: 'لامپ ال‌ای‌دی ۹ وات',
    category: ELECTRIC,
    unit: 'pcs',
    price: 35_000,
    cost: 24_000,
    supplier: BARGH,
    image: true,
  },
  {
    title: 'لامپ ال‌ای‌دی ۱۲ وات',
    category: ELECTRIC,
    unit: 'pcs',
    price: 48_000,
    cost: 33_000,
    supplier: BARGH,
  },
  {
    title: 'سیم برق ۲×۱.۵ (رول ۱۰۰ متری)',
    category: ELECTRIC,
    unit: 'box',
    price: 2_900_000,
    cost: 2_450_000,
    supplier: BARGH,
  },
  { title: 'پریز ارت‌دار', category: ELECTRIC, unit: 'pcs', price: 28_000, cost: 18_000, supplier: BARGH },
  { title: 'کلید تک‌پل', category: ELECTRIC, unit: 'pcs', price: 22_000, cost: 14_000, supplier: BARGH },
  {
    title: 'چندراهی ۶ خانه',
    category: ELECTRIC,
    unit: 'pcs',
    price: 185_000,
    cost: 140_000,
    supplier: BARGH,
    image: true,
  },
  {
    title: 'باتری قلمی (بسته ۴ تایی)',
    category: ELECTRIC,
    unit: 'pcs',
    price: 60_000,
    cost: 44_000,
    supplier: ARIA,
  },
  { title: 'کابل شارژ تایپ‌سی', category: ELECTRIC, unit: 'pcs', price: 90_000, cost: 55_000 },
  // بسته‌بندی
  {
    title: 'کیسه زباله بزرگ (رول)',
    category: PACKAGING,
    unit: 'pcs',
    price: 45_000,
    cost: 32_000,
    supplier: MANDEGAR,
  },
  {
    title: 'نایلون فریزری (بسته ۱۰۰ تایی)',
    category: PACKAGING,
    unit: 'pcs',
    price: 38_000,
    cost: 27_000,
    supplier: MANDEGAR,
    image: true,
  },
  {
    title: 'کارتن بسته‌بندی متوسط (بسته ۱۰ تایی)',
    category: PACKAGING,
    unit: 'box',
    price: 210_000,
    cost: 160_000,
    supplier: MANDEGAR,
  },
  {
    title: 'نوار چسب پهن شفاف',
    category: PACKAGING,
    unit: 'pcs',
    price: 25_000,
    cost: 17_000,
    supplier: MANDEGAR,
  },
  {
    title: 'فویل آلومینیومی ۳۰ متری',
    category: PACKAGING,
    unit: 'pcs',
    price: 58_000,
    cost: 0,
    supplier: MANDEGAR,
  },
  {
    title: 'سلفون حبابدار (رول)',
    category: PACKAGING,
    unit: 'pcs',
    price: 120_000,
    cost: 90_000,
    supplier: MANDEGAR,
  },
  // نوشیدنی‌ها
  {
    title: 'آب معدنی ۱.۵ لیتری',
    category: DRINKS,
    unit: 'pcs',
    price: 15_000,
    cost: 10_000,
    supplier: NOSHINE,
    image: true,
  },
  {
    title: 'آب‌میوه پرتقال ۱ لیتری',
    category: DRINKS,
    unit: 'pcs',
    price: 48_000,
    cost: 36_000,
    supplier: NOSHINE,
  },
  {
    title: 'نوشابه کولا ۲ لیتری',
    category: DRINKS,
    unit: 'pcs',
    price: 52_000,
    cost: 40_000,
    supplier: NOSHINE,
  },
  {
    title: 'دوغ گازدار ۱.۵ لیتری',
    category: DRINKS,
    unit: 'pcs',
    price: 38_000,
    cost: 28_000,
    supplier: NOSHINE,
  },
  {
    title: 'آب معدنی (کارتن ۶ تایی)',
    category: DRINKS,
    unit: 'box',
    price: 85_000,
    cost: 60_000,
    supplier: NOSHINE,
  },
  { title: 'عرق نعناع ۱ لیتری', category: DRINKS, unit: 'pcs', price: 70_000, cost: 52_000 },
  // بهداشتی
  {
    title: 'شامپو ۴۰۰ میلی‌لیتر',
    category: HYGIENE,
    unit: 'pcs',
    price: 95_000,
    cost: 70_000,
    supplier: BEHDASHT,
    image: true,
  },
  {
    title: 'خمیر دندان ۱۰۰ میلی‌لیتر',
    category: HYGIENE,
    unit: 'pcs',
    price: 55_000,
    cost: 40_000,
    supplier: BEHDASHT,
  },
  { title: 'مسواک نرم', category: HYGIENE, unit: 'pcs', price: 30_000, cost: 20_000, supplier: BEHDASHT },
  {
    title: 'صابون دستشویی (بسته ۴ تایی)',
    category: HYGIENE,
    unit: 'pcs',
    price: 42_000,
    cost: 30_000,
    supplier: BEHDASHT,
  },
  {
    title: 'ماسک سه‌لایه (جعبه ۵۰ تایی)',
    category: HYGIENE,
    unit: 'box',
    price: 140_000,
    cost: 95_000,
    supplier: BEHDASHT,
  },
  { title: 'دستمال مرطوب', category: HYGIENE, unit: 'pcs', price: 32_000, cost: 22_000 },
  {
    title: 'ضدعفونی‌کننده دست ۵۰۰ میلی‌لیتر',
    category: HYGIENE,
    unit: 'pcs',
    price: 68_000,
    cost: 0,
    supplier: BEHDASHT,
  },
];
