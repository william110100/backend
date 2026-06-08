type Renames = Record<string, string>;

export function documentToJson(renames: Renames = {}, omit: string[] = []) {
  return {
    virtuals: false as const,
    transform(_doc: unknown, ret: Record<string, unknown>) {
      const id = ret._id as { toString(): string } | undefined;
      ret.id = id?.toString();
      delete ret._id;
      delete ret.__v;

      for (const [from, to] of Object.entries(renames)) {
        if (from in ret) {
          ret[to] = ret[from];
          delete ret[from];
        }
      }
      for (const key of omit) delete ret[key];
      return ret;
    },
  };
}
