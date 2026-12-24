// Separate by syntactic use. The same spelling can belong to more than
// one group (notably als, während, seit, so, when, only and nor).
export const linkWords = {
  de: {
    reason: "weil|da|zumal|zumal da|zumal weil|umso mehr als",
    purpose: "damit|auf dass",
    time: "als|wenn|während|bevor|ehe|bis|bis dass|nachdem|seit|seitdem|sobald|solange|sooft|so oft|sowie",
    condition:
      "wenn|falls|sofern|soweit|sobald|solange|soviel|wenn auch|auch wenn|selbst wenn|sogar wenn|außer wenn|es sei denn, dass|für den Fall, dass|unter der Bedingung, dass|vorausgesetzt, dass|angenommen, dass|gesetzt den Fall, dass|je nachdem, ob",
    contrast:
      "obwohl|obgleich|obschon|obzwar|wenngleich|wenn auch|auch wenn|selbst wenn|sogar wenn|während|wohingegen|wogegen|anstatt dass|statt dass|ohne dass|außer dass|nur dass|bloß dass|ungeachtet dessen, dass",
    manner:
      "indem|dadurch, dass|insofern als|insoweit als|wie|als ob|als wenn|wie wenn|soweit|soviel|so dass|sodass|als dass",
    content:
      "dass|ob|inwieweit|inwiefern|warum|wann|wo|wohin|woher|wie|weshalb|weswegen|wieso|womit|woran|wovon|wovor|worüber|worum|worauf|wofür|wonach|worin|woraus|wobei|wozu|was|wen|wem|mit wem|für wen|wie lange|wie oft|wie viel|wie spät|wie weit",
    coordinate: "und|oder|aber|denn|sondern|doch",
    result:
      "deshalb|deswegen|daher|darum|somit|folglich|also|demnach|infolgedessen|dementsprechend|demzufolge|mithin|deshalb auch|aus diesem Grund|aus diesem Grunde|aus diesen Gründen|von daher|dadurch|damit|dafür|hierzu|dazu|andernfalls|sonst",
    contrastFront:
      "trotzdem|dennoch|jedoch|allerdings|hingegen|dagegen|demgegenüber|stattdessen|vielmehr|gleichwohl|nichtsdestotrotz|nichtsdestoweniger|immerhin|andererseits|einerseits|im Gegensatz dazu|im Gegenteil|im Unterschied dazu|dafür",
    addition:
      "außerdem|zudem|ferner|darüber hinaus|des Weiteren|ebenfalls|ebenso|auch|übrigens|zusätzlich|obendrein|daneben|insbesondere|beispielsweise|zum Beispiel|genauer gesagt|jedenfalls|tatsächlich|offenbar|leider|zum Glück|vielleicht|wahrscheinlich|natürlich|bestimmt|hoffentlich|schließlich|erstens|zweitens|drittens|insgesamt|kurzum|zum Schluss|abschließend",
    sequence:
      "zuerst|zunächst|erst|dann|danach|darauf|daraufhin|anschließend|zuletzt|schließlich|vorher|zuvor|davor|nachher|seitdem|seither|währenddessen|inzwischen|mittlerweile|gleichzeitig|unterdessen|damals|früher|heutzutage|heute|gestern|morgen|übermorgen|vorgestern|heute Morgen|heute Abend|morgen früh|später|bald|gleich|jetzt|nun|sofort|bisher|oft|manchmal|selten|immer|nie|gelegentlich|meistens|normalerweise|jeden Tag|am Wochenende|nächste Woche|letzte Woche|nach der Arbeit|nach dem Unterricht|in der Regel|hier|dort|da|draußen|drinnen|zu Hause|in der Schule|im Büro|mit dem Bus|mit dem Zug",
    question:
      "wann|warum|wo|wohin|woher|wie|wieso|weshalb|weswegen|was|wen|wem|wie lange|wie oft|wie viel|wie spät|wie weit|womit|wofür|worauf|woran|worüber|wovon|mit wem|für wen",
  },
  en: {
    sub: "when|whenever|while|whilst|before|after|until|till|once|as soon as|as long as|so long as|by the time|since|ever since|as|because|now that|given that|seeing that|considering that|in that|for fear that|so that|in order that|although|though|even though|even if|whereas|if|unless|provided|provided that|providing|providing that|assuming that|supposing|supposing that|on condition that|in case|in the event that|whether|where|wherever|as if|as though|except that",
    adverb:
      "however|nevertheless|nonetheless|still|instead|otherwise|by contrast|in contrast|on the other hand|even so|therefore|thus|consequently|as a result|accordingly|hence|for this reason|moreover|furthermore|in addition|besides|also|similarly|likewise|in fact|indeed|for example|for instance|in other words|first|firstly|second|secondly|next|then|afterwards|afterward|later|meanwhile|in the meantime|finally|eventually|in short|in conclusion|overall|today|yesterday|tomorrow|usually|sometimes",
    negative:
      "never|never before|never again|never in my life|rarely|seldom|hardly ever|scarcely ever|not once|not for a moment|at no time|at no point|in no way|on no account|under no circumstances|under no condition|by no means|on no occasion|nowhere else|nowhere|not since then|not until then|only then|only later|only afterwards|only recently|only now|only once|only in this way|only in this case|only with help|only by doing so|only by practising|only by practicing|only after the meeting|only after that|only at night|only in recent years",
    delayed: "only when|only after|only if|only once|not until|not since",
    rapid: "hardly|barely|scarcely|no sooner",
    question:
      "where|when|why|what|how|how often|how long|what time|how much|how far|who|whom|which",
  },
} as const;
