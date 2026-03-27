import json

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from projects.models import Project


class ProjectApiIntegrationTest(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(
            username="pm_user",
            password="pass12345",
        )
        self.client.force_login(self.user)

    def test_create_and_list_project(self):
        payload = {
            "name": "Integration Project",
            "client": "Client A",
            "startDate": "2025-01-01",
            "endDate": "2025-12-31",
            "totalBudget": "10000",
            "status": "planning",
        }

        create_resp = self.client.post(
            reverse("api_projects"),
            data=json.dumps(payload),
            content_type="application/json",
        )

        self.assertEqual(create_resp.status_code, 201)
        self.assertTrue(Project.objects.filter(name="Integration Project").exists())

        list_resp = self.client.get(reverse("api_projects"))
        self.assertEqual(list_resp.status_code, 200)
        data = list_resp.json()
        self.assertEqual(len(data["projects"]), 1)
        self.assertEqual(data["projects"][0]["name"], "Integration Project")
