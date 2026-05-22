/**
 * @file FHIR Shorthand (FSH) grammar for tree-sitter
 * @author Sergej Suskov
 * @license MIT
 *
 * Ported from the official ANTLR grammar (FSH.g4 / FSHLexer.g4) on the SUSHI
 * `master` branch — FHIR Shorthand 3.0.0.
 * https://github.com/FHIR/sushi/tree/master/antlr/src/main/antlr
 *
 * Deliberate departures from the ANTLR grammar:
 *  - Declaration keywords the ANTLR lexer writes as `'Word' WS* ':'` are matched
 *    here as the literal `Word:` — whitespace is required *after* the colon
 *    (`Profile: Foo`), never before. Real FSH always writes them this way.
 *  - `Reference(...)`, `CodeableReference(...)` and `Canonical(...)` are single
 *    tokens with a simplified parenthesised body, mirroring the ANTLR lexer.
 *  - Parameterised RuleSet / insert references fold their `(...)` argument list
 *    into the reference token rather than using ANTLR lexer modes.
 *  - The comma is excluded from identifier tokens. FSH uses it only as a list
 *    separator (Context:, Characteristics:), never inside a name, so this lets
 *    those lists parse without ANTLR-style lexer modes.
 *
 * Identifier-like tokens use maximal munch, so a keyword can never be matched
 * inside a longer identifier (e.g. `MetaSourceProfile`).
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// FSH whitespace: space, tab, CR, LF, form-feed, non-breaking space.
const WS_CLASS = /[ \t\r\n\f ]/;
// An identifier run: any non-whitespace, non-comma character.
const NONWS = /[^ \t\r\n\f ,]+/;

/** one or more `rule`, separated by commas */
function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)));
}

/** one or more `rule`, separated by the `and` keyword */
function andSep1(rule) {
  return seq(rule, repeat(seq('and', rule)));
}

