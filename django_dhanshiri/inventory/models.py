from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.utils import timezone


class Rack(models.Model):
    COLOR_CHOICES = [
        ("emerald", "Emerald"),
        ("amber", "Amber Gold"),
        ("blue", "Sapphire Blue"),
        ("violet", "Royal Violet"),
        ("teal", "Teal"),
        ("rose", "Rose"),
        ("indigo", "Indigo"),
        ("orange", "Warm Orange"),
    ]

    code = models.CharField(max_length=24, unique=True)
    name = models.CharField(max_length=120)
    name_bn = models.CharField(max_length=120, blank=True)
    name_ar = models.CharField(max_length=120, blank=True)
    location = models.CharField(max_length=120, default="Main Floor")
    capacity = models.PositiveIntegerField(default=200)
    color_theme = models.CharField(max_length=20, choices=COLOR_CHOICES, default="emerald")
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["code", "name"]

    def __str__(self) -> str:
        return f"{self.code} · {self.name}"

    @property
    def total_units(self) -> int:
        return sum(p.stock_quantity for p in self.products.all())

    @property
    def occupancy_percent(self) -> int:
        if self.capacity <= 0:
            return 0
        return min(100, round((self.total_units / self.capacity) * 100))


class Product(models.Model):
    sku = models.CharField(max_length=40, unique=True)
    barcode = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=180)
    name_bn = models.CharField(max_length=180, blank=True)
    name_ar = models.CharField(max_length=180, blank=True)
    category = models.CharField(max_length=100, db_index=True)
    rack = models.ForeignKey(Rack, on_delete=models.PROTECT, related_name="products")
    buy_price = models.DecimalField(max_digits=10, decimal_places=2)
    sell_price = models.DecimalField(max_digits=10, decimal_places=2)
    stock_quantity = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=10)
    unit = models.CharField(max_length=24, default="pcs")
    batch_number = models.CharField(max_length=60, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    supplier = models.CharField(max_length=120, blank=True)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.sku} — {self.name}"

    @property
    def stock_status(self) -> str:
        if self.stock_quantity <= 0:
            return "out_of_stock"
        if self.stock_quantity <= self.low_stock_threshold:
            return "low_stock"
        if self.expiry_date:
            delta = (self.expiry_date - timezone.localdate()).days
            if delta <= 21:
                return "expiring_soon"
        return "in_stock"

    @property
    def stock_cost_value(self) -> Decimal:
        return self.buy_price * self.stock_quantity

    @property
    def stock_retail_value(self) -> Decimal:
        return self.sell_price * self.stock_quantity


