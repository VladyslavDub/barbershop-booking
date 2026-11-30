from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.generic import TemplateView

urlpatterns = [
    # Django's own admin lives under /django-admin/ so that /admin/... stays free
    # for the owner panel of the React app.
    path('django-admin/', admin.site.urls),
    path('api/', include('catalog.urls')),
    path('api/', include('scheduling.urls')),
    path('api/', include('users.urls')),
    path('api/', include('bookings.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

if settings.FRONTEND_DIST.exists():
    # Single-page app: every non-API URL returns the React index.html,
    # and React Router decides what to show.
    urlpatterns += [
        re_path(
            r"^(?!api/|django-admin/|static/|media/).*$",
            TemplateView.as_view(template_name="index.html"),
            name="spa",
        ),
    ]

