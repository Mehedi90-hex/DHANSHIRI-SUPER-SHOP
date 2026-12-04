from datetime import timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from inventory.models import CustomSale, DamageLog, Product, Rack, Sale, StockIn


class Command(BaseCommand):
    help = "Seeds DHANSHIRI Super Shop Inventory with sample racks, products, sales, and default manager."

    def handle(self, *args, **options):
        User = get_user_model()
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@dhanshiri.local", "dhanshiri123")
            self.stdout.write(self.style.SUCCESS("Created manager account: admin / dhanshiri123"))

        racks_data = [
            ("R-01", "Rack 1 · Rice & Grains", "র‍্যাক ১ · চাল ও শস্য", "الرف ١ · الأرز والحبوب", "Aisle A", 300, "emerald"),
            ("R-02", "Rack 2 · Cooking Oil & Spices", "র‍্যাক ২ · ভোজ্যতেল ও মসলা", "الرف ٢ · زيوت الطهي والتوابل", "Aisle B", 250, "amber"),
            ("R-03", "Rack 3 · Dairy & Beverages", "র‍্যাক ৩ · দুগ্ধজাত ও পানীয়", "الرف ٣ · الألبان والمشروبات", "Chiller Zone", 200, "blue"),
            ("R-04", "Rack 4 · Dates & Sunnah Pantry", "র‍্যাক ৪ · খেজুর ও সুন্নাহ খাবার", "الرف ٤ · التمور والأغذية المباركة", "Front Display", 160, "violet"),
            ("R-05", "Rack 5 · Personal & Home Care", "র‍্যাক ৫ · ব্যক্তিগত ও গৃহস্থালি সামগ্রী", "الرف ٥ · العناية الشخصية والمنزلية", "Aisle D", 220, "teal"),
        ]
        rack_objs = {}
        for code, name, bn, ar, loc, cap, color in racks_data:
            rack, _ = Rack.objects.get_or_create(
                code=code,
                defaults={
                    "name": name,
                    "name_bn": bn,
                    "name_ar": ar,
                    "location": loc,
                    "capacity": cap,
                    "color_theme": color,
                },
            )
            rack_objs[code] = rack

        today = timezone.localdate()
        products_data = [
            ("DHN-1001", "8941100100012", "Miniket Premium Rice (5 kg)", "মিনিকেট প্রিমিয়াম চাল (৫ কেজি)", "أرز مينيكيت فاخر (٥ كجم)", "Grains & Staples", "R-01", "345.00", "390.00", 48, 12, "bag", 240, "Dhanshiri Agro Mills"),
            ("DHN-1002", "8941100100029", "Chinigura Aromatic Rice (1 kg)", "চিনিগুঁড়া সুগন্ধি চাল (১ কেজি)", "أرز تشينيغورا عطري (١ كجم)", "Grains & Staples", "R-01", "125.00", "150.00", 9, 15, "pack", 180, "Dinajpur Harvest Ltd."),
            ("DHN-2001", "8941100200019", "Pure Mustard Oil (1 L)", "খাঁটি সরিষার তেল (১ লিটার)", "زيت خردل نقي (١ لتر)", "Cooking Oils", "R-02", "240.00", "285.00", 36, 10, "bottle", 150, "Bogra Ghani Co."),
            ("DHN-3001", "8941100300016", "Full Cream UHT Milk (1 L)", "ফুল ক্রিম ইউএইচটি দুধ (১ লিটার)", "حليب كامل الدسم طويل الأجل (١ لتر)", "Dairy", "R-03", "82.00", "98.00", 7, 18, "carton", 11, "Pabna Dairy Farms"),
            ("DHN-4001", "8941100400013", "Ajwa Al-Madinah Dates (500 g)", "মদিনার আজওয়া খেজুর (৫০০ গ্রাম)", "تمر عجوة المدينة الفاخر (٥٠٠ جم)", "Dates & Sunnah", "R-04", "520.00", "650.00", 28, 8, "box", 210, "Al-Barakah Imports"),
            ("DHN-5001", "8941100500010", "Olive & Black Seed Halal Soap", "অলিভ ও কালোজিরা হালাল সাবান", "صابون حلال بزيت الزيتون والحبة السوداء", "Personal Care", "R-05", "135.00", "175.00", 64, 15, "pack", 400, "Noor Personal Care"),
        ]
        prod_objs = {}
        for sku, bc, name, bn, ar, cat, rcode, buy, sell, qty, thresh, unit, exp_days, sup in products_data:
            prod, _ = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "barcode": bc,
                    "name": name,
                    "name_bn": bn,
                    "name_ar": ar,
                    "category": cat,
                    "rack": rack_objs[rcode],
                    "buy_price": Decimal(buy),
                    "sell_price": Decimal(sell),
                    "stock_quantity": qty,
                    "low_stock_threshold": thresh,
                    "unit": unit,
                    "expiry_date": today + timedelta(days=exp_days),
                    "supplier": sup,
                },
            )
            prod_objs[sku] = prod

        if not Sale.objects.exists():
            Sale.objects.create(product=prod_objs["DHN-1001"], quantity=2, unit_price=Decimal("390.00"), payment_method="cash", customer_name="Walk-in Customer")
            Sale.objects.create(product=prod_objs["DHN-4001"], quantity=2, unit_price=Decimal("650.00"), discount=Decimal("40.00"), payment_method="mobile", customer_name="Tariqul Islam")

        if not CustomSale.objects.exists():
            CustomSale.objects.create(
                title="Masjid Committee Iftar Bulk Parcel",
                sale_type="wholesale",
                customer_name="Baitul Aman Jame Masjid",
                items_summary="15x Ajwa Dates (500g), 20x Chinigura Rice (1kg)",
                quantity=35,
                gross_amount=Decimal("12750.00"),
                discount=Decimal("750.00"),
                notes="Community wholesale discount applied",
            )

        if not StockIn.objects.exists():
            StockIn.objects.create(
                product=prod_objs["DHN-1001"],
                supplier_name="Dhanshiri Agro Mills",
                quantity_added=10,
                unit_cost=Decimal("345.00"),
                notes="Morning truck delivery verified",
            )

        if not DamageLog.objects.exists():
            DamageLog.objects.create(
                product=prod_objs["DHN-3001"],
                quantity=1,
                reason="packaging",
                notes="Carton corner crushed during shelf restock",
            )

        self.stdout.write(self.style.SUCCESS("DHANSHIRI seed data loaded successfully."))
