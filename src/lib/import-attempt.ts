// Holds the submission lock across screen remounts and rejects responses for an old URL.
export class ImportAttemptGuard {
  private revision = 0;
  private pending: number | null = null;
  changeSource(): void { this.revision++; }
  begin(): number | null {
    if (this.pending !== null) return null;
    this.pending = ++this.revision;
    return this.pending;
  }
  isCurrent(token: number): boolean { return token === this.revision && token === this.pending; }
  finish(token: number): void { if (this.pending === token) this.pending = null; }
  get busy(): boolean { return this.pending !== null; }
}

export function shouldResetImportRequest(code?: string): boolean {
  return ["VIDEO_TOO_LONG", "VIDEO_DURATION_UNKNOWN", "VIDEO_METADATA_TIMEOUT"].includes(code ?? "");
}
