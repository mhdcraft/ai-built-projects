// Dev demo data for sub-PRD 02. Phones use Latin digits; some suppliers have only a name.
export const SEED_CATEGORIES: readonly { title: string; description?: string }[] = [
  { title: 'لوازم التحریر', description: 'دفتر، خودکار، کاغذ و سایر لوازم اداری' },
  { title: 'مواد غذایی', description: 'کالاهای خوراکی بسته‌بندی‌شده' },
  { title: 'شوینده‌ها', description: 'مواد شوینده و پاک‌کننده خانگی' },
  { title: 'ابزارآلات', description: 'ابزار دستی و برقی' },
  { title: 'لوازم برقی', description: 'کابل، لامپ و تجهیزات برقی' },
  { title: 'بسته‌بندی' },
  { title: 'نوشیدنی‌ها', description: 'آب‌میوه، نوشابه و آب معدنی' },
  { title: 'بهداشتی', description: 'محصولات بهداشتی و مراقبتی' },
];

export interface SeedSupplier {
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export const SEED_SUPPLIERS: readonly SeedSupplier[] = [
  {
    name: 'شرکت پخش البرز',
    contactPerson: 'محمد کاظمی',
    phone: '09121110001',
    email: 'sales@alborz.example.test',
    address: 'تهران، خیابان ولیعصر، پلاک ۱۲',
    notes: 'تحویل در ۴۸ ساعت',
  },
  {
    name: 'بازرگانی نوین',
    contactPerson: 'پریسا محمدی',
    phone: '09121110002',
    email: 'info@novin.example.test',
  },
  { name: 'پخش سپهر', contactPerson: 'امین فروتن', phone: '09121110003', address: 'اصفهان، چهارباغ بالا' },
  { name: 'گروه صنعتی آریا', contactPerson: 'سعید نادری', phone: '09121110004', email: 'aria@example.test' },
  { name: 'تجارت شرق', phone: '09121110005', address: 'مشهد، بلوار وکیل‌آباد' },
  { name: 'لوازم‌اداری پارس', contactPerson: 'لیلا حسینی', phone: '09121110006' },
  {
    name: 'شرکت نوشینه',
    contactPerson: 'کامران بهرامی',
    phone: '09121110007',
    email: 'order@noshine.example.test',
  },
  { name: 'پخش دلپذیر', contactPerson: 'مهسا اکبری', phone: '09121110008', notes: 'فقط پرداخت نقدی' },
  { name: 'ابزار ایران' },
  {
    name: 'برق‌آوران',
    contactPerson: 'حمید صالحی',
    phone: '09121110010',
    email: 'info@barghavaran.example.test',
  },
  {
    name: 'بسته‌بندی ماندگار',
    contactPerson: 'شیما رحیمی',
    phone: '09121110011',
    address: 'کرج، شهرک صنعتی',
  },
  { name: 'بهداشت‌گستر', phone: '09121110012', email: 'sales@behdasht.example.test' },
  { name: 'فروشگاه مرکزی' },
];
