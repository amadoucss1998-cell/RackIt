package com.freedomstudio.rackit

import android.content.Context
import android.content.SharedPreferences
import android.os.Handler
import android.os.Looper
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.Locale

/**
 * On-device data store and auth for RackIt. Everything is saved in SharedPreferences.
 * Swap these functions for a backend (Supabase / Firebase) to make it multi-device.
 */
object Repo {
    private var prefs: SharedPreferences? = null

    val users = mutableStateListOf<User>()
    val listings = mutableStateListOf<Listing>()
    val reviews = mutableStateListOf<SellerReview>()
    val favorites = mutableStateListOf<String>() // "userId|listingId"
    val conversations = mutableStateListOf<Conversation>()
    val messages = mutableStateListOf<Message>()
    val lastRead = mutableStateMapOf<String, Long>()
    val typing = mutableStateMapOf<String, Boolean>()
    val recentSearches = mutableStateListOf<String>()

    var currentUserId by mutableStateOf<String?>(null)
        private set
    var currency by mutableStateOf("LRD")
        private set
    var lrdRate by mutableIntStateOf(185)
        private set
    var onboarded by mutableStateOf(false)
        private set

    val currentUser: User? get() = users.find { it.id == currentUserId }
    val myId: String get() = currentUserId ?: ""

    // ---------------- Init / persistence ----------------

    fun init(ctx: Context) {
        if (prefs != null) return
        val p = ctx.getSharedPreferences("rackit_v1", Context.MODE_PRIVATE)
        prefs = p
        currency = p.getString("currency", "LRD") ?: "LRD"
        lrdRate = p.getInt("lrd_rate", 185)
        onboarded = p.getBoolean("onboarded", false)
        currentUserId = p.getString("current_user", null)
        val now = System.currentTimeMillis()

        loadList(p, "users", users, ::userFrom) { }
        loadList(p, "listings", listings, ::listingFrom) { listings.addAll(Seed.listings(now)) }
        loadList(p, "reviews", reviews, ::reviewFrom) { reviews.addAll(Seed.reviews) }
        loadList(p, "conversations", conversations, ::convFrom) { }
        loadList(p, "messages", messages, ::messageFrom) { }
        loadList(p, "favorites", favorites, { it.getString("v") }) { }
        loadList(p, "recent", recentSearches, { it.getString("v") }) { }
        try {
            val r = JSONObject(p.getString("last_read", "{}") ?: "{}")
            r.keys().forEach { k -> lastRead[k] = r.getLong(k) }
        } catch (_: Exception) {
        }
        if (currentUser == null) currentUserId = null
    }

    private fun <T> loadList(p: SharedPreferences, key: String, target: MutableList<T>, parse: (JSONObject) -> T, seed: () -> Unit) {
        val raw = p.getString(key, null)
        if (raw == null) {
            seed()
            return
        }
        try {
            val a = JSONArray(raw)
            for (i in 0 until a.length()) target.add(parse(a.getJSONObject(i)))
        } catch (e: Exception) {
            target.clear()
            seed()
        }
    }

    private fun save() {
        val e = prefs?.edit() ?: return
        e.putString("users", JSONArray().also { a -> users.forEach { a.put(it.toJson()) } }.toString())
        e.putString("listings", JSONArray().also { a -> listings.forEach { a.put(it.toJson()) } }.toString())
        e.putString("reviews", JSONArray().also { a -> reviews.forEach { a.put(it.toJson()) } }.toString())
        e.putString("conversations", JSONArray().also { a -> conversations.forEach { a.put(it.toJson()) } }.toString())
        e.putString("messages", JSONArray().also { a -> messages.forEach { a.put(it.toJson()) } }.toString())
        e.putString("favorites", JSONArray().also { a -> favorites.forEach { a.put(JSONObject().put("v", it)) } }.toString())
        e.putString("recent", JSONArray().also { a -> recentSearches.forEach { a.put(JSONObject().put("v", it)) } }.toString())
        e.putString("last_read", JSONObject().also { o -> lastRead.forEach { (k, v) -> o.put(k, v) } }.toString())
        e.putString("currency", currency)
        e.putInt("lrd_rate", lrdRate)
        e.putBoolean("onboarded", onboarded)
        e.putString("current_user", currentUserId)
        e.apply()
    }

    // ---------------- Settings & money ----------------

