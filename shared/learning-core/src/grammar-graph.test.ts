import {describe,expect,test} from "bun:test";
import {buildCorrectionFeedback,renderCorrectionFeedback} from "./correction-feedback";
import {resolveWritingEdits} from "./writing-conflicts";
const repairs={"en":[["Can you explains the algorithm?","Can you explain the algorithm?"],["Could you explains the method?","Could you explain the method?"],["The model detect the conflict.","The model detects the conflict."],["The models detects conflicts.","The models detect conflicts."],["My supervisor check the results.","My supervisor checks the results."],["My supervisor can reviews the thesis.","My supervisor can review the thesis."],["Can I presents my thesis?","Can I present my thesis?"],["She explain the algorithm.","She explains the algorithm."],["The algorithm compare the graphs.","The algorithm compares the graphs."],["Tomorrow I can presents the results.","Tomorrow I can present the results."],["I can call she.","I can call her."],["He helps I.","He helps me."],["Do you know how can I explains the results?","Do you know how I can explain the results?"],["I cannot explains the algorithm.","I cannot explain the algorithm."],["Can you sends me the results?","Can you send me the results?"],["Could you please reviews my report?","Could you please review my report?"]],"de":[["Kannst du den Algorithmus erklärst?","Kannst du den Algorithmus erklären?"],["Ich kann der Algorithmus erklären.","Ich kann den Algorithmus erklären."],["Kann ich den Wissensgraphen zeige?","Kann ich den Wissensgraphen zeigen?"],["Mein Betreuer prüfen die Ergebnisse.","Mein Betreuer prüft die Ergebnisse."],["Das Modell erkennen den Konflikt.","Das Modell erkennt den Konflikt."],["Die Modelle erkennt den Konflikt.","Die Modelle erkennen den Konflikt."],["Die Methode erkennen den Konflikt.","Die Methode erkennt den Konflikt."],["Ich bespreche den Methode.","Ich bespreche die Methode."],["Ich erkläre der Algorithmus.","Ich erkläre den Algorithmus."],["Morgen ich kann die Ergebnisse präsentieren.","Morgen kann ich die Ergebnisse präsentieren."],["Ich kann erklären den Algorithmus.","Ich kann den Algorithmus erklären."],["Weißt du, wie kann ich das Modell testen?","Weißt du, wie ich das Modell testen kann?"],["Können Sie die Methode erklärt?","Können Sie die Methode erklären?"],["Ich helfe meinen Betreuer.","Ich helfe meinem Betreuer."],["Ich helfe ihn.","Ich helfe ihm."],["Ich muss den Graph prüfen.","Ich muss den Graphen prüfen."],["Kannst du mir den Graphen zeigst?","Kannst du mir den Graphen zeigen?"],["Ich kann den Graphen nicht erkläre.","Ich kann den Graphen nicht erklären."],["Ich weiß nicht, wie kann ich den Algorithmus erklären.","Ich weiß nicht, wie ich den Algorithmus erklären kann."]]} as const;
const safe={"en":["I can explain the graph.","I cannot explain the algorithm.","Do you know how I can explain the algorithm?","Which model detects the conflict?","Can you explain the method to my supervisor?","I can present the results or explain the method.","Explain the algorithm.","I might present my thesis.","The data show a conflict.","I can explain the graph. They can test the model."],"de":["Ich kann den Graphen nicht erklären.","Ich kann den Graphen erklären.","Können Sie mir bitte die Methode erklären?","Den Algorithmus erkläre ich.","Der Graph, den ich erkläre, ist klein.","Ich kann heute die Ergebnisse präsentieren.","Ich helfe meiner Betreuerin.","Sie prüfen die Ergebnisse.","Sie prüft die Ergebnisse.","Ich kann die Methode oder den Algorithmus erklären.","Ich denke, dass das Modell den Konflikt erkennt.","Können Sie mir den Graphen zeigen?"]} as const;
const unsafe=[["I can explain the graph.","We can explain the graph."],["Ich kann den Graphen erklären.","Wir können den Graphen erklären."],["I cannot explain the algorithm.","I can explain the algorithm."],["Ich kann den Graphen nicht erklären.","Ich kann den Graphen erklären."],["My supervisor checks the results.","My supervisor checks the method."],["Die Modelle prüfen die Daten.","Das Modell prüft die Daten."],["I could present my thesis.","I must present my thesis."],["Wir können den Algorithmus erklären.","Wir können die Methode erklären."],["I can explain the graph.","I can delete the graph."],["I can explain the graph.","Can I explain the graph?"],["Das Modell erkennt den Konflikt.","Das Modell erkennt der Konflikt."],["Weißt du, wie kann ich das Modell testen?","Weißt du, wie ich das Modell teste kann?"],["I can explain the graph. I cannot explain the graph.","I cannot explain the graph. I can explain the graph."]] as const;
const review=(response:string,language:"en"|"de")=>buildCorrectionFeedback({language,response,verdict:"not_assessed",openWriting:true,supportLanguage:"fa"});
for (const language of ["en","de"] as const) {
 describe(language+" graph evidence in free writing",()=>{
 for(const [draft,expected] of repairs[language])test(draft,()=>{
 const report=review(draft,language);
 expect(report.correction).toBe(expected);
 expect(report.verdict).toBe("not_assessed");
 expect(report.points.length).toBeGreaterThan(0);
 expect(report.graphRelations?.length).toBeGreaterThan(0);
 expect(report.example).toBeTruthy();
 expect(report.example).not.toBe(expected);
 expect(report.exampleMeaningFa).toMatch(/\p{Script=Arabic}/u);
 expect(renderCorrectionFeedback(report)).toContain("data-graph-relations");
 expect(review(expected,language).correction).toBeNull();
 });
 for(const text of safe[language])test("preserves "+text,()=>{
 const result=review(text,language);expect(result.correction).toBeNull();expect(result.draftHint).toBeUndefined();expect(result.verdict).toBe("not_assessed");
 });
 });
}
for(const [original,corrected] of unsafe) test("no meaning change: "+corrected,()=>{
const result=resolveWritingEdits(original,[{start:0,end:original.length,replacement:corrected}]);
expect(result.corrected).toBe(original);expect(result.groups.some(x=>x.status==="agreed")).toBe(false);
});
