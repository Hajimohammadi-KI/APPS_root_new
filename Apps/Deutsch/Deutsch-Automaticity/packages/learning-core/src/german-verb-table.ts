import {
  irregularParticiples,
  preteriteStems,
  regularVerbs,
} from "./german-participles";

// Finite forms of common German verbs: which verb, which tense or mood and
// which number. Used to compare two sentences, never to judge an answer.
export type GermanForm =
  | "infinitive"
  | "present"
  | "past"
  | "hypothetical"
  | "reported"
  | "participle";
export type VerbNumber = "one" | "du" | "many" | "ihr";
export type GermanVerbForm = readonly [
  verb: string,
  form: GermanForm,
  // The lexical table stores an explicit undefined for a numberless form.
  // A reader may also provide a two-slot tuple without the third element.
  number?: VerbNumber | undefined,
];
const forms = new Map<string, GermanVerbForm[]>();
const put = (
  verb: string,
  form: GermanForm,
  number: VerbNumber | undefined,
  words: string | undefined,
) => {
  for (const w of (words ?? "").split(" ")) {
    if (!w) continue;
    const list = forms.get(w) ?? [];
    if (!list.some((r) => r[0] === verb && r[1] === form && r[2] === number))
      list.push([verb, form, number]);
    forms.set(w, list);
  }
};
const finite = (
  verb: string,
  form: GermanForm,
  one: string | undefined,
  many: string | undefined,
  ihr: string | undefined,
) => {
  for (const w of (one ?? "").split(" ")) {
    // du reist, er reist: one form for both after s, ß and z.
    const du = /(?:st|ßt)$/u.test(w) && w !== "ist";
    const both =
      /[sßxz]en$/u.test(verb) && verb !== "müssen" && verb !== "wissen";
    if (du) put(verb, form, "du", w);
    if (!du || both) put(verb, form, "one", w);
  }
  put(verb, form, "many", many);
  put(verb, form, "ihr", ihr);
};
// verb; present; past; hypothetical; reported; participle. Each tense lists
// one / many / ihr.
for (const line of [
  "sein;bin bist ist/sind/seid;war warst/waren/wart;wäre wär wärst wärest/wären/wärt wäret;sei seist/seien/seiet;gewesen",
  "haben;habe hast hat/haben/habt;hatte hattest/hatten/hattet;hätte hättest/hätten/hättet;habe/haben/;gehabt",
  "werden;werde wirst wird/werden/werdet;wurde wurdest/wurden/wurdet;würde würdest/würden/würdet;werde/werden/;geworden worden",
  "können;kann kannst/können/könnt;konnte konntest/konnten/konntet;könnte könntest/könnten/könntet;könne/können/;gekonnt",
  "müssen;muss muß musst/müssen/müsst;musste mußte musstest/mussten/musstet;müsste müßte müsstest/müssten/müsstet;müsse/müssen/;gemusst",
  "dürfen;darf darfst/dürfen/dürft;durfte durftest/durften/durftet;dürfte dürftest/dürften/dürftet;dürfe/dürfen/;gedurft",
  "sollen;soll sollst/sollen/sollt;sollte solltest/sollten/solltet;sollte solltest/sollten/solltet;solle/sollen/;gesollt",
  "wollen;will willst/wollen/wollt;wollte wolltest/wollten/wolltet;wollte wolltest/wollten/wolltet;wolle/wollen/;gewollt",
  "mögen;mag magst/mögen/mögt;mochte mochtest/mochten/mochtet;möchte möchtest/möchten/möchtet;möge/mögen/;gemocht",
  "wissen;weiß weißt/wissen/wisst;wusste wusstest/wussten/wusstet;wüsste wüsstest/wüssten/wüsstet;wisse/wissen/;gewusst",
]) {
  const [verb, now, past, unreal, reported, part] = line.split(";") as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  const three = (group: string) => group.split("/") as [string, string, string];
  put(verb, "infinitive", undefined, verb);
  finite(verb, "present", ...three(now));
  finite(verb, "past", ...three(past));
  finite(verb, "hypothetical", ...three(unreal));
  finite(verb, "reported", ...three(reported));
  put(verb, "participle", undefined, part);
}
// Verbs with another vowel after du and er.
const third = new Map(
  "essen:isst lesen:liest sehen:sieht/siehst geben:gibt/gibst nehmen:nimmt/nimmst sprechen:spricht/sprichst helfen:hilft/hilfst treffen:trifft/triffst werfen:wirft/wirfst brechen:bricht/brichst sterben:stirbt/stirbst fahren:fährt/fährst tragen:trägt/trägst waschen:wäscht/wäschst schlafen:schläft/schläfst laufen:läuft/läufst fallen:fällt/fällst halten:hält/hältst lassen:lässt/läßt fangen:fängt/fängst schlagen:schlägt/schlägst laden:lädt/lädst wachsen:wächst messen:misst"
    .split(" ")
    .map((pair) => {
      const [verb, words] = pair.split(":") as [string, string];
      return [verb, words.replace("/", " ")] as const;
    }),
);
const stemOf = (verb: string) => verb.replace(/e?n$/u, "");
const link = (stem: string) =>
  /(?:[dt]|(?:ch|[^aeiouhlrmnäöü])[mn])$/u.test(stem) ? "e" : "";
