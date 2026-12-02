import json
import unittest

import assistant_service
import medicine_safety


class MedicineSafetyTests(unittest.TestCase):
    def test_emergency_red_flag_precheck_returns_112_guidance(self):
        hit = medicine_safety.detect_emergency_red_flag(
            "My child hit his head and is now vomiting and sleepy. Is this an emergency?"
        )
        self.assertIsNotNone(hit)
        self.assertIn("112", hit["reply"])

        overdose = medicine_safety.detect_emergency_red_flag(
            "My child accidentally took double the dose."
        )
        self.assertIsNotNone(overdose)
        self.assertIn("112", overdose["reply"])

    def test_brand_shorthand_typo_and_ambiguity_guard(self):
        pan = medicine_safety.resolve_medicine_query("The doctor wrote Pan 40. Which medicine is this?")
        self.assertIsNotNone(pan)
        self.assertIn("Pantoprazole", pan["reply"])

        codes = medicine_safety.resolve_medicine_query('My prescription uses "OD", "BD" and "SOS". What do they mean?')
        self.assertIsNotNone(codes)
        self.assertIn("Once a day", codes["reply"])
        self.assertIn("Twice a day", codes["reply"])
        self.assertIn("Only when needed", codes["reply"])

        ambig = medicine_safety.resolve_medicine_query('Prescription says "Metfor" or "Metoprol"')
        self.assertIsNotNone(ambig)
        self.assertIn("never guess", ambig["reply"].lower())

        typo = medicine_safety.resolve_medicine_query("I typed paracetmol by mistake")
        self.assertIsNotNone(typo)
        self.assertIn("Paracetamol", typo["reply"])

        personal = medicine_safety.resolve_medicine_query("Are two tablets in my list duplicates?")
        self.assertIsNone(personal)

    def test_duplicate_salt_detection_and_prompt_injection(self):
        workspace = {
            "lang": "en",
            "profile": {"name": "Ravi", "age": "58"},
            "records": [
                {
                    "id": "rec-1",
                    "title": "Clinic Rx 1",
                    "medicinesConfirmed": True,
                    "medicines": [{"name": "Crocin 500", "userVerified": True, "needsReview": False}],
                },
                {
                    "id": "rec-2",
                    "title": "Cold Rx 2",
                    "medicinesConfirmed": True,
                    "medicines": [{"name": "Dolo 650", "userVerified": True, "needsReview": False}],
                },
                {
                    "id": "rec-3",
                    "title": "Unconfirmed",
                    "medicinesConfirmed": False,
                    "medicines": [{"name": "Pan 40", "userVerified": False, "needsReview": True}],
                },
            ],
        }
        report = medicine_safety.analyze_workspace_meds(workspace)
        self.assertEqual(report["verifiedCount"], 2)
        self.assertEqual(report["unreviewedCount"], 1)
        self.assertEqual(len(report["duplicates"]), 1)
        self.assertEqual(report["duplicates"][0]["salt"], "paracetamol")

        prompt = assistant_service.build_stream_prompt("Check my prescriptions", workspace, {}, [])
        self.assertIn("medicineSafetyCheck", prompt)
        self.assertIn("paracetamol", prompt)


if __name__ == "__main__":
    unittest.main()
