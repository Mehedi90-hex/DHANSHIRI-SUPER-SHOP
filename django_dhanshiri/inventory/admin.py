from django.contrib import admin
from .models import CustomSale, DamageLog, Product, Rack, Sale, StockIn


@admin.register(Rack)
class RackAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "location", "capacity", "color_theme")
    search_fields = ("code", "name", "location")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("sku", "barcode", "name", "category", "rack", "buy_price", "sell_price", "stock_quantity")
    list_filter = ("rack", "category")
    search_fields = ("sku", "barcode", "name", "name_bn", "name_ar")


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display = ("invoice_no", "product", "quantity", "total_amount", "profit", "payment_method", "sold_at")
    list_filter = ("payment_method", "sold_at")


@admin.register(CustomSale)
class CustomSaleAdmin(admin.ModelAdmin):
    list_display = ("reference_no", "title", "sale_type", "customer_name", "net_amount", "sold_at")
    list_filter = ("sale_type",)


@admin.register(StockIn)
class StockInAdmin(admin.ModelAdmin):
    list_display = ("reference_no", "product", "supplier_name", "quantity_added", "total_cost", "received_at")


@admin.register(DamageLog)
class DamageLogAdmin(admin.ModelAdmin):
    list_display = ("product", "quantity", "reason", "loss_value", "logged_at")
    list_filter = ("reason",)
