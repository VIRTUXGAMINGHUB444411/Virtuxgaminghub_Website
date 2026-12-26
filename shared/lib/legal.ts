/**
 * The café's policies, in English and Bengali. Players accept all of them with one tick.
 * Change `policyVersion` whenever the meaning changes: every player is then asked again.
 */
export const policyVersion = "2026-12-26";

export type Language = "en" | "bn";
export interface Consent { version: string; at: number; language: Language }
export const agreed = (person: { consent?: Consent } | null | undefined) => person?.consent?.version === policyVersion;

interface Section { id: string; title: string; points: string[] }
type Facts = { name: string; address: string; phone: string; email: string; cancelHours: number };

/** The words beside the tick, and the parts people most need to see before ticking it. */
export const consentText: Record<Language, { label: string; read: string; short: string; points: string[]; missing: string }> = {
  en: {
    label: "I am 18 or older, or a parent or guardian setting this up for my child. I agree to the café rules, the payment and refund policy and the theft and damage policy, and I consent to my details being used as the privacy notice says.",
    read: "Read the full policies", short: "What this means",
    points: [
      "I choose to pay for playing time. Once play has started, that money is not refunded, unless the café could not provide the service.",
      "The café has CCTV. If evidence shows that I stole or damaged something, I pay the full repair or replacement cost and the café may take legal action.",
      "I pay for time on gaming equipment. There is no betting and no gambling.",
      "My details run my account, bookings, bills and rewards. I can withdraw this consent at any time from my profile.",
    ],
    missing: "Tick the box to accept the café policies first.",
  },
  bn: {
    label: "আমার বয়স ১৮ বা তার বেশি, অথবা আমি অভিভাবক হিসেবে সন্তানের জন্য এটা খুলছি। ক্যাফের নিয়ম, পেমেন্ট ও রিফান্ড পলিসি এবং চুরি ও ক্ষতির পলিসি আমি মেনে নিচ্ছি, আর প্রাইভেসি নোটিস অনুযায়ী আমার তথ্য ব্যবহারে সম্মতি দিচ্ছি।",
    read: "পুরো পলিসি পড়ুন", short: "সহজ কথায়",
    points: [
      "আমি স্বেচ্ছায় খেলার সময়ের জন্য টাকা দিচ্ছি। খেলা শুরু হলে সেই টাকা ফেরত হয় না, যদি না ক্যাফে নিজে সার্ভিস দিতে ব্যর্থ হয়।",
      "ক্যাফেতে সিসিটিভি আছে। প্রমাণে যদি দেখা যায় আমি কিছু চুরি বা নষ্ট করেছি, তাহলে সারানো বা বদলানোর পুরো খরচ আমি দেব, আর ক্যাফে আইনি ব্যবস্থা নিতে পারে।",
      "আমি গেমিং যন্ত্র ব্যবহারের সময়ের জন্য টাকা দিই। এখানে কোনো বাজি বা জুয়া নেই।",
      "আমার তথ্য লাগে অ্যাকাউন্ট, বুকিং, বিল ও রিওয়ার্ডের জন্য। প্রোফাইল থেকে যেকোনো সময় এই সম্মতি তুলে নিতে পারি।",
    ],
    missing: "আগে বক্সে টিক দিয়ে ক্যাফের পলিসি মেনে নিন।",
  },
};

/** Shown wherever a player is about to pay, and on every bill. */
export const paymentNote = "Payment is voluntary and is for time on gaming equipment, food or a pass. Playing time is not refunded once play has started, unless the café could not provide it.";

