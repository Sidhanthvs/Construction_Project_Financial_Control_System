from django.conf import settings
from django.http import Http404, HttpResponse, HttpResponseRedirect
from django.shortcuts import render
from django.template import TemplateDoesNotExist
from django.views.decorators.http import require_GET


def _redirect_with_query(request, destination):
    query_string = request.META.get("QUERY_STRING", "").strip()
    target = destination
    if query_string:
        separator = "&" if "?" in destination else "?"
        target = f"{destination}{separator}{query_string}"
    return HttpResponseRedirect(target)


# ✅ FIXED React SPA loader (IMPORTANT)
@require_GET
def spa_index(request, path=""):
    try:
        # ✅ Use Django template system (REQUIRED)
        return render(request, "index.html")
    except TemplateDoesNotExist:
        if settings.DEBUG:
            return HttpResponse("Frontend build not found. Run npm run build.")
        raise Http404("Frontend build not found.")


# ✅ OPTIONAL redirects
@require_GET
def frontend_login_redirect(request):
    return _redirect_with_query(request, "/")


@require_GET
def frontend_register_redirect(request):
    return _redirect_with_query(request, "/register/")
