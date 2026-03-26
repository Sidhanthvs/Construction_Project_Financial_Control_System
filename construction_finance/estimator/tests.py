from pathlib import Path
from unittest.mock import patch

import joblib
import pandas as pd
from django.test import RequestFactory, SimpleTestCase
from django.urls import reverse

from .templatetags.estimator_extras import inr_readable
from .train_model import (
    BASE_TOTAL_COST,
    MODEL_FEATURES,
    append_estimate_to_dataset,
    build_training_dataset,
    train_and_save_model,
)


class TrainingPipelineTests(SimpleTestCase):
    def test_dataset_contains_2000_sqft_baseline(self):
        dataframe = build_training_dataset()

        baseline_row = dataframe[
            (dataframe["total_area"] == 2000)
            & (dataframe["floors"] == 1)
            & (dataframe["foundation_type"] == 1)
            & (dataframe["quality"] == 1)
            & (dataframe["land_condition"] == 0)
        ]

        self.assertEqual(len(baseline_row), 1)
        self.assertAlmostEqual(float(baseline_row.iloc[0]["total_cost"]), BASE_TOTAL_COST, places=1)

    def test_same_total_area_with_two_floors_has_only_modest_cost_increase(self):
        dataframe = build_training_dataset()

        one_floor_cost = float(
            dataframe[
                (dataframe["total_area"] == 2000)
                & (dataframe["floors"] == 1)
                & (dataframe["foundation_type"] == 1)
                & (dataframe["quality"] == 1)
                & (dataframe["land_condition"] == 0)
            ].iloc[0]["total_cost"]
        )
        two_floor_cost = float(
            dataframe[
                (dataframe["total_area"] == 2000)
                & (dataframe["floors"] == 2)
                & (dataframe["foundation_type"] == 1)
                & (dataframe["quality"] == 1)
                & (dataframe["land_condition"] == 0)
            ].iloc[0]["total_cost"]
        )

        self.assertGreater(two_floor_cost, one_floor_cost)
        self.assertLess(two_floor_cost, one_floor_cost * 1.15)

    def test_dataset_now_covers_up_to_10000_sqft(self):
        dataframe = build_training_dataset()

        self.assertEqual(int(dataframe["total_area"].max()), 10000)

    def test_dataset_now_has_close_to_10000_rows(self):
        dataframe = build_training_dataset()

        self.assertGreaterEqual(len(dataframe), 9500)
        self.assertLessEqual(len(dataframe), 10000)

    def test_training_creates_dataset_and_model_files(self):
        estimator_dir = Path(__file__).resolve().parent
        dataset_path = estimator_dir / "_test_construction_cost_dataset.csv"
        model_path = estimator_dir / "_test_construction_model.pkl"

        dataset_path.unlink(missing_ok=True)
        model_path.unlink(missing_ok=True)

        try:
            train_and_save_model(dataset_path=dataset_path, model_path=model_path)

            self.assertTrue(dataset_path.exists())
            self.assertTrue(model_path.exists())

            model = joblib.load(model_path)
            baseline_features = pd.DataFrame(
                [[2000, 1, 1, 1, 0]],
                columns=MODEL_FEATURES,
            )
            prediction = float(model.predict(baseline_features)[0])

            self.assertLess(abs(prediction - BASE_TOTAL_COST), 60_000)
        finally:
            model_path.unlink(missing_ok=True)
            dataset_path.unlink(missing_ok=True)

    def test_append_estimate_adds_a_row_to_dataset(self):
        estimator_dir = Path(__file__).resolve().parent
        dataset_path = estimator_dir / "_append_test_construction_cost_dataset.csv"
        dataset_path.unlink(missing_ok=True)

        try:
            append_estimate_to_dataset(
                {
                    "total_area": 2100,
                    "floors": 2,
                    "foundation_type": 1,
                    "quality": 2,
                    "land_condition": 0,
                    "foundation_cost": 260000,
                    "wall_and_frame_cost": 540000,
                    "roof_structure_cost": 790000,
                    "plastering_cost": 460000,
                    "flooring_cost": 430000,
                    "wiring_and_plumbing_cost": 1050000,
                    "misc_cost": 780000,
                    "total_cost": 4310000,
                },
                dataset_path=dataset_path,
            )

            dataframe = pd.read_csv(dataset_path)
            last_row = dataframe.iloc[-1]

            self.assertEqual(last_row["total_area"], 2100)
            self.assertEqual(last_row["floors"], 2)
            self.assertEqual(last_row["total_cost"], 4310000)
        finally:
            dataset_path.unlink(missing_ok=True)


