# How CampusFAQ's NLP Engine Works

CampusFAQ is a **retrieval-based** chatbot. Rather than generating text with an LLM, it matches a student's question to the closest existing FAQ in a validated JSON knowledge base using classic, explainable NLP techniques.

## 1. Text Preprocessing (`backend/app/services/preprocessing.py`)

Both stored FAQ questions and incoming user questions pass through the **exact same deterministic `TextPreprocessor`** powered by NLTK:

1. **Normalization & Lowercasing**: Converts text to lowercase, normalizes common campus forms (e.g., `wi-fi` -> `wifi`, `e-mail` -> `email`, `add/drop` -> `add drop`), and collapses extra whitespace.
2. **Tokenization**: Splits text into tokens using NLTK's `word_tokenize`.
3. **Punctuation Cleanup**: Strips non-alphanumeric punctuation tokens so `?` or `!` do not distort vector weights.
4. **Stop-Word Removal with Question-Word Retention**: Removes common English stop words (`the`, `is`, `are`, `to`, ...), while **retaining question words** (`how`, `when`, `what`, `where`, `who`, `which`, `why`). Validation experiments showed that keeping question words raised validation Top-1 accuracy from `0.7059` to `0.8235`, because words like `when` (calendar dates) vs. `how` (procedures) separate university intents that share nouns like `registration`.
5. **Lemmatization vs. Stemming**: Reduces inflected words (e.g., `universities` -> `university` with WordNet lemmatization vs. `univers` with Porter stemming). Lemmatization was selected for cleaner, human-interpretable tokens while matching stemming accuracy on validation (`0.8235` Top-1).

## 2. TF-IDF Vectorization (`backend/app/services/vectorizer.py`)

At application startup, `FAQVectorizer` is **fitted once** on all 75 preprocessed FAQ questions, producing a sparse TF-IDF matrix kept in memory. Every incoming user query is transformed using **that exact same fitted vectorizer** (never refitted per query).

- **TF (Term Frequency)** measures how often a term or n-gram appears in a question (`sublinear_tf=True` dampens repetition).
- **IDF (Inverse Document Frequency)** down-weights frequent words that appear across many FAQs and boosts rare, discriminative terms like `transcript`, `waitlist`, or `commencement`.
- **Hybrid Representation (`0.7 * word + 0.3 * char_wb`)**: Combines word `(1, 2)`-grams with character-within-word `(3, 5)`-grams. Word n-grams capture exact phrases (`official transcript`), while character n-grams make the retriever resilient to typos (e.g., `transcrpt`, `graduaton`)—raising validation misspelled Top-1 accuracy from `0.75` (word-only) to `1.00` (hybrid).

## 3. Cosine Similarity & Safe Ranking (`backend/app/services/similarity.py`)

Cosine similarity measures the cosine of the angle between the query vector $q$ and each FAQ vector $d_i$:

$$\text{similarity}(q, d_i) = \frac{q \cdot d_i}{\|q\|\|d_i\|}$$

- **Important interpretation**: Cosine similarity is a geometric similarity measurement in $[0, 1]$, **not** a calibrated probability. The API calls this `similarity_score`, never "confidence %".
- **Safe edge-case handling**: Empty strings, inputs that become empty after stop-word/punctuation removal, or queries whose terms are completely out-of-vocabulary produce an all-zero vector (`nnz == 0`), which explicitly yields `0.0` similarity across all FAQs instead of crashing or returning a random match.

## 4. Threshold & Top-3 Fallback (`backend/app/services/chatbot.py`)

If the highest similarity score meets `SIMILARITY_THRESHOLD` (set to `0.30` from validation tuning), the matched FAQ answer is returned. If the score is below `0.30`, the chatbot returns a fallback message explaining no reliable match was found and includes the **top 3 closest FAQ questions** as clickable suggestions.
