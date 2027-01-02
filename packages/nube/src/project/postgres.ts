/**
 * A span for each query `pg` sends. Workers traces have one for D1, KV and R2, and for Postgres only that of
 * its connection.
 */
import { safeErrorName } from '../core/observability/diagnostics';
import { annotateSpan, inSpan } from '../core/observability/telemetry';

/** What `pg` answers to a statement, as far as a span counts it. */
interface Answer {
  readonly rows: readonly unknown[];
  /** The columns it answers with: none for a write that returns nothing. */
  readonly fields: readonly unknown[];
}
type Reply = (error: unknown, answer?: Answer | Answer[]) => void;
/** A `pg` client's class. */
interface ClientClass {
  /** What its clients share. */
  readonly prototype: {
    /** Sends a query, for a promise or a callback. */
    query: (...given: never[]) => unknown;
  };
}

/** The text a statement holds, its comments among it: a person's name can be in any. */
const TEXT =
  /--.*|\/\*[^]*?(?:\*\/|$)|\be'(?:\\[^]|[^'\\])*(?:'|$)|'[^']*(?:'|$)|\$([a-z_]\w*)?\$[^]*?(?:\$\1\$|$)/giv;
const TABLE =
  /(?:\b(?:from|join|into)|^\s*update)\s+(?:only\s+)?(?!lateral\b)((?:"[^"]+"|[a-z_]\w*)(?:\.(?:"[^"]+"|[a-z_]\w*))*)/giv;

/** What a query does and the tables it names, `SELECT notes authors`: never a value, which its text may hold. */
export const querySummary = (sql: string): string => {
  const words = sql
    .replaceAll(TEXT, '')
    .split(';')
    .flatMap((statement) => {
      const [command] = /[a-z]+/iv.exec(statement) ?? [];
      const tables = [...statement.matchAll(TABLE)].map(([, table = '']) => table.replaceAll('"', ''));
      return command ? [command.toUpperCase(), ...new Set(tables)] : [];
    });
  return words.join(' ').slice(0, 255);
};

/** The name of a constraint, as a migration wrote it. */
const CONSTRAINT = /^[a-z_]\w{0,62}$/iv;

/**
 * Sends a query and tells its span how many rows came, or the code Postgres refused it with and the
 * constraint it broke. One that never reached Postgres has its error's class. The message may hold data.
 */
const observed = async (send: () => Promise<Answer | Answer[]>): Promise<Answer | Answer[]> => {
  try {
    const answer = await send();
    const returning = [answer].flat().filter(({ fields }) => fields.length);
    if (returning.length > 0) {
      const count = returning.reduce((total, { rows }) => total + rows.length, 0);
      annotateSpan({ attributes: { 'db.response.returned_rows': count } });
    }
    return answer;
  } catch (error) {
    const { code, constraint } = error as { code?: unknown; constraint?: unknown };
    const type = typeof code === 'string' ? code : safeErrorName(error);
    const broken = typeof constraint === 'string' && CONSTRAINT.test(constraint) ? constraint : undefined;
    annotateSpan({ attributes: { 'error.type': type, 'db.constraint': broken }, error: type });
    throw error;
  }
};

/** Tells a pool, which asks with a callback, what a query answered. */
const tell = async (reply: Reply, answer: Promise<Answer | Answer[]>): Promise<void> => {
  let found: Answer | Answer[];
  try {
    found = await answer;
  } catch (error) {
    reply(error);
    return;
  }
  reply(null, found);
};

/** Gives each query of `pg`'s clients a span, also those of a pool and of Drizzle, which go through them. */
export const tracePostgres = ({ prototype }: ClientClass): void => {
  const send = prototype.query as (...given: unknown[]) => unknown;
  Object.assign(prototype, {
    query(this: ClientClass['prototype'], ...given: unknown[]) {
      const [statement, ...rest] = given;
      const { text, submit, callback } = (
        typeof statement === 'string' ? { text: statement } : (statement ?? {})
      ) as { text?: unknown; submit?: unknown; callback?: unknown };
      // A cursor reads its rows later, one page at a time, and sends itself.
      if (typeof text !== 'string' || submit || callback) {
        return send.apply(this, given);
      }
      const reply = rest.find((argument) => typeof argument === 'function') as Reply | undefined;
      const parameters = rest.filter((argument) => argument !== reply);
      const summary = querySummary(text);
      const answer = inSpan(
        summary,
        async () => await observed(() => send.call(this, statement, ...parameters) as Promise<Answer>),
        { 'db.system.name': 'postgresql', 'db.query.summary': summary },
      );
      if (!reply) {
        return answer;
      }
      void tell(reply, answer);
      return undefined;
    },
  });
};