    fun finishOnboarding() {
        onboarded = true
        save()
    }

    fun toggleCurrency() {
        currency = if (currency == "LRD") "USD" else "LRD"
        save()
    }

    fun updateRate(rate: Int) {
        if (rate in 50..1000) {
            lrdRate = rate
            save()
        }
    }

    fun money(usd: Int): String =
        if (currency == "LRD") "L$" + String.format(Locale.US, "%,d", usd.toLong() * lrdRate) else "$" + String.format(Locale.US, "%,d", usd)

    fun moneySymbol(): String = if (currency == "LRD") "L$" else "$"
    fun toUsd(amount: Int): Int = if (currency == "LRD") maxOf(1, Math.round(amount.toFloat() / lrdRate)) else amount
    fun fromUsd(usd: Int): Int = if (currency == "LRD") usd * lrdRate else usd

    fun timeAgo(at: Long): String {
        val mins = (System.currentTimeMillis() - at) / 60_000
        return when {
            mins < 1 -> "just now"
            mins < 60 -> "${mins}m ago"
            mins < 60 * 24 -> "${mins / 60}h ago"
            mins < 60 * 24 * 7 -> "${mins / (60 * 24)}d ago"
            else -> "${mins / (60 * 24 * 7)}w ago"
        }
    }

    // ---------------- Auth ----------------

    private fun normalizePhone(phone: String) = phone.filter { it.isDigit() }

    private fun hash(phone: String, pin: String): String =
        MessageDigest.getInstance("SHA-256").digest("$phone:$pin:rackit".toByteArray()).joinToString("") { "%02x".format(it) }

    fun phoneTaken(phone: String) = users.any { it.phone == normalizePhone(phone) }

    fun signUp(name: String, phone: String, pin: String, county: String, area: String, photo: String?): String? {
        val ph = normalizePhone(phone)
        if (name.isBlank()) return "Please enter your name"
        if (ph.length < 7) return "Please enter a valid phone number"
        if (pin.length != 4) return "PIN must be 4 digits"
        if (users.any { it.phone == ph }) return "This number already has an account. Log in instead."
        val u = User("u${System.currentTimeMillis()}", name.trim(), ph, hash(ph, pin), county, area.ifBlank { county }, photo, System.currentTimeMillis())
        users.add(u)
        currentUserId = u.id
        save()
        return null
    }

    fun login(phone: String, pin: String): String? {
        val ph = normalizePhone(phone)
        val u = users.find { it.phone == ph } ?: return "No account found for this number. Sign up first."
        if (u.pinHash != hash(ph, pin)) return "Wrong PIN. Try again."
        currentUserId = u.id
        save()
        return null
    }

    fun logout() {
        currentUserId = null
        save()
    }

    private fun updateUser(transform: (User) -> User) {
        val i = users.indexOfFirst { it.id == currentUserId }
        if (i >= 0) {
            users[i] = transform(users[i])
            save()
        }
    }

    fun updateProfile(name: String, county: String, area: String) {
        if (name.isBlank()) return
        updateUser { it.copy(name = name.trim(), county = county, area = area.ifBlank { county }) }
        // keep seller name on my listings in sync
        for (i in listings.indices) if (listings[i].sellerId == myId) listings[i] = listings[i].copy(sellerName = name.trim())
        save()
    }

    fun setProfilePhoto(path: String?) = updateUser { it.copy(photo = path) }

    // ---------------- Sellers ----------------

    data class SellerInfo(
        val id: String, val name: String, val phone: String, val area: String, val county: String,
        val photo: String?, val memberSince: String, val replies: String, val verified: Boolean,
    )

    fun seller(id: String): SellerInfo? {
        Seed.sellers.find { it.id == id }?.let { s ->
            return SellerInfo(s.id, s.name, s.phone, s.area, s.county, null, s.memberSince, s.replies, s.verified)
        }
        val u = users.find { it.id == id } ?: return null
        val year = java.util.Calendar.getInstance().apply { timeInMillis = u.createdAt }.get(java.util.Calendar.YEAR)
        return SellerInfo(u.id, u.name, u.phone, u.area, u.county, u.photo, "$year", "within a few hours", true)
    }

    fun sellerRating(id: String): Pair<Double, Int> {
        val r = reviews.filter { it.sellerId == id }
        return if (r.isEmpty()) 0.0 to 0 else r.map { it.rating }.average() to r.size
    }

