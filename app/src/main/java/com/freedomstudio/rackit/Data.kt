package com.freedomstudio.rackit

data class Category(val id: String, val name: String, val emoji: String, val color: Long)

data class User(
    val id: String,
    val name: String,
    val phone: String,
    val pinHash: String,
    val county: String,
    val area: String,
    val photo: String? = null,
    val createdAt: Long = 0L,
)

/** Sample sellers that come with the demo data. */
data class SeedSeller(
    val id: String,
    val name: String,
    val phone: String,
    val area: String,
    val county: String,
    val memberSince: String,
    val replies: String,
    val verified: Boolean,
)

data class Listing(
    val id: String,
    val sellerId: String,
    val sellerName: String,
    val sellerPhone: String,
    val title: String,
    val categoryId: String,
    val price: Int, // USD
    val negotiable: Boolean,
    val condition: String, // Brand new, Like new, Good, Fair, For parts
    val description: String,
    val county: String,
    val area: String,
    val photos: List<String> = emptyList(),
    val emoji: String? = null, // art for sample listings without photos
    val status: String = "Active", // Active, Sold
    val views: Int = 0,
    val delivery: Boolean = false,
    val createdAt: Long = 0L,
    val boostedAt: Long = 0L,
)

data class SellerReview(val id: String, val sellerId: String, val author: String, val rating: Int, val text: String, val at: Long)

data class Conversation(
    val id: String,
    val listingId: String,
    val title: String,
    val userA: String,
    val nameA: String,
    val phoneA: String,
    val userB: String,
    val nameB: String,
    val phoneB: String,
    val updatedAt: Long,
)

data class Message(
    val id: String,
    val convId: String,
    val fromId: String,
    val text: String,
    val photo: String? = null,
    val offer: Int? = null, // USD amount when the message is a price offer
    val at: Long,
)

object Seed {
    val categories = listOf(
        Category("phones", "Phones", "📱", 0xFF3B82F6),
        Category("electronics", "Electronics", "📺", 0xFF8B5CF6),
        Category("computers", "Laptops & PCs", "💻", 0xFF06B6D4),
        Category("fashion", "Fashion", "👕", 0xFFEC4899),
        Category("shoes", "Shoes & Bags", "👟", 0xFFF97316),
        Category("furniture", "Furniture", "🛋️", 0xFFB45309),
        Category("home", "Home & Kitchen", "🍳", 0xFF10B981),
        Category("vehicles", "Cars", "🚗", 0xFFEF4444),
        Category("bikes", "Motorbikes", "🏍️", 0xFFF59E0B),
        Category("power", "Generators & Solar", "⚡", 0xFFEAB308),
        Category("baby", "Baby & Kids", "🧸", 0xFFF472B6),
        Category("sports", "Sports", "🏀", 0xFF22C55E),
        Category("beauty", "Beauty", "💄", 0xFFD946EF),
        Category("books", "Books & School", "📚", 0xFF6366F1),
        Category("building", "Building", "🧱", 0xFF78716C),
        Category("other", "Other", "📦", 0xFF64748B),
    )

    val counties = listOf(
        "Montserrado", "Margibi", "Grand Bassa", "Bong", "Nimba", "Lofa", "Bomi", "Grand Cape Mount",
        "Gbarpolu", "River Cess", "Sinoe", "Grand Gedeh", "River Gee", "Grand Kru", "Maryland",
    )

    val monroviaAreas = listOf(
        "Sinkor", "Paynesville", "Congo Town", "Mamba Point", "Old Road", "Duala", "Gardnersville",
        "ELWA", "Red Light", "Bushrod Island", "Brewerville", "Johnsonville", "Broad Street", "Kakata", "Buchanan", "Gbarnga", "Ganta",
    )

    val conditions = listOf("Brand new", "Like new", "Good", "Fair", "For parts")

    val sellers = listOf(
        SeedSeller("seed_1", "Musu Kollie", "0770100001", "Sinkor", "Montserrado", "2024", "within an hour", true),
        SeedSeller("seed_2", "Emmanuel Johnson", "0770100002", "Paynesville", "Montserrado", "2023", "within a few hours", true),
        SeedSeller("seed_3", "Fatu Sheriff", "0770100003", "Duala", "Montserrado", "2025", "within an hour", false),
        SeedSeller("seed_4", "Prince Kamara", "0770100004", "Red Light", "Montserrado", "2022", "same day", true),
        SeedSeller("seed_5", "Grace Nyemah", "0770100005", "Kakata", "Margibi", "2025", "within a few hours", false),
        SeedSeller("seed_6", "Varney Kpoto", "0770100006", "Gbarnga", "Bong", "2024", "same day", true),
    )

    private const val H = 3_600_000L

    /** Sample listings. createdAt is an offset in hours before "now", resolved when seeding. */
    fun listings(now: Long): List<Listing> {
        fun l(
            id: String, seller: Int, title: String, cat: String, price: Int, neg: Boolean, cond: String,
            desc: String, emoji: String, hoursAgo: Int, views: Int, delivery: Boolean = false,
        ): Listing {
            val s = sellers[seller]
            return Listing(
                id = id, sellerId = s.id, sellerName = s.name, sellerPhone = s.phone, title = title, categoryId = cat,
                price = price, negotiable = neg, condition = cond, description = desc, county = s.county, area = s.area,
                emoji = emoji, views = views, delivery = delivery, createdAt = now - hoursAgo * H,
            )
        }
        return listOf(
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
        )
    }

    val reviews = listOf(
        SellerReview("r1", "seed_1", "David S.", 5, "Phone was exactly as described. Smooth deal!", 0),
        SellerReview("r2", "seed_1", "Hawa K.", 5, "Very honest seller, met at Sinkor supermarket.", 0),
        SellerReview("r3", "seed_2", "Peter M.", 4, "Good TV, small delay but fine.", 0),
        SellerReview("r4", "seed_4", "Martha K.", 5, "Laptop works perfectly. Recommended.", 0),
        SellerReview("r5", "seed_6", "Joseph T.", 5, "Bike running fine. Trusted seller.", 0),
        SellerReview("r6", "seed_3", "Ruth G.", 4, "Nice bag, quick reply.", 0),
    )
}
