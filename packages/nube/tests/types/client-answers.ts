/** What a page reads: an answer follows what its `expand` asks, and a list is its items. */
import {
  MutationCache,
  QueryClient,
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { expectTypeOf } from 'vite-plus/test';

import {
  defineHandler,
  defineId,
  Deleted,
  Expand,
  Expandable,
  List,
  ListQuery,
  Moment,
  SearchQuery,
  SearchResult,
  t,
} from '../../src';
import type { ClientRoute } from '../../src/client';
import { refreshAfterWrite } from '../../src/client';

const NoteId = defineId('note');
const AuthorId = defineId('author');
const TeamId = defineId('team');
const Team = t.Object({ id: TeamId.schema, object: TeamId.object, label: t.String() }, { $id: 'Team' });
const Author = t.Object(
  { id: AuthorId.schema, object: AuthorId.object, fullName: t.String(), team: Expandable(TeamId, Team) },
  { $id: 'Author' }
);
const Note = t.Object(
  {
    id: NoteId.schema,
    object: NoteId.object,
    author: Expandable(AuthorId, Author),
    reviewer: t.Optional(Expandable(AuthorId, t.Union([Author, Deleted(AuthorId)]))),
    readers: t.Array(Expandable(AuthorId, Author)),
    team: Expandable(TeamId, Team),
    views: t.Optional(t.Integer()),
  },
  { $id: 'Note' }
);
type AuthorId = `author_${string}`;
type TeamId = `team_${string}`;
interface Team {
  id: TeamId;
  object: 'team';
  label: string;
}
interface Author {
  id: AuthorId;
  object: 'author';
  fullName: string;
  team: TeamId | Team;
}

const paths = { author: false, 'author.team': false, reviewer: false, readers: false, views: false } as const;
const getNote = defineHandler({
  description: 'Read a note.',
  permissions: false,
  input: { noteId: NoteId.schema, expand: Expand(paths) },
  output: Note,
  handler: () => {
    throw new Error('Never called.');
  },
});
const listNotes = defineHandler({
  description: 'List the notes.',
  permissions: false,
  input: ListQuery(NoteId, { pinned: t.Optional(t.Boolean()), expand: Expand({ 'data.author': false }) }),
  output: List(Note),
  handler: () => {
    throw new Error('Never called.');
  },
});
const searchNotes = defineHandler({
  description: 'Search the notes.',
  permissions: false,
  input: SearchQuery({ createdAt: Moment }, { expand: Expand({ totalCount: false }) }),
  output: SearchResult(Note),
  handler: () => {
    throw new Error('Never called.');
  },
});
const listTeams = defineHandler({
  description: 'List the teams.',
  permissions: false,
  input: ListQuery(TeamId),
  output: List(Team),
  handler: () => {
    throw new Error('Never called.');
  },
});

interface Described<Name extends string, Input, Effect extends string> {
  name: Name;
  method: 'GET';
  path: Effect extends 'read' ? '/v1/notes' : '/v1/notes/{noteId}';
  input: Input;
  invalidates: readonly [];
  errors: readonly ['NOTE_LOST'];
  effect: Effect;
}
interface Expands<Path extends string> {
  readonly type: 'array';
  readonly items: { readonly enum: readonly Path[] };
  readonly 'x-expand': Readonly<Record<Path, false>>;
  readonly default: readonly [];
}
interface Paged {
  readonly limit: { readonly type: 'integer'; readonly maximum: 100; readonly default: 10 };
}
interface Rules<Fields> {
  readonly properties: Fields;
}
type GetInput = Rules<{ noteId: { type: 'string' }; expand: Expands<keyof typeof paths> }>;
declare const api: {
  notes: {
    queryKey: readonly ['notes'];
    get: ClientRoute<typeof getNote, Described<'getNote', GetInput, 'read'>>['method'];
    list: ClientRoute<
      typeof listNotes,
      Described<'listNotes', Rules<Paged & { expand: Expands<'data.author'> }>, 'read'>
    >['method'];
    search: ClientRoute<
      typeof searchNotes,
      Described<'searchNotes', Rules<Paged & { expand: Expands<'totalCount'> }>, 'read'>
    >['method'];
    change: ClientRoute<typeof getNote, Described<'changeNote', GetInput, 'write'>>['method'];
  };
  teams: { list: ClientRoute<typeof listTeams, Described<'listTeams', Rules<Paged>, 'read'>>['method'] };
};
declare const may: boolean;
const noteId = NoteId.create();
const queryClient = new QueryClient({ mutationCache: new MutationCache({ onSettled: refreshAfterWrite }) });

/** What a relation is, by what each call asks. */
export const answers = async () => {
  const bare = await api.notes.get({ noteId });
  expectTypeOf(bare.author).toEqualTypeOf<AuthorId>();
  expectTypeOf(bare.reviewer).toEqualTypeOf<AuthorId | undefined>();
  expectTypeOf(bare.readers).toEqualTypeOf<AuthorId[]>();
  expectTypeOf(bare.views).toEqualTypeOf<number | undefined>();
  // The route takes no `team`, so only the service knows which of them comes.
  expectTypeOf(bare.team).toEqualTypeOf<TeamId | Team>();

  const whole = await api.notes.get({ noteId, expand: ['author', 'reviewer', 'readers', 'views'] });
  expectTypeOf(whole.author.fullName).toBeString();
  expectTypeOf(whole.author.team).toEqualTypeOf<TeamId>();
  // Asked for, and still of nobody, or of somebody who is gone.
  expectTypeOf(whole.reviewer).toEqualTypeOf<
    Author | { id: AuthorId; object: 'author'; deleted: true } | undefined
  >();
  expectTypeOf(whole.readers[0]?.fullName).toEqualTypeOf<string | undefined>();
  expectTypeOf(whole.views).toBeNumber();

  const below = await api.notes.get({ noteId, expand: ['author', 'author.team'] });
  expectTypeOf(below.author.team.label).toBeString();

  const maybe = await api.notes.get({ noteId, expand: [may && 'author', 'readers'] });
  expectTypeOf(maybe.author).toExtend<AuthorId | Author>();
  // @ts-expect-error -- a person who may not read authors gets the id.
  void maybe.author.fullName;
  expectTypeOf(maybe.readers[0]?.fullName).toEqualTypeOf<string | undefined>();

  const either = await api.notes.get({ noteId, expand: may ? ['author'] : undefined });
  // @ts-expect-error -- one of the two choices asks for nothing.
  void either.author.fullName;
  const one = await api.notes.get({ noteId, expand: [may ? 'author' : 'readers'] });
  // @ts-expect-error -- it asks for one of them, and nobody knows which.
  void one.author.fullName;
  const listed: ('author' | 'readers')[] = ['author'];
  const several = await api.notes.get({ noteId, expand: listed });
  // @ts-expect-error -- a list made elsewhere may be empty.
  void several.author.fullName;
  expectTypeOf(several.reviewer).toEqualTypeOf<AuthorId | undefined>();
};

/** What a call refuses, at the field that is wrong. */
export const refusals = async () => {
  // @ts-expect-error -- the route does not take that path.
  await api.notes.get({ noteId, expand: ['team'] });
  // @ts-expect-error -- nor beside one it takes.
  await api.notes.get({ noteId, expand: ['author', may && 'team'] });
  // @ts-expect-error -- it has no such field.
  await api.notes.get({ noteId, colour: 'red' });
  // @ts-expect-error -- the id is still required.
  await api.notes.get({ expand: ['author'] });
  // @ts-expect-error -- the pages fill it.
  api.notes.list.infiniteQueryOptions({ startingAfter: noteId });
  // @ts-expect-error -- one note has no pages.
  void api.notes.get.infiniteQueryOptions;
};

/** The queries of one note and of a list, in the hooks and in a loader. */
export const Page = () => {
  const { data: note } = useSuspenseQuery(api.notes.get.queryOptions({ noteId, expand: ['author'] }));
  expectTypeOf(note.author.fullName).toBeString();
  const waiting = useQuery(api.notes.get.queryOptions(may ? { noteId, expand: ['author'] } : skipToken));
  expectTypeOf(waiting.data?.author.fullName).toEqualTypeOf<string | undefined>();
  expectTypeOf(waiting.error?.code).toExtend<string | undefined>();

  const { data: teams } = useSuspenseInfiniteQuery(api.teams.list.infiniteQueryOptions({ limit: 50 }));
  expectTypeOf(teams).toEqualTypeOf<Team[]>();
  const notes = useInfiniteQuery(
    api.notes.list.infiniteQueryOptions({ pinned: true, expand: ['data.author'] })
  );
  expectTypeOf(notes.data?.[0]?.author.fullName).toEqualTypeOf<string | undefined>();
  const later = useInfiniteQuery(api.teams.list.infiniteQueryOptions(may ? {} : skipToken));
  expectTypeOf(later.data).toEqualTypeOf<Team[] | undefined>();
  // @ts-expect-error -- a component that suspends always asks.
  useSuspenseInfiniteQuery(api.teams.list.infiniteQueryOptions(may ? {} : skipToken));

  const { data: every } = useSuspenseQuery(
    api.notes.list.allQueryOptions({ expand: [may && 'data.author'] })
  );
  expectTypeOf(every[0]?.readers).toEqualTypeOf<(AuthorId | Author)[] | undefined>();
  const all = useQuery(api.teams.list.allQueryOptions(may ? {} : skipToken));
  expectTypeOf(all.data).toEqualTypeOf<Team[] | undefined>();

  const total = useInfiniteQuery({
    ...api.notes.search.infiniteQueryOptions({ query: '', expand: ['totalCount'] }),
    select: ({ pages }) => pages[0]?.totalCount,
  });
  expectTypeOf(total.data).toEqualTypeOf<number | undefined>();

  const { mutate } = useMutation({
    ...api.notes.change.mutationOptions(),
    onSuccess: ({ author }) => author,
  });
  mutate({ noteId, expand: [may && 'author'] });
};

/** What a loader and a click ask. */
export const outsideHooks = async () => {
  const note = await queryClient.query({
    ...api.notes.get.queryOptions({ noteId, expand: ['author'] }),
    staleTime: 'static',
  });
  expectTypeOf(note.author.fullName).toBeString();
  const teams = await queryClient.infiniteQuery({ ...api.teams.list.infiniteQueryOptions({}), pages: 3 });
  expectTypeOf(teams).toEqualTypeOf<Team[]>();
  expectTypeOf(await queryClient.query(api.teams.list.allQueryOptions({}))).toEqualTypeOf<Team[]>();
};

type Taken = ClientRoute<typeof getNote, Described<'getNote', GetInput, 'write'>>['input'];
expectTypeOf<Taken['expand']>().toEqualTypeOf<readonly (keyof typeof paths | false)[] | undefined>();