const present = (verb: string) => {
  const stem = stemOf(verb);
  const e = link(stem);
  const du = /[sßxz]$/u.test(stem) ? "t" : e + "st";
  put(verb, "infinitive", undefined, verb);
  finite(
    verb,
    "present",
    `${stem}e ${third.get(verb) ?? `${stem}${du} ${stem}${e}t`}`,
    verb,
    `${stem}${e}t`,
  );
};
for (const [verb, participle] of irregularParticiples) {
  if (forms.has(verb)) continue;
  present(verb);
  put(verb, "participle", undefined, participle);
}
for (const [verb, stem] of preteriteStems) {
  if (!forms.has(verb)) present(verb);
  const e = /[dtsßxz]$/u.test(stem) ? "e" : "";
  finite(verb, "past", `${stem} ${stem}${e}st`, `${stem}en`, `${stem}${e}t`);
  const soft =
    stem.replace(
      /[aou](?=[^aou]*$)/u,
      (v) => ({ a: "ä", o: "ö", u: "ü" })[v as "a" | "o" | "u"],
    ) + "e";
  finite(verb, "hypothetical", `${soft} ${soft}st`, `${soft}n`, `${soft}t`);
}
// Mixed and strong verbs: brachte, stand. The other forms are above.
const past = (verb: string, form: string) => {
  const weak = form.endsWith("te");
  const e = /[dtsßxz]$/u.test(form) ? "e" : "";
  finite(
    verb,
    "past",
    weak ? `${form} ${form}st` : `${form} ${form}${e}st`,
    weak ? `${form}n` : `${form}en`,
    weak ? `${form}t` : `${form}${e}t`,
  );
};
for (const pair of "denken:dachte bringen:brachte kennen:kannte nennen:nannte rennen:rannte brennen:brannte brechen:brach stehen:stand fallen:fiel messen:maß frieren:fror".split(
  " ",
))
  past(...(pair.split(":") as [string, string]));
for (const [verb, one] of [
  ["denken", "dächte"],
  ["bringen", "brächte"],
  ["stehen", "stünde"],
  ["stehen", "stände"],
  ["fallen", "fiele"],
  ["brechen", "bräche"],
] as const)
  finite(verb, "hypothetical", `${one} ${one}st`, `${one}n`, `${one}t`);
