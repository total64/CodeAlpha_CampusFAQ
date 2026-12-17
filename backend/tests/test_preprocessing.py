from app.services.preprocessing import PreprocessingConfig, TextPreprocessor


def test_preprocessing_normalizes_and_cleans_punctuation() -> None:
    prep = TextPreprocessor(PreprocessingConfig(reduction_method="lemmatize", keep_question_words=True))
    result = prep.preprocess("How do I connect to Campus Wi-Fi?!")
    assert "how" in result.split()
    assert "wifi" in result.split()
    assert "?" not in result
    assert "!" not in result


def test_preprocessing_empty_and_punctuation_only() -> None:
    prep = TextPreprocessor()
    assert prep.preprocess("") == ""
    assert prep.preprocess("   \t\n ") == ""
    assert prep.preprocess("??? !!! ---") == ""


def test_question_word_toggle() -> None:
    keep_q = TextPreprocessor(PreprocessingConfig(keep_question_words=True))
    drop_q = TextPreprocessor(PreprocessingConfig(keep_question_words=False))

    kept = keep_q.preprocess("When does registration open?")
    dropped = drop_q.preprocess("When does registration open?")

    assert "when" in kept.split()
    assert "when" not in dropped.split()


def test_stemming_vs_lemmatization_produces_reduced_tokens() -> None:
    lemmatizer = TextPreprocessor(PreprocessingConfig(reduction_method="lemmatize"))
    stemmer = TextPreprocessor(PreprocessingConfig(reduction_method="stem"))

    lem_tokens = lemmatizer.preprocess("universities examinations applications").split()
    stem_tokens = stemmer.preprocess("universities examinations applications").split()

    assert "university" in lem_tokens
    assert "univers" in stem_tokens
