import json
from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.evaluation import run_ablation_suite


if __name__ == "__main__":
    faqs_path = BACKEND_DIR / "app" / "data" / "faqs.json"
    eval_path = BACKEND_DIR / "app" / "data" / "eval_questions.json"
    report = run_ablation_suite(faqs_path=faqs_path, eval_path=eval_path)
    print(json.dumps(report, indent=2))