// Strong verbs that the list of participles does not hold.
for (const line of "werben:wirbt/wirbst:warb:geworben reißen::riss:gerissen reiten::ritt:geritten greifen::griff:gegriffen leiden::litt:gelitten streiten::stritt:gestritten meiden::mied:gemieden weisen::wies:gewiesen schweigen::schwieg:geschwiegen treiben::trieb:getrieben reiben::rieb:gerieben heißen::hieß:geheißen rufen::rief:gerufen stoßen:stößt:stieß:gestoßen raten:rät/rätst:riet:geraten braten:brät/brätst:briet:gebraten hängen::hing:gehangen gelten:gilt/giltst:galt:gegolten stechen:sticht/stichst:stach:gestochen treten:tritt/trittst:trat:getreten fressen:frisst:fraß:gefressen bitten::bat:gebeten heben::hob:gehoben lügen::log:gelogen frieren::fror:gefroren bieten::bot:geboten biegen::bog:gebogen fließen::floss:geflossen schießen::schoss:geschossen riechen::roch:gerochen klingen::klang:geklungen springen::sprang:gesprungen zwingen::zwang:gezwungen binden::band:gebunden schwinden::schwand:geschwunden ginnen::gann:gonnen kennen::kannte:gekannt nennen::nannte:genannt rennen::rannte:gerannt brennen::brannte:gebrannt senden::sandte:gesandt graben:gräbt/gräbst:grub:gegraben schaffen::schuf:geschaffen stehlen:stiehlt/stiehlst:stahl:gestohlen befehlen:befiehlt/befiehlst:befahl:befohlen empfehlen:empfiehlt/empfiehlst:empfahl:empfohlen vergessen:vergisst:vergaß:vergessen verlieren::verlor:verloren gewinnen::gewann:gewonnen genießen::genoss:genossen geschehen:geschieht:geschah:geschehen verderben:verdirbt/verdirbst:verdarb:verdorben gedeihen::gedieh:gediehen gebären:gebärt:gebar:geboren scheiden::schied:geschieden zeihen::zieh:geziehen bergen:birgt/birgst:barg:geborgen gleichen::glich:geglichen beißen::biss:gebissen winden::wand:gewunden schieben::schob:geschoben schreien::schrie:geschrien schrecken:schrickt/schrickst:schrak:geschrocken wiegen::wog:gewogen schwören::schwor:geschworen ringen::rang:gerungen sinnen::sann:gesonnen backen:backt/backst:backte:gebacken wenden::wandte:gewandt streichen::strich:gestrichen fliehen::floh:geflohen pfeifen::pfiff:gepfiffen weichen::wich:gewichen schmelzen:schmilzt:schmolz:geschmolzen sinken::sank:gesunken stinken::stank:gestunken kriechen::kroch:gekrochen trügen::trog:getrogen saufen:säuft/säufst:soff:gesoffen blasen:bläst:blies:geblasen spinnen::spann:gesponnen schleichen::schlich:geschlichen gleiten::glitt:geglitten schreiten::schritt:geschritten kneifen::kniff:gekniffen speien::spie:gespien".split(
  " ",
)) {
  const [verb, he, then, part] = line.split(":") as [
    string,
    string,
    string,
    string,
  ];
  if (forms.has(verb)) continue;
  if (he) third.set(verb, he.replace("/", " "));
  present(verb);
  past(verb, then);
  put(verb, "participle", undefined, part);
}
/** machte is the past and the hypothetical form of a regular verb. */
const regular = (verb: string, participle: "ge" | "") => {
  if (forms.has(verb)) return;
  const stem = stemOf(verb);
  const e = link(stem);
  present(verb);
  for (const form of ["past", "hypothetical"] as const)
    finite(
      verb,
      form,
      `${stem}${e}te ${stem}${e}test`,
      `${stem}${e}ten`,
      `${stem}${e}tet`,
    );
  put(verb, "participle", undefined, `${participle}${stem}${e}t`);
};
for (const verb of [
  ...regularVerbs,
  ..."zahlen zählen drucken drücken fordern fördern lösen losen teilen stimmen folgen führen nutzen planen prüfen richten sorgen melden klagen kosten dauern ändern bilden bauen decken dienen wirken wechseln".split(
    " ",
  ),
  ..."antworten ärgern atmen bessern fürchten ruhen schnappen zelten basteln baden bellen betteln billigen blicken bluten blühen bohren bremsen bügeln deuten drehen drohen dulden eilen enden ehren ernten fassen färben fegen fischen flicken flüchten flüstern formen forschen fügen fühlen füttern gönnen gucken haften handeln hassen heizen herrschen heulen hindern hungern hupen husten impfen irren jagen jammern joggen kehren klappen klappern klatschen klären kleben kleiden klettern klicken klopfen knacken kratzen kreisen kriegen kümmern kündigen küssen langweilen lauschen läuten lehnen lehren leisten leiten lenken leuchten leugnen liefern lindern locken lohnen löschen mähen meckern mehren meistern mischen mühen nähen nähren neigen nicken niesen nötigen nützen ordnen pflanzen pflegen pflücken plaudern platzen quatschen quälen rasen rauben rächen räumen rechtfertigen reden regeln reinigen reizen retten rühren säubern schaden schalten schälen schämen schärfen schätzen scheitern scherzen schimpfen schlachten schlucken schmeicheln schmieden schminken schmücken schneien schonen schöpfen schulden schütteln schützen schweben schwitzen segeln sehnen senken sichern siegen spannen sparen speichern spenden spüren stammen starten stecken steigern steuern stolpern stoppen stören strafen streben strecken streicheln stricken stürzen stützen summen surfen tauchen tauschen täuschen tippen töten trauen trennen trocknen trösten turnen urteilen wachen wagen wandeln warnen wärmen wehren weigern weilen wetten wickeln wischen wundern zeichnen zerren zeugen zielen zittern zögern zweifeln".split(
    " ",
  ),
])
  regular(verb, "ge");