class StockIn(models.Model):
    reference_no = models.CharField(max_length=40, unique=True, blank=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="stock_ins")
    supplier_name = models.CharField(max_length=140)
    quantity_added = models.PositiveIntegerField()
    unit_cost = models.DecimalField(max_digits=10, decimal_places=2)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2, editable=False)
    batch_number = models.CharField(max_length=60, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    received_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-received_at"]

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        if not self.reference_no:
            self.reference_no = f"PO-{timezone.now().strftime('%Y%m%d%H%M%S')}"
        self.total_cost = Decimal(self.quantity_added) * Decimal(self.unit_cost)
        with transaction.atomic():
            super().save(*args, **kwargs)
            if is_new:
                prod = Product.objects.select_for_update().get(pk=self.product_id)
                prod.stock_quantity += self.quantity_added
                prod.buy_price = self.unit_cost
                if self.batch_number:
                    prod.batch_number = self.batch_number
                if self.expiry_date:
                    prod.expiry_date = self.expiry_date
                if self.supplier_name:
                    prod.supplier = self.supplier_name
                prod.save()


class Sale(models.Model):
    PAYMENT_METHODS = [
        ("cash", "Cash"),
        ("card", "Card"),
        ("mobile", "Mobile Banking"),
    ]

    invoice_no = models.CharField(max_length=40, unique=True, blank=True)
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="sales")
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    buy_price_snapshot = models.DecimalField(max_digits=10, decimal_places=2, editable=False)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, editable=False)
    profit = models.DecimalField(max_digits=12, decimal_places=2, editable=False)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHODS, default="cash")
    customer_name = models.CharField(max_length=120, default="Walk-in Customer", blank=True)
    sold_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-sold_at"]

    def clean(self):
        if self.product_id and self.quantity:
            if self.quantity > self.product.stock_quantity:
                raise ValidationError(
                    f"Insufficient stock for {self.product.name}. Available: {self.product.stock_quantity}"
                )

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        if not self.invoice_no:
            self.invoice_no = f"INV-{timezone.now().strftime('%Y%m%d%H%M%S')}"
        with transaction.atomic():
            if is_new:
                prod = Product.objects.select_for_update().get(pk=self.product_id)
                if self.quantity > prod.stock_quantity:
                    raise ValidationError("Insufficient stock.")
                self.buy_price_snapshot = prod.buy_price
                gross = Decimal(self.quantity) * Decimal(self.unit_price)
                self.total_amount = max(Decimal("0.00"), gross - Decimal(self.discount))
                self.profit = self.total_amount - (Decimal(self.quantity) * self.buy_price_snapshot)
                prod.stock_quantity -= self.quantity
                prod.save()
            super().save(*args, **kwargs)


class CustomSale(models.Model):
    SALE_TYPES = [
        ("wholesale", "Wholesale"),
        ("custom_order", "Custom Order"),
        ("adjustment", "Price Adjustment"),
    ]

    reference_no = models.CharField(max_length=40, unique=True, blank=True)
    title = models.CharField(max_length=180)
    sale_type = models.CharField(max_length=24, choices=SALE_TYPES, default="wholesale")
    customer_name = models.CharField(max_length=140)
    items_summary = models.TextField()
    quantity = models.PositiveIntegerField(default=1)
    gross_amount = models.DecimalField(max_digits=12, decimal_places=2)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    net_amount = models.DecimalField(max_digits=12, decimal_places=2, editable=False)
    notes = models.TextField(blank=True)
    sold_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-sold_at"]

    def save(self, *args, **kwargs):
        if not self.reference_no:
            self.reference_no = f"CS-{timezone.now().strftime('%Y%m%d%H%M%S')}"
        self.net_amount = max(Decimal("0.00"), Decimal(self.gross_amount) - Decimal(self.discount))
        super().save(*args, **kwargs)


class DamageLog(models.Model):
    REASONS = [
        ("expired", "Expired"),
        ("broken", "Broken"),
        ("spoiled", "Spoiled"),
        ("packaging", "Damaged Packaging"),
        ("other", "Other"),
    ]

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="damage_logs")
    quantity = models.PositiveIntegerField()
    reason = models.CharField(max_length=24, choices=REASONS, default="broken")
    unit_cost_snapshot = models.DecimalField(max_digits=10, decimal_places=2, editable=False)
    loss_value = models.DecimalField(max_digits=12, decimal_places=2, editable=False)
    notes = models.TextField(blank=True)
    logged_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-logged_at"]

    def clean(self):
        if self.product_id and self.quantity:
            if self.quantity > self.product.stock_quantity:
                raise ValidationError(
                    f"Cannot log {self.quantity} damaged; only {self.product.stock_quantity} in stock."
                )

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        with transaction.atomic():
            if is_new:
                prod = Product.objects.select_for_update().get(pk=self.product_id)
                if self.quantity > prod.stock_quantity:
                    raise ValidationError("Damaged quantity exceeds stock.")
                self.unit_cost_snapshot = prod.buy_price
                self.loss_value = Decimal(self.quantity) * self.unit_cost_snapshot
                prod.stock_quantity -= self.quantity
                prod.save()
            super().save(*args, **kwargs)
