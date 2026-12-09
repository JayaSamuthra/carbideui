/**
 * docs-api.mjs
 *
 * Extracts the public API (components, directives, injectables) of the library
 * from its TypeScript source, starting at `src/public-api.ts`.
 * Shared by `docs-gen.mjs` (skeleton generator) and `docs-check.mjs` (drift check).
 */
import { createRequire } from 'module';
import { resolve } from 'path';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const ROOT = resolve(import.meta.dirname, '..');
const LIB = resolve(ROOT, 'projects/carbideui');

const SIGNAL_INPUTS = new Set(['input', 'model']);

/** `NgccDatePickerCalendar` -> `date-picker-calendar` */
export function toDocName(className) {
  return className
    .replace(/^Ngcc/, '')
    .replace(/(Component|Directive)$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();
}

function decoratorOf(node, name) {
  return (ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []) : []).find(
    (d) => ts.isCallExpression(d.expression) && d.expression.expression.getText() === name,
  );
}

function objectProp(obj, key) {
  if (!obj || !ts.isObjectLiteralExpression(obj)) return undefined;
  return obj.properties.find((p) => p.name && p.name.getText() === key);
}

function str(node) {
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined;
}

const clean = (s) => s.replace(/\s+/g, ' ').trim();

/** Render a type, expanding unions of aliases/literals so docs show the real values. */
function typeText(checker, type, node, fmt, declared) {
  if (type.isUnion()) {
    // Very large literal unions (e.g. the icon name list) read better as their alias.
    const big = type.types.filter((t) => t.isStringLiteral()).length > 12;
    if (big && declared) return clean(declared);
    const parts = [];
    let hasTrue = false;
    let hasFalse = false;
    for (const t of type.types) {
      const text = checker.typeToString(t, node, fmt);
      if (text === 'true') hasTrue = true;
      else if (text === 'false') hasFalse = true;
      else parts.push(text);
    }
    if (hasTrue && hasFalse) parts.push('boolean');
    else if (hasTrue) parts.push('true');
    else if (hasFalse) parts.push('false');
    // keep `undefined`/`null` last for readability
    parts.sort((a, b) => Number(['undefined', 'null'].includes(a)) - Number(['undefined', 'null'].includes(b)));
    return clean([...new Set(parts)].join(' | ').replace(/"([^"]*)"/g, "'$1'"));
  }
  return clean(checker.typeToString(type, node, fmt)).replace(/"([^"]*)"/g, "'$1'");
}

function jsDoc(node) {
  const doc = ts.getJSDocCommentsAndTags(node).find((d) => ts.isJSDoc(d));
  return doc && typeof doc.comment === 'string' ? clean(doc.comment) : '';
}

/** Members of a class including those inherited from base classes (derived members win). */
function allMembers(checker, decl, seenNames = new Set()) {
  const own = decl.members.filter((m) => m.name && !seenNames.has(m.name.getText()));
  own.forEach((m) => seenNames.add(m.name.getText()));
  const ext = decl.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0];
  if (!ext) return own;
  let sym = checker.getSymbolAtLocation(ext.expression);
  if (sym && sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
  const base = sym?.declarations?.find(ts.isClassDeclaration);
  return base ? [...own, ...allMembers(checker, base, seenNames)] : own;
}

