from decimal import Decimal
from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.db.models import F, Q, Sum
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone

from .forms import (
    CustomSaleForm,
    DamageLogForm,
    ProductForm,
    RackForm,
    SaleForm,
    StockInForm,
)
from .models import CustomSale, DamageLog, Product, Rack, Sale, StockIn


def set_language(request, lang_code):
    if lang_code in ("en", "bn", "ar"):
        request.session["dhanshiri_lang"] = lang_code
    return redirect(request.META.get("HTTP_REFERER", "inventory:dashboard"))


def toggle_theme(request):
    current = request.session.get("dhanshiri_dark", False)
    request.session["dhanshiri_dark"] = not current
    return redirect(request.META.get("HTTP_REFERER", "inventory:dashboard"))


def manager_login_view(request):
    if request.user.is_authenticated:
        return redirect("inventory:dashboard")
    error = None
    if request.method == "POST":
        username = request.POST.get("username", "").strip()
        password = request.POST.get("password", "")
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            next_url = request.GET.get("next") or "inventory:dashboard"
            return redirect(next_url)
        error = "Invalid manager username or password."
    return render(request, "inventory/login.html", {"error": error})


def manager_logout_view(request):
    logout(request)
    return redirect("inventory:dashboard")


def dashboard(request):
    today = timezone.localdate()
    products = Product.objects.select_related("rack").all()
    racks = Rack.objects.prefetch_related("products").all()
    today_sales_qs = Sale.objects.filter(sold_at__date=today)
    today_custom_qs = CustomSale.objects.filter(sold_at__date=today)

    inventory_cost = sum(p.stock_cost_value for p in products)
    retail_value = sum(p.stock_retail_value for p in products)
    today_sales_total = today_sales_qs.aggregate(total=Sum("total_amount"))["total"] or Decimal("0.00")
    today_profit_total = today_sales_qs.aggregate(total=Sum("profit"))["total"] or Decimal("0.00")
    today_custom_total = today_custom_qs.aggregate(total=Sum("net_amount"))["total"] or Decimal("0.00")
    total_damage_loss = DamageLog.objects.aggregate(total=Sum("loss_value"))["total"] or Decimal("0.00")
    low_stock_products = products.filter(stock_quantity__lte=F("low_stock_threshold"))

    context = {
        "active_section": "overview",
        "racks": racks,
        "recent_sales": Sale.objects.select_related("product")[:6],
        "low_stock_products": low_stock_products[:6],
        "metrics": {
            "total_products": products.count(),
            "total_units": sum(p.stock_quantity for p in products),
            "inventory_cost": inventory_cost,
            "retail_value": retail_value,
            "today_sales": today_sales_total,
            "today_profit": today_profit_total,
            "today_custom_sales": today_custom_total,
            "low_stock_count": low_stock_products.count(),
            "damage_loss": total_damage_loss,
            "active_racks": racks.count(),
        },
    }
    return render(request, "inventory/dashboard.html", context)


def product_list(request):
    rack_id = request.GET.get("rack", "all")
    query = request.GET.get("q", "").strip()
    products = Product.objects.select_related("rack").all()
    if rack_id != "all":
        products = products.filter(rack_id=rack_id)
    if query:
        products = products.filter(
            Q(name__icontains=query)
            | Q(name_bn__icontains=query)
            | Q(name_ar__icontains=query)
            | Q(sku__icontains=query)
            | Q(barcode__icontains=query)
            | Q(category__icontains=query)
        )
    racks = Rack.objects.all()
    return render(
        request,
        "inventory/products.html",
        {
            "active_section": "products",
            "products": products,
            "racks": racks,
            "selected_rack": rack_id,
            "query": query,
            "product_form": ProductForm(initial={"barcode": request.GET.get("barcode", "")}),
        },
    )


@login_required
def product_create(request):
    if request.method == "POST":
        form = ProductForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Product added successfully.")
            return redirect("inventory:products")
    else:
        form = ProductForm(initial={"barcode": request.GET.get("barcode", "")})
    return render(request, "inventory/form_page.html", {"form": form, "title": "Add Product"})


