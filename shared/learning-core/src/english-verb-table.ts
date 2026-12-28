import { actionVerbs } from "./advanced-verb-patterns";
import { knownWord } from "./local-writing";

// Forms of common English verbs. Used to compare two sentences, never to
// judge an answer.
export type EnglishForm = "base" | "present" | "past" | "participle" | "ing";
export interface EnglishReading {
  readonly verb: string;
  readonly forms: Set<EnglishForm>;
}
const irregular = new Map<string, EnglishReading>();
const read = (word: string, verb: string, form: EnglishForm) => {
  const found = irregular.get(word);
  if (found) found.forms.add(form);
  else irregular.set(word, { verb, forms: new Set([form]) });
};
const principal = new Map<string, { past: string; participle: string }>();
const bases = new Set(actionVerbs);
for (const w of "want like love hate need seem happen appear matter belong consist concern own fit rain snow prefer miss enjoy live play cost close open believe carry cause contain cook dance depend differ die doubt draw dress drop dry end exist fail fear feed fight flow force form hope hurry hurt imagine jump kick kill kiss knock land last laugh lift link listen lock look marry mark mean mind mix name note notice pass phone plant point pour practise practice pull push rain reflect relate rely repeat represent rest result ring ruin rush sail score serve shop shout sign smell smile smoke sound spell step stick store suffer suit surprise switch talk taste test thank tie train trust turn type value wash waste watch wish wonder worry detect exceed identify demonstrate highlight assess examine estimate analyse analyze generate maintain obtain occur acquire adapt adjust adopt affect aim announce anticipate argue assume attach attract avoid benefit blame block boost borrow bother breathe brush calculate celebrate claim clear climb collapse combine command comment commit communicate compete complain conclude conduct confuse connect conserve construct consult consume control convert cope count criticise criticize damage declare defend define delay delete demand deny design desire destroy devote disagree disappear disappoint discourage dislike dismiss display divide double download earn eliminate embarrass emerge emphasise emphasize employ enable encounter ensure entertain escape establish evolve exchange exclude execute exhibit expand experience experiment export expose extend fade favour favor fetch film fold found fry function fund gain gather grab greet guarantee guess guide harm head heat hesitate hug hunt impact import impose impress incorporate influence injure insert insist inspect inspire install interact interpret interrupt interview invent invest investigate isolate issue joke judge justify label lack launch lean limit list load locate lower manufacture measure melt mention motivate multiply negotiate obey object observe occupy operate oppose outweigh owe paint park permit persuade photograph plan please pollute possess postpone predict preserve press pretend print proceed process program programme progress promise promote pronounce propose purchase pursue qualify question queue quote race rank rate react realise realize rebuild recall reckon recover recycle refer refuse regard regret reject relax release remain rent repair rescue reserve resign resist resolve respect restore restrict resume retire reveal review reward risk rob roll rub satisfy scare schedule scream search select separate settle shape share shave shift ski skip slip sort spill spoil spot stare state steer stir stretch struggle substitute suppose surf surround survive suspect sustain target tease tend threaten tidy tip tour track trade transfer transform translate treat trigger trim unite update upgrade urge vary view volunteer vote warn weigh welcome whisper wipe witness wrap yell contain cancel check clean pick lock fix help visit cycle bear approve charge abandon abolish absorb abstain accelerate accommodate accomplish accumulate accuse add admire adore advance advertise afford allay alleviate alter annoy appeal applaud appreciate approach arrest ascertain aspire assert assist assure astonish authorise authorize await bake bathe beg begrudge behave betray boast boil brag brighten bury cease chase cheat cheer cherish circulate colonise colonize comfort commute complicate comply compose comprehend concede conceal conceive concentrate condemn condone confess confide confine confront congratulate conquer constitute construe contradict convey cooperate correspond crawl cry cultivate deceive decline decorate dedicate defeat defy depart deplore deprive derive descend deserve despise detain detest diminish discern disclose discover discredit disentangle disobey disperse dispose disregard disrupt dissolve distinguish distract disturb diversify dominate donate drown dwell educate elect embrace emigrate enclose endure enforce engage enhance entitle eradicate erase evacuate exaggerate excel explode explore fasten flatter float forestall frighten fulfil fulfill govern grasp grieve haunt heal hinder hire humiliate illuminate imitate implement imply indulge infer inherit intend interfere intervene intimidate intrude invade invalidate involve irritate knit lighten linger loosen manipulate meditate memorise memorize mend migrate minimise minimize misinterpret misrepresent modify mourn mow navigate offend omit opt overlook overstate peel perceive perform perish persist plead ponder pray precipitate presume presuppose prevail profess provoke punish purport rally recede recite reconcile refrain regain regulate rehearse rejoice relieve remind renew renovate reopen replace require reschedule resemble resent reside respond restart restrain retain retrieve revive rewind seduce seize sew sharpen simplify sneak soak socialise socialize speculate squeeze starve stimulate straighten strangle strengthen strive subscribe sue suffice summarise summarize suppress surpass surrender suspend swallow tempt testify thrive tighten tolerate tremble undermine underestimate understate undress unload unlock verify wander weaken widen wrestle".split(
  " ",
))
  bases.add(w);
