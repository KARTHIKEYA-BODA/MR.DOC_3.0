import json
import unittest
from unittest.mock import patch

import server


class RecordTranslationTests(unittest.TestCase):
    def test_gemini_translation_uses_json_prompt_and_larger_output_limit(self):
        expected = {
            "summary": "తెలుగులో సారాంశం",
            "abnormalExplanation": "",
            "selfCareTips": [],
            "doctorQuestions": [],
        }
        with patch.object(server, "GEMINI_KEY", "configured"), patch.object(server, "ANTHROPIC_KEY", ""), patch.object(
            server, "call_gemini", return_value=json.dumps(expected, ensure_ascii=False)
        ) as call:
            result = server.translate_record({"summary": "A simple summary"}, "te")

        self.assertEqual(result["summary"], expected["summary"])
        prompt = call.call_args.args[0]
        self.assertIn("Telugu", prompt)
        self.assertEqual(call.call_args.kwargs["system_prompt"], server.TRANSLATION_SYSTEM_PROMPT)
        self.assertEqual(call.call_args.kwargs["max_output_tokens"], 4096)

    def test_anthropic_translation_uses_translation_instructions(self):
        expected = {
            "summary": "हिंदी में सारांश",
            "abnormalExplanation": "",
            "selfCareTips": [],
            "doctorQuestions": [],
        }
        with patch.object(server, "GEMINI_KEY", ""), patch.object(server, "ANTHROPIC_KEY", "configured"), patch.object(
            server, "call_anthropic", return_value=json.dumps(expected, ensure_ascii=False)
        ) as call:
            result = server.translate_record({"summary": "A simple summary"}, "hi")

        self.assertEqual(result["summary"], expected["summary"])
        self.assertEqual(call.call_args.kwargs["system_prompt"], server.TRANSLATION_SYSTEM_PROMPT)
        self.assertEqual(call.call_args.kwargs["max_tokens"], 4096)

    def test_missing_translation_credentials_returns_clear_error(self):
        with patch.object(server, "GEMINI_KEY", ""), patch.object(server, "ANTHROPIC_KEY", ""):
            with self.assertRaisesRegex(RuntimeError, "translation is not configured"):
                server.translate_record({"summary": "A simple summary"}, "en")

    def test_dynamic_prescription_translation_includes_title_diagnoses_followup_and_medicines(self):
        expected = {
            "title": "సాధారణ వైద్య చీటీ",
            "diagnoses": ["వైరల్ జ్వరం"],
            "followUp": "3 రోజుల తర్వాత మళ్లీ చూపించండి",
            "summary": "తెలుగులో సారాంశం",
            "abnormalExplanation": "",
            "selfCareTips": ["తగినంత నీరు త్రాగండి"],
            "doctorQuestions": ["జ్వరం తగ్గకపోతే ఎప్పుడు రావాలి?"],
            "medicineSchedules": ["రోజుకు రెండుసార్లు భోజనం తర్వాత · 5 రోజులు"],
        }
        sample_record = {
            "title": "Outpatient Prescription",
            "diagnoses": ["Viral fever"],
            "followUp": "Review after 3 days",
            "summary": "Prescription for viral fever.",
            "medicines": [{"name": "Dolo 650", "strength": "650 mg", "frequency": "1-0-1", "timing": "After food", "duration": "5 days"}],
        }
        with patch.object(server, "GEMINI_KEY", "configured"), patch.object(server, "ANTHROPIC_KEY", ""), patch.object(
            server, "call_gemini", return_value=json.dumps(expected, ensure_ascii=False)
        ) as call:
            result = server.translate_record(sample_record, "te")

        self.assertEqual(result["title"], expected["title"])
        self.assertEqual(result["diagnoses"], expected["diagnoses"])
        self.assertEqual(result["followUp"], expected["followUp"])
        self.assertEqual(result["medicineSchedules"], expected["medicineSchedules"])
        self.assertIn("Dolo 650", call.call_args.args[0])

    def test_report_translation_preserves_key_findings_and_care_given(self):
        expected = {
            "title": "ఆసుపత్రి చేరిక నోటు",
            "diagnoses": ["సెప్సిస్"],
            "followUp": "డిశ్చార్జ్ తర్వాత చూపించండి",
            "summary": "రోగి ప్రస్తుతం ఐసీయూలో చికిత్స పొందుతున్నారు.",
            "abnormalExplanation": "",
            "selfCareTips": ["డాక్టర్‌ను అడిగి ప్రస్తుత చికిత్స వివరాలు తెలుసుకోండి"],
            "doctorQuestions": ["ఏ అవయవాలకు మద్దతు ఇస్తున్నారు?"],
            "keyFindings": [{"term": "MODS", "meaning": "ఒకటి కంటే ఎక్కువ అవయవాలకు ఐసీయూ సహాయం అవసరం."}],
            "careGiven": ["ఐసీయూలో చికిత్స కొనసాగుతోంది"],
            "medicineSchedules": [],
        }
        sample_record = {
            "title": "Medical Certificate / Admission Note",
            "diagnoses": ["severe sepsis"],
            "summary": "Admitted in ICU for treatment.",
            "keyFindings": [{"term": "MODS", "meaning": "Multiple organs need ICU support."}],
            "careGiven": ["Ongoing treatment in ICU"],
        }
        with patch.object(server, "GEMINI_KEY", "configured"), patch.object(server, "ANTHROPIC_KEY", ""), patch.object(
            server, "call_gemini", return_value=json.dumps(expected, ensure_ascii=False)
        ):
            result = server.translate_record(sample_record, "te")

        self.assertEqual(result["keyFindings"], expected["keyFindings"])
        self.assertEqual(result["careGiven"], expected["careGiven"])


if __name__ == "__main__":
    unittest.main()