@login_required
def product_edit(request, pk):
    product = get_object_or_404(Product, pk=pk)
    if request.method == "POST":
        form = ProductForm(request.POST, instance=product)
        if form.is_valid():
            form.save()
            messages.success(request, "Product updated.")
            return redirect("inventory:products")
    else:
        form = ProductForm(instance=product)
    return render(request, "inventory/form_page.html", {"form": form, "title": f"Edit {product.name}"})


@login_required
def product_delete(request, pk):
    product = get_object_or_404(Product, pk=pk)
    if request.method == "POST":
        product.delete()
        messages.success(request, "Product deleted.")
    return redirect("inventory:products")


def rack_list(request):
    racks = Rack.objects.prefetch_related("products").all()
    return render(
        request,
        "inventory/racks.html",
        {
            "active_section": "racks",
            "racks": racks,
            "rack_form": RackForm(),
        },
    )


@login_required
def rack_create(request):
    if request.method == "POST":
        form = RackForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Custom rack created.")
            return redirect("inventory:racks")
    else:
        form = RackForm()
    return render(request, "inventory/form_page.html", {"form": form, "title": "Create Rack"})


@login_required
def rack_edit(request, pk):
    rack = get_object_or_404(Rack, pk=pk)
    if request.method == "POST":
        form = RackForm(request.POST, instance=rack)
        if form.is_valid():
            form.save()
            messages.success(request, "Rack updated.")
            return redirect("inventory:racks")
    else:
        form = RackForm(instance=rack)
    return render(request, "inventory/form_page.html", {"form": form, "title": f"Edit {rack.name}"})


@login_required
def rack_delete(request, pk):
    rack = get_object_or_404(Rack, pk=pk)
    if request.method == "POST":
        if rack.products.exists():
            messages.error(request, "Cannot delete rack containing products.")
        else:
            rack.delete()
            messages.success(request, "Rack deleted.")
    return redirect("inventory:racks")


def sales_list(request):
    sales = Sale.objects.select_related("product", "product__rack").all()
    return render(
        request,
        "inventory/sales.html",
        {
            "active_section": "sales",
            "sales": sales,
            "sale_form": SaleForm(),
        },
    )


@login_required
def sale_create(request):
    if request.method == "POST":
        form = SaleForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Sale recorded.")
            return redirect("inventory:sales")
    else:
        initial = {}
        if request.GET.get("product"):
            prod = Product.objects.filter(pk=request.GET.get("product")).first()
            if prod:
                initial = {"product": prod, "unit_price": prod.sell_price, "quantity": 1}
        form = SaleForm(initial=initial)
    return render(request, "inventory/form_page.html", {"form": form, "title": "Record Daily Sale"})


def custom_sales_list(request):
    custom_sales = CustomSale.objects.all()
    return render(
        request,
        "inventory/custom_sales.html",
        {
            "active_section": "custom_sales",
            "custom_sales": custom_sales,
            "custom_sale_form": CustomSaleForm(),
        },
    )


@login_required
def custom_sale_create(request):
    if request.method == "POST":
        form = CustomSaleForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Custom sale recorded.")
            return redirect("inventory:custom_sales")
    else:
        form = CustomSaleForm()
    return render(request, "inventory/form_page.html", {"form": form, "title": "Record Custom Sale"})


def stock_in_list(request):
    stock_ins = StockIn.objects.select_related("product").all()
    return render(
        request,
        "inventory/stock_in.html",
        {
            "active_section": "stock_in",
            "stock_ins": stock_ins,
            "stock_in_form": StockInForm(),
        },
    )


@login_required
def stock_in_create(request):
    if request.method == "POST":
        form = StockInForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Stock received.")
            return redirect("inventory:stock_in")
    else:
        initial = {}
        if request.GET.get("product"):
            prod = Product.objects.filter(pk=request.GET.get("product")).first()
            if prod:
                initial = {"product": prod, "unit_cost": prod.buy_price, "supplier_name": prod.supplier}
        form = StockInForm(initial=initial)
    return render(request, "inventory/form_page.html", {"form": form, "title": "Receive Stock"})