const english = ({ name, address, phone, email, cancelHours }: Facts): Section[] => [
  { id: "about", title: "About these policies", points: [
    `These policies are between you and ${name}, ${address}. They cover the café, its website and its apps.`,
    "You accept them with one tick when you sign in. We record the date, the version and the language you used. If something important changes, we ask you again.",
    "The account holder must be 18 or older. Anyone younger may play only with the permission of a parent or guardian, who opens the account, accepts these policies and is responsible for the visit.",
    "Nothing here takes away a right that the law gives you.",
  ] },
  { id: "rules", title: "Café rules", points: [
    "Follow the staff's instructions, treat other players with respect and keep to your booked time.",
    "Not allowed: smoking or vaping, alcohol, drugs, weapons, fighting, threats, harassment, or abusive or discriminatory language.",
    "Do not photograph or film other people without their permission.",
    "Do not install software, use cheats, open or unplug equipment, change settings, or use someone else's account.",
    "Do not use our computers or internet for piracy, hacking, betting, sexual or other illegal content, or anything else against the law. You are responsible for what you do online here, and we give information to the authorities when the law requires it.",
    "Sign out of your own game, email and payment accounts before you leave. We are not responsible for an account left open.",
    "Staff may refuse entry or end a visit for a serious breach of these rules. Time lost because of your own breach is not refunded.",
  ] },
  { id: "theft", title: "Theft, damage and CCTV", points: [
    "CCTV records the café's public areas for safety and to prevent theft. There are no cameras in toilets.",
    "Check your station before you play and tell staff about any fault at once, so an earlier fault is not counted against you.",
    "If CCTV footage or other reliable evidence shows that you stole, broke or deliberately misused café property, you must pay the full cost of repairing or replacing it, and any other loss that the café can prove it caused.",
    "We will show you the reason, the evidence we rely on and how the amount was worked out, and you may answer before the amount is settled. Normal wear and faults you did not cause are never charged to you.",
    "The café may also report the matter to the police, hand over the footage and take civil or criminal action. Paying for the loss does not prevent this.",
    "For someone under 18, the parent or guardian who accepted these policies is responsible for the cost, as far as the law allows.",
    "Footage is overwritten in the normal course. It is kept longer only when an incident, a claim or the authorities need it.",
  ] },
  { id: "refunds", title: "Payments and refunds", points: [
    "Prices are shown before you pay. You decide freely whether to pay, and nobody at the café may force you to buy playing time, food or a pass. By paying you confirm that the payment is voluntary.",
    "Once play has started, the money paid for that session is not refunded. This includes leaving early, losing a game, not liking a game, or being asked to leave for breaking the rules.",
    `You can cancel a booking up to ${cancelHours} ${cancelHours === 1 ? "hour" : "hours"} before it starts and have any advance returned. If you cancel later or do not come, the advance may be kept for the time that was held for you.`,
    "Passes and wallet minutes are personal, expire on the date shown and cannot be exchanged for cash. Once any of the time is used, they are not refunded.",
    "Food is not refunded once it is being prepared, unless it is wrong, unsafe or not served.",
    "You do get your money back, or the lost time if you prefer, when the café is at fault: broken equipment, a power or network failure on our side, a station we cannot provide, a double payment or a wrong charge. Only the part you did not receive is returned.",
    "Tell the desk on the same day if you can, or write to us with the bill number. Approved refunds go back to the way you paid, normally within 7 working days.",
  ] },
  { id: "gambling", title: "Not gambling", points: [
    `${name} rents time on consoles, computers and other entertainment equipment. You pay a fixed price for time and equipment, and the price never depends on who wins or loses.`,
    "The café takes no bets or stakes, keeps no pool of players' money and pays no cash winnings.",
    "Betting between players, and real-money gaming, betting or casino sites and apps, are not allowed on our premises, equipment or internet. A visit ends at once for this, without a refund.",
    "Stamps, passes, wallet minutes and gifts are loyalty benefits. They have no cash value and cannot be won by chance, sold or exchanged for money.",
    "Any tournament has its own written rules, published before entry. Entry fees are never pooled as prize money.",
  ] },
  { id: "safety", title: "Health, food and belongings", points: [
    "Some games have flashing lights, violence or strong movement. If you have epilepsy, a heart condition, motion sickness or another condition that may be affected, take medical advice first and tell staff. Stop at once if you feel unwell.",
    "Take regular breaks. Staff may stop a long session for your safety.",
    "Players may use only games that suit their age rating. Staff may refuse a game to a younger player.",
    "Tell staff about food allergies before you order. Our kitchen handles milk, nuts, gluten and other allergens.",
    "Look after your phone, bag, money and vehicle. We are not responsible for losing them unless it was caused by our own negligence.",
  ] },
  { id: "privacy", title: "Privacy notice (DPDP Act, 2023)", points: [
    "What we use: your name, email, phone number and sign-in records. If you add them, your photo, birthday and address. When you visit, your bookings, playing time, orders, bills, payments, passes, stamps and feedback. In the café, CCTV footage.",
    "Why: to run your account, bookings, timers, orders, bills and rewards; to help you; to keep the café safe and prevent theft and fraud; and to keep the records the law requires. Photo, birthday and address are optional.",
    "Notifications: the player app needs them for orders, timers and bookings, so an account opens only on a device that allows them. Offers come with them, and you can switch offers off at any time in Profile.",
    "Who handles it for us: Clerk (sign-in), Supabase (database), Cloudflare (hosting), Razorpay when you pay online, and your browser's notification service if you allow notifications. Our public website also uses Google Analytics, through Google Tag Manager, to count visits; it sets cookies, and we do not connect it to your player account. Some of them store data outside India. We never sell your data. We never see or store your full card number.",
    "How long: while your account is open. Afterwards we erase it, except bills, payments, security logs and incident records that we must keep by law or for a claim.",
    "Your rights: see a copy of your data, correct it, have it erased, withdraw your consent, name someone to act for you after death or incapacity, and complain. Open Profile in the app, or contact us. Withdrawing is as easy as accepting. It does not undo what was done before, and online booking and ordering stop.",
    "Children: a parent or guardian must open the account of anyone under 18. We do not track children or aim advertising at them. We may ask the parent or guardian for proof of identity and age.",
    "If a data breach affects you, we will tell you and the Data Protection Board of India as the law requires.",
    `Questions and complaints about your data: ${email}, ${phone}. We answer as soon as we can and within 90 days at most. If you are not satisfied, you can complain to the Data Protection Board of India.`,
  ] },
  { id: "law", title: "Responsibility and disputes", points: [
    "We are not responsible for things outside our control, such as a game publisher's servers, a wider power or internet failure, or a player's own game account. This does not limit our responsibility for our own negligence or for poor service.",
    `Please contact us first at ${email} or ${phone}. We will try to settle the matter fairly.`,
    "Indian law applies. Disputes go to the competent courts in Nadia district, West Bengal. You keep the right to go to any consumer commission or authority that the law allows.",
    "If the English and Bengali versions differ, the English version applies, read in the way that is fair to the customer.",
  ] },
];