export function extractApi() {
  const cfg = ts.readConfigFile(resolve(LIB, 'tsconfig.lib.json'), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, LIB);
  const entry = resolve(LIB, 'src/public-api.ts');
  const program = ts.createProgram([entry], parsed.options);
  const checker = program.getTypeChecker();
  const fmt = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
  const exported = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(entry)));

  const out = [];
  const seen = new Set();
  for (const sym of exported) {
    const real = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
    const decl = real.declarations?.find(ts.isClassDeclaration);
    if (!decl || seen.has(decl)) continue;
    const comp = decoratorOf(decl, 'Component');
    const dir = decoratorOf(decl, 'Directive');
    const inj = decoratorOf(decl, 'Injectable');
    const kind = comp ? 'component' : dir ? 'directive' : inj ? 'service' : null;
    if (!kind) continue;
    seen.add(decl);

    const meta = (comp ?? dir)?.expression.arguments[0];
    const selector = str(objectProp(meta, 'selector')?.initializer);
    const inputs = [];
    const outputs = [];

    for (const m of allMembers(checker, decl)) {
      if (!ts.isPropertyDeclaration(m) && !ts.isSetAccessor(m) && !ts.isGetAccessor(m)) continue;
      if (!m.name || ts.isPrivateIdentifier(m.name)) continue;
      const name = m.name.getText();
      const init = ts.isPropertyDeclaration(m) ? m.initializer : undefined;
      const description = jsDoc(m);

      // --- decorator inputs / outputs
      const inDec = decoratorOf(m, 'Input');
      const outDec = decoratorOf(m, 'Output');
      if (inDec) {
        const arg = inDec.expression.arguments[0];
        const alias = str(arg) ?? str(objectProp(arg, 'alias')?.initializer);
        const required = objectProp(arg, 'required')?.initializer?.getText() === 'true';
        const type = ts.isSetAccessor(m)
          ? typeText(checker, checker.getTypeAtLocation(m.parameters[0]), m, fmt, m.parameters[0].type?.getText())
          : ts.isGetAccessor(m)
          ? typeText(checker, checker.getTypeFromTypeNode(m.type ?? ts.factory.createKeywordTypeNode(ts.SyntaxKind.UnknownKeyword)), m, fmt, m.type?.getText())
          : typeText(checker, checker.getTypeAtLocation(m), m, fmt, m.type?.getText());
        inputs.push({ name: alias ?? name, member: name, type, default: init ? clean(init.getText()) : undefined, required, description, source: 'decorator' });
        continue;
      }
      if (outDec) {
        const arg = outDec.expression.arguments[0];
        const t = clean(checker.typeToString(checker.getTypeAtLocation(m), m, fmt));
        outputs.push({ name: str(arg) ?? name, type: t.replace(/^(EventEmitter|OutputEmitterRef)</, '').replace(/>$/, ''), description });
        continue;
      }

      // --- signal APIs
      if (init && ts.isCallExpression(init)) {
        const callee = init.expression.getText(); // input | input.required | model | output | ...
        const base = callee.split('.')[0];
        const isRequired = callee.endsWith('.required');
        if (SIGNAL_INPUTS.has(base) || base === 'output') {
          const t = checker.getTypeAtLocation(m);
          const targ = checker.getTypeArguments?.(t)?.[0];
          const typeStr = targ ? typeText(checker, targ, m, fmt, init.typeArguments?.[0]?.getText()) : 'unknown';
          const args = init.arguments;
          const opts = args[isRequired ? 0 : 1];
          const alias = str(objectProp(opts, 'alias')?.initializer);
          if (base === 'output') {
            outputs.push({ name: alias ?? name, type: typeStr, description });
          } else {
            const def = !isRequired && args[0] && !(ts.isObjectLiteralExpression(args[0]) && args.length === 1 && false) ? clean(args[0].getText()) : undefined;
            inputs.push({ name: alias ?? name, member: name, type: typeStr, default: def, required: isRequired, description, source: base });
            if (base === 'model') outputs.push({ name: `${alias ?? name}Change`, type: typeStr, description: `Two-way binding for \`${alias ?? name}\`.` });
          }
        }
      }
    }

    const members = [];
    if (kind === 'service') {
      for (const m of decl.members) {
        if (!m.name || ts.isPrivateIdentifier(m.name) || ts.isConstructorDeclaration(m)) continue;
        if (!(ts.isPropertyDeclaration(m) || ts.isMethodDeclaration(m) || ts.isGetAccessor(m))) continue;
        const mods = ts.getCombinedModifierFlags(m);
        if (mods & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) continue;
        const name = m.name.getText();
        if (name.startsWith('_') || name.startsWith('ng')) continue;
        const sig = ts.isMethodDeclaration(m)
          ? clean(checker.signatureToString(checker.getSignatureFromDeclaration(m), m, fmt))
          : typeText(checker, checker.getTypeAtLocation(m), m, fmt);
        members.push({ name, kind: ts.isMethodDeclaration(m) ? 'method' : 'property', type: sig, description: jsDoc(m) });
      }
    }

    out.push({
      className: real.name,
      members,
      kind,
      selector,
      docName: toDocName(real.name),
      file: decl.getSourceFile().fileName.replace(ROOT + '/', ''),
      description: jsDoc(decl),
      inputs,
      outputs,
    });
  }
  return out.sort((a, b) => a.className.localeCompare(b.className));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const api = extractApi();
  console.log(JSON.stringify(api, null, 2));
}
