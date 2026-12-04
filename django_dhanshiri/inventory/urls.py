from django.urls import path
from . import views

app_name = "inventory"

urlpatterns = [
    path("", views.dashboard, name="dashboard"),
    path("lang/<str:lang_code>/", views.set_language, name="set_language"),
    path("theme/toggle/", views.toggle_theme, name="toggle_theme"),
    path("login/", views.manager_login_view, name="manager_login"),
    path("logout/", views.manager_logout_view, name="manager_logout"),
    path("products/", views.product_list, name="products"),
    path("products/create/", views.product_create, name="product_create"),
    path("products/<int:pk>/edit/", views.product_edit, name="product_edit"),
    path("products/<int:pk>/delete/", views.product_delete, name="product_delete"),
    path("racks/", views.rack_list, name="racks"),
    path("racks/create/", views.rack_create, name="rack_create"),
    path("racks/<int:pk>/edit/", views.rack_edit, name="rack_edit"),
    path("racks/<int:pk>/delete/", views.rack_delete, name="rack_delete"),
    path("sales/", views.sales_list, name="sales"),
    path("sales/create/", views.sale_create, name="sale_create"),
    path("custom-sales/", views.custom_sales_list, name="custom_sales"),
    path("custom-sales/create/", views.custom_sale_create, name="custom_sale_create"),
    path("stock-in/", views.stock_in_list, name="stock_in"),
    path("stock-in/create/", views.stock_in_create, name="stock_in_create"),
    path("damages/", views.damage_list, name="damages"),
    path("damages/create/", views.damage_create, name="damage_create"),
    path("reports/", views.reports_view, name="reports"),
    path("print/<str:section>/", views.print_section_view, name="print_section"),
    path("api/search/", views.global_search_api, name="api_search"),
    path("api/barcode/", views.barcode_lookup_api, name="api_barcode"),
]
