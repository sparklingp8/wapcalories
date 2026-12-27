import json
import random
from pathlib import Path
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
from .models import Quote
from django.shortcuts import render
from django.http import HttpResponse




# ✅ GET all quotes https://www.pythonanywhere.com/user/mynewnokiap8/files/home/mynewnokiap8/whatsappcalories/quotes
def quotes_api(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    quotes = Quote.objects.all().order_by("-created_at")
    data = [quote.to_dict() for quote in quotes]
    return JsonResponse(data, safe=False)


# ✅ GET random quote
def random_quote_api(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    quote = Quote.objects.order_by("?").first()

    if not quote:
        return JsonResponse({"error": "No quotes available"}, status=404)

    return HttpResponse(f"{quote}")



QUOTES_FILE = Path(__file__).resolve().parent.parent / "quotes.txt"


def random_file_quote():
    """Return a random non-empty line from quotes.txt, or "" if there is none."""
    try:
        lines = QUOTES_FILE.read_text(encoding="utf-8-sig").splitlines()
    except FileNotFoundError:
        return ""
    quotes = [line.strip() for line in lines if line.strip()]
    return random.choice(quotes) if quotes else ""


# GET random quote from quotes.txt (used by the dashboard's hourly change)
def random_file_quote_api(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    response = JsonResponse({"quote": random_file_quote()})
    response["Cache-Control"] = "no-store"
    return response


DASHBOARD_STATIC = Path(__file__).resolve().parent / "static" / "quotes" / "dashboard"


def dashboard_version():
    """Newest change time of the dashboard's scripts and styles.

    Added to their links so browsers never mix a new page with old cached files.
    """
    return max((int(f.stat().st_mtime) for f in DASHBOARD_STATIC.rglob("*.*")), default=0)


def dashBoard(request):
    if request.method == "GET":
        return render(request, "quotes/session_dashboard.html", {
            "quote": random_file_quote(),
            "version": dashboard_version(),
        })

def add_quote_api(request):
    if request.method == "GET":
        return render(request, "quotes/add_quote.html")

    if request.method == "POST":
        quote_text = request.POST.get("quote")
        password = request.POST.get("password")

        if not quote_text or not password:
            return HttpResponse("Both fields are required", status=400)

        if password != settings.QUOTE_API_PASSWORD:
            return HttpResponse("Invalid password", status=403)

        Quote.objects.create(
            text=quote_text
        )

        return HttpResponse("Quote added successfully ✅")

    return HttpResponse("Method not allowed", status=405)