    fun reviewsFor(id: String) = reviews.filter { it.sellerId == id }.sortedByDescending { it.at }

    fun addReview(sellerId: String, rating: Int, text: String) {
        val me = currentUser ?: return
        reviews.add(0, SellerReview("r${System.currentTimeMillis()}", sellerId, me.name, rating, text.ifBlank { "Good seller!" }, System.currentTimeMillis()))
        save()
    }

    fun hasReviewed(sellerId: String) = reviews.any { it.sellerId == sellerId && it.author == currentUser?.name }

    // ---------------- Listings ----------------

    fun listing(id: String): Listing? = listings.find { it.id == id }
    fun category(id: String): Category = Seed.categories.find { it.id == id } ?: Seed.categories.last()

    private fun ranked(list: List<Listing>) = list.sortedByDescending { maxOf(it.createdAt, it.boostedAt) }

    fun activeListings(): List<Listing> = ranked(listings.filter { it.status == "Active" })
    fun freshToday(): List<Listing> = activeListings().filter { it.sellerId != myId }.take(10)
    fun nearMe(): List<Listing> {
        val c = currentUser?.county ?: "Montserrado"
        return activeListings().filter { it.county == c && it.sellerId != myId }
    }
    fun deals(): List<Listing> = activeListings().filter { it.sellerId != myId && it.price <= 50 }
    fun bySeller(id: String): List<Listing> = ranked(listings.filter { it.sellerId == id })
    fun myListings(): List<Listing> = bySeller(myId)
    fun similar(l: Listing): List<Listing> = activeListings().filter { it.categoryId == l.categoryId && it.id != l.id }.take(8)

    fun search(
        query: String, categoryId: String?, county: String?, condition: String?,
        minUsd: Int?, maxUsd: Int?, sort: String,
    ): List<Listing> {
        val q = query.trim().lowercase()
        val base = activeListings().filter { l ->
            (q.isEmpty() || l.title.lowercase().contains(q) || l.description.lowercase().contains(q) || category(l.categoryId).name.lowercase().contains(q) || l.area.lowercase().contains(q)) &&
                (categoryId == null || l.categoryId == categoryId) &&
                (county == null || l.county == county) &&
                (condition == null || l.condition == condition) &&
                (minUsd == null || l.price >= minUsd) &&
                (maxUsd == null || l.price <= maxUsd)
        }
        return when (sort) {
            "Lowest price" -> base.sortedBy { it.price }
            "Highest price" -> base.sortedByDescending { it.price }
            "Most viewed" -> base.sortedByDescending { it.views }
            else -> base
        }
    }

    fun rememberSearch(q: String) {
        val t = q.trim()
        if (t.length < 2) return
        recentSearches.remove(t)
        recentSearches.add(0, t)
        while (recentSearches.size > 8) recentSearches.removeAt(recentSearches.lastIndex)
        save()
    }

    fun clearSearches() {
        recentSearches.clear()
        save()
    }

    fun addView(id: String) {
        val i = listings.indexOfFirst { it.id == id }
        if (i >= 0 && listings[i].sellerId != myId) {
            listings[i] = listings[i].copy(views = listings[i].views + 1)
            save()
        }
    }

    fun postListing(
        title: String, categoryId: String, priceUsd: Int, negotiable: Boolean, condition: String, description: String,
        county: String, area: String, photos: List<String>, delivery: Boolean,
    ): Listing {
        val u = currentUser!!
        val l = Listing(
            id = "l${System.currentTimeMillis()}", sellerId = u.id, sellerName = u.name, sellerPhone = u.phone,
            title = title, categoryId = categoryId, price = priceUsd, negotiable = negotiable, condition = condition,
            description = description, county = county, area = area, photos = photos, delivery = delivery,
            createdAt = System.currentTimeMillis(),
        )
        listings.add(0, l)
        save()
        return l
    }

    fun updateListing(l: Listing) {
        val i = listings.indexOfFirst { it.id == l.id }
        if (i >= 0) {
            listings[i] = l
            save()
        }
    }

    fun markSold(id: String, sold: Boolean) {
        val i = listings.indexOfFirst { it.id == id }
        if (i >= 0) {
            listings[i] = listings[i].copy(status = if (sold) "Sold" else "Active")
            save()
        }
    }

