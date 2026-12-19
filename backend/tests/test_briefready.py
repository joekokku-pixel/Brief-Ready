import json
import os
import unittest
from io import BytesIO
from unittest.mock import patch
from zipfile import ZipFile

from fastapi.testclient import TestClient
from analysis_engine import analyse_request, ai_items
from main import app


class BriefReadyTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.env = patch.dict(os.environ, {"OPENAI_API_KEY": ""})
        self.env.start()
        self.addCleanup(self.env.stop)

    def test_rules_and_evidence(self):
        result = analyse_request("Build a shop website. Make it modern. I will provide product photos.")
        self.assertEqual(result["mode"], "RULE_BASED")
        self.assertEqual(len(result["confirmed"]), 2)
        self.assertEqual(len(result["unclear"]), 1)
        for item in result["confirmed"] + result["unclear"]:
            self.assertIn(item["evidence"], result["original_text"])
        self.assertTrue(result["gaps"])
        self.assertEqual(len(result["questions"]), len(result["unclear"]) + len(result["gaps"]))

    def test_valid_ai_classification(self):
        content = json.dumps({"items": [{"evidence": "Build a shop.", "kind": "confirmed", "topic": "scope"}]})
        response = BytesIO(json.dumps({"choices": [{"message": {"content": content}}]}).encode())
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test"}), patch("urllib.request.urlopen", return_value=response):
            result = analyse_request("Build a shop.")
        self.assertEqual(result["mode"], "AI_ASSISTED")
        self.assertEqual(result["confirmed"][0]["topic"], "scope")

    def test_invalid_or_unavailable_ai_falls_back(self):
        content = json.dumps({"items": [{"evidence": "Invented.", "kind": "confirmed", "topic": "scope"}]})
        response = BytesIO(json.dumps({"choices": [{"message": {"content": content}}]}).encode())
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test"}):
            with patch("urllib.request.urlopen", return_value=response):
                self.assertIsNone(ai_items("Build a shop."))
            with patch("urllib.request.urlopen", side_effect=TimeoutError):
                self.assertEqual(analyse_request("Build a shop.")["mode"], "RULE_BASED")

    def test_existing_endpoints_and_validation(self):
        self.assertEqual(self.client.get("/health").json()["status"], "healthy")
        self.assertIn("error", self.client.post("/analyse", json={"text": "  "}).json())
        self.assertIn("error", self.client.post("/analyse", json={"text": "x" * 10001}).json())
        response = self.client.post("/generate-brief", json={"text": "Build a shop."})
        self.assertEqual(response.status_code, 200)
        self.assertIn("PROJECT BRIEF", response.json()["brief"])

    def test_exports(self):
        text = "PROJECT BRIEF\n\n- Build a shop\nBudget: ₹ 5000"
        pdf = self.client.post("/export/pdf", json={"text": text})
        self.assertEqual(pdf.status_code, 200)
        self.assertTrue(pdf.content.startswith(b"%PDF"))
        docx = self.client.post("/export/docx", json={"text": text})
        self.assertEqual(docx.status_code, 200)
        with ZipFile(BytesIO(docx.content)) as archive:
            self.assertIn("word/document.xml", archive.namelist())
            self.assertIn("Build a shop", archive.read("word/document.xml").decode())
        self.assertEqual(self.client.post("/export/pdf", json={"text": " "}).status_code, 400)


if __name__ == "__main__":
    unittest.main()
