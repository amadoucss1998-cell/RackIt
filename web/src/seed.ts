// Types and sample data, identical to the Android app (Data.kt).

export interface Category { id: string; name: string; emoji: string; color: string }

export interface User {
  id: string; name: string; phone: string; pinHash: string; county: string; area: string;
  photo: string | null; createdAt: number;
}

export interface SeedSeller {
  id: string; name: string; phone: string; area: string; county: string; memberSince: string; replies: string; verified: boolean;
}

export interface Listing {
  id: string; sellerId: string; sellerName: string; sellerPhone: string; title: string; categoryId: string;
  price: number; // USD
  negotiable: boolean; condition: string; description: string; county: string; area: string;
  photos: string[]; emoji: string | null; status: "Active" | "Sold"; views: number; delivery: boolean;
  createdAt: number; boostedAt: number;
  favCount?: number; // saves by everyone (cloud mode)
}

export interface SellerReview { id: string; sellerId: string; author: string; rating: number; text: string; at: number }

export interface Conversation {
  id: string; listingId: string; title: string;
  userA: string; nameA: string; phoneA: string;
  userB: string; nameB: string; phoneB: string;
  updatedAt: number;
}

export interface Message {
  id: string; convId: string; fromId: string; text: string; photo: string | null; offer: number | null; at: number;
}

export const categories: Category[] = [
  { id: "phones", name: "Phones", emoji: "📱", color: "#3B82F6" },
  { id: "electronics", name: "Electronics", emoji: "📺", color: "#8B5CF6" },
  { id: "computers", name: "Laptops & PCs", emoji: "💻", color: "#06B6D4" },
  { id: "fashion", name: "Fashion", emoji: "👕", color: "#EC4899" },
  { id: "shoes", name: "Shoes & Bags", emoji: "👟", color: "#F97316" },
  { id: "furniture", name: "Furniture", emoji: "🛋️", color: "#B45309" },
  { id: "home", name: "Home & Kitchen", emoji: "🍳", color: "#10B981" },
  { id: "vehicles", name: "Cars", emoji: "🚗", color: "#EF4444" },
  { id: "bikes", name: "Motorbikes", emoji: "🏍️", color: "#F59E0B" },
  { id: "power", name: "Generators & Solar", emoji: "⚡", color: "#EAB308" },
  { id: "baby", name: "Baby & Kids", emoji: "🧸", color: "#F472B6" },
  { id: "sports", name: "Sports", emoji: "🏀", color: "#22C55E" },
  { id: "beauty", name: "Beauty", emoji: "💄", color: "#D946EF" },
  { id: "books", name: "Books & School", emoji: "📚", color: "#6366F1" },
  { id: "building", name: "Building", emoji: "🧱", color: "#78716C" },
  { id: "other", name: "Other", emoji: "📦", color: "#64748B" },
];

export const counties = [
  "Montserrado", "Margibi", "Grand Bassa", "Bong", "Nimba", "Lofa", "Bomi", "Grand Cape Mount",
  "Gbarpolu", "River Cess", "Sinoe", "Grand Gedeh", "River Gee", "Grand Kru", "Maryland",
];

export const conditions = ["Brand new", "Like new", "Good", "Fair", "For parts"];

export const sellers: SeedSeller[] = [
  { id: "seed_1", name: "Musu Kollie", phone: "0770100001", area: "Sinkor", county: "Montserrado", memberSince: "2024", replies: "within an hour", verified: true },
  { id: "seed_2", name: "Emmanuel Johnson", phone: "0770100002", area: "Paynesville", county: "Montserrado", memberSince: "2023", replies: "within a few hours", verified: true },
  { id: "seed_3", name: "Fatu Sheriff", phone: "0770100003", area: "Duala", county: "Montserrado", memberSince: "2025", replies: "within an hour", verified: false },
  { id: "seed_4", name: "Prince Kamara", phone: "0770100004", area: "Red Light", county: "Montserrado", memberSince: "2022", replies: "same day", verified: true },
  { id: "seed_5", name: "Grace Nyemah", phone: "0770100005", area: "Kakata", county: "Margibi", memberSince: "2025", replies: "within a few hours", verified: false },
  { id: "seed_6", name: "Varney Kpoto", phone: "0770100006", area: "Gbarnga", county: "Bong", memberSince: "2024", replies: "same day", verified: true },
];

const H = 3_600_000;

