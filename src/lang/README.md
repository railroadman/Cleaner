# Languages

The game is written in Russian; each file here translates it into one language.

To add a language:

1. Copy `en.json` to `<code>.json`, where `<code>` is the two-letter browser code (`pt`, `pl`, `uk`).
2. Set `name` to the name shown in the language list and translate the values in `words`. Keep the Russian keys as they are.
3. Run `node build.cjs`.

`{}` in a key stands for a changing part (a number or a name) and must also be in the value.
If the order of the parts differs, write `{0}`, `{1}`.
A key missing in a language is shown in English; a text missing in `en.json` too stays Russian, so add new game texts there first.
