import { IntegratedSkillsCatalog } from "@/components/integrated-skills-catalog";

export const metadata = { title: "Integrierte Fertigkeiten A1–C2" };

export default function FertigkeitenPage() {
  return (
    <div className="space-y-6">
      <header className="rounded-3xl border p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">
          Lernziele und Beispiele A1–C2
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
          Deutsch in realen Situationen verwenden
        </h1>
        <p className="mt-3 max-w-3xl text-muted-foreground">
          Hier findest du Lernziele für verschiedene Fertigkeiten und zwei kurze
          Lese- und Hörbeispiele pro Stufe. Diese Übersicht und die Beispiele
          stellen kein Sprachniveau fest; weitere Übungen findest du im Lernweg
          und im Gesprächsstudio.
        </p>
      </header>

      <IntegratedSkillsCatalog />
    </div>
  );
}
