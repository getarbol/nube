import { PayerDocument } from '@arbol-ai/nube';
import type { Context, Static } from '@arbol-ai/nube';
import { UpstreamError } from '@arbol-ai/nube/fetch';
import { portalSession } from '@arbol-ai/nube/portal';

import { askPortal } from '#lib/invented-portal';

/** The documents that the portal looks for. */
export const Document = PayerDocument(['CC', 'CE', 'CN', 'PA', 'PE', 'PT', 'RC', 'TI']);
export type Document = Static<typeof Document>;

/** How entering the portal can fail, besides a portal that does not answer. Each route lists them. */
export const PORTAL_ERRORS = ['PROVIDER_PROTOCOL_CHANGED'] as const;
/** What a function of the portal receives: who asks, with the bindings and those errors. */
export type PortalContext = Context<(typeof PORTAL_ERRORS)[number]>;

/** What the portal shows, title by title, as it writes it. */
export type Sheet = Readonly<Record<string, string>>;

/** The lists of each article of a page. */
const readArticles = async (html: string): Promise<Sheet[][]> => {
  const articles: Record<string, string>[][] = [];
  let title = '';
  const page = new HTMLRewriter()
    .on('article', { element: () => void articles.push([]) })
    .on('article dl', { element: () => void articles.at(-1)?.push({}) })
    .on('article dt', {
      element() {
        title = '';
      },
      text({ text }) {
        title += text;
      },
    })
    .on('article dd', {
      element() {
        Object.assign(articles.at(-1)?.at(-1) ?? {}, { [title]: '' });
      },
      text({ text }) {
        const sheet = articles.at(-1)?.at(-1) ?? {};
        sheet[title] += text;
      },
    });
  await page.transform(new Response(html)).text();
  return articles;
};

/** What a page of the portal shows for a document: none when it says that it found nothing. */
export const searchPortal = async (
  { errors }: PortalContext,
  path: string,
  { documentType, documentNumber }: Document,
): Promise<Sheet[][]> => {
  // This portal is invented, and answers here. One on the Internet needs no `fetch`.
  const { visit } = portalSession({ origin: 'https://portal.payer.example', fetch: askPortal });
  const { status, text } = await visit(
    `${path}?${new URLSearchParams({ tipo: documentType, numero: documentNumber })}`,
  );
  if (status !== 200) {
    throw new UpstreamError('refused', { method: 'GET', status });
  }
  const articles = await readArticles(text);
  // Nobody is what the portal says, and never what a page that changed leaves out.
  if (articles.length === 0 && !text.includes('Sin resultados')) {
    throw errors.PROVIDER_PROTOCOL_CHANGED();
  }
  return articles;
};

/** What the portal says of a person, or undefined when it says that it knows nobody with that document. */
export const readAffiliate = async (
  context: PortalContext,
  document: Document,
): Promise<Sheet | undefined> => {
  const [affiliate] = await searchPortal(context, '/afiliados', document);
  return affiliate?.[0];
};
