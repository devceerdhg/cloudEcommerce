/**
 * Bangladesh Address -> Shipping Zone ('DHAKA' | 'OUTSIDE') Auto-Detector
 * Covers all 64 districts (English, alternate spellings, and Bangla)
 * plus major Dhaka City areas/thanas.
 */

const OUTSIDE_DISTRICT_RULES = [
  { city: 'Cumilla', patterns: ['cumilla', 'comilla', 'homna', 'daudkandi', 'chandina', 'laksam', 'কুমিল্লা'] },
  { city: 'Chattogram', patterns: ['chattogram', 'chittagong', 'ctg', 'potiya', 'patiya', 'sitakunda', 'hathazari', 'agrabad', 'nasirabad', 'চট্টগ্রাম'] },
  { city: 'Sylhet', patterns: ['sylhet', 'sylet', 'zindabazar', 'beanibazar', 'সিলেট'] },
  { city: 'Rajshahi', patterns: ['rajshahi', 'rajsahi', 'রাজশাহী'] },
  { city: 'Khulna', patterns: ['khulna', 'খুলনা'] },
  { city: 'Barishal', patterns: ['barishal', 'barisal', 'বরিশাল'] },
  { city: 'Rangpur', patterns: ['rangpur', 'রংপুর'] },
  { city: 'Mymensingh', patterns: ['mymensingh', 'mymensing', 'ময়মনসিংহ', 'ময়মনসিংহ'] },
  { city: 'Gazipur', patterns: ['gazipur', 'gajipur', 'joydebpur', 'kaliakoir', 'sreepur', 'kapasia', 'গাজীপুর'] },
  { city: 'Narayanganj', patterns: ['narayanganj', 'narayangonj', 'fatullah', 'siddhirganj', 'rupganj', 'sonargaon', 'araihazar', 'নারায়ণগঞ্জ', 'নারায়ণগঞ্জ'] },
  { city: 'Bogura', patterns: ['bogura', 'bogra', 'বগুড়া', 'বগুড়া'] },
  { city: 'Jashore', patterns: ['jashore', 'jessore', 'benapole', 'যশোর'] },
  { city: "Cox's Bazar", patterns: ["cox's bazar", 'coxs bazar', 'cox bazar', 'coxsbazar', 'teknaf', 'ukhiya', 'কক্সবাজার'] },
  { city: 'Brahmanbaria', patterns: ['brahmanbaria', 'b.baria', 'b-baria', 'b baria', 'ashuganj', 'brammanbaria', 'ব্রাহ্মণবাড়িয়া', 'ব্রাহ্মণবাড়িয়া'] },
  { city: 'Tangail', patterns: ['tangail', 'mirzapur', 'madhupur', 'টাঙ্গাইল'] },
  { city: 'Noakhali', patterns: ['noakhali', 'maijdee', 'begumganj', 'chowmuhani', 'নোয়াখালী', 'নোয়াখালী'] },
  { city: 'Feni', patterns: ['feni', 'daganbhuiyan', 'chhagalnaiya', 'ফেনী'] },
  { city: 'Chandpur', patterns: ['chandpur', 'hajiganj', 'matlab', 'চাঁদপুর'] },
  { city: 'Lakshmipur', patterns: ['lakshmipur', 'laxmipur', 'raipur', 'লক্ষ্মীপুর'] },
  { city: 'Dinajpur', patterns: ['dinajpur', 'দিনাজপুর'] },
  { city: 'Pabna', patterns: ['pabna', 'ishwardi', 'পাবনা'] },
  { city: 'Sirajganj', patterns: ['sirajganj', 'sirajgonj', 'সিরাজগঞ্জ'] },
  { city: 'Narsingdi', patterns: ['narsingdi', 'narshingdi', 'madhabdi', 'নরসিংদী'] },
  { city: 'Manikganj', patterns: ['manikganj', 'manikgonj', 'মানিকগঞ্জ'] },
  { city: 'Munshiganj', patterns: ['munshiganj', 'munshigonj', 'bikrampur', 'মুন্সীগঞ্জ', 'মুন্সিগঞ্জ'] },
  { city: 'Faridpur', patterns: ['faridpur', 'ফরিদপুর'] },
  { city: 'Gopalganj', patterns: ['gopalganj', 'gopalgonj', 'গোপালগঞ্জ'] },
  { city: 'Madaripur', patterns: ['madaripur', 'মাদারীপুর'] },
  { city: 'Shariatpur', patterns: ['shariatpur', 'শরীয়তপুর', 'শরীয়তপুর'] },
  { city: 'Rajbari', patterns: ['rajbari', 'রাজবাড়ী', 'রাজবাড়ী'] },
  { city: 'Kishoreganj', patterns: ['kishoreganj', 'kishoregonj', 'bhairab', 'কিশোরগঞ্জ'] },
  { city: 'Jamalpur', patterns: ['jamalpur', 'জামালপুর'] },
  { city: 'Sherpur', patterns: ['sherpur', 'শেরপুর'] },
  { city: 'Netrokona', patterns: ['netrokona', 'netrakona', 'নেত্রকোনা', 'নেত্রকোণা'] },
  { city: 'Habiganj', patterns: ['habiganj', 'habigonj', 'হবিগঞ্জ'] },
  { city: 'Moulvibazar', patterns: ['moulvibazar', 'maulvibazar', 'srimangal', 'sreemangal', 'মৌলভীবাজার'] },
  { city: 'Sunamganj', patterns: ['sunamganj', 'sunamgonj', 'সুনামগঞ্জ'] },
  { city: 'Kushtia', patterns: ['kushtia', 'kustia', 'কুষ্টিয়া', 'কুষ্টিয়া'] },
  { city: 'Jhenaidah', patterns: ['jhenaidah', 'jhinaidah', 'ঝিনাইদহ'] },
  { city: 'Chuadanga', patterns: ['chuadanga', 'চুয়াডাঙ্গা', 'চুয়াডাঙ্গা'] },
  { city: 'Meherpur', patterns: ['meherpur', 'মেহেরপুর'] },
  { city: 'Magura', patterns: ['magura', 'মাগুরা'] },
  { city: 'Narail', patterns: ['narail', 'নড়াইল', 'নড়াইল'] },
  { city: 'Satkhira', patterns: ['satkhira', 'সাতক্ষীরা'] },
  { city: 'Bagerhat', patterns: ['bagerhat', 'বাগেরহাট'] },
  { city: 'Pirojpur', patterns: ['pirojpur', 'পিরোজপুর'] },
  { city: 'Jhalokati', patterns: ['jhalokati', 'jhalakathi', 'ঝালকাঠি'] },
  { city: 'Bhola', patterns: ['bhola', 'ভোলা'] },
  { city: 'Patuakhali', patterns: ['patuakhali', 'kuakata', 'পটুয়াখালী', 'পটুয়াখালী'] },
  { city: 'Barguna', patterns: ['barguna', 'বরগুনা'] },
  { city: 'Natore', patterns: ['natore', 'নাটোর'] },
  { city: 'Naogaon', patterns: ['naogaon', 'নওগাঁ'] },
  { city: 'Joypurhat', patterns: ['joypurhat', 'জয়পুরহাট', 'জয়পুরহাট'] },
  { city: 'Chapainawabganj', patterns: ['chapainawabganj', 'chapai nawabganj', 'nawabganj', 'চাঁপাইনবাবগঞ্জ'] },
  { city: 'Thakurgaon', patterns: ['thakurgaon', 'ঠাকুরগাঁও'] },
  { city: 'Panchagarh', patterns: ['panchagarh', 'পঞ্চগড়', 'পঞ্চগড়'] },
  { city: 'Nilphamari', patterns: ['nilphamari', 'saidpur', 'নীলফামারী'] },
  { city: 'Lalmonirhat', patterns: ['lalmonirhat', 'লালমনিরহাট'] },
  { city: 'Kurigram', patterns: ['kurigram', 'কুড়িগ্রাম', 'কুড়িগ্রাম'] },
  { city: 'Gaibandha', patterns: ['gaibandha', 'গাইবান্ধা'] },
  { city: 'Rangamati', patterns: ['rangamati', 'রাঙামাটি', 'রাঙ্গামাটি'] },
  { city: 'Bandarban', patterns: ['bandarban', 'বান্দরবান'] },
  { city: 'Khagrachhari', patterns: ['khagrachhari', 'khagrachari', 'খাগড়াছড়ি', 'খাগড়াছড়ি'] },
];

