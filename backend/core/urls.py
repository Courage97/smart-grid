from django.urls import path
from . import views

urlpatterns = [
    path('latest/', views.latest_reading, name='latest-reading'),
    path('readings/', views.all_readings, name='all-readings'),
]