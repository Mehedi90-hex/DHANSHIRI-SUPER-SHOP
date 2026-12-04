from django import forms
from .models import CustomSale, DamageLog, Product, Rack, Sale, StockIn


class BaseTailwindForm(forms.ModelForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field in self.fields.values():
            field.widget.attrs.setdefault(
                "class",
                "w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-600 focus:outline-none",
            )


class RackForm(BaseTailwindForm):
    class Meta:
        model = Rack
        fields = ["code", "name", "name_bn", "name_ar", "location", "capacity", "color_theme", "notes"]


class ProductForm(BaseTailwindForm):
    class Meta:
        model = Product
        fields = [
            "sku",
            "barcode",
            "name",
            "name_bn",
            "name_ar",
            "category",
            "rack",
            "buy_price",
            "sell_price",
            "stock_quantity",
            "low_stock_threshold",
            "unit",
            "batch_number",
            "expiry_date",
            "supplier",
        ]
        widgets = {
            "expiry_date": forms.DateInput(attrs={"type": "date"}),
        }


class StockInForm(BaseTailwindForm):
    class Meta:
        model = StockIn
        fields = ["product", "supplier_name", "quantity_added", "unit_cost", "batch_number", "expiry_date", "notes"]
        widgets = {
            "expiry_date": forms.DateInput(attrs={"type": "date"}),
            "notes": forms.Textarea(attrs={"rows": 2}),
        }


class SaleForm(BaseTailwindForm):
    class Meta:
        model = Sale
        fields = ["product", "quantity", "unit_price", "discount", "payment_method", "customer_name"]


class CustomSaleForm(BaseTailwindForm):
    class Meta:
        model = CustomSale
        fields = ["title", "sale_type", "customer_name", "items_summary", "quantity", "gross_amount", "discount", "notes"]
        widgets = {
            "items_summary": forms.Textarea(attrs={"rows": 2}),
            "notes": forms.Textarea(attrs={"rows": 2}),
        }


class DamageLogForm(BaseTailwindForm):
    class Meta:
        model = DamageLog
        fields = ["product", "quantity", "reason", "notes"]
        widgets = {
            "notes": forms.Textarea(attrs={"rows": 2}),
        }
