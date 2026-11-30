import { useCallback, useLayoutEffect, useRef } from "react";

/** A response from an unmounted/replaced editor must not update a later session. */
export function useAsyncScope(identity?: unknown) {
  const scope = useRef({ version: 0, alive: false });
  useLayoutEffect(() => {
    scope.current.version++;
    scope.current.alive = true;
    return () => { scope.current.version++; scope.current.alive = false; };
  }, [identity]);
  return useCallback(() => {
    const version = scope.current.version;
    return () => scope.current.alive && scope.current.version === version;
  }, []);
}
