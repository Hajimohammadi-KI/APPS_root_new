// Eine Antwort bleibt nur dem unveraenderten Entwurf/Versuch zugeordnet.
// Abbruch beendet eine laufende Anfrage auch bei Wechsel oder Widerruf;
// bereits uebermittelte Daten lassen sich dadurch nicht zurueckholen.
export class StudioEvaluationGate {
  private active: AbortController | null = null;

  start(): AbortController {
    this.cancel();
    const controller = new AbortController();
    this.active = controller;
    return controller;
  }

  isCurrent(controller: AbortController): boolean {
    return this.active === controller && !controller.signal.aborted;
  }

  finish(controller: AbortController): boolean {
    if (!this.isCurrent(controller)) return false;
    this.active = null;
    return true;
  }

  cancel(): void {
    this.active?.abort();
    this.active = null;
  }
}
