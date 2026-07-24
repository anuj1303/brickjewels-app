"""
BrickJewels — Dummy Data Generator
Generates realistic demo data for the Internal Analytics experience.
Writes to Lakebase only (Lakeflow Connect syncs to Delta for dashboards).

Usage:
    python scripts/generate_dummy_data.py
"""

import json
import math
import os
import random
import string
import subprocess
import sys
from datetime import datetime, timedelta, date, timezone
from collections import defaultdict

import httpx
import psycopg2
import psycopg2.extras

# ── Config (all from env — see README) ──────────────────────────────────────
PROFILE = os.environ.get("DATABRICKS_PROFILE", "DEFAULT")
WS_HOST = os.environ.get("DATABRICKS_HOST", "").rstrip("/")
WAREHOUSE_ID = os.environ.get("DATABRICKS_WAREHOUSE_ID", "")
LAKEBASE_HOST = os.environ.get("LAKEBASE_HOST", "")
LAKEBASE_DB = os.environ.get("LAKEBASE_DB", "brickjewels")
LAKEBASE_PORT = int(os.environ.get("LAKEBASE_PORT", "5432"))

CATALOG = os.environ.get("BRICKJEWELS_CATALOG", "main")
SCHEMA = os.environ.get("BRICKJEWELS_SCHEMA", "brickjewels")
PRODUCTS_TABLE = f"{CATALOG}.{SCHEMA}.enriched_jewelry_products"

NUM_USERS = 28
NUM_ORDERS = 320
NUM_CARTS = 18
NUM_WISHLISTS = 22
HISTORY_DAYS = 180  # 6 months

IST = timezone(timedelta(hours=5, minutes=30))

# ── Auth helpers ───────────────────────────────────────────────────────────

def get_ws_token():
    """Get workspace token via Databricks CLI."""
    data = json.loads(subprocess.check_output(
        ["databricks", "--profile", PROFILE, "auth", "token", "--output", "json"],
        stderr=subprocess.DEVNULL,
    ))
    return data["access_token"]


def get_sp_credentials(ws_token):
    """Fetch SP client_id and client_secret from Databricks Secrets."""
    headers = {"Authorization": f"Bearer {ws_token}"}
    with httpx.Client(timeout=15) as client:
        r1 = client.get(f"{WS_HOST}/api/2.0/secrets/get?scope=brickjewels&key=sp-client-id", headers=headers)
        r2 = client.get(f"{WS_HOST}/api/2.0/secrets/get?scope=brickjewels&key=sp-client-secret", headers=headers)
    import base64
    sp_id = base64.b64decode(r1.json()["value"]).decode()
    sp_secret = base64.b64decode(r2.json()["value"]).decode()
    return sp_id, sp_secret


