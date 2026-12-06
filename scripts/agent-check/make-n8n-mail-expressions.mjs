import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";

// Server-render the outgoing mail from the known question options. The public
// form never gets to supply the sent subject, HTML, free text or destination URL.
const quizFile = readFileSync(
  new URL("../../src/scripts/agent-readiness.ts", import.meta.url),
  "utf8",
);
const quizUtils = readFileSync(
  new URL("../../src/utils/quiz.ts", import.meta.url),
  "utf8",
);
const proposals = readFileSync(
  new URL("../../src/utils/quiz-projects.ts", import.meta.url),
  "utf8",
);
const first = quizFile.indexOf("  const quizQuestions:");
const last = quizFile.indexOf("  const captureSteps:", first);
if (first < 0 || last <= first)
  throw new Error("Cannot locate question catalog");
const canonical = transformSync(
  [
    quizUtils.replace(/^export /gm, ""),
    proposals.replace(/^export /gm, ""),
    quizFile.slice(first, last),
  ].join("\n"),
  { loader: "ts", minifyWhitespace: true, target: "es2020" },
).code.trim();
const getData = (submitted) => {
  const allowed = Object.fromEntries(
    quizQuestions.map((q) => {
      const keys = new Set((q.options || q.cards || []).map((x) => x.value));
      const input = submitted[q.id];
      const value =
        q.type === "multiple_choice"
          ? [
              ...new Set(
                Array.isArray(input) ? input.filter((x) => keys.has(x)) : [],
              ),
            ].slice(0, q.maxSelections)
          : keys.has(input)
            ? input
            : undefined;
      return [q.id, value];
    }),
  );
  return {
    allowed,
    project: quizProjectFor(allowed),
    result: calculateResults(allowed),
  };
};
const getMarkup = ({ allowed, project, result }) => {
  const escape = (x) =>
    String(x).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const p = (x) => '<p style="line-height:1.55">' + escape(x) + "</p>";
  const item = (x) => "<li>" + escape(x) + "</li>";
  const selected = quizQuestions.flatMap((q) => {
    const values = Array.isArray(allowed[q.id])
      ? allowed[q.id]
      : [allowed[q.id]];
    const labels = (q.options || q.cards || [])
      .filter((x) => values.includes(x.value))
      .map((x) => x.text || x.title);
    return labels.length ? [item(q.question + " " + labels.join(", "))] : [];
  });
  const advice = result.recommendations
    .slice(0, 2)
    .map((x) => item(x.title + ": " + x.description))
    .join("");
  return [
    '<div style="font:16px Arial,sans-serif;background:#f7fafc;padding:20px;color:#0b1220"><div style="max-width:620px;margin:auto;background:#fff;padding:22px;border-radius:12px">',
    '<p style="color:#0f766e;font-weight:bold">CODARIQ Agenten-Check</p>',
    '<h1 style="font-size:24px">Deine Auswertung und ein Projektvorschlag</h1>',
    "<h2>" + escape(result.outcomeTitle) + "</h2>",
    p(result.outcomeSummary),
    "<h3>Deine Angaben im Überblick</h3><ul>" + selected.join("") + "</ul>",
    "<h3>Was du vor dem Pilot prüfen solltest</h3><ul>" + advice + "</ul>",
    p("Prüfbedarf: " + result.auditSignal + ". " + result.nextStep),
    p(
      "Grobe Zeitschätzung: " +
        result.timeSavingsPotential +
        " Std. pro Woche. Ob und wie viel Zeit du tatsächlich sparst, zeigt erst der Test.",
    ),
    "<h2>" + escape(project.title) + "</h2>",
    p(project.scope),
    p("So prüfen wir, ob sich der Pilot lohnt: " + project.measure),
    p(
      "Wenn du die Idee besprechen möchtest, beschreib uns kurz deinen Ablauf.",
    ),
    '<p><a style="display:inline-block;background:#0b1220;color:white;padding:13px 18px;border-radius:8px;text-decoration:none" href="https://codariq.de/#contact-form">Projekt besprechen</a></p>',
    "<p>Viele Grüße<br>Dein CODARIQ-Team</p>",
    '<hr><p style="font-size:12px">Du erhältst diese Mail, weil du die Auswertung angefordert hast. Sie löst keinen Auftrag aus. <a href="https://codariq.de/datenschutz">Datenschutz</a> · <a href="https://codariq.de/impressum">Impressum</a></p></div></div>',
  ].join("");
};
const data = getData.toString();
const markup = getMarkup.toString();
const renderCode = [
  "function renderGeneratedQuizMail(submitted = {}) {",
  canonical,
  "const data = (" + data + ")(submitted);",
  'return { subject: "Deine CODARIQ-Auswertung: " + data.project.title, html: (' +
    markup +
    ")(data) };",
  "}",
].join("\n");
const subject =
  '={{ ($json.lead || {}).origin === "codariq_quiz" ? $json.quizMail.subject : "Deine Anfrage bei Codariq ist eingegangen!" }}';
const payload = { subject, renderCode };
if (process.argv.includes("--test")) {
  const render = new Function(
    "answers",
    renderCode + "\nreturn renderGeneratedQuizMail(answers);",
  );
  for (const [q1, q3, title, scope] of [
    ["documents_invoices", "summarize", "Dokumenten-Pilot", "nichts gebucht"],
    [
      "email_requests",
      "summarize",
      "Postfach-Pilot",
      "versendet keine Antworten",
    ],
    ["crm_leads", "summarize", "CRM-Pilot", "verändert keine Einträge"],
    ["reporting_data", "prepare", "Wochenbericht", "freigegebenen Liste"],
    ["handoffs", "prepare", "Übergabe-Pilot", "Unklare Fälle"],
    ["constructor", "<invalid>", "Prozess-Check", "Wenn feste Regeln reichen"],
  ]) {
    const { subject, html: msg } = render({
      q1_task_area: q1,
      q3_agent_permission: q3,
    });
    if (
      !subject.includes(title) ||
      !msg.includes(scope) ||
      !msg.includes("https://codariq.de/#contact-form") ||
      msg.includes("NOT TRUSTED") ||
      msg.includes("<invalid>")
    )
      throw new Error(q1);
  }
  console.log("6 quiz mail mappings passed");
} else {
  console.log(JSON.stringify(payload));
}
