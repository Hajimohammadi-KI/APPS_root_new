import { wordTable } from "./word-table";
import type { WritingLanguage } from "./local-writing-model";

// A corpus word list also holds what people mistype often. None of these is a
// word of the language, so none may count as correct or be suggested.
const table = {
  en: "occured:occurred embarassing:embarrassing embarassed:embarrassed suddently:suddenly continously:continuously transfered:transferred chidren:children evryone:everyone knowledgable:knowledgeable alonside:alongside lillies:lilies belongins:belongings enthousiasm:enthusiasm schocked:shocked mariage:marriage maritial:marital daugther:daughter desease:disease tabacco:tobacco untill:until inconsisent:inconsistent becouse:because befour:before tommorow:tomorrow yestoday:yesterday yestarday:yesterday yesturday:yesterday calender:calendar calenders:calendars collegue:colleague collegues:colleagues dissapoint:disappoint dissapointed:disappointed dissapointing:disappointing exemple:example exemples:examples fourty:forty grammer:grammar maintainance:maintenance neibour:neighbour neibours:neighbours peice:piece peices:pieces problably:probably reccomend:recommend reccomended:recommended rember:remember speach:speech surprize:surprise surprized:surprised themselfs:themselves truely:truly wendsday:Wednesday wensday:Wednesday wendesday:Wednesday thirsday:Thursday yatch:yacht excercise:exercise excercises:exercises apartement:apartment attension:attention basicly:basically beggining:beginning computor:computer confortable:comfortable crasy:crazy dauther:daughter discribe:describe discribed:described docter:doctor easly:easily elefant:elephant elefants:elephants enouth:enough favorit:favorite faverite:favorite febuary:February fuit:fruit fuits:fruits garentee:guarantee gess:guess hospitel:hospital hungery:hungry kitchin:kitchen loveley:lovely maried:married moterbike:motorbike musik:music nessesary:necessary nevertheles:nevertheless photografer:photographer promiss:promise reson:reason resons:reasons restorant:restaurant restorants:restaurants secound:second severel:several shure:sure skool:school smoll:small sometims:sometimes spanich:Spanish telefon:telephone therefor:therefore umberella:umbrella univerisity:university vehical:vehicle vehicals:vehicles weding:wedding windo:window woud:would wrighting:writing yong:young yuo:you wuld:would shuld:should srounding:surrounding surounding:surrounding surrouding:surrounding onest:honest onestly:honestly certin:certain certinly:certainly defecit:deficit defecits:deficits exerpt:excerpt exerpts:excerpts mansoon:monsoon mansoons:monsoons",
  de: "geburstag:Geburtstag goße:große goßen:großen goßer:großer goßes:großes goßem:großem arbeitplatz:Arbeitsplatz vernügen:Vergnügen vergeichen:vergleichen richigen:richtigen beindruckt:beeindruckt schafzimmer:Schlafzimmer veranwortlich:verantwortlich wahscheinlich:wahrscheinlich haupstadt:Hauptstadt letzlich:letztlich eifersüchtlig:eifersüchtig französich:Französisch machmal:manchmal dannach:danach außergwöhnlich:außergewöhnlich enfernt:entfernt misverständnis:Missverständnis sclecht:schlecht geschicht:Geschichte vergeßlich:vergesslich jezt:jetzt lezte:letzte lezten:letzten lezter:letzter leztes:letztes fahhrad:Fahrrad villeicht:vielleicht vielleich:vielleicht fileicht:vielleicht viellleicht:vielleicht wahrscheinlig:wahrscheinlich nemlich:nämlich eigentlig:eigentlich entlich:endlich trotzden:trotzdem interresant:interessant interresante:interessante strase:Straße famielie:Familie famile:Familie farhrad:Fahrrad kaffe:Kaffee wetar:Wetter leherer:Lehrer lerer:Lehrer deutch:Deutsch doitsch:Deutsch englich:Englisch sprachkurz:Sprachkurs artz:Arzt arz:Arzt krankehaus:Krankenhaus arbait:Arbeit arbeid:Arbeit abeit:Arbeit komputer:Computer kompjuter:Computer restorant:Restaurant restaurang:Restaurant geschänk:Geschenk urlaup:Urlaub wochenede:Wochenende wochende:Wochenende montak:Montag dinstag:Dienstag dienstak:Dienstag mittwoh:Mittwoch donnerstak:Donnerstag freitak:Freitag samstak:Samstag sonntak:Sonntag febuar:Februar augus:August oktoba:Oktober dezembar:Dezember wais:weiß zwansig:zwanzig fierzig:vierzig sechszehn:sechzehn siebenzehn:siebzehn natürlig:natürlich madchen:Mädchen kommem:kommen nehmem:nehmen gearbeited:gearbeitet verkaufn:verkaufen erkleren:erklären erzehlen:erzählen entteuscht:enttäuscht enteuscht:enttäuscht enttäuchst:enttäuscht überrachst:überrascht unbedinkt:unbedingt hoffendlich:hoffentlich möglichkait:Möglichkeit meinunk:Meinung standart:Standard aparat:Apparat karusell:Karussell maschiene:Maschine maschienen:Maschinen packet:Paket packete:Pakete rythmus:Rhythmus satelit:Satellit triologie:Trilogie vorraus:voraus vorraussetzung:Voraussetzung vorraussetzungen:Voraussetzungen symphatisch:sympathisch sympatisch:sympathisch skitze:Skizze reperatur:Reparatur repariern:reparieren quitung:Quittung psychater:Psychiater orginal:Original lizens:Lizenz kolegin:Kollegin imbis:Imbiss hobbies:Hobbys gallerie:Galerie ergenzen:ergänzen brilliant:brillant billiard:Billard termien:Termin mussen:müssen durfen:dürfen protokol:Protokoll protocol:Protokoll protocoll:Protokoll reperaturen:Reparaturen restaurent:Restaurant restaurents:Restaurants resturant:Restaurant kurtur:Kultur möchst:möchtest",
} as const;
/** Two words are equally near. The question names both. */
const twoReadings = wordTable<readonly [string, string]>({
  futher: ["further", "father"],
  wather: ["weather", "water"],
  mounth: ["month", "mouth"],
  wheather: ["weather", "whether"],
  tought: ["thought", "taught"],
  throught: ["through", "thought"],
  quiete: ["quiet", "quite"],
  cought: ["caught", "cough"],
  coud: ["could", "cloud"],
  ofen: ["often", "oven"],
  peper: ["paper", "pepper"],
  preasure: ["pressure", "pleasure"],
  meny: ["many", "menu"],
  wating: ["waiting", "wanting"],
  weter: ["weather", "water"],
  // The missing letter may be the first letter. Frequency and the initial
  // alone cannot choose the action, the part of speech or what was counted.
  scaping: ["escaping", "scraping"],
  heeld: ["heeled", "held"],
  priviledge: ["privilege", "privileged"],
  strongely: ["strongly", "strangely"],
  thigs: ["things", "this"],
  moviel: ["mobile", "movie"],
  formast: ["foremost", "formats"],
  factores: ["factors", "factories"],
  proces: ["prices", "process"],
  wlidly: ["widely", "wildly"],
  envide: ["invite", "envied"],
  blomm: ["bloom", "boom"],
  sheest: ["sheet", "sheets"],
  evryday: ["every day", "everyday"],
});
// In German an umlaut or one missing consonant can change the subject or
// the action. Keep the alternatives open until the surrounding words decide.
const germanReadings = wordTable<readonly [string, string]>({
  fließig: ["fließend", "fleißig"],
  gewhonnen: ["gewohnt", "gewonnen"],
  durft: ["durfte", "dürft"],
  wiviel: ["wie viel", "wie viele"],
  neugierieg: ["neugierig", "neugierige"],
  besättigt: ["gesättigt", "bestätigt"],
  wiel: ["will", "weil"],
});
export const openReadings = (lang: WritingLanguage, word: string) =>
  (lang === "en" ? twoReadings : germanReadings)[word];
/** further or father, water or weather: only the writer knows which. */
export const openMisspelling =
  /^(?:futher|wather|mounth|wheather|tought|throught|quiete|cought|coud|ofen|cousine|peper|preasure|meny|wating|weter|laxuries|discret|rlly|fking|thxs|innured|noone|prizms?|zugen)$/u;
// These fragments have no single dependable reading. In particular a
// relative pronoun is not enough evidence for the possessive "deinem".
export const unresolvedGerman =
  /^(?:saiet|denem|söine|lädern|schencke|brauchts)$/u;
const words = (pairs: string): ReadonlyMap<string, string> =>
  new Map(pairs.split(" ").map((p) => p.split(":") as [string, string]));
export const commonMisspellings: Record<
  WritingLanguage,
  ReadonlyMap<string, string>
> = {
  // In English the ball game has a double o as well as a double l.
  en: words(table.en + " futboll:football"),
  de: words(table.de),
};
