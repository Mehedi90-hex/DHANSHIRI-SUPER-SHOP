# DHANSHIRI — Super Shop Inventory Management System (Django)

**Developed by Pavel Hossain**

## Localhost Quick Start (`127.0.0.1:8000`)

```bash
cd django_dhanshiri
python -m venv .venv
source .venv/bin/activate        # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations inventory
python manage.py migrate
python manage.py seed_dhanshiri
python manage.py runserver 127.0.0.1:8000
```

- Open Entry URL: `http://127.0.0.1:8000/`
- Manager Access: Use the seeded manager account or `python manage.py createsuperuser`
- PostgreSQL Support: Set `DB_ENGINE=postgres` along with `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT` environment variables.