def damage_list(request):
    damages = DamageLog.objects.select_related("product", "product__rack").all()
    return render(
        request,
        "inventory/damages.html",
        {
            "active_section": "damages",
            "damages": damages,
            "damage_form": DamageLogForm(),
        },
    )


@login_required
def damage_create(request):
    if request.method == "POST":
        form = DamageLogForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Damage entry logged.")
            return redirect("inventory:damages")
    else:
        initial = {}
        if request.GET.get("product"):
            initial = {"product": request.GET.get("product"), "quantity": 1}
        form = DamageLogForm(initial=initial)
    return render(request, "inventory/form_page.html", {"form": form, "title": "Log Damage"})


def reports_view(request):
    today = timezone.localdate()
    racks = Rack.objects.prefetch_related("products").all()
    today_sales = Sale.objects.filter(sold_at__date=today)
    today_custom = CustomSale.objects.filter(sold_at__date=today)
    today_damages = DamageLog.objects.filter(logged_at__date=today)
    return render(
        request,
        "inventory/reports.html",
        {
            "active_section": "reports",
            "racks": racks,
            "today_sales_total": today_sales.aggregate(t=Sum("total_amount"))["t"] or Decimal("0.00"),
            "today_profit_total": today_sales.aggregate(t=Sum("profit"))["t"] or Decimal("0.00"),
            "today_custom_total": today_custom.aggregate(t=Sum("net_amount"))["t"] or Decimal("0.00"),
            "today_damage_total": today_damages.aggregate(t=Sum("loss_value"))["t"] or Decimal("0.00"),
        },
    )


def global_search_api(request):
    q = request.GET.get("q", "").strip()
    if not q:
        return JsonResponse({"results": []})
    results = []
    for p in Product.objects.select_related("rack").filter(
        Q(name__icontains=q) | Q(sku__icontains=q) | Q(barcode__icontains=q)
    )[:5]:
        results.append({
            "type": "Product",
            "title": p.name,
            "subtitle": f"{p.sku} · {p.barcode} · ৳{p.sell_price}",
            "url": f"/products/?q={q}",
        })
    for r in Rack.objects.filter(Q(name__icontains=q) | Q(code__icontains=q))[:3]:
        results.append({
            "type": "Rack",
            "title": r.name,
            "subtitle": f"{r.code} · {r.location}",
            "url": f"/products/?rack={r.id}",
        })
    return JsonResponse({"results": results})


def barcode_lookup_api(request):
    code = request.GET.get("code", "").strip()
    prod = Product.objects.select_related("rack").filter(
        Q(barcode__iexact=code) | Q(sku__iexact=code)
    ).first()
    if not prod:
        return JsonResponse({"found": False, "code": code}, status=404)
    return JsonResponse({
        "found": True,
        "product": {
            "id": prod.id,
            "sku": prod.sku,
            "barcode": prod.barcode,
            "name": prod.name,
            "category": prod.category,
            "rack": str(prod.rack),
            "buy_price": str(prod.buy_price),
            "sell_price": str(prod.sell_price),
            "stock_quantity": prod.stock_quantity,
            "unit": prod.unit,
            "expiry_date": prod.expiry_date.isoformat() if prod.expiry_date else None,
        },
    })


def print_section_view(request, section):
    today = timezone.localdate()
    rack_id = request.GET.get("rack", "all")
    context = {
        "section": section,
        "generated_at": timezone.now(),
        "racks": Rack.objects.prefetch_related("products").all(),
        "products": Product.objects.select_related("rack").all()
        if rack_id == "all"
        else Product.objects.select_related("rack").filter(rack_id=rack_id),
        "sales": Sale.objects.select_related("product").all(),
        "custom_sales": CustomSale.objects.all(),
        "stock_ins": StockIn.objects.select_related("product").all(),
        "damages": DamageLog.objects.select_related("product").all(),
        "today_sales": Sale.objects.filter(sold_at__date=today),
    }
    return render(request, "inventory/print_section.html", context)