    /** Free "bump": moves the listing back to the top of the feed. */
    fun boost(id: String) {
        val i = listings.indexOfFirst { it.id == id }
        if (i >= 0) {
            listings[i] = listings[i].copy(boostedAt = System.currentTimeMillis())
            save()
        }
    }

    fun deleteListing(id: String) {
        listings.find { it.id == id }?.photos?.forEach { Photos.delete(it) }
        listings.removeAll { it.id == id }
        favorites.removeAll { it.endsWith("|$id") }
        save()
    }

    // ---------------- Favorites ----------------

    fun isFavorite(id: String) = favorites.contains("$myId|$id")

    fun toggleFavorite(id: String) {
        val key = "$myId|$id"
        if (!favorites.remove(key)) favorites.add(0, key)
        save()
    }

    fun myFavorites(): List<Listing> = favorites.filter { it.startsWith("$myId|") }.mapNotNull { listing(it.substringAfter('|')) }

    fun favoriteCount(id: String) = favorites.count { it.endsWith("|$id") }

    // ---------------- Chat ----------------

    fun openChat(l: Listing): String {
        val me = currentUser ?: return ""
        val existing = conversations.find { it.listingId == l.id && (it.userA == me.id || it.userB == me.id) && (it.userA == l.sellerId || it.userB == l.sellerId) }
        if (existing != null) return existing.id
        val c = Conversation(
            "c${System.currentTimeMillis()}", l.id, l.title, me.id, me.name, me.phone,
            l.sellerId, l.sellerName, l.sellerPhone, System.currentTimeMillis(),
        )
        conversations.add(0, c)
        save()
        return c.id
    }

    fun conversation(id: String) = conversations.find { it.id == id }
    fun myConversations() = conversations.filter { it.userA == myId || it.userB == myId }.sortedByDescending { it.updatedAt }
    fun otherName(c: Conversation) = if (c.userA == myId) c.nameB else c.nameA
    fun otherPhone(c: Conversation) = if (c.userA == myId) c.phoneB else c.phoneA
    fun otherId(c: Conversation) = if (c.userA == myId) c.userB else c.userA
    fun otherPhoto(c: Conversation): String? = seller(otherId(c))?.photo
    fun messagesFor(convId: String) = messages.filter { it.convId == convId }.sortedBy { it.at }
    fun lastMessage(convId: String) = messages.filter { it.convId == convId }.maxByOrNull { it.at }

    fun unread(convId: String): Int {
        val since = lastRead["$convId|$myId"] ?: 0L
        return messages.count { it.convId == convId && it.fromId != myId && it.at > since }
    }

    fun totalUnread() = myConversations().sumOf { unread(it.id) }

    fun markRead(convId: String) {
        if (myId.isBlank()) return
        lastRead["$convId|$myId"] = System.currentTimeMillis()
        save()
    }

    private val demoReplies = listOf(
        "Hello! Yes, it's still available 👍🏾",
        "The price is fair, but I can reduce small for you.",
        "We can meet at a busy place in daytime. Where are you?",
        "Okay, I'll keep it for you until evening.",
        "Thank you! I'll call you when I'm close.",
    )

    fun sendMessage(convId: String, text: String, photo: String? = null, offerUsd: Int? = null) {
        val c = conversation(convId) ?: return
        if (text.isBlank() && photo == null && offerUsd == null) return
        val now = System.currentTimeMillis()
        messages.add(Message("m${now}_${messages.size}", convId, myId, text.trim(), photo, offerUsd, now))
        val i = conversations.indexOfFirst { it.id == convId }
        if (i >= 0) conversations[i] = c.copy(updatedAt = now)
        lastRead["$convId|$myId"] = now
        save()
        val other = otherId(c)
        if (users.none { it.id == other }) {
            // Demo: sample sellers answer automatically.
            val reply = if (offerUsd != null) {
                val listing = listing(c.listingId)
                if (listing != null && offerUsd >= (listing.price * 0.85).toInt()) "Deal! ${money(offerUsd)} is okay. When can we meet? 🤝🏾"
                else "Hmm, that's too low. My last price is ${money(listing?.let { (it.price * 0.9).toInt() } ?: offerUsd)}."
            } else {
                demoReplies[messages.count { it.convId == convId && it.fromId == other } % demoReplies.size]
            }
            val main = Handler(Looper.getMainLooper())
            main.postDelayed({ typing[convId] = true }, 900)
            main.postDelayed({
                typing[convId] = false
                val t = System.currentTimeMillis()
                messages.add(Message("m${t}_${messages.size}", convId, other, reply, null, null, t))
                val j = conversations.indexOfFirst { it.id == convId }
                if (j >= 0) conversations[j] = conversations[j].copy(updatedAt = t)
                save()
            }, 2600)
        }
    }

