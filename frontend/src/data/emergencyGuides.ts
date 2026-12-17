export const EMERGENCY_CONTACTS = [
  { name: 'State Emergency Ops (SEOC)', numbers: ['1070', '1079'], available: '24x7 Toll Free', type: 'state' },
  { name: 'DDMA Dhemaji Control Room', numbers: ['03753-224222', '03753-224340'], available: 'Active District Watch', type: 'district' },
  { name: 'NDRF 1st Battalion (Patgaon)', numbers: ['0361-2849005', '94350-02222'], available: 'Rapid Boat Dispatch', type: 'ndrf' },
  { name: 'SDRF Flood Rescue Cell', numbers: ['1077 (District Tollfree)'], available: 'Speedboat Team Stationed', type: 'sdrf' },
  { name: 'Medical / Trauma Ambulance', numbers: ['108'], available: 'Emergency Paramedics', type: 'medical' },
] as const;

export const REGIONAL_GUIDES = {
  assamese: {
    language: 'অসমীয়া (Assamese)',
    title: 'বানপানীৰ পূৰ্ব প্ৰস্তুতি আৰু জীৱন ৰক্ষাৰ নিৰ্দেশনাৱলী',
    sub: 'অসম ৰাজ্যিক দুৰ্যোগ ব্যৱস্থাপনা প্ৰাধিকৰণ (ASDMA) আৰু FloodGuard দ্বাৰা প্ৰকাশিত',
    before: [
      'আধাৰ কাৰ্ড, মাটিৰ পট্টা, ৰেচন কাৰ্ড আৰু অন্যান্য গুৰুত্বপূৰ্ণ নথি জলৰোধী পলিথিন মোনাত পেক কৰক।',
      '৭২ ঘণ্টাৰ বাবে পৰ্যাপ্ত বিশুদ্ধ খোৱাপানী, হেল’জেন/ক্ল’ৰিন টেবলেট আৰু শুকান চিৰা-মুড়ি মজুত ৰাখক।',
      'মোবাইল ফোন, হাই-প্ৰৱাহ টৰ্চলাইট আৰু পাৱাৰ বেংক সম্পূৰ্ণ চাৰ্জ কৰি ৰাখক।',
      'গৰু-ম’হ আৰু ঘৰচীয়া জীৱ-জন্তুৰ ৰছী খুলি দিয়ক আৰু উচ্চ মথাউৰি বা আশ্ৰয় শিবিৰলৈ স্থানান্তৰ কৰক।',
      'চোতালত পানী সোমোৱালৈ অপেক্ষা নকৰিব; বিপদসীমা অতিক্ৰম কৰাৰ লগে লগে নিৰাপদ স্থানলৈ যাওক।',
    ],
    during: [
      'বৈ থকা বা কোবাল পানীত কেতিয়াও সাঁতুৰিব বা খোজ কাঢ়িব নালাগে। ১৫ চে.মি. পানীতে ডাঙৰ মানুহ উটি যাব পাৰে।',
      'ছিঙি পৰা বৈদ্যুতিক তাঁৰ, ট্ৰান্সফৰ্মাৰ আৰু বিজুলীৰ খুঁটাৰ পৰা সম্পূৰ্ণ আঁতৰত থাকক।',
      'বিপদ সংকেত আৰু নিৰ্দেশনা শুনিবলৈ আকাশবাণী গুৱাহাটী বা ডিডি অসমৰ বাতৰি শুনক।',
      'পানীত আৱদ্ধ হ’লে ওখ পকা চালত উঠি উজ্জ্বল ৰঙৰ কাপোৰেৰে উদ্ধাৰকাৰীক সংকেত দিয়ক।',
      'পানীত ডুবি থকা পথত গাড়ী নচলাব—৩০ চে.মি. পানীত গাড়ী সহজে উটি যায়।',
    ],
  },
  bodo: {
    language: 'बड़ो (Bodo)',
    title: 'दैबाना सिगां आरो समाव रैखाथि जानाय बिथोन',
    sub: 'ASDMA आरो FloodGuard जों फोसावनाय रैखाथि राहफोर',
    before: [
      'आधार कार्ड, हा-हुनि बिलाइ आरो गासै गोनांथार डकुमेन्टफोरखौ दै हाबहैयै पोलिथिन बेगत दोन।',
      '72 घन्टा सुबुंनि थाखाय दै लोंनाय, हलोजीन ट्याबलेट आरो सुकां जामुं (बैखा/मुरी) जमा खालामना दोन।',
      'मोबाइल आरो ब्याट्री-टार्चखौ पुराव चार्ज खालामना लाखि।',
      'गावनि मैसौ-गोरोफोरखौ गोजौ जायगायाव दोनहै, जिउ बासायनो फांसि होआलासे गोजौ दानाव दोन।',
    ],
    during: [
      'बोहैथि दैनाव जेबो समावबो हाबहानो नाङा। 15 से.मी. बोहैथि दैयानो मानसिफोरखौ बोजावहैनो हागौ।',
      'गावनि गारिखौ दै गोजौ लामायाव थौहैनो नाङा।',
      'सिग्नल होनो गावनि गोजौ नखर’आव गाखोना गाब गोनां दखना/गामोसा जों रेस्क्यु टिमखौ दिन्थि।',
    ],
  },
  english: {
    language: 'English',
    title: 'Assam Monsoon Flood Readiness & Survival Directives',
    sub: 'Authorized by ASDMA and FloodGuard Hydrological Intelligence',
    before: [
      'Pack Aadhaar, land deeds, and ration cards into airtight waterproof poly-sleeves.',
      'Store 72 hours of sealed clean drinking water, chlorine tablets, and dry roasted grains.',
      'Charge handsets, high-drain torchlights, and battery power banks fully right now.',
      'Untie domestic cattle and livestock; shift them to raised earth embankments (high bunds).',
      'Do not wait for water to enter courtyard before moving.',
    ],
    during: [
      'Never walk or swim through flowing water. 15 cm of moving water can knock an adult down.',
      'Strictly stay clear of severed transformers, electrical lines, and flooded iron lampposts.',
      'Tune AM transistor to All India Radio Guwahati / DD Assam for broadcast siren notices.',
      'If trapped, climb to reinforced roof slabs. Signal rescuers with brightly colored cloths.',
      "Turn Around, Don't Drown. Vehicles easily float in 30cm flow.",
    ],
  },
} as const;

