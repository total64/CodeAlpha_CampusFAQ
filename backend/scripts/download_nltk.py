from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.preprocessing import ensure_nltk_resources


if __name__ == "__main__":
    ensure_nltk_resources(download_if_missing=True)
    print("NLTK resources verified/downloaded successfully.")
