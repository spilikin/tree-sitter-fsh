# tree-sitter-fsh

A [Tree-sitter](https://tree-sitter.github.io) grammar for
[FHIR Shorthand (FSH)](https://hl7.org/fhir/uv/shorthand/) **3.0.0**.

It is a faithful port of the official ANTLR grammar (`FSH.g4` / `FSHLexer.g4`)
maintained in [SUSHI](https://github.com/FHIR/sushi/tree/master/antlr/src/main/antlr),
the reference FSH compiler.

Unlike a naive port, identifier-like tokens use **maximal munch**, so a keyword
is never matched inside a longer identifier (e.g. `MetaSourceProfile` is one
token, not `MetaSource` + `Profile`).

## Building

```sh
npm install
npm run generate          # writes src/parser.c
npx tree-sitter parse examples/sample.fsh
```

`src/` is committed so downstream tools (e.g. the Zed extension) can compile the
parser without regenerating it.

## License

[MIT](LICENSE) © 2026 Sergej Suskov
