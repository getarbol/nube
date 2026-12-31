/**
 * What a route answers a page by what its `expand` asks: a related resource whole, or its id. The service
 * answers either, and here the compiler knows which, so no page has to look.
 */
/** What the contract says of a field `Expand` made: its paths. */
export type ExpandRule<Path extends string> = Readonly<Record<'x-expand', Readonly<Record<Path, unknown>>>>;
/**
 * What a page asks to expand. A `false` asks for nothing, so `can(…) && 'author'` leaves out what a person
 * may not read.
 */
export type Expanding<Path extends string> = readonly (Path | false)[];

/**
 * What a route answers when a page expands `X`: a related resource whole when it asks for it, its id when it
 * does not, and either when only the running page knows, as with `can(…) && 'author'`.
 */
export type Answer<O, Path extends string, X> = Expanded<
  O,
  Exclude<Path, LeftOut<Path, X>>,
  Exclude<Path, Named<X>>
>;
/** Whether a type is one value, and not a choice such as `false | 'author'`. */
type IsOne<T, Whole = T> = T extends unknown ? ([Whole] extends [T] ? true : false) : never;
/** The paths an `expand` asks for whatever happens. */
type Certain<X> = X extends readonly [infer First, ...infer Rest]
  ? (IsOne<First> extends true ? First : never) | Certain<Rest>
  : never;
/** The paths of `Path` that some choice of `X` may leave out. */
type LeftOut<Path, X> = X extends unknown ? Exclude<Path, Certain<X>> : never;
/** The paths some choice of `X` names. */
type Named<X> = X extends readonly (infer Path)[] ? Path : never;
/** An answer whose fields at the paths `Whole` came whole, and at the paths `Id` as ids. */
type Expanded<T, Whole extends string, Id extends string> = T extends readonly (infer Item)[]
  ? Expanded<Item, Whole, Id>[]
  : T extends object
    ? Flat<
        {
          [K in keyof T as K extends Added<T, Whole> ? never : K]: ExpandedField<T[K], K, Whole, Id>;
        } & {
          [K in keyof T as K extends Added<T, Whole> ? K : never]-?: ExpandedField<T[K], K, Whole, Id>;
        }
      >
    : T;
/** An intersection as one object, as an editor shows it. */
type Flat<T> = { [K in keyof T]: T[K] };
/**
 * The fields that are there because the page asked for them, such as `totalCount`. A relation may still be of
 * nobody.
 */
type Added<T, Whole> = {
  [K in keyof T]-?: K extends Whole ? (IsRelation<T[K]> extends true ? never : K) : never;
}[keyof T];
/** One field of an answer, and what is asked below it. */
type ExpandedField<V, K, Whole extends string, Id extends string> = [Below<Whole | Id, K>] extends [never]
  ? Related<V, K, Whole, Id>
  : Expanded<Related<V, K, Whole, Id>, Below<Whole, K>, Below<Id, K>>;
/** The rest of the paths that go through a field: `author` of `data.author`. */
type Below<Path, K> = Path extends `${K & string}.${infer Rest}` ? Rest : never;
/** A relation, or a list of them, as it was asked. Any other field stays as it is. */
type Related<V, K, Whole, Id> =
  IsRelation<V> extends true
    ? K extends Whole
      ? WithoutKind<V, string>
      : K extends Id
        ? WithoutKind<V, object>
        : V
    : V;
/** What a list holds, or a value that is no list. */
type Each<V> = V extends readonly (infer Item)[] ? Item : V;
/** Whether a field is what `Expandable` makes, an id or a resource, or a list of them. */
type IsRelation<V> = [Extract<Each<V>, string>] extends [never]
  ? false
  : [Extract<Each<V>, object>] extends [never]
    ? false
    : true;
/** A relation without its ids or without its resources, or a list of such. */
type WithoutKind<V, Kind> = V extends readonly (infer Item)[] ? Exclude<Item, Kind>[] : Exclude<V, Kind>;