class PredictionViewTests(SimpleTestCase):
    def setUp(self):
        super().setUp()
        self.factory = RequestFactory()

    def build_request_data(self, **overrides):
        payload = {
            "area": 2000,
            "floors": 1,
            "foundation": 1,
            "quality": 1,
            "land_condition": "stable",
            "site_access": "easy_vehicle",
            "wall_type": "cement_blocks",
            "roofing_type": "rcc_slab",
            "flooring_type": "tiles",
            "water_tank_size": "2000",
            "bedroom_count": 2,
            "living_room_count": 1,
            "guest_room_count": 1,
            "other_room_count": 0,
            "windows_per_room": 2,
            "woodwork_tier": "standard",
            "electrical_level": "standard",
            "plumbing_level": "standard",
            "cement_brand_tier": "midrange",
            "steel_brand_tier": "midrange",
            "electrical_brand_tier": "midrange",
            "plumbing_brand_tier": "midrange",
        }
        payload.update(overrides)
        return payload

    @patch("estimator.views.append_estimate_to_dataset")
    def test_2000_sqft_baseline_prediction_stays_near_training_total(self, _mock_append_estimate):
        response = self.client.post(reverse("predict_cost"), data=self.build_request_data())

        self.assertEqual(response.status_code, 200)
        self.assertIn("predicted_cost", response.context)
        self.assertLess(abs(response.context["predicted_cost"] - BASE_TOTAL_COST), 300_000)

    @patch("estimator.views.append_estimate_to_dataset")
    def test_2000_sqft_two_floor_case_no_longer_behaves_like_4000_sqft_house(self, _mock_append_estimate):
        response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(area=2000, floors=2, foundation=2),
        )

        self.assertEqual(response.status_code, 200)
        self.assertLess(response.context["predicted_cost"], 5_500_000)
        self.assertEqual(response.context["total_area"], 2000)
        self.assertEqual(response.context["per_floor_area"], 1000.0)

    @patch("estimator.views.append_estimate_to_dataset")
    def test_premium_material_choices_increase_total_cost(self, _mock_append_estimate):
        standard_response = self.client.post(reverse("predict_cost"), data=self.build_request_data())
        premium_response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(
                wall_type="laterite_stone",
                roofing_type="wood_tiles",
                flooring_type="granite",
                site_access="hard_access",
                water_tank_size="5000",
                woodwork_tier="premium",
                electrical_level="premium",
                plumbing_level="premium",
                cement_brand_tier="premium",
                steel_brand_tier="premium",
                electrical_brand_tier="premium",
                plumbing_brand_tier="premium",
                bedroom_count=3,
            ),
        )

        self.assertGreater(
            premium_response.context["predicted_cost"],
            standard_response.context["predicted_cost"],
        )

    @patch("estimator.views.append_estimate_to_dataset")
    def test_invalid_area_returns_user_friendly_error(self, _mock_append_estimate):
        response = self.client.post(reverse("predict_cost"), data=self.build_request_data(area=100))

        self.assertContains(response, "Enter total built-up area between", status_code=200)

    @patch("estimator.views.append_estimate_to_dataset")
    def test_10000_sqft_area_is_accepted(self, _mock_append_estimate):
        response = self.client.post(reverse("predict_cost"), data=self.build_request_data(area=10000))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context["total_area"], 10000)

    @patch("estimator.views.append_estimate_to_dataset")
    def test_timeline_changes_with_roofing_choice(self, _mock_append_estimate):
        rcc_response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(roofing_type="rcc_slab"),
        )
        gi_response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(roofing_type="gi_sheet"),
        )

        self.assertEqual(rcc_response.status_code, 200)
        self.assertEqual(gi_response.status_code, 200)
        self.assertGreater(
            rcc_response.context["timeline_end_months"],
            gi_response.context["timeline_end_months"],
        )
        self.assertContains(rcc_response, "Approximate Timeline")

    @patch("estimator.views.append_estimate_to_dataset")
    def test_timeline_increases_for_larger_more_complex_project(self, _mock_append_estimate):
        baseline_response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(),
        )
        complex_response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(
                area=4200,
                floors=3,
                foundation=2,
                quality=2,
                land_condition="needs_leveling",
                site_access="hard_access",
                roofing_type="rcc_slab",
                flooring_type="granite",
                wall_type="laterite_stone",
                water_tank_size="5000",
                woodwork_tier="premium",
                electrical_level="premium",
                plumbing_level="premium",
                cement_brand_tier="premium",
                steel_brand_tier="premium",
                electrical_brand_tier="premium",
                plumbing_brand_tier="premium",
                bedroom_count=4,
                guest_room_count=2,
                other_room_count=1,
            ),
        )

        self.assertEqual(baseline_response.status_code, 200)
        self.assertEqual(complex_response.status_code, 200)
        self.assertGreater(
            complex_response.context["timeline_start_months"],
            baseline_response.context["timeline_start_months"],
        )
        self.assertGreater(
            complex_response.context["timeline_end_months"],
            baseline_response.context["timeline_end_months"],
        )
        self.assertIn("Timeline adjusted for", complex_response.context["timeline_note"])

    @patch("estimator.views.append_estimate_to_dataset")
    def test_timeline_changes_for_same_area_when_floor_count_increases(self, _mock_append_estimate):
        single_floor_response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(area=2400, floors=1),
        )
        two_floor_response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(area=2400, floors=2),
        )

        self.assertEqual(single_floor_response.status_code, 200)
        self.assertEqual(two_floor_response.status_code, 200)
        self.assertGreater(
            two_floor_response.context["timeline_end_months"],
            single_floor_response.context["timeline_end_months"],
        )

    @patch("estimator.views.append_estimate_to_dataset")
    def test_breakdown_is_detailed_and_input_aware(self, _mock_append_estimate):
        response = self.client.post(
            reverse("predict_cost"),
            data=self.build_request_data(
                roofing_type="wood_tiles",
                flooring_type="granite",
                wall_type="laterite_stone",
                water_tank_size="5000",
                woodwork_tier="premium",
            ),
        )

        breakdown_items = response.context["breakdown_items"]
        breakdown_names = [item["name"] for item in breakdown_items]

        self.assertGreaterEqual(len(breakdown_items), 11)
        self.assertTrue(any("Laterite Stone" in name for name in breakdown_names))
        self.assertTrue(any("Wood + Tile Structure" in name for name in breakdown_names))
        self.assertTrue(any("5000 L tank" in name for name in breakdown_names))

    @patch("estimator.views.append_estimate_to_dataset")
    def test_successful_estimate_requests_dataset_append(self, mock_append_estimate):
        from .views import predict_cost

        request = self.factory.post("/predict/", data=self.build_request_data())
        response = predict_cost(request)

        self.assertEqual(response.status_code, 200)
        mock_append_estimate.assert_called_once()


class TemplateFilterTests(SimpleTestCase):
    def test_inr_readable_shows_full_amount_with_lakh_suffix(self):
        self.assertEqual(inr_readable(4108700.27), "41,08,700.27 L")

    def test_inr_readable_shows_full_amount_with_crore_suffix(self):
        self.assertEqual(inr_readable(16702969.4), "1,67,02,969.40 Cr")
