from django.conf import settings
from django.http import Http404, HttpResponseRedirect
from django.shortcuts import render
from django.views.decorators.http import require_GET


def _redirect_with_query(request, destination):
    query_string = request.META.get("QUERY_STRING", "").strip()
    target = destination
    if query_string:
        separator = "&" if "?" in destination else "?"
        target = f"{destination}{separator}{query_string}"
    return HttpResponseRedirect(target)


# ✅ React SPA loader (USER FRONTEND)
@require_GET
def spa_index(request, path=""):
    try:
        return render(request, "index.html")  # React entry point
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


# ✅ OPTIONAL (only if used anywhere)
@require_GET
def frontend_login_redirect(request):
    return _redirect_with_query(request, "/")


@require_GET
def frontend_register_redirect(request):
    return _redirect_with_query(request, "/register/")
