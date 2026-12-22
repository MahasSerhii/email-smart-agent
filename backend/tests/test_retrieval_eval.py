from email_agent.scripts.retrieval_eval import evaluate_retrieval
from tests.conftest import make_settings

MIN_RECALL = 0.5
MAX_FALSE_ANSWERS = 0.15


async def test_word_search_alone_meets_the_floors_on_the_golden_questions(schema: None) -> None:
    report = await evaluate_retrieval(make_settings())
    failed = [item.question for item in report.outcomes if item.answerable and not item.correct]
    wrong = [item.question for item in report.outcomes if not item.answerable and item.found]
    assert report.false_answers <= MAX_FALSE_ANSWERS, wrong
    assert report.recall >= MIN_RECALL, failed
