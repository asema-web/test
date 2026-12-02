import { useEffect, useRef, useState } from "react";
import { questions } from "./questions";

type Screen = "start" | "quiz" | "result" | "review";

const TOTAL = questions.length;
const TEST_SECONDS = 20 * 60;
const LETTERS = ["А", "Б", "В", "Г"];

const formatTime = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function getGrade(percent: number) {
  if (percent >= 90) return { mark: 5, text: "Отлично" };
  if (percent >= 75) return { mark: 4, text: "Хорошо" };
  if (percent >= 50) return { mark: 3, text: "Удовлетворительно" };
  return { mark: 2, text: "Нужно повторить тему" };
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("start");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(TOTAL).fill(null));
  const [timeLeft, setTimeLeft] = useState(TEST_SECONDS);
  const endAt = useRef(0);

  useEffect(() => {
    if (screen !== "quiz") return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setTimeLeft(left);
      if (left === 0) setScreen("result");
    }, 250);
    return () => clearInterval(id);
  }, [screen]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen, current]);

  const start = () => {
    setAnswers(Array(TOTAL).fill(null));
    setCurrent(0);
    setTimeLeft(TEST_SECONDS);
    endAt.current = Date.now() + TEST_SECONDS * 1000;
    setScreen("quiz");
  };

  const choose = (index: number) => {
    if (answers[current] !== null) return; // ответ изменить нельзя
    setAnswers((prev) => prev.map((a, i) => (i === current ? index : a)));
  };

  const next = () => {
    if (current + 1 < TOTAL) setCurrent(current + 1);
    else setScreen("result");
  };

  if (screen === "start") {
    return (
      <main className="page">
        <section className="card hero">
          <div className="hero-mark" aria-hidden="true">Аа</div>
          <h1>Тест по стихосложению</h1>
          <p className="lead">
            Проверьте, как вы знаете стихотворные размеры, рифму, ритм и стопу, и сможете ли
            определить размер по строкам известных стихотворений.
          </p>
          <ul className="facts">
            <li><strong>{TOTAL}</strong> вопросов</li>
            <li><strong>4</strong> варианта ответа</li>
            <li><strong>20</strong> минут</li>
          </ul>
          <p className="note">Выбранный ответ изменить нельзя. Правильные ответы будут видны после теста.</p>
          <button className="btn primary big" onClick={start}>Начать тест</button>
        </section>
      </main>
    );
  }

  if (screen === "quiz") {
    const q = questions[current];
    const answered = answers[current] !== null;
    const done = answers.filter((a) => a !== null).length;
    return (
      <main className="page">
        <header className="topbar">
          <span className="counter">Вопрос {current + 1} из {TOTAL}</span>
          <span className={`timer ${timeLeft <= 60 ? "danger" : ""}`} aria-label="Оставшееся время">
            {formatTime(timeLeft)}
          </span>
        </header>
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={TOTAL}
          aria-valuenow={done}
          aria-label="Прогресс теста"
        >
          <div className="bar" style={{ width: `${(done / TOTAL) * 100}%` }} />
        </div>
        <section className="card question" key={current}>
          <h2>{q.text}</h2>
          {q.quote && <blockquote>{q.quote}</blockquote>}
          <div className="options">
            {q.options.map((opt, i) => (
              <button
                key={i}
                className={`option ${answers[current] === i ? "selected" : ""}`}
                onClick={() => choose(i)}
                disabled={answered && answers[current] !== i}
                aria-pressed={answers[current] === i}
              >
                <span className="letter">{LETTERS[i]}</span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
          <div className="actions">
            <button className="btn primary" onClick={next} disabled={!answered}>
              {current + 1 === TOTAL ? "Завершить тест" : "Далее"}
            </button>
          </div>
        </section>
      </main>
    );
  }

  const correct = answers.filter((a, i) => a === questions[i].correct).length;
  const wrong = TOTAL - correct;
  const skipped = answers.filter((a) => a === null).length;
  const percent = Math.round((correct / TOTAL) * 100);
  const grade = getGrade(percent);

  if (screen === "result") {
    return (
      <main className="page">
        <section className="card result">
          <h1>Результаты теста</h1>
          <div className={`mark mark-${grade.mark}`}>{grade.mark}</div>
          <p className="grade-text">{grade.text}</p>
          <div className="stats">
            <div><strong>{correct}</strong><span>правильных</span></div>
            <div><strong>{wrong}</strong><span>неправильных</span></div>
            <div><strong>{percent}%</strong><span>верных ответов</span></div>
          </div>
          {skipped > 0 && (
            <p className="note">Время вышло: без ответа осталось {skipped} — они засчитаны как неверные.</p>
          )}
          <div className="actions row">
            <button className="btn secondary" onClick={() => setScreen("review")}>Посмотреть ошибки</button>
            <button className="btn primary" onClick={start}>Пройти заново</button>
          </div>
        </section>
      </main>
    );
  }

  const mistakes = questions
    .map((q, i) => ({ q, i, answer: answers[i] }))
    .filter(({ q, answer }) => answer !== q.correct);

  return (
    <main className="page wide">
      <header className="review-head">
        <h1>Разбор ошибок</h1>
        <p className="lead">
          {mistakes.length === 0 ? "Ошибок нет — все ответы верные!" : `Вопросов с ошибками: ${mistakes.length}`}
        </p>
      </header>
      {mistakes.map(({ q, i, answer }) => (
        <article className="card review-item" key={i}>
          <h2><span className="qnum">Вопрос {i + 1}.</span> {q.text}</h2>
          {q.quote && <blockquote>{q.quote}</blockquote>}
          <p className="answer bad">
            Ваш ответ: {answer === null ? "нет ответа" : q.options[answer]}
          </p>
          <p className="answer good">Правильный ответ: {q.options[q.correct]}</p>
          <p className="explain">{q.explanation}</p>
        </article>
      ))}
      <div className="actions row">
        <button className="btn secondary" onClick={() => setScreen("result")}>К результатам</button>
        <button className="btn primary" onClick={start}>Пройти заново</button>
      </div>
    </main>
  );
}