for (const line of "be:am/is/are:was/were:been have:has:had:had do:does:did:done go:goes:went:gone come::came:come get::got:got/gotten make::made:made take::took:taken see::saw:seen know::knew:known think::thought:thought give::gave:given find::found:found tell::told:told say::said:said leave::left:left feel::felt:felt bring::brought:brought begin::began:begun keep::kept:kept hold::held:held write::wrote:written stand::stood:stood hear::heard:heard let::let:let mean::meant:meant meet::met:met run::ran:run pay::paid:paid sit::sat:sat speak::spoke:spoken lie::lay:lain lead::led:led grow::grew:grown lose::lost:lost fall::fell:fallen send::sent:sent build::built:built understand::understood:understood draw::drew:drawn break::broke:broken spend::spent:spent drive::drove:driven buy::bought:bought wear::wore:worn choose::chose:chosen eat::ate:eaten drink::drank:drunk sleep::slept:slept sing::sang:sung swim::swam:swum fly:flies:flew:flown forget::forgot:forgotten teach:teaches:taught:taught catch:catches:caught:caught sell::sold:sold win::won:won ride::rode:ridden wake::woke:woken steal::stole:stolen throw::threw:thrown show::showed:shown rise::rose:risen shake::shook:shaken hide::hid:hidden bite::bit:bitten blow::blew:blown fight::fought:fought feed::fed:fed learn::learnt/learned:learnt/learned become::became:become arise::arose:arisen withdraw::withdrew:withdrawn ring::rang:rung freeze::froze:frozen seek::sought:sought sink::sank:sunk swear::swore:sworn tear::tore:torn forbid::forbade:forbidden forgive::forgave:forgiven overcome::overcame:overcome undergo:undergoes:underwent:undergone mistake::mistook:mistaken bind::bound:bound stick::stuck:stuck strike::struck:struck bend::bent:bent lend::lent:lent deal::dealt:dealt dig::dug:dug hang::hung:hung lay::laid:laid burn::burnt/burned:burnt/burned spread::spread:spread split::split:split quit::quit:quit slide::slid:slid shoot::shot:shot shine::shone:shone sweep::swept:swept weep::wept:wept dream::dreamt/dreamed:dreamt/dreamed light::lit:lit spin::spun:spun swing::swung:swung put::put:put cut::cut:cut set::set:set hit::hit:hit cost::cost:cost hurt::hurt:hurt shut::shut:shut read::read:read bear::bore:borne undertake::undertook:undertaken foresee::foresaw:foreseen rewrite::rewrote:rewritten misunderstand::misunderstood:misunderstood underlie::underlay:underlain beat::beat:beaten upset::upset:upset shed::shed:shed bet::bet:bet burst::burst:burst sew::sewed:sewn weave::wove:woven bleed::bled:bled breed::bred:bred flee::fled:fled grind::ground:ground kneel::knelt:knelt leap::leapt/leaped:leapt/leaped spill::spilt/spilled:spilt/spilled spoil::spoilt/spoiled:spoilt/spoiled spell::spelt/spelled:spelt/spelled smell::smelt/smelled:smelt/smelled stink::stank:stunk sting::stung:stung strive::strove:striven thrust::thrust:thrust outdo:outdoes:outdid:outdone redo:redoes:redid:redone undo:undoes:undid:undone oversee::oversaw:overseen overtake::overtook:overtaken overhear::overheard:overheard rebuild::rebuilt:rebuilt retell::retold:retold prove::proved:proven/proved sow::sowed:sown speed::sped:sped creep::crept:crept cling::clung:clung".split(
  " ",
)) {
  const [verb, third, past, part] = line.split(":") as [
    string,
    string,
    string,
    string,
  ];
  bases.add(verb);
  principal.set(verb, {
    past: past.split("/")[0]!,
    participle: part.split("/")[0]!,
  });
  read(verb, verb, "base");
  for (const w of (third || verb + "s").split("/")) read(w, verb, "present");
  for (const w of past.split("/")) read(w, verb, "past");
  for (const w of part.split("/")) read(w, verb, "participle");
}
/** write: wrote, written. Undefined for a regular verb. */
export const irregularVerb = (base: string) => principal.get(base);
export const undouble = (stem: string) =>
  /([bdfglmnprt])\1$/u.test(stem) ? [stem, stem.slice(0, -1)] : [stem];