    fun resetDemo() {
        listings.removeAll { it.sellerId.startsWith("seed_") }
        listings.addAll(Seed.listings(System.currentTimeMillis()))
        reviews.clear()
        reviews.addAll(Seed.reviews)
        conversations.clear()
        messages.clear()
        lastRead.clear()
        save()
    }

    // ---------------- JSON ----------------

    private fun strings(list: List<String>) = JSONArray().also { a -> list.forEach { a.put(it) } }
    private fun stringsFrom(a: JSONArray?): List<String> = if (a == null) emptyList() else (0 until a.length()).map { a.getString(it) }
    private fun JSONObject.optStr(key: String): String? = if (has(key) && !isNull(key)) getString(key).ifBlank { null } else null

    private fun User.toJson() = JSONObject().put("id", id).put("name", name).put("phone", phone).put("pin", pinHash)
        .put("county", county).put("area", area).put("photo", photo ?: "").put("at", createdAt)

    private fun userFrom(o: JSONObject) = User(
        o.getString("id"), o.getString("name"), o.getString("phone"), o.getString("pin"),
        o.getString("county"), o.getString("area"), o.optStr("photo"), o.optLong("at", 0L),
    )

    private fun Listing.toJson() = JSONObject()
        .put("id", id).put("seller", sellerId).put("sname", sellerName).put("sphone", sellerPhone).put("title", title)
        .put("cat", categoryId).put("price", price).put("neg", negotiable).put("cond", condition).put("desc", description)
        .put("county", county).put("area", area).put("photos", strings(photos)).put("emoji", emoji ?: "")
        .put("status", status).put("views", views).put("delivery", delivery).put("at", createdAt).put("boost", boostedAt)

    private fun listingFrom(o: JSONObject) = Listing(
        id = o.getString("id"), sellerId = o.getString("seller"), sellerName = o.getString("sname"),
        sellerPhone = o.getString("sphone"), title = o.getString("title"), categoryId = o.getString("cat"),
        price = o.getInt("price"), negotiable = o.optBoolean("neg", false), condition = o.getString("cond"),
        description = o.getString("desc"), county = o.getString("county"), area = o.getString("area"),
        photos = stringsFrom(o.optJSONArray("photos")), emoji = o.optStr("emoji"), status = o.optString("status", "Active"),
        views = o.optInt("views", 0), delivery = o.optBoolean("delivery", false), createdAt = o.optLong("at", 0L),
        boostedAt = o.optLong("boost", 0L),
    )

    private fun SellerReview.toJson() = JSONObject().put("id", id).put("s", sellerId).put("a", author).put("r", rating).put("t", text).put("at", at)
    private fun reviewFrom(o: JSONObject) = SellerReview(o.getString("id"), o.getString("s"), o.getString("a"), o.getInt("r"), o.getString("t"), o.optLong("at", 0L))

    private fun Conversation.toJson() = JSONObject()
        .put("id", id).put("l", listingId).put("title", title).put("ua", userA).put("na", nameA).put("pa", phoneA)
        .put("ub", userB).put("nb", nameB).put("pb", phoneB).put("at", updatedAt)

    private fun convFrom(o: JSONObject) = Conversation(
        o.getString("id"), o.getString("l"), o.getString("title"), o.getString("ua"), o.getString("na"), o.getString("pa"),
        o.getString("ub"), o.getString("nb"), o.getString("pb"), o.getLong("at"),
    )

    private fun Message.toJson() = JSONObject().put("id", id).put("c", convId).put("f", fromId).put("t", text)
        .put("p", photo ?: "").put("o", offer ?: -1).put("at", at)

    private fun messageFrom(o: JSONObject) = Message(
        o.getString("id"), o.getString("c"), o.getString("f"), o.getString("t"), o.optStr("p"),
        o.optInt("o", -1).takeIf { it >= 0 }, o.getLong("at"),
    )
}