const DHAKA_CITY_PATTERNS = [
  'dhaka',
  'ঢাকা',
  'mirpur',
  'মিরপুর',
  'uttara',
  'উত্তরা',
  'dhanmondi',
  'ধানমন্ডি',
  'gulshan',
  'গুলশান',
  'banani',
  'বনানী',
  'mohammadpur',
  'মোহাম্মদপুর',
  'badda',
  'বাড্ডা',
  'bashundhara',
  'বসুন্ধরা',
  'motijheel',
  'মতিঝিল',
  'farmgate',
  'ফার্মগেট',
  'khilgaon',
  'খিলগাঁও',
  'jatrabari',
  'যাত্রাবাড়ী',
  'যাত্রাবাড়ী',
  'rampura',
  'রামপুরা',
  'mohakhali',
  'মহাখালী',
  'malibagh',
  'মালিবাগ',
  'moghbazar',
  'মগবাজার',
  'tejgaon',
  'তেজগাঁও',
  'shyamoli',
  'শ্যামলী',
  'adabor',
  'lalbagh',
  'লালবাগ',
  'hazaribagh',
  'demra',
  'ডেমরা',
  'paltan',
  'পল্টন',
  'shahbagh',
  'শাহবাগ',
  'kalabagan',
  'baridhara',
  'niketan',
  'nikunja',
  'khilkhet',
  'খিলক্ষেত',
  'banasree',
  'বনশ্রী',
  'aftabnagar',
  'wari',
  'ওয়ারী',
  'ওয়ারী',
  'agargaon',
  'kafrul',
  'cantonment',
  'pallabi',
  'paltan',
  'keraniganj',
  'কেরানীগঞ্জ',
  'savar',
  'সাভার',
  'ashulia',
  'আশুলিয়া',
  'আশুলিয়া',
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesPattern(text, pattern) {
  if (/[^\x00-\x7F]/.test(pattern)) {
    return text.includes(pattern);
  }
  const re = new RegExp(`(^|[^a-z])${escapeRegex(pattern)}([^a-z]|$)`, 'i');
  return re.test(text);
}

/**
 * Detect Bangladesh shipping zone and city from a free-text address and optional city string.
 * Returns `{ zone: 'DHAKA' | 'OUTSIDE', city: string }` or `null` when ambiguous/empty.
 */
export function detectShippingZoneFromAddress(street = '', city = '') {
  const combined = `${String(street || '')} ${String(city || '')}`.trim().toLowerCase();
  if (combined.length < 3) return null;

  // Check outside-Dhaka districts first so strings like "Comilla, Dhaka" resolve to OUTSIDE/Cumilla
  for (const rule of OUTSIDE_DISTRICT_RULES) {
    for (const pat of rule.patterns) {
      if (matchesPattern(combined, pat)) {
        return { zone: 'OUTSIDE', city: rule.city };
      }
    }
  }

  for (const pat of DHAKA_CITY_PATTERNS) {
    if (matchesPattern(combined, pat)) {
      return { zone: 'DHAKA', city: 'Dhaka' };
    }
  }

  return null;
}
