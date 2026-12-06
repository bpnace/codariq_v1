const quizProjects = {
  email_requests: {
    title: "Postfach-Pilot für wiederkehrende Anfragen",
    scope:
      "CODARIQ kann für ein ausgewähltes Postfach einen Ablauf bauen, der typische Anfragen sortiert und mit freigegebenen Vorlagen Antworten als Entwurf vorbereitet. Dein Team prüft jeden Entwurf und entscheidet über den Versand.",
    measure:
      "Miss bei 20 Beispielanfragen, wie lange eine Antwort bis zur Freigabe braucht und wie viele Entwürfe korrigiert werden müssen.",
  },
  documents_invoices: {
    title: "Dokumenten-Pilot für einen festen Belegtyp",
    scope:
      "CODARIQ kann einen Workflow bauen, der bei einem ausgewählten Belegtyp die wichtigsten Felder ausliest und fehlende Angaben markiert. Dein Team prüft Abweichungen. Im Pilot wird nichts gebucht oder bezahlt.",
    measure:
      "Zähle bei 20 Beispielbelegen korrekt erkannte Pflichtfelder und Fälle, die manuell nachbearbeitet werden müssen.",
  },
  crm_leads: {
    title: "CRM-Pilot für offene Rückfragen",
    scope:
      "CODARIQ kann aus einer freigegebenen CRM-Ansicht offene Rückfragen sammeln und passende nächste Schritte als Entwurf vorbereiten. Der Pilot schreibt nichts ins CRM und kontaktiert niemanden ohne Freigabe.",
    measure:
      "Vergleiche bei 20 Fällen die Zeit bis zur Vorbereitung und zähle unpassende Vorschläge.",
  },
  reporting_data: {
    title: "Wochenbericht aus einer verlässlichen Datenquelle",
    scope:
      "CODARIQ kann aus einer freigegebenen Liste einen Wochenbericht mit Quellenverweisen und Hinweisen auf fehlende Werte erstellen. Dein Team prüft Zahlen und Aussagen vor der Weitergabe.",
    measure:
      "Vergleiche für zwei Beispielberichte die Erstellungszeit und die Zahl der nötigen Korrekturen.",
  },
  handoffs: {
    title: "Übergabe-Pilot für einen wiederkehrenden Vorgang",
    scope:
      "CODARIQ kann aus einem vorhandenen Formular oder Ticketsystem eine Übergabenotiz mit offenen Punkten und Zuständigkeiten vorbereiten. Unklare Fälle bleiben beim Team.",
    measure:
      "Prüfe bei 20 Übergaben, wie oft Angaben fehlen und wie viele Rückfragen entstehen.",
  },
  unclear: {
    title: "Prozess-Check mit einem konkreten Testfall",
    scope:
      "CODARIQ kann mit dir einen wiederkehrenden Ablauf durchgehen, Aufwand und Freigaben festhalten und einen kleinen Test vorschlagen. Wenn feste Regeln reichen, ist ein Agent nicht Teil des Piloten.",
    measure:
      "Erfasse an einigen Beispielen den heutigen Aufwand, die häufigsten Ausnahmen und eine klare Grenze für den Test.",
  },
};
export function quizProjectFor(answers: Record<string, unknown>) {
  const key = answers.q1_task_area;
  const project =
    typeof key === "string" &&
    Object.prototype.hasOwnProperty.call(quizProjects, key)
      ? quizProjects[key as keyof typeof quizProjects]
      : quizProjects.unclear;
  const permission = answers.q3_agent_permission;
  if (
    key === "email_requests" &&
    ["summarize", "prepare"].includes(String(permission))
  ) {
    return {
      ...project,
      scope:
        "CODARIQ kann für ein ausgewähltes Postfach einen Ablauf bauen, der typische Anfragen sortiert und die offenen Punkte für dein Team zusammenfasst. Der Pilot erstellt und versendet keine Antworten.",
      measure:
        "Miss bei 20 Beispielanfragen, wie lange das Vorsortieren dauert und wie oft eine Anfrage falsch eingeordnet wird.",
    };
  }
  if (key === "crm_leads" && permission === "summarize") {
    return {
      ...project,
      scope:
        "CODARIQ kann aus einer freigegebenen CRM-Ansicht offene Rückfragen sammeln und zusammenfassen. Der Pilot verändert keine Einträge und kontaktiert niemanden.",
      measure:
        "Miss bei 20 Fällen die Zeit für die Übersicht und wie oft eine offene Rückfrage übersehen wird.",
    };
  }
  return project;
}