export function englishReading(word: string): EnglishReading | undefined {
  const w = word.toLowerCase();
  const listed = irregular.get(w);
  if (listed) return listed;
  for (const [end, put, forms] of [
    [/ied$/u, "y", ["past", "participle"]],
    [/ed$/u, "", ["past", "participle"]],
    [/ed$/u, "e", ["past", "participle"]],
    [/ying$/u, "ie", ["ing"]],
    [/ing$/u, "", ["ing"]],
    [/ing$/u, "e", ["ing"]],
    [/ies$/u, "y", ["present"]],
    [/es$/u, "", ["present"]],
    [/s$/u, "", ["present"]],
  ] as const) {
    if (!end.test(w)) continue;
    for (const stem of undouble(w.replace(end, "")))
      if (bases.has(stem + put))
        return { verb: stem + put, forms: new Set<EnglishForm>(forms) };
  }
  if (bases.has(w)) return { verb: w, forms: new Set(["base"]) };
  // watered, housing: many nouns are verbs too, and only these two forms of
  // them are certain to be one.
  if (!/(?:ed|ing)$/u.test(w) || w.length < 5 || noVerb.has(w)) return;
  const ending = w.endsWith("ed") ? "ed" : "ing";
  const rest = w.slice(0, -ending.length);
  const verb = [...undouble(rest).reverse(), rest + "e"].find((stem) =>
    knownWord("en", stem),
  );
  return verb && /[aeiouy]/u.test(rest)
    ? {
        verb,
        forms: new Set<EnglishForm>(
          ending === "ed" ? ["past", "participle"] : ["ing"],
        ),
      }
    : undefined;
}
const noVerb = new Set(
  "evening morning wedding ceiling during nothing something anything everything sibling darling pudding clothing shilling herring sterling lightning talented gifted bearded wicked naked sacred hundred kindred beloved aged".split(
    " ",
  ),
);
/**
 * Both words as forms of one verb. water, watered: next to a certain form the
 * noun is read as the verb.
 */
export function englishForms(a: string, b: string) {
  const x = englishReading(a),
    y = englishReading(b);
  const same = (word: string, verb: string): EnglishReading | undefined =>
    word.toLowerCase() === verb
      ? { verb, forms: new Set(["base"]) }
      : new RegExp(`^${verb.replace(/y$/u, "(?:y|ie)")}e?s$`, "u").test(
            word.toLowerCase(),
          )
        ? { verb, forms: new Set(["present"]) }
        : undefined;
  return [x ?? (y && same(a, y.verb)), y ?? (x && same(b, x.verb))] as const;
}
/** base, present (-s), past, participle or ing; undefined for no verb. */
export const englishVerb = (
  word: string,
): ReadonlySet<EnglishForm> | undefined => englishReading(word)?.forms;
