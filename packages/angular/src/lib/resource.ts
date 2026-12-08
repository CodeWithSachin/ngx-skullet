/**
 * The part of Angular's `Resource` this library reads. Declared structurally
 * so one build accepts `resource()` and `httpResource()` from Angular 19
 * through 23, whose `Resource` types differ in details this library ignores.
 */
export interface ResourceLike<T> {
  isLoading(): boolean;
  error(): unknown;
  value(): T | undefined;
}

export interface ResourceSnapshot<T> {
  loading: boolean;
  error: unknown;
  value: T | undefined;
}

/** Read a resource in the one order that is safe on every version: error first. */
export function readResource<T>(resource: ResourceLike<T>): ResourceSnapshot<T> {
  const error = resource.error();
  const loading = resource.isLoading();
  if (error != null) return { loading, error, value: undefined };
  let value: T | undefined;
  try {
    // From Angular 20, value() throws while the resource is in an error state.
    value = resource.value();
  } catch (thrown) {
    return { loading, error: thrown, value: undefined };
  }
  return { loading, error: undefined, value };
}