def get_sp_token(sp_id, sp_secret):
    """Get SP OAuth token."""
    with httpx.Client(timeout=15) as client:
        resp = client.post(
            f"{WS_HOST}/oidc/v1/token",
            data={"grant_type": "client_credentials", "client_id": sp_id,
                  "client_secret": sp_secret, "scope": "all-apis"},
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
    assert resp.status_code == 200, f"SP token failed: {resp.text}"
    return resp.json()["access_token"]


def pg_connect(sp_id, sp_token):
    """Connect to Lakebase."""
    return psycopg2.connect(
        host=LAKEBASE_HOST, port=LAKEBASE_PORT, dbname=LAKEBASE_DB,
        user=sp_id, password=sp_token, sslmode="require", connect_timeout=15,
    )


# ── Fetch product catalog ─────────────────────────────────────────────────

def fetch_products(ws_token):
    """Fetch all products from UC via SQL Statement API."""
    url = f"{WS_HOST}/api/2.0/sql/statements"
    headers = {"Authorization": f"Bearer {ws_token}", "Content-Type": "application/json"}
    payload = {
        "warehouse_id": WAREHOUSE_ID,
        "statement": f"""SELECT product_id, name, category, subcategory, material,
                                occasion, price_inr, image_url, weight_grams
                         FROM {PRODUCTS_TABLE}""",
        "wait_timeout": "30s",
    }
    with httpx.Client(timeout=60) as client:
        resp = client.post(url, json=payload, headers=headers)
    data = resp.json()

    # Handle async polling if needed
    if data.get("status", {}).get("state") == "PENDING":
        stmt_id = data["statement_id"]
        for _ in range(30):
            import time; time.sleep(1)
            r = httpx.get(f"{url}/{stmt_id}", headers=headers, timeout=15)
            data = r.json()
            if data.get("status", {}).get("state") != "PENDING":
                break

    columns = [c["name"] for c in data.get("manifest", {}).get("schema", {}).get("columns", [])]
    rows = data.get("result", {}).get("data_array", [])
    products = [dict(zip(columns, row)) for row in rows]
    print(f"  Fetched {len(products)} products from UC")
    return products


# ── Data generators ────────────────────────────────────────────────────────

FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan",
    "Krishna", "Ishaan", "Ananya", "Diya", "Myra", "Sara", "Aadhya", "Isha",
    "Kiara", "Anika", "Riya", "Nisha", "Priya", "Kavya", "Meera", "Zara",
    "Rohan", "Karan", "Neha", "Pooja", "Shreya", "Tanya",
]
LAST_NAMES = [
    "Sharma", "Patel", "Singh", "Kumar", "Gupta", "Reddy", "Mehta", "Joshi",
    "Iyer", "Nair", "Chatterjee", "Desai", "Malhotra", "Kapoor", "Bose",
    "Agarwal", "Verma", "Rao", "Shah", "Thakur",
]
CITIES = ["Mumbai", "Delhi", "Bangalore", "Chennai", "Kolkata", "Hyderabad", "Pune", "Jaipur"]
MILESTONES = ["Engagement", "Graduation", "Promotion", "House Warming", "Baby Shower"]


def generate_users():
    """Generate realistic user records."""
    users = []
    used_emails = set()
    today = date.today()

    for i in range(NUM_USERS):
        fn = random.choice(FIRST_NAMES)
        ln = random.choice(LAST_NAMES)
        email = f"{fn.lower()}.{ln.lower()}{random.randint(1, 99)}@example.com"
        while email in used_emails:
            email = f"{fn.lower()}.{ln.lower()}{random.randint(1, 999)}@example.com"
        used_emails.add(email)

        # DOB: ages 26-51
        birth_year = random.randint(1975, 2000)
        birth_month = random.randint(1, 12)
        birth_day = random.randint(1, 28)
        dob = date(birth_year, birth_month, birth_day)

        # Anniversary: 35% of users
        anniv = None
        if random.random() < 0.35:
            anniv_year = random.randint(2015, 2025)
            anniv = date(anniv_year, random.randint(1, 12), random.randint(1, 28))

        # Milestone: 22% of users
        ml_label, ml_date = None, None
        if random.random() < 0.22:
            ml_label = random.choice(MILESTONES)
            days_ahead = random.randint(-30, 60)
            ml_date = today + timedelta(days=days_ahead)

        # Created at: spread over last 6 months
        created_offset = random.randint(0, HISTORY_DAYS)
        created_at = datetime.now(IST) - timedelta(days=created_offset, hours=random.randint(0, 23))

        users.append({
            "first_name": fn, "last_name": ln, "email": email,
            "password_hash": "demo_hash_" + "".join(random.choices(string.ascii_lowercase, k=8)),
            "country_code": "+91",
            "mobile": f"9{random.randint(100000000, 999999999)}",
            "date_of_birth": dob, "anniversary_date": anniv,
            "milestone_label": ml_label, "milestone_date": ml_date,
            "created_at": created_at,
        })
    return users


