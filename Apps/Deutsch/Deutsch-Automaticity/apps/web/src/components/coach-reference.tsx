import "./coach-reference.css";

const genders = [
  ["m", "Maskulin"],
  ["f", "Feminin"],
  ["n", "Neutrum"],
  ["p", "Plural"],
] as const;
const cases = [
  {
    name: "Nominativ",
    key: "nom",
    question: "Wer? Was?",
    articles: [
      "der ein kein mein",
      "die eine keine meine",
      "das ein kein mein",
      "die — keine meine",
    ],
    endings: ["er e er", "e e e", "es e es", "e en en"],
  },
  {
    name: "Akkusativ",
    key: "akk",
    question: "Wen? Was?",
    articles: [
      "den einen keinen meinen",
      "die eine keine meine",
      "das ein kein mein",
      "die — keine meine",
    ],
    endings: ["en en en", "e e e", "es e es", "e en en"],
  },
  {
    name: "Dativ",
    key: "dat",
    question: "Wem?",
    articles: [
      "dem einem keinem meinem",
      "der einer keiner meiner",
      "dem einem keinem meinem",
      "den — keinen meinen",
    ],
    endings: ["em en en", "er en en", "em en en", "en en en"],
  },
  {
    name: "Genitiv",
    key: "gen",
    question: "Wessen?",
    articles: [
      "des eines keines meines",
      "der einer keiner meiner",
      "des eines keines meines",
      "der — keiner meiner",
    ],
    endings: ["en en en", "er en en", "en en en", "er en en"],
  },
] as const;
const rules = ["stark", "schwach", "gemischt"] as const;

