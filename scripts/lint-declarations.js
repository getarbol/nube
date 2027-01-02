/**
 * A lint rule of this repository alone. `documented-members`: each field a developer writes or reads has a
 * doc comment, since that is what an editor shows of it. `scripts/lint-declarations.toml` runs it over the
 * built declarations, which hold what the entries export and the types those lead to, and nothing else.
 */

/** Types whose fields another one describes: a TypeBox schema has a `description`, and a failure its catalog. */
const DESCRIBED_ELSEWHERE = /^(?:T[A-Z]\w*|Type|Failure|ReturnType)\b/v;

/** The doc comment just before a node, if it has one. */
const readDocComment = (context, node) => {
  const comment = context.sourceCode.getCommentsBefore(node).at(-1);
  return comment?.value.startsWith('*') ? comment.value : undefined;
};

/** The statements that name what a module holds. */
const DECLARATION =
  /^(?:TSInterfaceDeclaration|TSTypeAliasDeclaration|ClassDeclaration|TSDeclareFunction|VariableDeclaration)$/v;

/**
 * The declaration that states a field, or undefined when nobody wrote it there: TypeScript infers the type of
 * a constant, all but the parameters of a function, and a conditional type has patterns.
 */
const findDeclaration = (context, node) => {
  const ancestors = context.sourceCode.getAncestors(node);
  const index = ancestors.findLastIndex(({ type }) => DECLARATION.test(type));
  const around = [...ancestors.slice(index + 1), node];
  const isParameter = around.some(
    ({ type, params }, at) => type === 'TSFunctionType' && params.includes(around[at + 1]),
  );
  const isUnwritten = around.some(
    (parent) =>
      parent.type === 'TSConditionalType' ||
      (parent.type === 'VariableDeclarator' && !isParameter) ||
      (/^TS(?:TypeReference|InterfaceHeritage)$/v.test(parent.type) &&
        DESCRIBED_ELSEWHERE.test(context.sourceCode.getText(parent))),
  );
  if (isUnwritten) {
    return undefined;
  }
  return ancestors[index - 1]?.type === 'ExportNamedDeclaration' ? ancestors[index - 1] : ancestors[index];
};

/**
 * A field that needs no words: one a type forbids or empties, one with a single value, a schema library's or
 * a private one.
 */
const isPlain = ({ accessibility, computed, key, typeAnnotation }) =>
  accessibility === 'private' ||
  computed ||
  key?.type === 'PrivateIdentifier' ||
  String(key?.value ?? '').startsWith('~') ||
  /^TS(?:NeverKeyword|NullKeyword|LiteralType)$/v.test(typeAnnotation?.typeAnnotation?.type);

const documentedMembers = {
  meta: {
    type: 'suggestion',
    messages: { missing: 'Say what {{name}} is in a doc comment: an editor shows it to whoever uses it.' },
  },
  create: (context) => {
    const checkField = (node) => {
      if (readDocComment(context, node) || isPlain(node)) {
        return;
      }
      const declaration = findDeclaration(context, node);
      // The page `@see` names describes the fields of a standard, such as the keywords of JSON Schema.
      if (declaration && !/@see https:/v.test(readDocComment(context, declaration) ?? '')) {
        const name = node.key?.name ?? node.key?.value ?? 'this field';
        context.report({ node: node.key ?? node, messageId: 'missing', data: { name } });
      }
    };
    return {
      TSPropertySignature: checkField,
      TSMethodSignature: checkField,
      PropertyDefinition: checkField,
      TSAbstractPropertyDefinition: checkField,
    };
  },
};

const plugin = { meta: { name: 'repository' }, rules: { 'documented-members': documentedMembers } };

export default plugin;