// No ge- in the participle: Er hat sich erinnert.
for (const verb of "beantragen beauftragen beeindrucken beeinflussen befreien begegnen begehren begeistern begleiten behaupten belästigen beleidigen bemühen benachrichtigen beobachten bereiten bereuen berücksichtigen beruhigen beschäftigen beschweren beseitigen besichtigen bestätigen beteiligen betonen betrachten betreuen beunruhigen bevorzugen bewahren bewältigen bewegen entbehren entfernen entschuldigen ereignen ergänzen erhöhen erinnern erkälten erlangen erlauben erläutern erledigen erleichtern ermitteln ermöglichen erneuern erobern eröffnen erstatten ersticken erwähnen erweitern erwischen gebrauchen gedulden gehorchen genügen gestalten gestatten gewähren gewöhnen überqueren überraschen übernachten umarmen verabschieden veranstalten verbrauchen verbreiten verdienen verdoppeln vereinbaren vereinen vereinfachen vergewissern vergeuden vergrößern verlangen verlängern verletzen vermissen vermitteln vermuten vernichten veröffentlichen verringern verschwenden verspäten verständigen verteidigen vertiefen verursachen verwirklichen verwirren verwöhnen verzehren verzichten vollenden".split(
  " ",
))
  regular(verb, "");
// meine, reichen, achten, laute: these forms are mostly other words, so only
// the clear forms of the verb count. With a prefix all of them do: erreichen.
const bound = new Map<string, GermanVerbForm[]>();
for (const verb of "meinen reichen einigen achten lauten dichten stillen heilen starren regen leeren wahren langen".split(
  " ",
)) {
  const stem = stemOf(verb);
  const e = link(stem);
  finite(verb, "present", `${stem}${e}t ${stem}${e}st`, undefined, undefined);
  for (const form of ["past", "hypothetical"] as const)
    finite(
      verb,
      form,
      `${stem}${e}te ${stem}${e}test`,
      `${stem}${e}ten`,
      `${stem}${e}tet`,
    );
  put(verb, "participle", undefined, `ge${stem}${e}t`);
  bound.set(verb, [
    [verb, "infinitive"],
    [verb, "present", "many"],
  ]);
  bound.set(`${stem}e`, [[verb, "present", "one"]]);
}
for (const verb of ["gelingen", "misslingen"]) {
  const front = verb.slice(0, -6);
  put(verb, "infinitive", undefined, verb);
  finite(verb, "present", `${front}lingt`, verb, undefined);
  finite(verb, "past", `${front}lang`, `${front}langen`, undefined);
  finite(verb, "hypothetical", `${front}länge`, `${front}längen`, undefined);
  put(
    verb,
    "participle",
    undefined,
    verb === "gelingen" ? "gelungen" : "misslungen",
  );
}
const loose =
  /^(ab|an|auf|aus|bei|dar|ein|fest|fort|heraus|herein|herunter|hinaus|hinein|hinzu|her|hin|kennen|los|mit|nach|statt|teil|vorbei|vor|weg|weiter|wieder|zurück|zusammen|zu)(?=\p{L}{3})/u;