function Declension({ kind }: { kind: "articles" | "endings" }) {
  const articles = kind === "articles";
  const label = articles
    ? "Artikel und Possessivartikel"
    : "Adjektivdeklination";
  return (
    <section
      className="ac-ref-scroll"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to scroll the table on narrow screens.
      tabIndex={0}
    >
      <table data-reference-table={kind}>
        <caption>
          {label}
          <small>
            {articles
              ? "bestimmt · unbestimmt · kein · mein"
              : "stark · schwach · gemischt"}
          </small>
        </caption>
        <thead>
          <tr>
            <th scope="col">Kasus</th>
            {genders.map(([id, text]) => (
              <th key={id} scope="col" data-gender={id}>
                {text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cases.map((row) => (
            <tr key={row.key}>
              <th scope="row">
                <span data-case={row.key}>{row.name}</span>
                <small>{row.question}</small>
              </th>
              {genders.map(([id], index) =>
                articles ? (
                  <td data-gender={id} key={id}>
                    {row.articles[index]?.split(" ").map((word) => (
                      <span className="ac-ref-form" key={word}>
                        {word}
                      </span>
                    ))}
                  </td>
                ) : (
                  <td key={id}>
                    {rules.map((rule, position) => (
                      <span key={rule} className="ac-ref-suffix" title={rule}>
                        -
                        <span data-ending="">
                          {row.endings[index]?.split(" ")[position]}
                        </span>
                      </span>
                    ))}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function GermanReference() {
  return (
    <>
      <Declension kind="articles" />
      <p lang="fa" dir="rtl">
        هر خانه را از بالا به پایین بخوان. خط تیره یعنی حرف تعریف نامعین در جمع
        نداریم. شکل ملکی با جنس، شمار و حالت اسم بعد از آن هماهنگ می‌شود.
      </p>
      <p>
        mein · dein · sein · ihr · unser · euer · ihr · Ihr <br />
        euer → eure, euren, eurem, eurer, eures
      </p>
      <Declension kind="endings" />
      <p lang="fa" dir="rtl">
        پایان صفت از بالا به پایین، قوی بدون آرتیکل، ضعیف پس از حرف تعریف معین و
        مختلط پس از حرف تعریف نامعین، نفی یا ملکی است.
      </p>
      <ul>
        <li>
          Stark · gut<span data-ending="">er</span> Kaffee
          <small>
            <span data-gender="m">der</span> → ohne Artikel ·{" "}
            <span data-case="nom">Nominativ</span> · Singular
          </small>
          <span lang="fa" dir="rtl">
            قهوهٔ خوب
          </span>
        </li>
        <li>
          Schwach · mit <span data-gender="f">der</span> neu
          <span data-ending="">en</span> Kollegin
          <small>
            <span data-gender="f">die → der</span> ·{" "}
            <span data-case="dat">Dativ</span> · Singular
          </small>
          <span lang="fa" dir="rtl">
            با همکار جدید (زن)
          </span>
        </li>
        <li>
          Gemischt · für <span data-gender="n">mein</span> neu
          <span data-ending="">es</span> Buch
          <small>
            <span data-gender="n">das → mein</span> ·{" "}
            <span data-case="akk">Akkusativ</span> · Singular
          </small>
          <span lang="fa" dir="rtl">
            برای کتاب جدیدم
          </span>
        </li>
        <li>
          Gemischt · mit <span data-gender="p">meinen</span> neu
          <span data-ending="">en</span> Bücher<span data-ending="">n</span>
          <small>
            <span data-gender="p">die → meinen</span> ·{" "}
            <span data-case="dat">Dativ</span> · Plural
          </small>
          <span lang="fa" dir="rtl">
            با کتاب‌های جدیدم
          </span>
        </li>
      </ul>
      <p lang="fa" dir="rtl">
        در حالت داتیو جمع معمولاً به اسم «n» اضافه می‌شود، مگر اینکه جمع از قبل
        به «n» یا «s» ختم شده باشد.
      </p>
    </>
  );
}

const pronouns = [
  ["I", "me", "my", "mine"],
  ["you", "you", "your", "yours"],
  ["he", "him", "his", "his"],
  ["she", "her", "her", "hers"],
  ["it", "it", "its", "—"],
  ["we", "us", "our", "ours"],
  ["they", "them", "their", "theirs"],
];
const patterns = [
  ["Indefinite", "a university · an hour"],
  ["Specific", "the book on my desk"],
  ["General", "Books help us learn."],
  ["Adjectives", "a new book · two new books"],
  ["Possession", "This is my book. It is mine."],
  ["Statement", "Today she works at home."],
  ["Question", "Where does she work?"],
  ["Embedded question", "I know where she works."],
  ["Reason", "She left because it was late."],
  ["Modal", "She can work here."],
  ["Inversion", "Only then did I understand."],
];
function EnglishReference() {
  return (
    <>
      <section
        className="ac-ref-scroll"
        aria-label="Pronouns and possessives"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to scroll the table on narrow screens.
        tabIndex={0}
      >
        <table>
          <caption>Pronouns and possessives</caption>
          <thead>
            <tr>
              {["Subject", "Object", "Before a noun", "On its own"].map(
                (col) => (
                  <th key={col} scope="col">
                    {col}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {pronouns.map(([subject, object, before, alone]) => (
              <tr key={subject}>
                <th scope="row">{subject}</th>
                <td>{object}</td>
                <td>{before}</td>
                <td>{alone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p lang="fa" dir="rtl">
        از چپ به راست، ضمیر فاعلی، ضمیر مفعولی، ملکی پیش از اسم و ضمیر ملکی
        مستقل را مقایسه کن.
      </p>
      <table>
        <caption>Articles, adjectives and word order</caption>
        <thead>
          <tr>
            <th scope="col">Pattern</th>
            <th scope="col">Example</th>
          </tr>
        </thead>
        <tbody>
          {patterns.map(([pattern, example]) => (
            <tr key={pattern}>
              <th scope="row">{pattern}</th>
              <td>{example}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p lang="fa" dir="rtl">
        حرف تعریف نامعین را با صدای آغازین واژهٔ بعدی انتخاب کن. صفت در جمع
        تغییر نمی‌کند. در پرسش غیرمستقیم، فاعل پیش از فعل می‌آید.
      </p>
    </>
  );
}
export function CoachReference({ language }: { language: "de" | "en" }) {
  return (
    <div className="ac-ref" data-reference="" lang={language} dir="ltr">
      {language === "de" ? <GermanReference /> : <EnglishReference />}
      <p lang="fa" dir="rtl">
        برای تلاش بعدی جدول را ببند و جمله را از حافظه بگو.
      </p>
    </div>
  );
}
