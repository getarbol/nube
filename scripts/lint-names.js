/**
 * A lint rule of this repository alone. `whole-names`: the name of a function says what it does or makes by
 * itself. One that ends in a preposition, such as `linesOf` or `clientFor`, is half a sentence, and its
 * reader looks for the other half in the arguments.
 */

/** The prepositions that leave a name waiting for the next word. */
const HALF =
  /[a-z](?:Of|Off|In|Into|On|At|By|For|From|To|With|Within|Without|Beside|Under|Over|As|Between|Against)$/v;
/** Names that end in one and are whole: a verb of two words, and what the package already publishes. */
const WHOLE = /(?:[sS]ignIn|^handOver|^referenceTo)$/v;

const FUNCTION = /^(?:ArrowFunctionExpression|FunctionExpression)$/v;

const wholeNames = {
  meta: {
    type: 'suggestion',
    messages: {
      half: "'{{name}}' stops at a preposition. Say what it does or makes: readLines, not linesOf; findClient, not clientFor.",
    },
  },
  create: (context) => {
    const refuseHalfName = (id) => {
      if (id?.type === 'Identifier' && HALF.test(id.name) && !WHOLE.test(id.name)) {
        context.report({ node: id, messageId: 'half', data: { name: id.name } });
      }
    };
    return {
      FunctionDeclaration: ({ id }) => refuseHalfName(id),
      VariableDeclarator: ({ id, init }) => init && FUNCTION.test(init.type) && refuseHalfName(id),
    };
  },
};

const plugin = { meta: { name: 'repository' }, rules: { 'whole-names': wholeNames } };

export default plugin;
