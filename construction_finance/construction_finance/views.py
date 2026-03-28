from django.conf import settings
from django.http import Http404, HttpResponse, HttpResponseRedirect
from django.views.decorators.http import require_GET
from pathlib import Path


def _redirect_with_query(request, destination):
    query_string = request.META.get("QUERY_STRING", "").strip()
    target = destination
    if query_string:
        separator = "&" if "?" in destination else "?"
        target = f"{destination}{separator}{query_string}"
    return HttpResponseRedirect(target)


# ✅ React SPA loader (FIXED)
@require_GET
def spa_index(request, path=""):
    index_file = Path(settings.BASE_DIR).parent / "dist" / "index.html"

    if not index_file.exists():
        if settings.DEBUG:
            return HttpResponse("Frontend build not found. Run npm run build.")
        raise Http404("Frontend build not found.")

    return HttpResponse(
        index_file.read_text(encoding="utf-8"),
        content_type="text/html",
    )


# ✅ OPTIONAL redirects
@require_GET
def frontend_login_redirect(request):
    return _redirect_with_query(request, "/")


@require_GET
def frontend_register_redirect(request):
    return _redirect_with_query(request, "/register/")