def generate_metal_price_history():
    """Generate 6 months of daily gold and silver prices with random walk."""
    today = date.today()
    prices = []

    # Gold base: ~7800 INR/gram for 24K
    gold_24k = 7800.0
    silver = 92.0

    for day_offset in range(HISTORY_DAYS, -1, -1):
        price_date = today - timedelta(days=day_offset)

        # Random walk with slight upward bias
        gold_change_pct = random.gauss(0.02, 0.8)  # mean +0.02%, std 0.8%
        gold_24k *= (1 + gold_change_pct / 100)
        gold_24k = max(7000, min(9000, gold_24k))  # clamp

        silver_change_pct = random.gauss(0.01, 1.0)
        silver *= (1 + silver_change_pct / 100)
        silver = max(75, min(110, silver))

        # Derive karat prices from 24K
        purity = {"24k": 1.0, "22k": 0.9167, "21k": 0.875, "20k": 0.8333,
                  "18k": 0.75, "16k": 0.6667, "14k": 0.5833, "10k": 0.4167}

        row = {
            "metal": "Gold", "currency": "INR", "price_date": price_date,
            "price_per_gram": round(gold_24k, 2),
            "price_per_oz": round(gold_24k * 31.1035, 2),
            "pct_change_24k": round(gold_change_pct, 4),
            "fetched_at": datetime(price_date.year, price_date.month, price_date.day,
                                   9, 1, 0, tzinfo=IST),
        }
        for k, p in purity.items():
            row[f"price_gram_{k}"] = round(gold_24k * p, 2)
            row[f"pct_change_{k}"] = round(gold_change_pct * (1 + random.gauss(0, 0.05)), 4)

        # is_active: only latest day is active
        row["is_active"] = (day_offset == 0)
        prices.append(row)

        # Silver row
        silver_row = {
            "metal": "Silver", "currency": "INR", "price_date": price_date,
            "price_per_gram": round(silver, 2),
            "price_per_oz": round(silver * 31.1035, 2),
            "pct_change_24k": round(silver_change_pct, 4),
            "fetched_at": datetime(price_date.year, price_date.month, price_date.day,
                                   9, 1, 0, tzinfo=IST),
            "is_active": (day_offset == 0),
        }
        for k, p in purity.items():
            silver_row[f"price_gram_{k}"] = round(silver * p, 2)
            silver_row[f"pct_change_{k}"] = round(silver_change_pct * (1 + random.gauss(0, 0.05)), 4)
        prices.append(silver_row)

    return prices


def generate_orders(user_ids, products):
    """Generate 300+ orders spread across 6 months."""
    today = date.today()
    orders = []
    statuses = (["delivered"] * 70 + ["confirmed"] * 20 + ["shipped"] * 10)

    for _ in range(NUM_ORDERS):
        uid = random.choice(user_ids)
        day_offset = random.randint(0, HISTORY_DAYS)
        # Slightly more orders on weekends
        order_date = today - timedelta(days=day_offset)
        hour = random.randint(8, 22)
        minute = random.randint(0, 59)
        created_at = datetime(order_date.year, order_date.month, order_date.day,
                              hour, minute, 0, tzinfo=IST)

        # 1-4 items per order (weighted toward 1-2)
        num_items = random.choices([1, 2, 3, 4], weights=[40, 35, 15, 10])[0]
        selected = random.sample(products, min(num_items, len(products)))

        items = []
        total = 0
        for p in selected:
            qty = random.choices([1, 2], weights=[85, 15])[0]
            price = int(float(p.get("price_inr", 5000) or 5000))
            items.append({
                "product_id": p["product_id"],
                "name": p["name"],
                "material": p.get("material", "Gold"),
                "price_inr": price,
                "quantity": qty,
                "image_url": p.get("image_url", ""),
                "category": p.get("category", ""),
            })
            total += price * qty

        oid_date = order_date.strftime("%y%m%d")
        oid_rand = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
        order_id = f"BJ-ORD-{oid_date}-{oid_rand}"

        orders.append({
            "order_id": order_id,
            "user_id": uid,
            "customer_name": "",  # filled later from user map
            "customer_email": "",
            "items": items,
            "total_amount": total,
            "status": random.choice(statuses),
            "created_at": created_at,
        })

    return orders


