from django.conf import settings
from django.http import Http404, HttpResponse, HttpResponseRedirect
from django.shortcuts import render
from django.views.decorators.http import require_GET
from pathlib import Path


def _redirect_with_query(request, destination):
    query_string = request.META.get("QUERY_STRING", "").strip()
    target = destination
    if query_string:
        separator = "&" if "?" in destination else "?"
        target = f"{destination}{separator}{query_string}"
    return HttpResponseRedirect(target)


from django.conf import settings
from django.http import Http404
from django.shortcuts import render
from django.views.decorators.http import require_GET


@require_GET
def spa_index(request, path=""):
    try:
        return render(request, "index.html")
    except Exception:
        if settings.DEBUG:
            return render(
                request,
                "frontend_not_found.html",
                {
                    "message": "Frontend build not found. Run `npm run build`."
                },
            )
        raise Http404("Frontend build not found.")

# ✅ Redirects (NO circular import issue now)
@require_GET
def frontend_login_redirect(request):
    return _redirect_with_query(request, "/app/")


@require_GET
def frontend_register_redirect(request):
    return _redirect_with_query(request, "/app/register/")
