// An in-memory stand-in for the parts of expo-file-system (SDK 58 object API) the photo store uses.
// Use it as: jest.mock('expo-file-system', () => require('./fakeFileSystem').fakeFileSystem());
export const files = new Set<string>();
export const copyFailures = new Set<string>();
export const deleteFailures = new Set<string>();

export function fakeFileSystem() {
  const join = (parts: (string | { uri: string })[]) =>
    parts
      .map((p) => (typeof p === 'string' ? p : p.uri))
      .map((p, i) => (i === 0 ? p.replace(/\/+$/, '') : p.replace(/^\/+|\/+$/g, '')))
      .join('/');
  class Directory {
    uri: string;
    constructor(...parts: any[]) {
      this.uri = join(parts);
    }
    create() {}
  }
  class File {
    uri: string;
    constructor(...parts: any[]) {
      this.uri = join(parts);
    }
    get exists() {
      return files.has(this.uri);
    }
    async copy(dest: File) {
      if (!files.has(this.uri) || copyFailures.has(this.uri)) throw new Error('copy failed');
      files.add(dest.uri);
    }
    delete() {
      if (deleteFailures.has(this.uri)) throw new Error('delete failed');
      files.delete(this.uri);
    }
  }
  return { File, Directory, Paths: { document: new Directory('file:///documents/') } };
}