module.exports = grammar({
  name: 'fsh',

  extras: $ => [
    WS_CLASS,
    $.comment,
  ],

  conflicts: $ => [
    // `valueset A and ...` — GLR decides by lookahead whether `and` continues
    // the valueset list or begins the trailing `and system`.
    [$.vs_from_valueset],
  ],

  rules: {
    doc: $ => repeat($._entity),

    _entity: $ => choice(
      $.alias,
      $.profile,
      $.extension,
      $.logical,
      $.resource,
      $.instance,
      $.invariant,
      $.value_set,
      $.code_system,
      $.mapping,
      $.rule_set,
    ),

    // ===================================================================
    // Entities
    // ===================================================================

    alias: $ => seq(
      'Alias:',
      field('name', $.name),
      '=',
      field('value', choice($.sequence, $.code)),
    ),

    profile: $ => seq(
      'Profile:',
      field('name', $.name),
      repeat($._sd_metadata),
      repeat($._sd_rule),
    ),

    extension: $ => seq(
      'Extension:',
      field('name', $.name),
      repeat(choice($._sd_metadata, $.context)),
      repeat($._sd_rule),
    ),

    logical: $ => seq(
      'Logical:',
      field('name', $.name),
      repeat(choice($._sd_metadata, $.characteristics)),
      repeat($._lr_rule),
    ),

    resource: $ => seq(
      'Resource:',
      field('name', $.name),
      repeat($._sd_metadata),
      repeat($._lr_rule),
    ),

    instance: $ => seq(
      'Instance:',
      field('name', $.name),
      repeat($._instance_metadata),
      repeat($._instance_rule),
    ),

    invariant: $ => seq(
      'Invariant:',
      field('name', $.name),
      repeat($._invariant_metadata),
      repeat($._invariant_rule),
    ),

    value_set: $ => seq(
      'ValueSet:',
      field('name', $.name),
      repeat($._vs_metadata),
      repeat($._vs_rule),
    ),

    code_system: $ => seq(
      'CodeSystem:',
      field('name', $.name),
      repeat($._cs_metadata),
      repeat($._cs_rule),
    ),

    mapping: $ => seq(
      'Mapping:',
      field('name', $.name),
      repeat($._mapping_metadata),
      repeat($._mapping_entity_rule),
    ),

    rule_set: $ => seq(
      'RuleSet:',
      field('name', $.ruleset_reference),
      repeat($._ruleset_rule),
    ),

    // ===================================================================
    // Metadata
    // ===================================================================

    _sd_metadata: $ => choice($.parent, $.id, $.title, $.description),
    _instance_metadata: $ => choice($.instance_of, $.title, $.description, $.usage),
    _invariant_metadata: $ => choice($.description, $.expression, $.xpath, $.severity),
    _vs_metadata: $ => choice($.id, $.title, $.description),
    _cs_metadata: $ => choice($.id, $.title, $.description),
    _mapping_metadata: $ => choice($.id, $.source, $.target, $.description, $.title),

    parent: $ => seq('Parent:', field('value', $.name)),
    id: $ => seq('Id:', field('value', $.name)),
    title: $ => seq('Title:', field('value', $.string)),
    description: $ => seq('Description:', field('value', choice($.string, $.multiline_string))),
    expression: $ => seq('Expression:', field('value', choice($.string, $.multiline_string))),
    xpath: $ => seq('XPath:', field('value', $.string)),
    severity: $ => seq('Severity:', field('value', $.code)),
    instance_of: $ => seq('InstanceOf:', field('value', $.name)),
    usage: $ => seq('Usage:', field('value', $.code)),
    source: $ => seq('Source:', field('value', $.name)),
    target: $ => seq('Target:', field('value', $.string)),
    context: $ => seq('Context:', commaSep1($._context_item)),
    characteristics: $ => seq('Characteristics:', commaSep1($.code)),

    _context_item: $ => choice($.string, $.code, $.sequence),

    // ===================================================================
    // Rules
    // ===================================================================

    _sd_rule: $ => choice(
      $.card_rule, $.flag_rule, $.value_set_rule, $.fixed_value_rule,
      $.contains_rule, $.only_rule, $.obeys_rule, $.caret_value_rule,
      $.insert_rule, $.path_rule,
    ),
    _lr_rule: $ => choice($._sd_rule, $.add_element_rule, $.add_cr_element_rule),
    _instance_rule: $ => choice($.fixed_value_rule, $.insert_rule, $.path_rule),
    _invariant_rule: $ => choice($.fixed_value_rule, $.insert_rule, $.path_rule),
    _vs_rule: $ => choice(
      $.vs_component, $.caret_value_rule, $.code_caret_value_rule,
      $.insert_rule, $.code_insert_rule,
    ),
    _cs_rule: $ => choice($.concept, $.code_caret_value_rule, $.code_insert_rule),
    _mapping_entity_rule: $ => choice($.mapping_rule, $.insert_rule, $.path_rule),
    _ruleset_rule: $ => choice(
      $._sd_rule, $.add_element_rule, $.add_cr_element_rule, $.concept,
      $.code_caret_value_rule, $.code_insert_rule, $.vs_component, $.mapping_rule,
    ),

    card_rule: $ => seq('*', field('path', $.path), $.cardinality, repeat($.flag)),

    flag_rule: $ => seq('*', field('path', $.path), repeat(seq('and', $.path)), repeat1($.flag)),

    value_set_rule: $ => seq(
      '*', field('path', $.path), 'from', field('binding', $.name), optional($.strength),
    ),

    fixed_value_rule: $ => seq(
      '*', field('path', $.path), '=', field('value', $.value), optional($.exactly),
    ),

    contains_rule: $ => seq('*', field('path', $.path), 'contains', andSep1($.item)),

    only_rule: $ => seq(
      '*', field('path', $.path), 'only', $.target_type, repeat(seq('or', $.target_type)),
    ),

    obeys_rule: $ => seq(
      '*', optional(field('path', $.path)), 'obeys', andSep1($.name),
    ),

    // Higher precedence than code_caret_value_rule: when neither a path nor a
    // leading code is present, prefer the plain form.
    caret_value_rule: $ => prec(1, seq(
      '*', optional(field('path', $.path)), $.caret_path, '=', field('value', $.value),
    )),

    code_caret_value_rule: $ => seq(
      '*', repeat($.code), $.caret_path, '=', field('value', $.value),
    ),

    mapping_rule: $ => seq(
      '*', optional(field('path', $.path)), '->',
      $.string, optional(choice($.string, $.multiline_string)), optional($.code),
    ),

    // Higher precedence than code_insert_rule for the same reason.
    insert_rule: $ => prec(1, seq(
      '*', optional(field('path', $.path)), 'insert', field('ruleset', $.ruleset_reference),
    )),

    code_insert_rule: $ => seq(
      '*', repeat($.code), 'insert', field('ruleset', $.ruleset_reference),
    ),

    path_rule: $ => seq('*', field('path', $.path)),

    add_element_rule: $ => seq(
      '*', field('path', $.path), $.cardinality, repeat($.flag),
      $.target_type, repeat(seq('or', $.target_type)),
      $.string, optional(choice($.string, $.multiline_string)),
    ),

    add_cr_element_rule: $ => seq(
      '*', field('path', $.path), $.cardinality, repeat($.flag),
      'contentReference', choice($.sequence, $.code),
      $.string, optional(choice($.string, $.multiline_string)),
    ),

    // ===================================================================
    // ValueSet components
    // ===================================================================

    vs_component: $ => seq(
      '*',
      optional(choice('include', 'exclude')),
      choice($.vs_concept_component, $.vs_filter_component),
    ),

    vs_concept_component: $ => seq($.coding, optional($.vs_component_from)),

    vs_filter_component: $ => seq(
      'codes', $.vs_component_from, optional(seq('where', $.vs_filter_list)),
    ),

    vs_component_from: $ => seq('from', choice(
      seq($.vs_from_system, optional(seq('and', $.vs_from_valueset))),
      seq($.vs_from_valueset, optional(seq('and', $.vs_from_system))),
    )),

    vs_from_system: $ => seq('system', field('system', $.name)),

    vs_from_valueset: $ => seq('valueset', andSep1(field('binding', $.name))),

    vs_filter_list: $ => andSep1($.vs_filter_definition),

    vs_filter_definition: $ => seq($.name, $.vs_filter_operator, optional($.vs_filter_value)),

    vs_filter_operator: $ => choice('=', $.sequence),

    vs_filter_value: $ => choice($.coding, 'true', 'false', $.regex, $.string),

    // ===================================================================
    // Names, paths, values
    // ===================================================================

    // ANTLR's `name`/`path` also admit bare keywords because its lexer is
    // stateless; tree-sitter's lexer only emits a keyword token where one is
    // expected, so a keyword sitting in a name/path position is lexed as a
    // `sequence` automatically.
    name: $ => choice($.sequence, $.number, $.datetime, $.time),
    path: $ => choice($.sequence, $.number, $.datetime, $.time),

    flag: $ => choice('?!', 'MS', 'SU', 'TU', 'N', 'D'),

    // ANTLR's `value` ends with `name`, which re-lists NUMBER/DATETIME/TIME
    // already enumerated above; here the name-like alternative is a bare
    // `sequence` to avoid that overlap.
    value: $ => choice(
      $.string, $.multiline_string, $.number, $.datetime, $.time,
      seq($.reference, optional($.string)),
      $.canonical, $.coding, $.quantity, $.ratio, $.bool, $.sequence,
    ),

    item: $ => seq($.name, optional(seq('named', $.name)), $.cardinality, repeat($.flag)),

    // Higher precedence than `quantity`: a bare code with no leading number
    // is a coding, not a unit-less quantity.
    coding: $ => prec(1, seq($.code, optional($.string))),

    concept: $ => seq(
      '*', repeat1($.code), optional($.string), optional(choice($.string, $.multiline_string)),
    ),

    quantity: $ => seq(optional($.number), choice($.unit, $.code), optional($.string)),

    ratio: $ => seq($.ratio_part, ':', $.ratio_part),

    ratio_part: $ => choice($.number, $.quantity),

    bool: $ => choice('true', 'false'),

    target_type: $ => choice($.name, $.reference, $.canonical, $.codeable_reference),

    // ===================================================================
    // Tokens
    // ===================================================================

    // Any non-whitespace run. Lowest precedence so dedicated tokens win ties.
    sequence: $ => token(prec(-1, NONWS)),

    number: $ => token(prec(3, /[+-]?[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/)),

    datetime: $ => token(prec(2, /[0-9]{4}(-[0-9]{2}(-[0-9]{2}(T[0-9]{2}(:[0-9]{2}(:[0-9]{2}(\.[0-9]+)?)?)?(Z|[+-][0-9]{2}:[0-9]{2})?)?)?)?/)),

    time: $ => token(prec(2, /[0-9]{2}(:[0-9]{2}(:[0-9]{2}(\.[0-9]+)?)?)?(Z|[+-][0-9]{2}:[0-9]{2})?/)),

    cardinality: $ => token(prec(2, /[0-9]*\.\.([0-9]+|\*)?/)),

    // `^ELEMENT.PATH` — a caret path setting StructureDefinition metadata.
    caret_path: $ => token(prec(2, seq('^', NONWS))),

    // `[SYSTEM]#code` or `[SYSTEM]#"coded text"`.
    code: $ => token(prec(2, seq(
      optional(/[^ \t\r\n\f ,#]+/),
      '#',
      choice(/[^ \t\r\n\f ,]+/, seq('"', /[^"]*/, '"')),
    ))),

    string: $ => token(seq('"', repeat(choice(/[^"\\]/, /\\./)), '"')),

    multiline_string: $ => token(prec(1, seq(
      '"""',
      repeat(choice(/[^"]/, /"[^"]/, /""[^"]/)),
      '"""',
    ))),

    // A UCUM unit, e.g. `'mg'`.
    unit: $ => token(seq("'", /[^'\\]*/, "'")),

    regex: $ => token(prec(2, seq(
      '/',
      choice(/[^*/\r\n\\]/, /\\./),
      repeat(choice(/[^/\r\n\\]/, /\\./)),
      '/',
    ))),

    // FHIR type constructors are single tokens with a simplified `(...)` body.
    reference: $ => token(prec(3, seq('Reference', /[ \t]*/, '(', /[^()]*/, ')'))),
    codeable_reference: $ => token(prec(3, seq('CodeableReference', /[ \t]*/, '(', /[^()]*/, ')'))),
    canonical: $ => token(prec(3, seq('Canonical', /[ \t]*/, '(', /[^()]*/, ')'))),

    // RuleSet / insert target — a plain name or `Name(arg1, arg2)`.
    ruleset_reference: $ => token(seq(
      /[^ \t\r\n\f ,(]+/,
      optional(seq('(', /[^()]*/, ')')),
    )),

    // Binding strength, e.g. `(required)`.
    strength: $ => token(seq(
      '(', /[ \t]*/, choice('example', 'preferred', 'extensible', 'required'), /[ \t]*/, ')',
    )),

    // The `(exactly)` modifier on a fixed-value rule.
    exactly: $ => token(seq('(', /[ \t]*/, 'exactly', /[ \t]*/, ')')),

    comment: $ => token(choice(
      seq('//', /[^\r\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
