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
// These functions are serialized into the n8n renderer. Pass in the
// canonical definitions from that renderer explicitly.
const getData = (
  submitted,
  { quizQuestions, quizProjectFor, calculateResults },
) => {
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
const getMarkup = ({ allowed, project, result }, quizQuestions) => {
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
  const paragraph = (x) =>
    '<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#334155">' +
    escape(x) +
    "</p>";
  const heading = (x) =>
    '<h2 style="margin:20px 0 8px;font-size:18px;line-height:1.35;color:#0b1220">' +
    escape(x) +
    "</h2>";
  const item = (x) => '<li style="margin:0 0 7px">' + escape(x) + "</li>";
  const list = (items) =>
    '<ul style="margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.55;color:#334155">' +
    items +
    "</ul>";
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
    '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:0">',
    '<div style="font-family:Inter,Arial,sans-serif;background:#f7fafc;padding:28px;color:#0b1220"><div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dbe5e2;border-radius:12px;padding:28px">',
    '<p style="margin:0 0 14px;font-size:14px;color:#0f766e;font-weight:700;letter-spacing:.04em;text-transform:uppercase">Codariq Agenten-Check</p>',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border-collapse:collapse"><tr><td width="72" valign="top" style="width:72px;padding:0 16px 0 0;vertical-align:top"><img src="https://codariq.de/android-chrome-192x192.png" width="56" height="56" alt="Codariq" style="display:block;width:56px;height:56px;border-radius:12px;margin:0"></td><td valign="top" style="padding:0;vertical-align:top"><h1 style="margin:0;font-size:24px;line-height:1.25;color:#0b1220">Deine Auswertung ist da.</h1></td></tr></table>',
    heading(result.outcomeTitle),
    paragraph(result.outcomeSummary),
    heading("Deine Angaben im Überblick"),
    list(selected.join("")),
    heading("Was du vor dem Pilot prüfen solltest"),
    list(advice),
    paragraph("Prüfbedarf: " + result.auditSignal + ". " + result.nextStep),
    paragraph(
      "Grobe Zeitschätzung: " +
        result.timeSavingsPotential +
        " Std. pro Woche. Ob und wie viel Zeit du tatsächlich sparst, zeigt erst der Test.",
    ),
    '<div style="margin:18px 0;padding:16px 18px;background:#f8fafc;border:1px solid #dbe5e2;border-radius:10px">',
    '<p style="margin:0 0 6px;font-size:12px;color:#0f766e;font-weight:800;letter-spacing:.08em;text-transform:uppercase">Projektvorschlag</p>',
    '<h2 style="margin:0 0 10px;font-size:18px;line-height:1.4;color:#0b1220">' +
      escape(project.title) +
      "</h2>",
    paragraph(project.scope),
    paragraph("So prüfen wir, ob sich der Pilot lohnt: " + project.measure),
    "</div>",
    paragraph(
      "Wenn du die Idee besprechen möchtest, beschreib uns kurz deinen Ablauf.",
    ),
    '<p style="margin:0 0 18px;font-size:15px;color:#0b1220">Viele Grüße<br><strong>Dein Codariq Team</strong></p>',
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-collapse:separate;border-spacing:0"><tr><td style="padding:0 10px 10px 0"><a href="https://codariq.de/#contact-form" style="display:inline-block;background:#0b1220;color:#f8fafc;font-size:14px;font-weight:900;line-height:1;text-decoration:none;border-radius:8px;padding:15px 18px;box-shadow:0 12px 26px rgba(15,23,42,.18)">Projekt besprechen</a></td></tr></table>',
    '<div style="border-top:1px solid #e2e8f0;padding-top:18px;color:#64748b;font-size:12px;line-height:1.55"><p style="margin:0 0 8px">Du erhältst diese Mail, weil du die Auswertung angefordert hast. Sie löst keinen Auftrag aus. Details zur Verarbeitung findest du in unserer <a href="https://codariq.de/datenschutz" style="color:#0f766e;text-decoration:none">Datenschutzerklärung</a>.</p><p style="margin:0"><a href="https://codariq.de/impressum" style="color:#0f766e;text-decoration:none">Impressum</a> · <a href="https://codariq.de/faq" style="color:#0f766e;text-decoration:none">FAQ</a></p></div></div></div></body></html>',
  ].join("");
};
const data = getData.toString();
const markup = getMarkup.toString();
const renderCode = [
  "function renderGeneratedQuizMail(submitted = {}) {",
  canonical,
  "const data = (" +
    data +
    ")(submitted, { quizQuestions, quizProjectFor, calculateResults });",
  'return { subject: "Deine CODARIQ-Auswertung: " + data.project.title, html: (' +
    markup +
    ")(data, quizQuestions) };",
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
  process.stdout.write("6 quiz mail mappings passed\n");
} else {
  process.stdout.write(JSON.stringify(payload) + "\n");
}