const fixed =
  /^(be|emp|ent|er|hinter|ver|zer|miss|über|unter|wider|um|durch)(?=\p{L}{3})/u;
/**
 * studieren, telefoniert: every verb in -ieren follows one pattern. Papiere
 * and Turniere are nouns, so -iere and -ieren need a small letter.
 */
function foreignVerb(word: string): readonly GermanVerbForm[] {
  const m = /^(\p{L}{3,}ier)(e|st|t|en|te|test|ten|tet)$/iu.exec(word);
  if (!m || (/^en?$/u.test(m[2]!) && /^\p{Lu}/u.test(word))) return [];
  const stem = m[1]!.toLowerCase();
  const verb = stem + "en";
  const past = [
    [verb, "past", "one"],
    [verb, "hypothetical", "one"],
  ] as const;
  switch (m[2]) {
    case "e":
      return [[verb, "present", "one"]];
    case "st":
      return [[verb, "present", "du"]];
    case "t":
      return [
        [verb, "present", "one"],
        [verb, "present", "ihr"],
        // geschmiert, geziert
        ...(/^(?:schm|z|g|st)ier/u.test(stem)
          ? []
          : [[verb, "participle"] as const]),
      ];
    case "en":
      return [
        [verb, "infinitive"],
        [verb, "present", "many"],
      ];
    case "ten":
      return [
        [verb, "past", "many"],
        [verb, "hypothetical", "many"],
      ];
    default:
      return past;
  }
}
/** er schreibt, er fährt, er versteht: the third person of a listed verb. */
export function germanThirdPerson(verb: string): string | undefined {
  if (forms.get(verb)?.some((r) => r[0] === verb && r[1] === "infinitive")) {
    const listed = [...(third.get(verb)?.split(" ") ?? [])][0];
    const stem = stemOf(verb);
    return listed ?? stem + link(stem) + "t";
  }
  const inner = fixed.exec(verb)?.[1];
  const rest = inner && germanThirdPerson(verb.slice(inner.length));
  if (rest) return inner + rest;
  return /^\p{L}{3,}ieren$/u.test(verb) ? verb.slice(0, -2) + "t" : undefined;
}
/** All readings of a word as a form of a listed verb, prefix included. */
export function germanVerbForms(word: string): readonly GermanVerbForm[] {
  const w = word.toLowerCase();
  const direct = forms.get(w);
  // gehört belongs to hören and to gehören.
  const ge = /^ge(?:hör|fall|fäll|fiel|steh|stand)/u;
  if (direct && !ge.test(w)) return direct;
  const under = (prefix: string, list: readonly GermanVerbForm[] = []) =>
    list.map(
      ([verb, form, number]) => [prefix + verb, form, number] as GermanVerbForm,
    );
  if (ge.test(w) && forms.has(w.slice(2)))
    return [
      ...(direct ?? []),
      ...under(
        "ge",
        forms.get(w.slice(2))!.filter((r) => r[1] !== "participle"),
      ),
    ];
  // umgedreht, but umarmt
  const base = (rest: string) => forms.get(rest) ?? bound.get(rest);
  const outer =
    loose.exec(w)?.[1] ?? /^(um|über|unter|durch)(?=ge)/u.exec(w)?.[1];
  if (outer) {
    const rest = w.slice(outer.length);
    // aufzustehen
    if (rest.startsWith("zu") && base(rest.slice(2))?.length)
      return under(
        outer,
        base(rest.slice(2))!.filter((r) => r[1] === "infinitive"),
      );
    const found = under(outer, base(rest));
    if (found.length) return found;
  }
  const foreign = foreignVerb(word);
  if (foreign.length) return foreign;
  const inner = fixed.exec(w)?.[1];
  if (!inner) return [];
  const rest = w.slice(inner.length);
  // verstanden, besucht: the participle has no ge-.
  return under(inner, [
    ...(base(rest) ?? []).filter((r) => r[1] !== "participle"),
    ...(forms.get("ge" + rest) ?? []).filter((r) => r[1] === "participle"),
  ]);
}