def generate_carts_and_wishlists(user_ids, products):
    """Generate active carts and wishlists for users."""
    cart_users = random.sample(user_ids, min(NUM_CARTS, len(user_ids)))
    wishlist_users = random.sample(user_ids, min(NUM_WISHLISTS, len(user_ids)))

    carts = {}
    for uid in cart_users:
        num_items = random.randint(1, 5)
        selected = random.sample(products, min(num_items, len(products)))
        cart_items = []
        for p in selected:
            cart_items.append({
                "product": {
                    "product_id": p["product_id"],
                    "name": p["name"],
                    "material": p.get("material", "Gold"),
                    "price_inr": int(float(p.get("price_inr", 5000) or 5000)),
                    "image_url": p.get("image_url", ""),
                    "category": p.get("category", ""),
                    "description": "",
                },
                "quantity": random.choices([1, 2], weights=[80, 20])[0],
            })
        carts[uid] = cart_items

    wishlists = {}
    for uid in wishlist_users:
        num_items = random.randint(2, 8)
        selected = random.sample(products, min(num_items, len(products)))
        wl_items = []
        for p in selected:
            wl_items.append({
                "product_id": p["product_id"],
                "name": p["name"],
                "material": p.get("material", "Gold"),
                "price_inr": int(float(p.get("price_inr", 5000) or 5000)),
                "image_url": p.get("image_url", ""),
                "category": p.get("category", ""),
            })
        wishlists[uid] = wl_items

    return carts, wishlists


# ── Lakebase writers ───────────────────────────────────────────────────────

def insert_users(conn, users):
    """Insert users into brickjewels_users."""
    with conn.cursor() as cur:
        for u in users:
            cur.execute("""
                INSERT INTO brickjewels_users
                (first_name, last_name, email, password_hash, country_code, mobile,
                 date_of_birth, anniversary_date, milestone_label, milestone_date, created_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (email) DO NOTHING
                RETURNING user_id
            """, (u["first_name"], u["last_name"], u["email"], u["password_hash"],
                  u["country_code"], u["mobile"],
                  u["date_of_birth"], u["anniversary_date"],
                  u["milestone_label"], u["milestone_date"], u["created_at"]))
            row = cur.fetchone()
            u["user_id"] = row[0] if row else None
    conn.commit()
    # Fetch any users that already existed
    with conn.cursor() as cur:
        for u in users:
            if u["user_id"] is None:
                cur.execute("SELECT user_id FROM brickjewels_users WHERE email = %s", (u["email"],))
                row = cur.fetchone()
                u["user_id"] = row[0] if row else None
    return [u for u in users if u["user_id"] is not None]


def insert_metal_prices(conn, prices):
    """Insert metal price history."""
    with conn.cursor() as cur:
        # Deactivate existing prices first
        cur.execute("UPDATE brickjewels_metal_prices SET is_active = FALSE WHERE is_active = TRUE")
        for p in prices:
            cur.execute("""
                INSERT INTO brickjewels_metal_prices
                (metal, currency, price_gram_24k, price_gram_22k, price_gram_21k,
                 price_gram_20k, price_gram_18k, price_gram_16k, price_gram_14k, price_gram_10k,
                 pct_change_24k, pct_change_22k, pct_change_21k, pct_change_20k,
                 pct_change_18k, pct_change_16k, pct_change_14k, pct_change_10k,
                 price_per_gram, price_per_oz, is_active, effective_from, fetched_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """, (
                p["metal"], p["currency"],
                p.get("price_gram_24k"), p.get("price_gram_22k"), p.get("price_gram_21k"),
                p.get("price_gram_20k"), p.get("price_gram_18k"), p.get("price_gram_16k"),
                p.get("price_gram_14k"), p.get("price_gram_10k"),
                p.get("pct_change_24k"), p.get("pct_change_22k"), p.get("pct_change_21k"),
                p.get("pct_change_20k"), p.get("pct_change_18k"), p.get("pct_change_16k"),
                p.get("pct_change_14k"), p.get("pct_change_10k"),
                p.get("price_per_gram"), p.get("price_per_oz"),
                p["is_active"], p["fetched_at"], p["fetched_at"],
            ))
    conn.commit()


def insert_orders(conn, orders, user_map):
    """Insert orders into brickjewels_orders."""
    with conn.cursor() as cur:
        for o in orders:
            u = user_map.get(o["user_id"], {})
            name = f"{u.get('first_name', 'Demo')} {u.get('last_name', 'User')}"
            email = u.get("email", "")
            cur.execute("""
                INSERT INTO brickjewels_orders
                (order_id, customer_name, customer_email, items, total_amount, status, created_at, user_id)
                VALUES (%s, %s, %s, %s::jsonb, %s, %s, %s, %s)
                ON CONFLICT (order_id) DO NOTHING
            """, (o["order_id"], name, email, json.dumps(o["items"]),
                  o["total_amount"], o["status"], o["created_at"], o["user_id"]))
    conn.commit()


