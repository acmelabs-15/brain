// The stand-in for the state values of the mods API, with the rules of Claude Code that SPEC-010
// R16 rests on (R16.13; RES-307, "State values, atoms and the store"; RES-308, "State values and
// the store after DEC-195"). The stand-in of the draw and the stand-in of the focus reference
// each have one, so a test of a hook, of a draw and of the replay runs on the same rules.

/** The address of a state value, as `$.state.get` and `$.state.set` take it. */
export type StateAddress = { readonly plugin: string; readonly key: string };

/** A value and the version that it stands at: absent at version 0 while it is not written. */
export type VersionedRead<Value = unknown> = {
  readonly value: Value | undefined;
  readonly version: number;
};

/** The answer of a write: `isSet` is false when `ifVersion` missed, and nothing changed then. */
export type WriteResult = { readonly isSet: boolean; readonly version: number };

/** `$.state` of the stand-in. */
export type StandInState = {
  readonly get: <Value = unknown>(ref: StateAddress) => Promise<VersionedRead<Value>>;
  /** The stand-in has no resume of a conversation, so `lasts` changes nothing here. */
  readonly set: (
    ref: StateAddress,
    value: unknown,
    options?: { readonly ifVersion?: number; readonly lasts?: "transcript" },
  ) => Promise<WriteResult>;
};

/** The stand-in for Claude Code as the host of the mod. */
export type StandInHost = {
  readonly state: StandInState;
};

/**
 * Values by name, each with a version that goes up by one at each write. A value is kept as JSON
 * text, as Claude Code keeps it: an `undefined` field is dropped, and a read gives a new copy.
 */
function versionedValues() {
  const values = new Map<string, { json: string; version: number }>();
  return {
    read<Value>(name: string): VersionedRead<Value> {
      const held = values.get(name);
      return held === undefined
        ? { value: undefined, version: 0 }
        : { value: JSON.parse(held.json) as Value, version: held.version };
    },
    write(name: string, value: unknown, ifVersion?: number): WriteResult {
      const version = values.get(name)?.version ?? 0;
      if (ifVersion !== undefined && ifVersion !== version) {
        return { isSet: false, version };
      }
      values.set(name, { json: JSON.stringify(value), version: version + 1 });
      return { isSet: true, version: version + 1 };
    },
  };
}

const nameOf = (ref: StateAddress): string => `${ref.plugin}.${ref.key}`;

export function standInHost(): StandInHost {
  const stateValues = versionedValues();
  return {
    state: {
      get: (ref) => Promise.resolve(stateValues.read(nameOf(ref))),
      set: (ref, value, options) =>
        Promise.resolve(stateValues.write(nameOf(ref), value, options?.ifVersion)),
    },
  };
}