export function seedListings(now: number): Listing[] {
  const l = (
    id: string, seller: number, title: string, cat: string, price: number, neg: boolean, cond: string,
    desc: string, emoji: string, hoursAgo: number, views: number, delivery = false,
  ): Listing => {
    const s = sellers[seller];
    return {
      id, sellerId: s.id, sellerName: s.name, sellerPhone: s.phone, title, categoryId: cat, price, negotiable: neg,
      condition: cond, description: desc, county: s.county, area: s.area, photos: [], emoji, status: "Active",
      views, delivery, createdAt: now - hoursAgo * H, boostedAt: 0,
    };
  };
  return [
    l("s1", 0, "iPhone 12 Pro, 128GB", "phones", 320, true, "Like new", "Clean iPhone 12 Pro, battery health 86%. No scratches, comes with charger and case. Face ID working perfectly.", "📱", 2, 148, true),
    l("s2", 1, "Samsung 43\" Smart TV", "electronics", 180, true, "Good", "43 inch Samsung smart TV with remote. Netflix and YouTube working. Small mark on the frame, screen is perfect.", "📺", 5, 96),
    l("s3", 3, "HP EliteBook 840 G5", "computers", 260, true, "Good", "Core i5 8th gen, 8GB RAM, 256GB SSD. Good battery, Windows 11 installed. Great for school or office.", "💻", 9, 210, true),
    l("s4", 2, "Ladies' handbag (leather)", "shoes", 25, false, "Like new", "Brown leather handbag, used twice. Very clean, roomy inside with zip pockets.", "👜", 3, 44),
    l("s5", 0, "3-seater sofa + 2 chairs", "furniture", 210, true, "Good", "Grey fabric sofa set. Very comfortable, no tears. Moving out so must go this week. Buyer arranges pickup.", "🛋️", 26, 187),
    l("s6", 4, "Tiger generator 3.5kVA", "power", 230, true, "Good", "Tiger 3.5kVA petrol generator, serviced last month. Starts first pull. Selling because we got solar.", "⚡", 14, 260),
    l("s7", 5, "Honda motorbike (TVS style)", "bikes", 650, true, "Fair", "Running well, papers available. New tyres. Some scratches on the body. Good for business.", "🏍️", 30, 342),
    l("s8", 1, "Nike Air Force 1 (size 43)", "shoes", 40, false, "Like new", "White AF1, worn a few times. Original. Box included.", "👟", 7, 75, true),
    l("s9", 3, "Toyota Corolla 2008", "vehicles", 4200, true, "Good", "Automatic, AC working, documents up to date. Engine and gear in good condition. Serious buyers only.", "🚗", 50, 520),
    l("s10", 2, "Baby stroller", "baby", 35, true, "Good", "Foldable stroller with sun shade and basket. Clean and strong.", "🧸", 20, 38),
    l("s11", 4, "Gas cooker (4 burner)", "home", 95, true, "Good", "4 burner gas cooker with oven. All burners working. Gas cylinder not included.", "🍳", 11, 63),
    l("s12", 0, "Men's suits (3 pieces)", "fashion", 60, true, "Like new", "Three suits, size 40: black, navy and grey. Dry cleaned. Perfect for church or work.", "🤵🏾", 16, 51),
    l("s13", 5, "Solar panel 200W + battery", "power", 280, true, "Good", "200W panel with 100Ah battery and charge controller. Powers lights, fan and TV.", "🔆", 40, 198),
    l("s14", 1, "Basketball + hoop", "sports", 45, false, "Good", "Outdoor hoop with stand and ball. Height adjustable.", "🏀", 60, 29),
    l("s15", 3, "WAEC textbooks (set)", "books", 20, false, "Good", "Set of 10 WAEC prep books: Maths, English, Biology, Chemistry and more.", "📚", 8, 88),
    l("s16", 2, "Tecno Camon 20", "phones", 120, true, "Like new", "Tecno Camon 20, 256GB, dual SIM. Bought 4 months ago. With box and charger.", "📲", 1, 64, true),
    l("s17", 4, "Wardrobe (2 doors)", "furniture", 80, true, "Fair", "Wooden 2-door wardrobe with mirror. Strong, some marks.", "🚪", 70, 41),
    l("s18", 5, "Cement blocks (100 pcs)", "building", 70, true, "Brand new", "6 inch blocks, 100 pieces. Delivery possible around Gbarnga.", "🧱", 36, 22, true),
  ];
}

export const seedReviews: SellerReview[] = [
  { id: "r1", sellerId: "seed_1", author: "David S.", rating: 5, text: "Phone was exactly as described. Smooth deal!", at: 0 },
  { id: "r2", sellerId: "seed_1", author: "Hawa K.", rating: 5, text: "Very honest seller, met at Sinkor supermarket.", at: 0 },
  { id: "r3", sellerId: "seed_2", author: "Peter M.", rating: 4, text: "Good TV, small delay but fine.", at: 0 },
  { id: "r4", sellerId: "seed_4", author: "Martha K.", rating: 5, text: "Laptop works perfectly. Recommended.", at: 0 },
  { id: "r5", sellerId: "seed_6", author: "Joseph T.", rating: 5, text: "Bike running fine. Trusted seller.", at: 0 },
  { id: "r6", sellerId: "seed_3", author: "Ruth G.", rating: 4, text: "Nice bag, quick reply.", at: 0 },
];