const bengali = ({ name, address, phone, email, cancelHours }: Facts): Section[] => [
  { id: "about", title: "এই পলিসি নিয়ে", points: [
    `এই পলিসি আপনার ও ${name}-এর মধ্যে, ঠিকানা ${address}। ক্যাফে, ওয়েবসাইট ও অ্যাপ সবকিছুতেই এটা চলে।`,
    "সাইন-ইনের সময় একটা টিক দিয়ে আপনি এগুলো মেনে নেন। তারিখ, পলিসির সংস্করণ ও ভাষা আমরা লিখে রাখি। গুরুত্বপূর্ণ কিছু বদলালে আবার জিজ্ঞেস করব।",
    "অ্যাকাউন্ট যাঁর নামে, তাঁর বয়স ১৮ বা তার বেশি হতে হবে। তার কম বয়সীরা শুধু মা-বাবা বা অভিভাবকের অনুমতি নিয়ে খেলতে পারবে। অভিভাবক অ্যাকাউন্ট খুলবেন, পলিসি মানবেন ও দায়িত্ব নেবেন।",
    "আইন আপনাকে যে অধিকার দেয়, এখানকার কোনো কথা তা কেড়ে নেয় না।",
  ] },
  { id: "rules", title: "ক্যাফের নিয়ম", points: [
    "স্টাফের কথা মেনে চলুন, অন্য প্লেয়ারদের সম্মান করুন, বুক করা সময়ের মধ্যে থাকুন।",
    "যা চলবে না: ধূমপান বা ভেপ, মদ, মাদক, অস্ত্র, মারামারি, হুমকি, হয়রানি, গালিগালাজ বা বৈষম্যমূলক কথা।",
    "অনুমতি ছাড়া অন্যের ছবি বা ভিডিও তুলবেন না।",
    "সফটওয়্যার ইনস্টল, চিট ব্যবহার, যন্ত্র খোলা বা প্লাগ টানা, সেটিং বদলানো বা অন্যের অ্যাকাউন্ট ব্যবহার করবেন না।",
    "আমাদের কম্পিউটার বা ইন্টারনেটে পাইরেসি, হ্যাকিং, বাজি, যৌন বা অন্য বেআইনি কনটেন্ট, বা কোনো বেআইনি কাজ চলবে না। এখানে অনলাইনে আপনি যা করেন তার দায় আপনার। আইন চাইলে আমরা কর্তৃপক্ষকে তথ্য দিই।",
    "বেরোনোর আগে নিজের গেম, ইমেইল ও পেমেন্ট অ্যাকাউন্ট থেকে সাইন-আউট করুন। খোলা রেখে গেলে তার দায় আমাদের নয়।",
    "গুরুতর নিয়মভঙ্গ হলে স্টাফ ঢুকতে না দিতে বা খেলা বন্ধ করতে পারেন। নিজের নিয়মভঙ্গে যে সময় নষ্ট হয়, তার টাকা ফেরত হয় না।",
  ] },
  { id: "theft", title: "চুরি, ক্ষতি ও সিসিটিভি", points: [
    "নিরাপত্তা ও চুরি আটকাতে ক্যাফের সাধারণ জায়গাগুলো সিসিটিভিতে রেকর্ড হয়। টয়লেটে কোনো ক্যামেরা নেই।",
    "খেলার আগে স্টেশন দেখে নিন, কোনো সমস্যা থাকলে সঙ্গে সঙ্গে স্টাফকে জানান। তাহলে আগের ক্ষতির দায় আপনার উপর পড়বে না।",
    "সিসিটিভি ফুটেজ বা অন্য নির্ভরযোগ্য প্রমাণে যদি দেখা যায় আপনি ক্যাফের জিনিস চুরি করেছেন, ভেঙেছেন বা ইচ্ছে করে নষ্ট করেছেন, তাহলে সারানো বা বদলানোর পুরো খরচ এবং ক্যাফে প্রমাণ করতে পারে এমন অন্য ক্ষতিও আপনাকে দিতে হবে।",
    "কারণ, প্রমাণ ও টাকার হিসাব আপনাকে দেখানো হবে, আর টাকা চূড়ান্ত হওয়ার আগে আপনি নিজের কথা বলতে পারবেন। স্বাভাবিক ক্ষয় বা আপনি করেননি এমন সমস্যার টাকা কখনও নেওয়া হবে না।",
    "ক্যাফে পুলিশে জানাতে, ফুটেজ জমা দিতে এবং দেওয়ানি বা ফৌজদারি ব্যবস্থাও নিতে পারে। ক্ষতিপূরণ দিলেও এই অধিকার থাকে।",
    "১৮ বছরের কম হলে, যে অভিভাবক পলিসি মেনেছেন, আইন যতটা অনুমতি দেয় ততটা খরচ তাঁর দায়িত্ব।",
    "ফুটেজ নিয়মমতো নিজে থেকেই মুছে যায়। কোনো ঘটনা, দাবি বা কর্তৃপক্ষের দরকারেই শুধু বেশি দিন রাখা হয়।",
  ] },
  { id: "refunds", title: "পেমেন্ট ও রিফান্ড", points: [
    "টাকা দেওয়ার আগেই দাম দেখানো হয়। টাকা দেবেন কিনা সেটা সম্পূর্ণ আপনার ইচ্ছা। খেলার সময়, খাবার বা পাস কিনতে ক্যাফের কেউ আপনাকে জোর করতে পারে না। টাকা দিয়ে আপনি জানাচ্ছেন যে স্বেচ্ছায় দিয়েছেন।",
    "খেলা শুরু হয়ে গেলে সেই সেশনের টাকা ফেরত হয় না। আগে চলে গেলে, গেমে হারলে, গেম ভালো না লাগলে বা নিয়ম ভাঙার জন্য বেরোতে হলেও না।",
    `বুকিং শুরুর ${cancelHours} ঘণ্টা আগে পর্যন্ত বাতিল করলে অগ্রিম টাকা ফেরত পাবেন। তার পরে বাতিল করলে বা না এলে, আপনার জন্য ধরে রাখা সময়ের বাবদ অগ্রিম রেখে দেওয়া হতে পারে।`,
    "পাস ও ওয়ালেটের মিনিট শুধু আপনার জন্য, লেখা তারিখে শেষ হয়, নগদে বদলানো যায় না। একবার ব্যবহার শুরু হলে টাকা ফেরত হয় না।",
    "খাবার বানানো শুরু হলে টাকা ফেরত হয় না, যদি না খাবার ভুল, অনিরাপদ হয় বা না দেওয়া হয়।",
    "ক্যাফের দোষ হলে টাকা, বা চাইলে নষ্ট হওয়া সময়, অবশ্যই ফেরত পাবেন: যন্ত্র খারাপ, আমাদের দিকের কারেন্ট বা নেটের সমস্যা, স্টেশন দিতে না পারা, দুবার টাকা কাটা বা ভুল বিল। যেটুকু পাননি শুধু সেটুকু ফেরত হয়।",
    "সম্ভব হলে সেদিনই ডেস্কে জানান, বা বিল নম্বর দিয়ে আমাদের লিখুন। রিফান্ড মঞ্জুর হলে যেভাবে টাকা দিয়েছিলেন সেভাবেই ফেরত যায়, সাধারণত ৭ কাজের দিনের মধ্যে।",
  ] },
  { id: "gambling", title: "এটা জুয়া নয়", points: [
    `${name} কনসোল, কম্পিউটার ও অন্য বিনোদনের যন্ত্র সময় হিসেবে ভাড়া দেয়। আপনি সময় ও যন্ত্রের জন্য নির্দিষ্ট দাম দেন। কে জিতল বা হারল তার উপর দাম কখনও নির্ভর করে না।`,
    "ক্যাফে কোনো বাজি নেয় না, প্লেয়ারদের টাকা এক জায়গায় জমায় না, জেতার জন্য নগদ টাকাও দেয় না।",
    "প্লেয়ারদের নিজেদের মধ্যে বাজি, আর টাকা দিয়ে খেলা, বেটিং বা ক্যাসিনোর সাইট ও অ্যাপ আমাদের জায়গা, যন্ত্র বা ইন্টারনেটে নিষিদ্ধ। করলে সঙ্গে সঙ্গে খেলা বন্ধ হবে, টাকা ফেরত হবে না।",
    "স্ট্যাম্প, পাস, ওয়ালেটের মিনিট ও উপহার নিয়মিত কাস্টমারের সুবিধা। এগুলোর নগদ মূল্য নেই, ভাগ্যের জোরে জেতা যায় না, বিক্রি বা টাকায় বদলানো যায় না।",
    "টুর্নামেন্ট হলে তার আলাদা লিখিত নিয়ম আগেই জানানো হবে। এন্ট্রি ফি জমিয়ে কখনও পুরস্কারের টাকা বানানো হয় না।",
  ] },
  { id: "safety", title: "স্বাস্থ্য, খাবার ও নিজের জিনিস", points: [
    "কিছু গেমে ঝলকানো আলো, হিংসা বা জোরালো নড়াচড়া থাকে। মৃগী, হার্টের সমস্যা, মোশন সিকনেস বা এমন কোনো অসুবিধা থাকলে আগে ডাক্তারের পরামর্শ নিন ও স্টাফকে জানান। খারাপ লাগলে সঙ্গে সঙ্গে থামুন।",
    "মাঝে মাঝে বিরতি নিন। আপনার নিরাপত্তার জন্য স্টাফ লম্বা সেশন থামাতে পারেন।",
    "বয়সের রেটিং অনুযায়ী গেম খেলতে হবে। কম বয়সীকে স্টাফ কোনো গেম দিতে না-ও পারেন।",
    "খাবারে অ্যালার্জি থাকলে অর্ডারের আগে জানান। আমাদের রান্নাঘরে দুধ, বাদাম, গ্লুটেন ও অন্য অ্যালার্জেন থাকে।",
    "নিজের ফোন, ব্যাগ, টাকা ও গাড়ির খেয়াল রাখুন। আমাদের নিজেদের গাফিলতি ছাড়া হারালে তার দায় আমাদের নয়।",
  ] },
  { id: "privacy", title: "প্রাইভেসি নোটিস (DPDP আইন, ২০২৩)", points: [
    "কী তথ্য: নাম, ইমেইল, ফোন নম্বর ও সাইন-ইনের রেকর্ড। আপনি দিলে ছবি, জন্মদিন ও ঠিকানা। এলে বুকিং, খেলার সময়, অর্ডার, বিল, পেমেন্ট, পাস, স্ট্যাম্প ও মতামত। ক্যাফেতে সিসিটিভি ফুটেজ।",
    "কেন: অ্যাকাউন্ট, বুকিং, টাইমার, অর্ডার, বিল ও রিওয়ার্ড চালাতে; আপনাকে সাহায্য করতে; ক্যাফে নিরাপদ রাখতে, চুরি ও প্রতারণা আটকাতে; আর আইনমতো হিসাব রাখতে। ছবি, জন্মদিন ও ঠিকানা দেওয়া ঐচ্ছিক।",
    "নোটিফিকেশন: অর্ডার, টাইমার ও বুকিংয়ের জন্য প্লেয়ার অ্যাপে এটা লাগে, তাই যে ডিভাইসে অনুমতি আছে শুধু সেখানেই অ্যাকাউন্ট খোলে। এর সঙ্গে অফারও আসে, Profile থেকে যেকোনো সময় অফার বন্ধ করতে পারেন।",
    "আমাদের হয়ে কারা তথ্য সামলায়: Clerk (সাইন-ইন), Supabase (ডেটাবেস), Cloudflare (হোস্টিং), অনলাইনে টাকা দিলে Razorpay, আর নোটিফিকেশন চালু করলে আপনার ব্রাউজারের নোটিফিকেশন সার্ভিস। আমাদের ওয়েবসাইট কতজন দেখছেন তা গুনতে Google Tag Manager দিয়ে Google Analytics-ও চলে; এটা কুকি রাখে, আর আপনার প্লেয়ার অ্যাকাউন্টের সঙ্গে আমরা এটা জুড়ি না। কেউ কেউ ভারতের বাইরে তথ্য রাখে। আমরা আপনার তথ্য কখনও বিক্রি করি না। আপনার পুরো কার্ড নম্বর আমরা দেখি না, রাখিও না।",
    "কতদিন: অ্যাকাউন্ট যতদিন খোলা। তারপর মুছে ফেলি, তবে আইন বা কোনো দাবির জন্য যে বিল, পেমেন্ট, নিরাপত্তার লগ ও ঘটনার রেকর্ড রাখতেই হয়, সেগুলো থাকে।",
    "আপনার অধিকার: নিজের তথ্যের কপি দেখা, ঠিক করা, মুছতে বলা, সম্মতি তুলে নেওয়া, মৃত্যু বা অক্ষমতায় আপনার হয়ে কে কাজ করবে তা ঠিক করা, আর অভিযোগ করা। অ্যাপের Profile খুলুন বা যোগাযোগ করুন। সম্মতি দেওয়া যত সহজ, তোলাও তত সহজ। তুলে নিলে আগের কাজ বদলায় না, তবে অনলাইন বুকিং ও অর্ডার বন্ধ হয়।",
    "শিশু: ১৮ বছরের কম হলে অ্যাকাউন্ট অভিভাবককেই খুলতে হবে। আমরা শিশুদের ট্র্যাক করি না, তাদের লক্ষ্য করে বিজ্ঞাপনও দিই না। অভিভাবকের পরিচয় ও বয়সের প্রমাণ চাইতে পারি।",
    "তথ্য ফাঁসে আপনার ক্ষতির আশঙ্কা হলে, আইনমতো আপনাকে ও ভারতের ডেটা প্রোটেকশন বোর্ডকে জানাব।",
    `তথ্য নিয়ে প্রশ্ন বা অভিযোগ: ${email}, ${phone}। যত তাড়াতাড়ি পারি উত্তর দিই, সর্বোচ্চ ৯০ দিনের মধ্যে। সন্তুষ্ট না হলে ভারতের ডেটা প্রোটেকশন বোর্ডে অভিযোগ করতে পারেন।`,
  ] },
  { id: "law", title: "দায় ও বিরোধ", points: [
    "যা আমাদের হাতে নেই, যেমন গেম কোম্পানির সার্ভার, এলাকার কারেন্ট বা নেট চলে যাওয়া, বা প্লেয়ারের নিজের গেম অ্যাকাউন্ট, তার দায় আমাদের নয়। তবে আমাদের নিজেদের গাফিলতি বা খারাপ সার্ভিসের দায় এতে কমে না।",
    `আগে আমাদের জানান: ${email} বা ${phone}। আমরা ন্যায্যভাবে মেটানোর চেষ্টা করব।`,
    "ভারতের আইন চলবে। বিরোধ গেলে পশ্চিমবঙ্গের নদিয়া জেলার উপযুক্ত আদালতে যাবে। আইন যে কনজিউমার কমিশন বা কর্তৃপক্ষের কাছে যেতে দেয়, সেখানে যাওয়ার অধিকার আপনার থাকে।",
    "ইংরেজি ও বাংলায় পার্থক্য হলে ইংরেজিটা চলবে, কাস্টমারের পক্ষে ন্যায্য অর্থ ধরে।",
  ] },
];
export const policies = (language: Language, facts: Facts) => (language === "bn" ? bengali : english)(facts);