def insert_carts_wishlists(conn, carts, wishlists, all_user_ids):
    """Insert cart and wishlist data into brickjewels_user_data_scd2."""
    with conn.cursor() as cur:
        for uid in all_user_ids:
            cart = carts.get(uid, [])
            wl = wishlists.get(uid, [])
            if not cart and not wl:
                continue
            # Expire existing active records
            cur.execute("""
                UPDATE brickjewels_user_data_scd2
                SET is_active = FALSE, effective_to = NOW()
                WHERE user_id = %s AND is_active = TRUE
            """, (uid,))
            cur.execute("""
                INSERT INTO brickjewels_user_data_scd2
                (user_id, cart, wishlist, is_active, effective_from, updated_at)
                VALUES (%s, %s::jsonb, %s::jsonb, TRUE, NOW(), NOW())
            """, (uid, json.dumps(cart), json.dumps(wl)))
    conn.commit()


# ── Main ───────────────────────────────────────────────────────────────────

def main():
    print("=" * 60)
    print("BrickJewels Dummy Data Generator")
    print("=" * 60)

    # Auth
    print("\n[1/7] Authenticating...")
    ws_token = get_ws_token()
    sp_id, sp_secret = get_sp_credentials(ws_token)
    sp_token = get_sp_token(sp_id, sp_secret)
    print(f"  SP Client ID: {sp_id[:8]}...")

    # Fetch products
    print("\n[2/7] Fetching product catalog from UC...")
    products = fetch_products(ws_token)
    if not products:
        print("  ERROR: No products found. Aborting.")
        sys.exit(1)

    # Connect to Lakebase
    print("\n[3/7] Connecting to Lakebase...")
    conn = pg_connect(sp_id, sp_token)
    print(f"  Connected to {LAKEBASE_DB}@{LAKEBASE_HOST}")

    # Generate & insert users
    print(f"\n[4/7] Generating {NUM_USERS} users...")
    users = generate_users()
    users = insert_users(conn, users)
    user_ids = [u["user_id"] for u in users]
    user_map = {u["user_id"]: u for u in users}
    print(f"  Inserted {len(users)} users (IDs: {min(user_ids)}-{max(user_ids)})")

    # Generate & insert metal price history
    print(f"\n[5/7] Generating {HISTORY_DAYS} days of metal price history...")
    prices = generate_metal_price_history()
    insert_metal_prices(conn, prices)
    print(f"  Inserted {len(prices)} price records (Gold + Silver)")

    # Generate & insert orders
    print(f"\n[6/7] Generating {NUM_ORDERS} orders over {HISTORY_DAYS} days...")
    orders = generate_orders(user_ids, products)
    insert_orders(conn, orders, user_map)
    # Stats
    category_counts = defaultdict(int)
    for o in orders:
        for item in o["items"]:
            category_counts[item.get("category", "Unknown")] += item.get("quantity", 1)
    print(f"  Inserted {len(orders)} orders")
    print(f"  Category distribution: {dict(category_counts)}")
    total_revenue = sum(o["total_amount"] for o in orders)
    print(f"  Total revenue: INR {total_revenue:,}")

    # Generate & insert carts and wishlists
    print(f"\n[7/7] Generating carts ({NUM_CARTS} users) and wishlists ({NUM_WISHLISTS} users)...")
    carts, wishlists = generate_carts_and_wishlists(user_ids, products)
    insert_carts_wishlists(conn, carts, wishlists, user_ids)
    print(f"  Carts: {len(carts)} users, Wishlists: {len(wishlists)} users")

    conn.close()

    print("\n" + "=" * 60)
    print("Dummy data generation COMPLETE")
    print(f"  Users: {len(users)}")
    print(f"  Orders: {len(orders)}")
    print(f"  Metal prices: {len(prices)} records ({HISTORY_DAYS} days x 2 metals)")
    print(f"  Carts: {len(carts)} users")
    print(f"  Wishlists: {len(wishlists)} users")
    print("=" * 60)


if __name__ == "__main__":
    main()
