import { loadNativeBindings, type NativeBindings, type WatchCallback } from './native';

const warnedApis = new Set<string>();
function warnDeprecated(api: string, replacement: string): void {
  if (warnedApis.has(api)) return;
  warnedApis.add(api);
  console.warn(`deprecated: ${api} — prefer ${replacement}`);
}

// 1. UPDATED: Recursive Type Definitions to support Nested Maps and Arrays
// export type Primitive = string | number | boolean | null | Uint8Array | Date | HakoDocData | Array<any>;
export type Primitive =
  | string
  | number
  | boolean
  | null
  | Uint8Array
  | Date
  | HakoReference
  | { [key: string]: Primitive }
  | Primitive[];


export type HakoDocData = { [key: string]: Primitive };

/** Distance metric for vector indexes (matches core Metric::from_u32). */
export type VectorMetric = 'cosine' | 'l2';

/** One KNN hit: doc id, exact metric distance, and the doc itself. */
export interface NearHit {
  id: string;
  score: number;
  doc: HakoDocData;
}

/** Traversal direction (matches core TraverseDir::from_u32). */
export type TraverseDirection = 'outgoing' | 'incoming' | 'both';

/** One graph hit: collection + id (paths cross collections), BFS depth, doc. */
export interface PathHit {
  collection: string;
  id: string;
  depth: number;
  cost?: number;
  doc: HakoDocData;
  /** Route projections, only present when opted in via PathOptions. */
  path?: string[];
  /** Edge docs as JSON strings; null for anonymous edges. */
  via?: (string | null)[];
}

/** A predicate: docs whose `field` equals `equals` travel (or stop). */
export interface PathFilter {
  field: string;
  equals: unknown;
}

/** v0.19 traverse extensions shared by findPathsFull/shortestPathsFull/exportGraph/graphAnalysis. */
export interface PathOptions {
  direction?: TraverseDirection;
  edge?: string | null;
  via?: string | null;
  maxDepth?: number;
  k?: number;
  includePath?: boolean;
  includeVia?: boolean;
  nodeFilter?: PathFilter;
  edgeType?: PathFilter;
  edgeMatch?: PathFilter;
  /** Shortest paths only: numeric prop name on edge docs (null = uniform 1.0). */
  weight?: string | null;
}

/**
 * One HQL row: the document's key under `_id` (only when the row is a
 * document) beside the output columns, in the SELECT's order.
 *
 * The identity rides under `_id` (HQL's reserved, underscore-prefixed
 * namespace) so a document's own `id` field keeps its name - the two
 * never collide.
 */
export interface HqlRow {
  _id?: string;
  [column: string]: unknown;
}

/**
 * The HQL parameters: an object binds the **named** ones (`$name`), an
 * array the **positional** ones (`$1`).
 */
export type HqlParams = Record<string, unknown> | unknown[];

/**
 * An HQL failure. The class comes from the core's `hk_hql_error_kind` -
 * the SDK never parses it out of the message.
 */
export class HqlError extends Error {
  constructor(message: string, readonly kind: 'parse' | 'plan' | 'runtime' | 'unknown') {
    super(message);
    this.name = 'HqlError';
  }
}

/** The HQL error class from the core's numeric code. */
function hqlError(native: NativeBindings): HqlError {
  const code = native.hqlErrorKind();
  const kind = code === 1 ? 'parse' : code === 2 ? 'plan' : code === 3 ? 'runtime' : 'unknown';
  return new HqlError(native.lastError(), kind);
}

/** The parameters as the core's JSON: an object (named) or an array (positional). */
function hqlParamsJson(params?: HqlParams): string | null {
  if (params === undefined) return null;
  return JSON.stringify(params);
}

function resolvePathOptions(opts: PathOptions) {
  const f = (p?: PathFilter) => (p ? { field: p.field, json: JSON.stringify(p.equals ?? null) } : { field: null, json: null });
  const node = f(opts.nodeFilter);
  const type = f(opts.edgeType);
  const match = f(opts.edgeMatch);
  return {
    direction: opts.direction === 'incoming' ? 1 : opts.direction === 'both' ? 2 : 0,
    edge: opts.edge ?? null,
    via: opts.via ?? null,
    maxDepth: opts.maxDepth ?? 10,
    k: opts.k ?? 100,
    includePath: opts.includePath ?? false,
    includeVia: opts.includeVia ?? false,
    nodeField: node.field,
    nodeJSON: node.json,
    typeField: type.field,
    typeJSON: type.json,
    matchField: match.field,
    matchJSON: match.json,
    weight: opts.weight ?? null,
  };
}

const SERVER_TIMESTAMP_SENTINEL = "__FL_SERVER_TIMESTAMP__";

export class HakoReference {
  constructor(public readonly collection: string, public readonly id: string) {}
}

export enum DurabilityMode {
  Always = 0,
  Interval = 1,
  Manual = 2,
  OnCommit = 3,
}

export enum CloudSyncMode {
  Server = 0,
  Client = 1,
}

export interface HakoClientOptions {
  libraryPath?: string;
  native?: NativeBindings;
  config?: HakoConfig;
}

// 2. FIXED: Added 'in' to the interface to match the Query class
export interface QueryConstraint {
  field: string;
  op: '==' | '!=' | '>' | '>=' | '<' | '<=' | 'match' | 'matchPrefix' | 'contains' | 'startsWith' | 'in' | 'not-in' | 'array-contains' | 'array-contains-any' | 'elemMatch' | 'arrayAllEq';
  value: any; // Use any because 'in' takes an array
}

/** One element-relative predicate for whereElemMatch (F3). */
export interface ElemFilter {
  field: string;
  op: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'match' | 'match_prefix' | 'contains' | 'starts_with' | 'in' | 'not_in' | 'array_contains' | 'array_contains_any' | 'array_all_eq';
  value: unknown;
}

/** Filter accepted by the filtered vector/hybrid lanes (field, op, value). */
export interface NativeFilter {
  field: string;
  op: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'match' | 'match_prefix' | 'contains' | 'starts_with' | 'in' | 'not_in' | 'array_contains' | 'array_contains_any' | 'array_all_eq';
  value: unknown;
}

export interface QueryOrder {
  field: string;
  ascending: boolean;
}

/** One declared field rule (F8). Kind names match the core wire format. */
export interface HakoFieldRule {
  name: string;
  kind: 'string' | 'int' | 'float' | 'bool' | 'null' | 'array' | 'map' | 'bytes' | 'timestamp' | 'any';
  required?: boolean;
  default?: unknown;
}

/** Per-collection schema declaration (F8). Empty fields = no constraints. */
export interface HakoSchema {
  fields: HakoFieldRule[];
}

export type Unsubscribe = () => Promise<void>;

/**
 * Advanced Configuration Builder
 */
export class HakoConfig {
  private _handle: unknown;
  private _native: NativeBindings;

  constructor(native: NativeBindings) {
    this._native = native;
    this._handle = native.configNew();
  }

  /** Reuse these bindings instead of loading the DLL twice in one process
   * (koffi rejects duplicate type registration on a second load). */
  getNativeBindings(): NativeBindings {
    return this._native;
  }

  setDurability(mode: DurabilityMode): this {
    this._native.configSetDurability(this._handle, mode);
    return this;
  }

  setEncryptionKey(key: string): this {
    this._native.configSetEncryptionKey(this._handle, key);
    return this;
  }

  setAuditLog(enabled: boolean, path: string | null = null): this {
    this._native.configSetAuditLog(this._handle, enabled, path);
    return this;
  }

  setQueryWorkers(count: number): this {
    this._native.configSetQueryWorkers(this._handle, count);
    return this;
  }

  setMemoryLimits(mmapBytes: number, maxInlinedBytes: number): this {
    this._native.configSetMemoryLimits(this._handle, mmapBytes, maxInlinedBytes);
    return this;
  }

  setStorageTuning(pageSize: number, threshold: number, groupCommitMaxOps: number): this {
    this._native.configSetStorageTuning(this._handle, pageSize, threshold, groupCommitMaxOps);
    return this;
  }

  setEncryptedCollections(collections: string[]): this {
    ensureOk(this._native.configSetEncryptedCollections(this._handle, JSON.stringify(collections)), this._native, 'setEncryptedCollections');
    return this;
  }

  setBlobThreshold(thresholdBytes: number): this {
    this._native.configSetBlobThreshold(this._handle, thresholdBytes);
    return this;
  }

  setCompression(enabled: boolean, level: number = 3): this {
    this._native.configSetCompression(this._handle, enabled, level);
    return this;
  }

  setGroupCommitIntervalMs(ms: number): this {
    this._native.configSetGroupCommitIntervalMs(this._handle, ms);
    return this;
  }

  /** Explicit trigger mode; changing the interval never changes it for you. */
  setCommitTriggerMode(mode: 'legacy' | 'strict-time'): this {
    this._native.configSetCommitTriggerMode(this._handle, mode === 'strict-time' ? 1 : 0);
    return this;
  }

  setPageCacheCapacity(capacity: number): this {
    this._native.configSetPageCacheCapacity(this._handle, capacity);
    return this;
  }

  setSyncExcluded(...collections: string[]): this {
    ensureOk(this._native.configSetSyncExcluded(this._handle, JSON.stringify(collections)), this._native, 'configSetSyncExcluded');
    return this;
  }

  setLazyCollections(...collections: string[]): this {
    ensureOk(this._native.configSetLazyCollections(this._handle, JSON.stringify(collections)), this._native, 'configSetLazyCollections');
    return this;
  }

  setReplicationCollections(...collections: string[]): this {
    ensureOk(this._native.configSetReplicationCollections(this._handle, JSON.stringify(collections)), this._native, 'configSetReplicationCollections');
    return this;
  }

  getHandle(): unknown {
    return this._handle;
  }
}

function ensureOk(code: number, native: NativeBindings, ctx: string): void {
  if (code !== 0) {
    throw new Error(`${ctx}: ${native.lastError()}`);
  }
}

function parseDocJson(json: string | null): HakoDocData {
  if (!json) return {};
  return JSON.parse(json) as HakoDocData;
}

function parseQueryRows(json: string | null): HakoDocData[] {
  if (!json) return [];
  const parsed = JSON.parse(json);
  return Array.isArray(parsed) ? (parsed as HakoDocData[]) : [];
}

/**
 * Recursive field inserter (v0.5.9)
 */
function insertField(native: NativeBindings, handle: unknown, key: string, value: Primitive): void {
  if (value === SERVER_TIMESTAMP_SENTINEL) {
    ensureOk(native.docInsertServerTimestamp(handle, key), native, 'serverTimestamp');
    return;
  }
  if (value instanceof Date) {
    native.docInsertTimestamp(handle, key, BigInt(value.getTime()) * 1000n);
    return;
  }
  if (value instanceof Uint8Array) {
    ensureOk(native.docInsertBin(handle, key, value), native, 'insertBin');
    return;
  }
  if (value instanceof HakoReference) {
    ensureOk(native.docInsertReference(handle, key, value.collection, value.id), native, 'insertReference');
    return;
  }

  if (Array.isArray(value)) {
    const arrHandle = native.arrayNew();
    for (const item of value) {
      if (typeof item === 'string') native.arrayAppendStr(arrHandle, item);
      else if (typeof item === 'number') native.arrayAppendInt(arrHandle, item);
      else if (typeof item === 'object' && item !== null) {
        const tempDoc = toNativeDoc(native, item as HakoDocData);
        native.arrayAppendDoc(arrHandle, tempDoc);
        native.docFree(tempDoc); // FFI copies data into the array
      }
    }
    // ownership transfers to parent doc handle
    ensureOk(native.docInsertArray(handle, key, arrHandle), native, 'insertArray');
    return;
  }

  if (typeof value === 'object' && value !== null) {
    const childDocHandle = toNativeDoc(native, value as HakoDocData);
    ensureOk(native.docInsertDoc(handle, key, childDocHandle), native, 'insertDoc');
    native.docFree(childDocHandle); // FFI copies data into the parent
    return;
  }

  // Primitives (string, number, bool, null)
  if (typeof value === 'string') {
    ensureOk(native.docInsertStr(handle, key, value), native, 'insertStr');
  } else if (typeof value === 'number') {
    if (Number.isInteger(value)) ensureOk(native.docInsertInt(handle, key, value), native, 'insertInt');
    else ensureOk(native.docInsertFloat(handle, key, value), native, 'insertFloat');
  } else if (typeof value === 'boolean') {
    ensureOk(native.docInsertBool(handle, key, value), native, 'insertBool');
  } else if (value === null) {
    ensureOk(native.docInsertNull(handle, key), native, 'insertNull');
  }
}

function toNativeDoc(native: NativeBindings, data: HakoDocData): unknown {
  const doc = native.docNew();
  if (!doc) throw new Error(`docNew failed: ${native.lastError()}`);
  try {
    for (const [key, value] of Object.entries(data)) {
      insertField(native, doc, key, value);
    }
    return doc;
  } catch (err) {
    native.docFree(doc);
    throw err;
  }
}

export class DocumentSnapshot {
  constructor(
    public readonly id: string,
    public readonly exists: boolean,
    private readonly payload?: HakoDocData,
    public readonly _nativeHandle?: unknown
  ) { }

  data(): HakoDocData | undefined {
    return this.payload;
  }
}

/**
 * One raw page: pinned storage bytes per row (v0.8.3+). Decode nothing
 * up front — resolve() only rows you touch, page with
 * Query.startAfterRaw() (no decode at all). Free when done; rows die
 * with the page.
 */
export class RawQuerySnapshot {
  private freed = false;

  constructor(
    private readonly client: HakoClient,
    private readonly collection: string,
    private readonly handle: unknown
  ) { }

  get count(): number {
    return this.client.nativeBindings().rawResultCount(this.handle);
  }

  /** Decode + inflate one row. Prefer resolving only rows you touch. */
  async resolve(index: number): Promise<HakoDocData | undefined> {
    const native = this.client.nativeBindings();
    const doc = native.rawDocToDoc(this.client.engineHandle(), this.rawHandleAt(index), this.collection);
    if (!doc) return undefined;
    try {
      return parseDocJson(native.docToJson(doc));
    } finally {
      native.docFree(doc);
    }
  }

  /** Borrowed native raw handle. Valid until free(). Internal. */
  rawHandleAt(index: number): unknown {
    return this.client.nativeBindings().rawResultGet(this.handle, index);
  }

  free(): void {
    if (!this.freed) {
      this.freed = true;
      this.client.nativeBindings().rawResultFree(this.handle);
    }
  }
}

/**
 * One borrowed row (v0.8.11+): lazy numeric/bool pulls with no decode
 * and no JSON. Strings stay on resolve() (no backend memory reads).
 * Free when done.
 */
export class ViewDocSnapshot {
  private freed = false;

  constructor(
    private readonly client: HakoClient,
    private readonly collection: string,
    private readonly docId: string,
    private readonly handle: unknown
  ) { }

  get id(): string {
    return this.docId;
  }

  get fieldCount(): number {
    return this.client.nativeBindings().viewFieldCount(this.handle);
  }

  has(field: string): boolean {
    return this.client.nativeBindings().viewHasField(this.handle, field);
  }

  getInt(field: string): number | bigint | null {
    return this.client.nativeBindings().viewGetInt(this.handle, field);
  }

  getFloat(field: string): number | null {
    return this.client.nativeBindings().viewGetFloat(this.handle, field);
  }

  getBool(field: string): boolean | null {
    return this.client.nativeBindings().viewGetBool(this.handle, field);
  }

  /** Dotted-path pulls (core 0.18+): `a.b.c` reads without a full decode. */
  getPathInt(path: string): number | bigint | null {
    return this.client.nativeBindings().viewGetPathInt(this.handle, path);
  }

  getPathFloat(path: string): number | null {
    return this.client.nativeBindings().viewGetPathFloat(this.handle, path);
  }

  getPathBool(path: string): boolean | null {
    return this.client.nativeBindings().viewGetPathBool(this.handle, path);
  }

  getPathString(path: string): string | null {
    return this.client.nativeBindings().viewGetPathStr(this.handle, path);
  }

  getPathBytes(path: string): Uint8Array | null {
    return this.client.nativeBindings().viewGetPathBytes(this.handle, path);
  }

  /** Full decode + inflate. Prefer pulls for sparse reads. */
  async resolve(): Promise<HakoDocData | undefined> {
    const native = this.client.nativeBindings();
    const doc = native.viewToDoc(this.handle, this.docId);
    if (!doc) return undefined;
    try {
      return parseDocJson(native.docToJson(doc));
    } finally {
      native.docFree(doc);
    }
  }

  free(): void {
    if (!this.freed) {
      this.freed = true;
      this.client.nativeBindings().viewFree(this.handle);
    }
  }
}

export class HakoClient {
  private readonly native: NativeBindings;
  private readonly engine: unknown;
  private isClosed = false;
  /** #250: reusable query handles keyed by collection. */
  private readonly queryPool = new Map<string, unknown[]>();

  private constructor(native: NativeBindings, engine: unknown) {
    this.native = native;
    this.engine = engine;
  }

  /** Acquire a reset handle for `collection`, or create one on first use. */
  acquireQuery(collection: string): unknown {
    const pooled = this.queryPool.get(collection);
    let handle = pooled?.pop();
    if (!handle) {
      handle = this.native.queryNew(collection);
      if (!handle) throw new Error(`queryNew failed: ${this.native.lastError()}`);
    } else {
      ensureOk(this.native.queryReset(handle, collection), this.native, 'queryReset');
    }
    return handle;
  }

  /** Return a handle to the pool instead of freeing it. */
  releaseQuery(collection: string, handle: unknown): void {
    let pooled = this.queryPool.get(collection);
    if (!pooled) { pooled = []; this.queryPool.set(collection, pooled); }
    if (pooled.length < 32) pooled.push(handle);
    else this.native.queryFree(handle);
  }

  static async open(path: string, options?: HakoClientOptions): Promise<HakoClient> {
    const native = options?.native
      ?? options?.config?.getNativeBindings()
      ?? (await loadNativeBindings(options?.libraryPath));

    let engine: unknown;
    if (options?.config) {
      engine = native.engineOpenWithConfig(path, options.config.getHandle());
    } else {
      engine = native.engineOpen(path);
    }

    if (!engine) {
      throw new Error(`Failed to open HakoDB: ${native.lastError()}`);
    }
    return new HakoClient(native, engine);
  }

  static serverTimestamp(): any {
    return SERVER_TIMESTAMP_SENTINEL;
  }

  static async createConfig(libraryPath?: string): Promise<HakoConfig> {
    const native = await loadNativeBindings(libraryPath);
    return new HakoConfig(native);
  }

  collection(name: string): CollectionReference {
    this.assertOpen();
    return new CollectionReference(this, name);
  }

  batch(): WriteBatch {
    this.assertOpen();
    return new WriteBatch(this);
  }

  async listCollections(): Promise<string[]> {
    this.assertOpen();
    const json = this.native.engineListCollections(this.engine);
    return json ? JSON.parse(json) : [];
  }

  /** Declare or replace a collection schema (F8). */
  async setSchema(collection: string, schema: HakoSchema): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineSetSchema(this.engine, collection, JSON.stringify(schema)), this.native, 'engineSetSchema');
  }

  /** Absent collection returns null, not an error. */
  async getSchema(collection: string): Promise<HakoSchema | null> {
    this.assertOpen();
    const json = this.native.engineGetSchema(this.engine, collection);
    return json ? (JSON.parse(json) as HakoSchema) : null;
  }

  async clearSchema(collection: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineClearSchema(this.engine, collection), this.native, 'engineClearSchema');
  }

  async listSchemas(): Promise<Record<string, HakoSchema>> {
    this.assertOpen();
    const json = this.native.engineListSchemas(this.engine);
    return json ? (JSON.parse(json) as Record<string, HakoSchema>) : {};
  }

  /** Read a doc and the commit version it was read at (F5). */
  async getVersioned(collection: string, docId: string): Promise<{ snapshot: DocumentSnapshot; version: bigint } | null> {
    this.assertOpen();
    const { doc, version } = this.native.engineGetVersioned(this.engine, collection, docId);
    if (!doc) return null;
    const json = this.native.docToJson(doc);
    return { snapshot: new DocumentSnapshot(docId, true, parseDocJson(json), doc), version };
  }

  /** Wait for background index/blob/maintenance work, bounded by timeoutMs. */
  async awaitQuiescent(timeoutMs: number = 5000): Promise<boolean> {
    this.assertOpen();
    return this.native.engineAwaitQuiescent(this.engine, timeoutMs);
  }

  /** @deprecated Prefer `effectiveConfig().quiescence`. */
  async quiescenceStatus(): Promise<Record<string, unknown> | null> {
    warnDeprecated('quiescenceStatus()', 'client.effectiveConfig().quiescence');
    this.assertOpen();
    const json = this.native.engineQuiescenceStatus(this.engine);
    return json ? (JSON.parse(json) as Record<string, unknown>) : null;
  }

  createNetSyncer(name: string, roomKey: string): NetSyncer {
    this.assertOpen();
    const handle = this.native.netSyncerNew(this.engine, name, roomKey);
    if (!handle) {
      throw new Error(`netSyncerNew failed: ${this.native.lastError()}`);
    }
    return new NetSyncer(this.native, handle);
  }

  createCloudSync(
    mode: CloudSyncMode,
    clientId: string | null = null,
    roomName: string | null = null,
    roomKey: string | null = null,
    authToken: string | null = null
  ): CloudSync {
    this.assertOpen();
    const handle = this.native.cloudSyncNew(this.engine, mode, clientId, roomName, roomKey, authToken);
    if (!handle) {
      throw new Error(`cloudSyncNew failed: ${this.native.lastError()}`);
    }
    return new CloudSync(this.native, handle);
  }

  /**
   * Creates a room-agnostic cloud SERVER ("big cloud server storage"). It is
   * not bound to any room: clients choose their room (and this server) and the
   * server accepts and persists any (roomName, roomKey) pair, storing each
   * room's collections under its own storage prefix and relaying sync only to
   * the members of that room.
   */
  createCloudSyncServer(serverId: string | null = null, authToken: string | null = null, roomName: string | null = null, roomKey: string | null = null): CloudSync {
    this.assertOpen();
    const handle = this.native.cloudSyncServerNew(this.engine, serverId, authToken, roomName, roomKey);
    if (!handle) {
      throw new Error(`cloudSyncServerNew failed: ${this.native.lastError()}`);
    }
    return new CloudSync(this.native, handle);
  }

  /**
   * Creates an offline-first cloud CLIENT bound to a room of the caller's
   * choosing. The client picks the room (roomName + roomKey) and later picks
   * the server via `CloudSync.start()`.
   */
  createCloudSyncClient(
    clientId: string | null = null,
    roomName: string | null = null,
    roomKey: string | null = null,
    authToken: string | null = null
  ): CloudSync {
    this.assertOpen();
    const handle = this.native.cloudSyncClientNew(this.engine, clientId, roomName, roomKey, authToken);
    if (!handle) {
      throw new Error(`cloudSyncClientNew failed: ${this.native.lastError()}`);
    }
    return new CloudSync(this.native, handle);
  }

  /** @deprecated Prefer `effectiveConfig().quiescence.indexes_ready`. */
  isIndexesReady(): boolean {
    warnDeprecated('isIndexesReady()', 'client.effectiveConfig().quiescence.indexes_ready');
    this.assertOpen();
    return this.native.engineIsIndexesReady(this.engine);
  }

  async compact(): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineCompact(this.engine), this.native, 'engineCompact');
  }

  /** @deprecated Prefer `effectiveConfig().stats`. */
  async getStats(): Promise<Record<string, unknown>> {
    warnDeprecated('getStats()', 'client.effectiveConfig().stats');
    this.assertOpen();
    const raw = this.native.engineGetStats(this.engine);
    return raw ? JSON.parse(raw) : {};
  }

  async getAuditLog(): Promise<unknown[]> {
    this.assertOpen();
    const raw = this.native.engineGetAuditLog(this.engine);
    return raw ? JSON.parse(raw) : [];
  }

  async snapshotIndices(): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineSnapshotIndices(this.engine), this.native, 'engineSnapshotIndices');
  }

  async listIndexes(collection: string | null = null): Promise<unknown> {
    this.assertOpen();
    const raw = this.native.engineListIndexes(this.engine, collection);
    return raw ? JSON.parse(raw) : null;
  }

  async patch(collection: string, docId: string, data: HakoDocData): Promise<void> {
    this.assertOpen();
    const updates = toNativeDoc(this.native, data);
    try {
      ensureOk(this.native.enginePatch(this.engine, collection, docId, updates), this.native, 'enginePatch');
    } finally {
      this.native.docFree(updates);
    }
  }

  /**
   * Write the document, or update the one that holds the conflict target's
   * value (#689).
   *
   * The conflict field must be among the written fields - its value in the
   * document is the conflict target's value. Returns the document's id (the
   * **matched** document's id on the update branch) and the branch.
   */
  async upsert(
    collection: string,
    conflictField: string,
    docId: string,
    data: HakoDocData,
  ): Promise<{ id: string; inserted: boolean }> {
    this.assertOpen();
    const fields = toNativeDoc(this.native, data);
    try {
      const raw = this.native.upsert(this.engine, collection, conflictField, docId, fields);
      if (!raw) throw new Error(`upsert failed: ${this.native.lastError()}`);
      return JSON.parse(raw) as { id: string; inserted: boolean };
    } finally {
      this.native.docFree(fields);
    }
  }

  /**
   * Write many documents, resolving every conflict target in one pass
   * (#690).
   *
   * The rows are `{ id, data }` pairs; the conflict field must be among the
   * written fields - its value in the document is the conflict target's
   * value. The rows that share a conflict value are decided together (the
   * last one wins), and the whole batch lands in one atomic write.
   *
   * Returns one outcome per row, in the rows' order: the document's id (the
   * **matched** document's id on the update branch) and the branch.
   */
  async upsertBatch(
    collection: string,
    conflictField: string,
    rows: { id: string; data: HakoDocData }[],
  ): Promise<{ id: string; inserted: boolean }[]> {
    this.assertOpen();
    const payload = JSON.stringify(rows.map((row) => ({ id: row.id, fields: row.data })));
    const raw = this.native.upsertBatch(this.engine, collection, conflictField, payload);
    if (!raw) throw new Error(`upsertBatch failed: ${this.native.lastError()}`);
    return JSON.parse(raw) as { id: string; inserted: boolean }[];
  }

  async insertSubDoc(col: string, id: string, subCol: string, subId: string, data: HakoDocData): Promise<void> {
    this.assertOpen();
    const doc = toNativeDoc(this.native, data);
    try {
      ensureOk(this.native.engineInsertSubDoc(this.engine, col, id, subCol, subId, doc), this.native, 'engineInsertSubDoc');
    } finally {
      this.native.docFree(doc);
    }
  }

  async getByReference(doc: DocumentSnapshot, fieldKey: string): Promise<DocumentSnapshot | null> {
    this.assertOpen();
    if (!doc._nativeHandle) return null;
    const target = this.native.engineGetByRef(this.engine, doc._nativeHandle, fieldKey);
    if (!target) return null;
    const json = this.native.docToJson(target);
    this.native.docFree(target);
    return new DocumentSnapshot(fieldKey, true, parseDocJson(json));
  }

  /** @deprecated Prefer `ensureIndexes({ composite: [[collection, fields]] })`. */
  async createCompositeIndex(collection: string, fields: { field: string; desc?: boolean }[]): Promise<number> {
    warnDeprecated('client.createCompositeIndex()', 'client.ensureIndexes()');
    this.assertOpen();
    const id = this.native.engineCreateIndex(this.engine, collection, JSON.stringify(fields.map(f => ({ field: f.field, desc: !!f.desc }))));
    if (id === 0) throw new Error(`engineCreateIndex failed: ${this.native.lastError()}`);
    return id;
  }

  /**
   * Declare multiple secondary and composite indexes in one pass. Returns the
   * composite ids in order. Use this instead of N createIndex calls when a
   * collection is populated before its indexes are declared.
   */
  /** @deprecated Prefer `ensureIndexes(schema)`. */
  async createIndexes(
    collection: string,
    fields: string[],
    composites: { field: string; desc?: boolean }[][],
  ): Promise<number[]> {
    warnDeprecated('client.createIndexes()', 'client.ensureIndexes()');
    this.assertOpen();
    const json = this.native.engineCreateIndexes(
      this.engine,
      collection,
      JSON.stringify(fields),
      JSON.stringify(composites.map(group =>
        group.map(f => ({ field: f.field, dir: f.desc ? 'desc' : 'asc' })),
      )),
    );
    if (!json) throw new Error(`engineCreateIndexes failed: ${this.native.lastError()}`);
    return JSON.parse(json) as number[];
  }

  async runTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    this.assertOpen();
    const tx = new Transaction(this.native, this.engine);
    try {
      const result = await fn(tx);
      ensureOk(this.native.transactionCommit(this.engine, tx.handle), this.native, 'transactionCommit');
      return result;
    } finally {
      tx.dispose();
    }
  }

  async backup(destinationPath: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineBackup(this.engine, destinationPath), this.native, 'engineBackup');
  }

  async close(): Promise<void> {
    if (this.isClosed) return;
    this.native.engineFree(this.engine);
    this.isClosed = true;
  }

  async set(collection: string, docId: string, data: HakoDocData): Promise<void> {
    this.assertOpen();
    const doc = toNativeDoc(this.native, data);
    try {
      ensureOk(this.native.engineInsert(this.engine, collection, docId, doc), this.native, 'engineInsert');
    } finally {
      this.native.docFree(doc);
    }
  }

  async get(collection: string, docId: string): Promise<DocumentSnapshot> {
    this.assertOpen();
    const doc = this.native.engineGet(this.engine, collection, docId);
    if (!doc) return new DocumentSnapshot(docId, false);

    const json = this.native.docToJson(doc);
    // Keep 'doc' handle for startAfter. Native memory management should be handled
    // by engineFree or manual free if the user keeps thousands of snapshots.
    return new DocumentSnapshot(docId, true, parseDocJson(json), doc);
  }

  /**
   * P2 fast path (core 0.18+): JSON straight from the pinned bytes, no
   * owned doc handle. Blob links are resolved, so the shape matches get().
   */
  async getJson(collection: string, docId: string): Promise<HakoDocData | null> {
    this.assertOpen();
    const json = this.native.engineGetJson(this.engine, collection, docId);
    return json ? (parseDocJson(json) as HakoDocData) : null;
  }

  /**
   * Borrowed point view (v0.8.11+): lazy numeric/bool pulls with no decode
   * and no JSON. Returns null when missing. Free the snapshot when done.
   */
  async viewDoc(collection: string, docId: string): Promise<ViewDocSnapshot | null> {
    this.assertOpen();
    const view = this.native.viewGet(this.engine, collection, docId);
    if (!view) return null;
    return new ViewDocSnapshot(this, collection, docId, view);
  }

  async delete(collection: string, docId: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineDelete(this.engine, collection, docId), this.native, 'engineDelete');
  }

  /** Local-only delete: never leaves this device (no sync tailer or handshake transmits it). */
  async deleteLocal(collection: string, docId: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineDeleteLocal(this.engine, collection, docId), this.native, 'engineDeleteLocal');
  }

  /** Delete with an explicit mode: force=true reproduces the legacy
   * tombstone-only shape. Default `delete` is soft since core 0.20.0
   * (restoreable via restore() until the sweeper purges the record). */
  async deleteEx(collection: string, docId: string, force: boolean): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineDeleteEx(this.engine, collection, docId, force), this.native, 'engineDeleteEx');
  }

  /** Restore a soft-deleted doc from its retention record (fresh version;
   * consumes the record). Refuses when the id was re-put (cancel rule) or
   * no record exists. */
  async restore(collection: string, docId: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineRestore(this.engine, collection, docId), this.native, 'engineRestore');
  }

  /** Restoreable records, all collections or one (soft-delete retention queue). */
  async restoreAvailable(collection?: string): Promise<Array<{ col: string; id: string; deleted_at: number; scheduled_at: number; bytes: number }>> {
    this.assertOpen();
    return JSON.parse(this.native.engineRestoreAvailable(this.engine, collection ?? null) ?? '[]');
  }

  /** Due-for-sweep subset of the retention queue (same shape as restoreAvailable). */
  async deleteQueue(collection?: string): Promise<Array<{ col: string; id: string; deleted_at: number; scheduled_at: number; bytes: number }>> {
    this.assertOpen();
    return JSON.parse(this.native.engineDeleteQueue(this.engine, collection ?? null) ?? '[]');
  }

  /** Run one retention sweep pass now; returns the purged record count. */
  async sweepNow(): Promise<number> {
    this.assertOpen();
    const n = this.native.engineSweepNow(this.engine);
    if (n < 0) {
      throw new Error(`engineSweepNow: ${this.native.lastError()}`);
    }
    return n;
  }

  /** Mark a collection local-only (never syncs) or rejoin it with `local=false`. */
  async setCollectionLocal(collection: string, local: boolean): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineSetCollectionLocal(this.engine, collection, local ? 1 : 0), this.native, 'engineSetCollectionLocal');
  }

  /** Opt a key back into replication (future ops only). */
  async replicateKey(collection: string, docId: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineReplicateKey(this.engine, collection, docId), this.native, 'engineReplicateKey');
  }

  /** Opt a whole collection back into replication. */
  async replicateCollection(collection: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineReplicateCollection(this.engine, collection), this.native, 'engineReplicateCollection');
  }

  /** Vacuum: purge tombstones (never replicates); next handshake pulls peer state. */
  async vacuumCollection(collection: string): Promise<number> {
    this.assertOpen();
    const n = this.native.engineVacuumCollection(this.engine, collection);
    if (n < 0) throw new Error(`engineVacuumCollection failed: ${this.native.lastError()}`);
    return n;
  }

  /** Relocate docs by id src -> dst. Returns {moved, missing}; refusals throw. */
  async relocateDocs(src: string, dst: string, ids: string[]): Promise<{ moved: string[]; missing: string[] }> {
    this.assertOpen();
    const json = this.native.engineRelocateDocs(this.engine, src, dst, JSON.stringify(ids));
    if (!json) throw new Error(`engineRelocateDocs failed: ${this.native.lastError()}`);
    return JSON.parse(json);
  }

  /** Load a lazy collection's snapshot into the index now. */
  async loadCollection(collection: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineLoadCollection(this.engine, collection), this.native, 'engineLoadCollection');
  }

  /** Unload a lazy collection (frees RAM; snapshot stays). Refuses non-lazy. */
  async unloadCollection(collection: string): Promise<void> {
    this.assertOpen();
    ensureOk(this.native.engineUnloadCollection(this.engine, collection), this.native, 'engineUnloadCollection');
  }

  /** Lazy collections currently out of the index. */
  async unloadedCollections(): Promise<string[]> {
    this.assertOpen();
    const json = this.native.engineUnloadedCollections(this.engine);
    return json ? JSON.parse(json) : [];
  }

  /** Effective live config from the engine; safe to store in reports. */
  async effectiveConfig(): Promise<Record<string, unknown>> {
    this.assertOpen();
    const json = this.native.engineEffectiveConfig(this.engine);
    if (!json) throw new Error(`effectiveConfig failed: ${this.native.lastError()}`);
    return JSON.parse(json) as Record<string, unknown>;
  }

  /** Hard-clear a collection in place: no tombstones, no retention records. */
  async resetCollection(collection: string): Promise<number> {
    this.assertOpen();
    const n = this.native.engineResetCollection(this.engine, collection);
    if (n < 0) throw new Error(`resetCollection failed: ${this.native.lastError()}`);
    return n;
  }

  /** Drop every index family declared for a collection; documents are untouched. */
  async dropIndexes(collection: string): Promise<void> {
    this.assertOpen();
    const ok = this.native.dropIndexes(this.engine, collection);
    if (ok !== 0) throw new Error(`dropIndexes failed: ${this.native.lastError()}`);
  }

  /** One-pass declaration of every index family. */
  async ensureIndexes(schema: {
    secondary?: Array<[string, string]>;
    composite?: Array<[string, string[]]>;
    fts?: Array<[string, string]>;
    vector?: Array<[string, string, number, number]>;
    tracked?: string[];
  }): Promise<void> {
    this.assertOpen();
    const ok = this.native.engineEnsureIndexes(this.engine, JSON.stringify(schema));
    if (ok !== 0) throw new Error(`ensureIndexes failed: ${this.native.lastError()}`);
  }

  /** Live trigger-mode switch; the interval value is untouched. */
  setCommitTriggerMode(mode: 'legacy' | 'strict-time'): void {
    this.assertOpen();
    this.native.engineSetCommitTriggerMode(this.engine, mode === 'strict-time' ? 1 : 0);
  }

  /**
   * Run an HQL script. The rows are plain objects: the document's id (only
   * when the row is a document) beside the output columns.
   *
   * The parameters are values, not text: an object binds the named ones
   * (`$name`), an array the positional ones (`$1`).
   */
  async hql(script: string, params?: HqlParams): Promise<HqlRow[]> {
    this.assertOpen();
    const json = this.native.hqlExecute(this.engine, script, hqlParamsJson(params));
    if (json === null) throw hqlError(this.native);
    return JSON.parse(json) as HqlRow[];
  }

  /**
   * Open an HQL session - the transaction state holds **across the calls**,
   * so a `BEGIN` in one call and a `COMMIT` in the next are one
   * transaction.
   */
  hqlSession(): HqlSession {
    this.assertOpen();
    return new HqlSession(this.native, this.engine);
  }

  nativeBindings(): NativeBindings { return this.native; }
  engineHandle(): unknown { return this.engine; }

  private assertOpen(): void {
    if (this.isClosed) throw new Error('HakoClient is already closed');
  }
}

export class NetSyncer {
  private closed = false;

  constructor(private readonly native: NativeBindings, private readonly handle: unknown) {}

  async start(port: number): Promise<void> {
    ensureOk(this.native.netSyncerStart(this.handle, port), this.native, 'netSyncerStart');
  }

  /**
   * Discovery transports: 0 = mDNS (desktop default), 1 = UDP broadcast
   * (mobile default, no multicast), 2 = both (mixed groups). Takes effect
   * at start(). Mirrors the CLI `--discovery` flag.
   */
  async setDiscoveryMode(mode: 0 | 1 | 2): Promise<void> {
    ensureOk(this.native.netSyncerSetDiscovery(this.handle, mode), this.native, 'netSyncerSetDiscovery');
  }

  async status<T = unknown>(): Promise<T | null> {
    const raw = this.native.netSyncerStatus(this.handle);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.native.netSyncerFree(this.handle);
    this.closed = true;
  }
}

export class CloudSync {
  private closed = false;

  constructor(private readonly native: NativeBindings, private readonly handle: unknown) {}

  async start(address: string): Promise<void> {
    ensureOk(this.native.cloudSyncStart(this.handle, address), this.native, 'cloudSyncStart');
  }

  async status<T = unknown>(): Promise<T | null> {
    const raw = this.native.cloudSyncStatus(this.handle);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  stop(): void {
    if (this.closed) return;
    this.native.cloudSyncStop(this.handle);
  }

  close(): void {
    this.stop();
    this.native.cloudSyncFree(this.handle);
    this.closed = true;
  }
}

/**
 * One row of a batch that joins a transaction (#691).
 *
 * `put` replaces the document, `patch` merges the fields into it, `delete`
 * removes it. The rows are buffered in the transaction: the commit applies
 * them in one batch, with the transaction's conflict detection.
 */
export type TransactionBatchRow =
  | { op: 'put'; collection: string; id: string; data: HakoDocData }
  | { op: 'patch'; collection: string; id: string; data: HakoDocData }
  | { op: 'delete'; collection: string; id: string };

export class Transaction {
  private disposed = false;

  constructor(
    private readonly native: NativeBindings,
    private readonly engine: unknown,
    readonly handle: unknown = native.transactionBegin(engine)
  ) {
    if (!handle) throw new Error(`transactionBegin failed: ${native.lastError()}`);
  }

  async get(collection: string, docId: string): Promise<DocumentSnapshot> {
    this.ensureActive();
    const doc = this.native.transactionGet(this.engine, this.handle, collection, docId);
    if (!doc) return new DocumentSnapshot(docId, false);
    const json = this.native.docToJson(doc);
    this.native.docFree(doc);
    return new DocumentSnapshot(docId, true, parseDocJson(json));
  }

  /** Batched read: one snapshot, output aligned with ids; missing ids are null. */
  async getMany(collection: string, ids: string[]): Promise<(HakoDocData | null)[]> {
    this.ensureActive();
    const json = this.native.transactionGetMany(this.engine, this.handle, collection, JSON.stringify(ids));
    if (json === null) throw new Error(`transactionGetMany: ${this.native.lastError()}`);
    return JSON.parse(json) as (HakoDocData | null)[];
  }

  /** Merge-patch a doc inside the transaction (F5). */
  patch(collection: string, docId: string, data: HakoDocData): this {
    this.ensureActive();
    ensureOk(this.native.transactionPatch(this.engine, this.handle, collection, docId, JSON.stringify(data)), this.native, 'transactionPatch');
    return this;
  }

  set(collection: string, docId: string, data: HakoDocData): this {
    this.ensureActive();
    const doc = toNativeDoc(this.native, data);
    try {
      ensureOk(this.native.transactionSet(this.handle, collection, docId, doc), this.native, 'transactionSet');
    } finally {
      this.native.docFree(doc);
    }
    return this;
  }

  /**
   * #691: join a batch of mutations to the transaction.
   *
   * The rows are buffered in the transaction: the commit applies them in one
   * batch, with the transaction's read-set and the engine's conflict
   * detection (a concurrent write to a patched document conflicts, exactly
   * like the per-document `patch`).
   *
   * ```ts
   * await client.runTransaction(async (tx) => {
   *   tx.writeBatch([
   *     { op: 'put', collection: 'users', id: 'u1', data: { name: 'alice' } },
   *     { op: 'patch', collection: 'users', id: 'u2', data: { name: 'bob' } },
   *   ]);
   * });
   * ```
   */
  writeBatch(rows: TransactionBatchRow[]): this {
    this.ensureActive();
    const batch = this.native.batchNew();
    if (!batch) throw new Error(`batchNew failed: ${this.native.lastError()}`);
    try {
      for (const row of rows) {
        if (row.op === 'delete') {
          ensureOk(this.native.batchDelete(batch, row.collection, row.id), this.native, 'batchDelete');
        } else if (row.op === 'patch') {
          ensureOk(this.native.batchPatch(batch, row.collection, row.id, JSON.stringify(row.data)), this.native, 'batchPatch');
        } else {
          const doc = toNativeDoc(this.native, row.data);
          try {
            ensureOk(this.native.batchSet(batch, row.collection, row.id, doc), this.native, 'batchSet');
          } finally {
            this.native.docFree(doc);
          }
        }
      }
      ensureOk(this.native.transactionWriteBatch(this.engine, this.handle, batch), this.native, 'transactionWriteBatch');
    } finally {
      this.native.batchFree(batch);
    }
    return this;
  }

  dispose(): void {
    if (this.disposed) return;
    this.native.transactionFree(this.handle);
    this.disposed = true;
  }

  private ensureActive(): void {
    if (this.disposed) throw new Error('Transaction has already been committed/disposed');
  }
}

/**
 * An HQL session: the transaction state holds **across the calls**, so a
 * `BEGIN` in one call and a `COMMIT` in the next are one transaction.
 *
 * The commit carries the engine's own conflict detection - a conflict is
 * an error, never a silent overwrite.
 */
export class HqlSession {
  private disposed = false;

  constructor(
    private readonly native: NativeBindings,
    private readonly engine: unknown,
    readonly handle: unknown = native.hqlBegin(engine)
  ) {
    if (!handle) throw new Error(`hk_hql_begin failed: ${native.lastError()}`);
  }

  /** Run a script in the session (the open transaction carries over). */
  async execute(script: string, params?: HqlParams): Promise<HqlRow[]> {
    this.ensureActive();
    const json = this.native.hqlExecuteIn(this.handle, script, hqlParamsJson(params));
    if (json === null) throw hqlError(this.native);
    return JSON.parse(json) as HqlRow[];
  }

  /** Commit the session's transaction (the engine's conflict detection). */
  async commit(): Promise<void> {
    this.ensureActive();
    if (this.native.hqlCommit(this.handle) !== 0) throw hqlError(this.native);
  }

  /** Roll the session's transaction back (the writes never reach the engine). */
  async rollback(): Promise<void> {
    this.ensureActive();
    if (this.native.hqlRollback(this.handle) !== 0) throw hqlError(this.native);
  }

  /** Free the session; an open transaction is dropped with it. */
  dispose(): void {
    if (this.disposed) return;
    this.native.hqlFree(this.handle);
    this.disposed = true;
  }

  private ensureActive(): void {
    if (this.disposed) throw new Error('HqlSession has already been disposed');
  }
}

export class CollectionReference {
  constructor(private readonly client: HakoClient, private readonly name: string) { }

  doc(id: string): DocumentReference {
    return new DocumentReference(this.client, this.name, id);
  }

  onSnapshot(callback: (snapshot: HakoDocData[]) => void): Unsubscribe {
    return new Query(this.client, this.name).onSnapshot(callback);
  }

  // 3. FIXED: Updated 'op' signature to include 'in'
  where(field: string, op: '==' | '!=' | '>' | '>=' | '<' | '<=' | 'match' | 'matchPrefix' | 'contains' | 'startsWith' | 'in' | 'not-in' | 'array-contains' | 'array-contains-any', value: any): Query {
    return new Query(this.client, this.name).where(field, op, value);
  }

  orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): Query {
    return new Query(this.client, this.name).orderBy(field, direction);
  }

  limit(max: number): Query {
    return new Query(this.client, this.name).limit(max);
  }

  select(...fields: string[]): Query {
    return new Query(this.client, this.name).select(...fields);
  }

  async get(): Promise<HakoDocData[]> {
    return new Query(this.client, this.name).get();
  }

  async count(): Promise<number> {
    return new Query(this.client, this.name).count();
  }

  whereElemMatch(field: string, filters: ElemFilter[]): Query {
    return new Query(this.client, this.name).whereElemMatch(field, filters);
  }

  whereArrayAllEq(field: string, value: unknown): Query {
    return new Query(this.client, this.name).whereArrayAllEq(field, value);
  }

  whereNear(field: string, vec: number[] | Float32Array): Query {
    return new Query(this.client, this.name).whereNear(field, vec);
  }

  whereTraverse(
    startCol: string,
    startId: string,
    direction: TraverseDirection = 'outgoing',
    edge: string | null = null,
    maxDepth = 3
  ): Query {
    return new Query(this.client, this.name).whereTraverse(startCol, startId, direction, edge, maxDepth);
  }

  /** @deprecated Prefer `client.ensureIndexes({ secondary: [[collection, field]] })`. */
  async createIndex(field: string): Promise<void> {
    warnDeprecated('collection.createIndex()', 'client.ensureIndexes()');
    ensureOk(this.client.nativeBindings().createSimpleIndex(this.client.engineHandle(), this.name, field), this.client.nativeBindings(), 'createIndex');
  }

  /** @deprecated Prefer `client.ensureIndexes({ vector: [...] })` or createVectorIndexV2 for tuned params. */
  async createVectorIndex(field: string, dim: number, metric: VectorMetric = 'cosine'): Promise<void> {
    warnDeprecated('collection.createVectorIndex()', 'client.ensureIndexes()');
    ensureOk(this.client.nativeBindings().createVectorIndex(this.client.engineHandle(), this.name, field, dim, metric === 'l2' ? 1 : 0), this.client.nativeBindings(), 'createVectorIndex');
  }

  /** KNN search: nearest-first [{id, score, doc}]. Optional filters use the canonical filtered lane; embeddings are binary LE-f32. */
  async findNear(field: string, query: number[] | Float32Array, k = 10, filters: NativeFilter[] | null = null): Promise<NearHit[]> {
    const native = this.client.nativeBindings();
    const vec = query instanceof Float32Array ? query : Float32Array.from(query);
    const json = native.findNearScoredFiltered(
      this.client.engineHandle(), this.name, field, vec, k, 0,
      filters === null ? null : JSON.stringify(filters),
    );
    if (json === null) throw new Error(`findNear failed: ${native.lastError()}`);
    return JSON.parse(json) as NearHit[];
  }

  /** @deprecated Prefer `client.ensureIndexes({ tracked: [collection] })`. */
  async createTraverseIndex(): Promise<void> {
    warnDeprecated('collection.createTraverseIndex()', 'client.ensureIndexes()');
    ensureOk(this.client.nativeBindings().createTraverseIndex(this.client.engineHandle(), this.name), this.client.nativeBindings(), 'createTraverseIndex');
  }

  /** @deprecated Prefer `findPathsFull()` (v4 FFI). */
  async findPaths(id: string, direction: TraverseDirection = 'outgoing', edge: string | null = null, maxDepth = 10, k = 100): Promise<PathHit[]> {
    warnDeprecated('collection.findPaths()', 'collection.findPathsFull()');
    const native = this.client.nativeBindings();
    const dir = direction === 'incoming' ? 1 : direction === 'both' ? 2 : 0;
    const json = native.engineFindPaths(this.client.engineHandle(), this.name, id, dir, edge, maxDepth, k);
    if (json === null) throw new Error(`findPaths failed: ${native.lastError()}`);
    return JSON.parse(json) as PathHit[];
  }

  async createEdgeIndex(): Promise<void> {
    ensureOk(this.client.nativeBindings().createEdgeIndex(this.client.engineHandle(), this.name), this.client.nativeBindings(), 'createEdgeIndex');
  }

  /** @deprecated Prefer `shortestPathsFull()` (v4 FFI). */
  async shortestPaths(id: string, via: string, weight: string | null = null, direction: TraverseDirection = 'outgoing', edge: string | null = null, maxDepth = 10, k = 100): Promise<PathHit[]> {
    warnDeprecated('collection.shortestPaths()', 'collection.shortestPathsFull()');
    const native = this.client.nativeBindings();
    const dir = direction === 'incoming' ? 1 : direction === 'both' ? 2 : 0;
    const json = native.engineShortestPaths(this.client.engineHandle(), this.name, id, dir, edge, via, weight, maxDepth, k);
    if (json === null) throw new Error(`shortestPaths failed: ${native.lastError()}`);
    return JSON.parse(json) as PathHit[];
  }

  /** @deprecated Prefer `client.ensureIndexes({ fts: [[collection, field]] })`. */
  async createFtsIndex(field: string): Promise<void> {
    warnDeprecated('collection.createFtsIndex()', 'client.ensureIndexes()');
    ensureOk(this.client.nativeBindings().createFtsIndex(this.client.engineHandle(), this.name, field), this.client.nativeBindings(), 'createFtsIndex');
  }

  /** @deprecated Prefer `client.ensureIndexes({ composite: [[collection, fields]] })`. */
  async createCompositeIndex(fields: { field: string; desc?: boolean }[]): Promise<number> {
    return this.client.createCompositeIndex(this.name, fields);
  }

  /** One-pass equivalent of multiple createIndex/createCompositeIndex calls. */
  async createIndexes(fields: string[], composites: { field: string; desc?: boolean }[][]): Promise<number[]> {
    return this.client.createIndexes(this.name, fields, composites);
  }

  /** @deprecated Prefer `client.dropIndexes(collection)`. */
  async dropIndex(field: string): Promise<void> {
    warnDeprecated('collection.dropIndex()', 'client.dropIndexes()');
    ensureOk(this.client.nativeBindings().dropSimpleIndex(this.client.engineHandle(), this.name, field), this.client.nativeBindings(), 'dropIndex');
  }

  /** @deprecated Prefer `client.dropIndexes(collection)`. */
  async dropVectorIndex(field: string): Promise<void> {
    warnDeprecated('collection.dropVectorIndex()', 'client.dropIndexes()');
    ensureOk(this.client.nativeBindings().dropVectorIndex(this.client.engineHandle(), this.name, field), this.client.nativeBindings(), 'dropVectorIndex');
  }

  /** @deprecated Prefer `client.dropIndexes(collection)`. */
  async dropCompositeIndex(id: number): Promise<void> {
    warnDeprecated('collection.dropCompositeIndex()', 'client.dropIndexes()');
    ensureOk(this.client.nativeBindings().dropCompositeIndex(this.client.engineHandle(), this.name, id), this.client.nativeBindings(), 'dropCompositeIndex');
  }

  async dropEdgeIndex(): Promise<void> {
    ensureOk(this.client.nativeBindings().dropEdgeIndex(this.client.engineHandle(), this.name), this.client.nativeBindings(), 'dropEdgeIndex');
  }

  /** @deprecated Prefer `client.dropIndexes(collection)`. */
  async dropFtsIndex(field: string): Promise<void> {
    warnDeprecated('collection.dropFtsIndex()', 'client.dropIndexes()');
    ensureOk(this.client.nativeBindings().dropFtsIndex(this.client.engineHandle(), this.name, field), this.client.nativeBindings(), 'dropFtsIndex');
  }

  /** @deprecated Prefer `client.dropIndexes(collection)`. */
  async dropTraverseIndex(): Promise<void> {
    warnDeprecated('collection.dropTraverseIndex()', 'client.dropIndexes()');
    ensureOk(this.client.nativeBindings().dropTraverseIndex(this.client.engineHandle(), this.name), this.client.nativeBindings(), 'dropTraverseIndex');
  }

  /** HNSW-tuned vector index (m = edges per node, efConstruction = build beam, efSearch = query beam; 0 = engine default). binaryStage1 enables the popcount stage-1 filter (0 = int8 default). */
  async createVectorIndexV2(field: string, dim: number, metric: VectorMetric = 'cosine', m = 0, efConstruction = 0, efSearch = 0, binaryStage1 = 0): Promise<void> {
    ensureOk(this.client.nativeBindings().createVectorIndexV2(this.client.engineHandle(), this.name, field, dim, metric === 'l2' ? 1 : 0, m, efConstruction, efSearch, binaryStage1), this.client.nativeBindings(), 'createVectorIndexV2');
  }

  /** Graph BFS with the v0.19 extensions: via-edge hops, node/edge predicates, opt-in path/via projections. */
  async findPathsFull(id: string, opts: PathOptions = {}): Promise<PathHit[]> {
    const native = this.client.nativeBindings();
    const o = resolvePathOptions(opts);
    const json = native.findPathsFull(this.client.engineHandle(), this.name, id, o.direction, o.edge, o.via, o.maxDepth, o.k, o.includePath, o.includeVia, o.nodeField, o.nodeJSON, o.typeField, o.typeJSON, o.matchField, o.matchJSON);
    if (json === null) throw new Error(`findPathsFull failed: ${native.lastError()}`);
    return JSON.parse(json) as PathHit[];
  }

  /** Weighted shortest paths with the same extensions as findPathsFull. */
  async shortestPathsFull(id: string, via: string | null, opts: PathOptions = {}): Promise<PathHit[]> {
    const native = this.client.nativeBindings();
    const o = resolvePathOptions(opts);
    const json = native.simplePathsFull(this.client.engineHandle(), this.name, id, o.direction, o.edge, via, o.weight ?? null, o.maxDepth, o.k, o.includePath, o.includeVia, o.nodeField, o.nodeJSON, o.typeField, o.typeJSON, o.matchField, o.matchJSON);
    if (json === null) throw new Error(`shortestPathsFull failed: ${native.lastError()}`);
    return JSON.parse(json) as PathHit[];
  }

  /** Serialize the collection's ref graph (nodes + edges) as JSON. */
  async exportGraph(opts: PathOptions = {}): Promise<unknown> {
    const native = this.client.nativeBindings();
    const o = resolvePathOptions(opts);
    const json = native.exportGraph(this.client.engineHandle(), this.name, o.direction, o.edge, o.via, o.nodeField, o.nodeJSON);
    if (json === null) throw new Error(`exportGraph failed: ${native.lastError()}`);
    return JSON.parse(json);
  }

  /** Whole-graph analysis: "components" | "cycle" | "topo" | "degrees". */
  async graphAnalysis(op: 'components' | 'cycle' | 'topo' | 'degrees', opts: PathOptions = {}): Promise<unknown> {
    const native = this.client.nativeBindings();
    const o = resolvePathOptions(opts);
    const json = native.graphAnalysis(this.client.engineHandle(), this.name, op, o.direction, o.edge, o.via, o.nodeField, o.nodeJSON);
    if (json === null) throw new Error(`graphAnalysis failed: ${native.lastError()}`);
    return JSON.parse(json);
  }

  /** Personalized PageRank: seeds = ["col/id"] or null for classic; damping 0 = 0.85; top 0 = all nodes. */
  async graphPagerank(seeds: string[] | null, opts: PathOptions & { damping?: number; top?: number } = {}): Promise<unknown> {
    const native = this.client.nativeBindings();
    const o = resolvePathOptions(opts);
    const json = native.graphPagerank(this.client.engineHandle(), this.name, seeds === null ? null : JSON.stringify(seeds), o.direction, o.edge, o.via, o.nodeField, o.nodeJSON, opts.damping ?? 0, opts.top ?? 0);
    if (json === null) throw new Error(`graphPagerank failed: ${native.lastError()}`);
    return JSON.parse(json);
  }

  /** Seed-scoped N-hop subgraph: same node/edge shape as exportGraph, scoped to one seed. nodeCap 0 = unlimited. */
  async subgraph(seedId: string, opts: PathOptions & { nodeCap?: number } = {}): Promise<unknown> {
    const native = this.client.nativeBindings();
    const o = resolvePathOptions(opts);
    const json = native.subgraph(this.client.engineHandle(), this.name, seedId, o.maxDepth, o.direction, o.edge, o.via, o.nodeField, o.nodeJSON, opts.nodeCap ?? 0);
    if (json === null) throw new Error(`subgraph failed: ${native.lastError()}`);
    return JSON.parse(json);
  }

  /** Hybrid retrieval: FTS + KNN fused with RRF. Optional filters use the canonical filtered lane; rrfK 0 = default 60. */
  async hybridSearch(textField: string, textQuery: string, vecField: string, vec: Float32Array, k = 10, rrfK = 0, filters: NativeFilter[] | null = null): Promise<unknown> {
    const native = this.client.nativeBindings();
    const json = native.hybridSearchFiltered(
      this.client.engineHandle(), this.name, textField, textQuery, vecField, vec, k, rrfK,
      filters === null ? null : JSON.stringify(filters),
    );
    if (json === null) throw new Error(`hybridSearch failed: ${native.lastError()}`);
    return JSON.parse(json);
  }
}

export class DocumentReference {
  constructor(private readonly client: HakoClient, readonly _collection: string, readonly _id: string) { }

  async set(data: HakoDocData): Promise<void> {
    await this.client.set(this._collection, this._id, data);
  }

  async update(data: HakoDocData): Promise<void> {
    await this.client.patch(this._collection, this._id, data);
  }

  async get(): Promise<DocumentSnapshot> {
    return this.client.get(this._collection, this._id);
  }

  async delete(): Promise<void> {
    await this.client.delete(this._collection, this._id);
  }

  async getByReference(fieldKey: string): Promise<DocumentSnapshot | null> {
    const snap = await this.get();
    if (!snap.exists) return null;
    return this.client.getByReference(snap, fieldKey);
  }
}

/**
 * Which FFI execution lane `Query.get()` uses. All modes return JS objects;
 * they differ in materialization cost, not in output shape.
 * - `docs` (default): canonical `hk_query_execute_ex` path.
 * - `json`: pinned-byte JSON egress (`hk_query_execute_json`).
 * - `handles` / `raw`: advanced native lanes, materialized to JS objects
 *   for convenience; use `nativeBindings()` directly for zero-copy access.
 */
export interface QueryGetOptions {
  mode?: 'docs' | 'json' | 'handles' | 'raw';
}

export class Query {
  private _startAfterSnapshot?: DocumentSnapshot;
  private _startAtSnapshot?: DocumentSnapshot;
  private _endAtSnapshot?: DocumentSnapshot;
  private _endBeforeSnapshot?: DocumentSnapshot;
  private _startAfterRawAnchor?: { snap: RawQuerySnapshot; index: number };
  private readonly filters: QueryConstraint[] = [];
  private readonly orFilters: QueryConstraint[] = [];
  private order?: QueryOrder;
private queryLimit?: number;
private queryOffset?: number;
private projection: string[] = [];
private distinctFields: string[] = [];
private deferBlobsDef = false;
private near?: { field: string; vec: Float32Array };
private traverse?: { startCol: string; startId: string; direction: number; edge: string | null; maxDepth: number };

  constructor(private readonly client: HakoClient, private readonly collection: string) { }

  where(field: string, op: '==' | '!=' | '>' | '>=' | '<' | '<=' | 'match' | 'matchPrefix' | 'contains' | 'startsWith' | 'in' | 'not-in' | 'array-contains' | 'array-contains-any', value: any): Query {
    this.filters.push({ field, op, value });
    return this;
  }

  orWhere(field: string, op: '==' | '!=' | '>' | '>=' | '<' | '<=' | 'match' | 'matchPrefix' | 'contains' | 'startsWith', value: any): Query {
    this.orFilters.push({ field, op, value });
    return this;
  }

  startAfter(snapshot: DocumentSnapshot): Query {
    this._startAfterSnapshot = snapshot;
    return this;
  }

  /** Keyset anchor from a raw row — no decode. Prefer one anchor kind. */
  startAfterRaw(snap: RawQuerySnapshot, index: number): Query {
    this._startAfterRawAnchor = { snap, index };
    return this;
  }

  startAt(snapshot: DocumentSnapshot): Query {
    this._startAtSnapshot = snapshot;
    return this;
  }

  endAt(snapshot: DocumentSnapshot): Query {
    this._endAtSnapshot = snapshot;
    return this;
  }

  endBefore(snapshot: DocumentSnapshot): Query {
    this._endBeforeSnapshot = snapshot;
    return this;
  }

  orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): Query {
    this.order = { field, ascending: direction === 'asc' };
    return this;
  }

  limit(max: number): Query {
    this.queryLimit = max;
    return this;
  }

  offset(skip: number): Query {
    this.queryOffset = skip;
    return this;
  }

select(...fields: string[]): Query {
this.projection = fields;
return this;
}

/**
 * Keep one row per distinct value of the given fields (#675).
 *
 * The first occurrence wins, in the engine's own row order; `limit()` and
 * `offset()` count the DISTINCT rows. The fields must be among the
 * projected fields (or the query must project nothing) - the engine reads
 * the value it de-duplicates on from the row.
 */
distinct(...fields: string[]): Query {
this.distinctFields = fields;
return this;
}

deferBlobs(defer = true): Query {
this.deferBlobsDef = defer;
return this;
}

  /** Array-of-objects predicate: every element must match all filters (F3). */
  whereElemMatch(field: string, filters: ElemFilter[]): Query {
    this.filters.push({ field, op: 'elemMatch', value: filters });
    return this;
  }

  /** Array predicate: every element equals value (scalar JSON) (F3). */
  whereArrayAllEq(field: string, value: unknown): Query {
    this.filters.push({ field, op: 'arrayAllEq', value });
    return this;
  }

  /** KNN marker; the result cap rides limit() (F3). */
  whereNear(field: string, vec: number[] | Float32Array): Query {
    this.near = { field, vec: vec instanceof Float32Array ? vec : Float32Array.from(vec) };
    return this;
  }

  /** BFS graph marker; edge null = any reference field (F3). */
  whereTraverse(
    startCol: string,
    startId: string,
    direction: TraverseDirection = 'outgoing',
    edge: string | null = null,
    maxDepth = 3
  ): Query {
    const dir = direction === 'incoming' ? 1 : direction === 'both' ? 2 : 0;
    this.traverse = { startCol, startId, direction: dir, edge, maxDepth };
    return this;
  }

  private prepareNativeQuery(): unknown {
    const native = this.client.nativeBindings();
    const handle = this.client.acquireQuery(this.collection);

    try {
      for (const filter of this.filters) {
        switch (filter.op) {
          case '==':
            if (typeof filter.value === 'string') {
              ensureOk(native.queryWhereEqStr(handle, filter.field, filter.value), native, 'queryWhereEqStr');
            } else if (typeof filter.value === 'boolean') {
              ensureOk(native.queryWhereEqBool(handle, filter.field, filter.value), native, 'queryWhereEqBool');
            } else {
              ensureOk(native.queryWhereEqInt(handle, filter.field, filter.value), native, 'queryWhereEqInt');
            }
            break;
          case '!=':
          case '>':
          case '>=':
          case '<':
          case '<=':
            if (typeof filter.value === 'string') {
              if (filter.op === '!=') ensureOk(native.queryWhereNeStr(handle, filter.field, filter.value), native, 'queryWhereNeStr');
              else if (filter.op === '>') ensureOk(native.queryWhereGtStr(handle, filter.field, filter.value), native, 'queryWhereGtStr');
              else if (filter.op === '>=') ensureOk(native.queryWhereGteStr(handle, filter.field, filter.value), native, 'queryWhereGteStr');
              else if (filter.op === '<') ensureOk(native.queryWhereLtStr(handle, filter.field, filter.value), native, 'queryWhereLtStr');
              else ensureOk(native.queryWhereLteStr(handle, filter.field, filter.value), native, 'queryWhereLteStr');
            } else {
              if (filter.op === '!=') ensureOk(native.queryWhereNeInt(handle, filter.field, filter.value), native, 'queryWhereNeInt');
              else if (filter.op === '>') ensureOk(native.queryWhereGtInt(handle, filter.field, filter.value), native, 'queryWhereGtInt');
              else if (filter.op === '>=') ensureOk(native.queryWhereGteInt(handle, filter.field, filter.value), native, 'queryWhereGteInt');
              else if (filter.op === '<') ensureOk(native.queryWhereLtInt(handle, filter.field, filter.value), native, 'queryWhereLtInt');
              else ensureOk(native.queryWhereLteInt(handle, filter.field, filter.value), native, 'queryWhereLteInt');
            }
            break;
          case 'match':
            ensureOk(native.queryWhereMatch(handle, filter.field, String(filter.value)), native, 'queryWhereMatch');
            break;
          case 'matchPrefix':
            ensureOk(native.queryWhereMatchPrefix(handle, filter.field, String(filter.value)), native, 'queryWhereMatchPrefix');
            break;
          case 'contains':
            ensureOk(native.queryWhereContains(handle, filter.field, String(filter.value)), native, 'queryWhereContains');
            break;
          case 'startsWith':
            ensureOk(native.queryWhereStartsWith(handle, filter.field, String(filter.value)), native, 'queryWhereStartsWith');
            break;
          case 'in':
          case 'not-in':
          case 'array-contains-any':
            const arr = native.arrayNew();
            (filter.value as any[]).forEach(v => {
              if (typeof v === 'string') native.arrayAppendStr(arr, v);
              else native.arrayAppendInt(arr, v);
            });
            if (filter.op === 'in') ensureOk(native.queryWhereIn(handle, filter.field, arr), native, 'queryWhereIn');
            else if (filter.op === 'not-in') ensureOk(native.queryWhereNotIn(handle, filter.field, arr), native, 'queryWhereNotIn');
            else ensureOk(native.queryWhereArrayContainsAny(handle, filter.field, arr), native, 'queryWhereArrayContainsAny');
            break;
          case 'array-contains':
            if (typeof filter.value === 'string') ensureOk(native.queryWhereArrayContainsStr(handle, filter.field, filter.value), native, 'queryWhereArrayContainsStr');
            else ensureOk(native.queryWhereArrayContainsInt(handle, filter.field, filter.value), native, 'queryWhereArrayContainsInt');
            break;
          case 'elemMatch':
            ensureOk(native.queryWhereElemMatch(handle, filter.field, JSON.stringify(filter.value)), native, 'queryWhereElemMatch');
            break;
          case 'arrayAllEq':
            ensureOk(native.queryWhereArrayAllEq(handle, filter.field, JSON.stringify(filter.value)), native, 'queryWhereArrayAllEq');
            break;
        }
      }

      for (const filter of this.orFilters) {
        if (typeof filter.value === 'string') {
          ensureOk(native.queryWhereOrStr(handle, filter.field, filter.value), native, 'queryWhereOrStr');
        } else {
          ensureOk(native.queryWhereOrInt(handle, filter.field, filter.value), native, 'queryWhereOrInt');
        }
      }

      // Cursor anchors need ORDER BY to be set first in the C ABI.
      if (this.order) ensureOk(native.queryOrderBy(handle, this.order.field, this.order.ascending), native, 'queryOrderBy');
      if (this._startAtSnapshot?._nativeHandle) {
        ensureOk(native.queryStartAt(handle, this._startAtSnapshot._nativeHandle), native, 'queryStartAt');
      }
      if (this._startAfterSnapshot?._nativeHandle) {
        ensureOk(native.queryStartAfter(handle, this._startAfterSnapshot._nativeHandle), native, 'queryStartAfter');
      }
      if (this._startAfterRawAnchor) {
        ensureOk(native.queryStartAfterRaw(handle, this._startAfterRawAnchor.snap.rawHandleAt(this._startAfterRawAnchor.index)), native, 'queryStartAfterRaw');
      }
      if (this._endAtSnapshot?._nativeHandle) {
        ensureOk(native.queryEndAt(handle, this._endAtSnapshot._nativeHandle), native, 'queryEndAt');
      }
      if (this._endBeforeSnapshot?._nativeHandle) {
        ensureOk(native.queryEndBefore(handle, this._endBeforeSnapshot._nativeHandle), native, 'queryEndBefore');
      }

      if (this.near) ensureOk(native.queryWhereNear(handle, this.near.field, this.near.vec), native, 'queryWhereNear');
      if (this.traverse) {
        const t = this.traverse;
        ensureOk(native.queryWhereTraverse(handle, t.startCol, t.startId, t.direction, t.edge, t.maxDepth), native, 'queryWhereTraverse');
      }

      if (this.queryLimit !== undefined) ensureOk(native.queryLimit(handle, this.queryLimit), native, 'queryLimit');
      if (this.queryOffset !== undefined) ensureOk(native.queryOffset(handle, this.queryOffset), native, 'queryOffset');
      for (const field of this.projection) ensureOk(native.querySelectField(handle, field), native, 'querySelectField');
      for (const field of this.distinctFields) ensureOk(native.queryDistinct(handle, field), native, 'queryDistinct');
      if (this.deferBlobsDef) ensureOk(native.queryDeferBlobs(handle, true), native, 'queryDeferBlobs');

      return handle;
    } catch (err) {
      this.client.releaseQuery(this.collection, handle);
      throw err;
    }
  }

  /**
   * Execute the query. `mode` selects the FFI execution lane; all modes
   * return the same JS shape. Default is the canonical `docs` path.
   */
  async get(options: QueryGetOptions = {}): Promise<HakoDocData[]> {
    const native = this.client.nativeBindings();
    const engine = this.client.engineHandle();
    const handle = this.prepareNativeQuery();
    try {
      switch (options.mode ?? 'docs') {
        case 'json':
          return parseQueryRows(native.queryExecuteJson(engine, handle));
        case 'handles': {
          const rs = native.queryExecuteToHandles(engine, handle);
          try {
            return parseQueryRows(native.resultSetToJson(rs));
          } finally {
            native.resultSetFree(rs);
          }
        }
        case 'raw': {
          const rs = native.queryExecuteRaw(engine, handle);
          const rows: HakoDocData[] = [];
          try {
            const count = native.rawResultCount(rs);
            for (let i = 0; i < count; i++) {
              const raw = native.rawResultGet(rs, i);
              if (!raw) continue;
              const doc = native.rawDocToDoc(engine, raw, this.collection);
              if (!doc) continue;
              try {
                const json = native.docToJson(doc);
                if (json) rows.push(JSON.parse(json) as HakoDocData);
              } finally {
                native.docFree(doc);
              }
            }
          } finally {
            native.rawResultFree(rs);
          }
          return rows;
        }
        case 'docs':
        default:
          return parseQueryRows(native.queryExecuteEx(engine, handle, null));
      }
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /**
   * Alias for `get({ mode: 'json' })`: JSON emitted from pinned bytes,
   * same shape as `get()`. Projections keep the projected executor's shape.
   * @deprecated Prefer `get({ mode: 'json' })` so the materialization lane is explicit.
   */
  async getJson(): Promise<HakoDocData[]> {
    warnDeprecated('Query.getJson()', 'get({ mode: "json" })');
    return this.get({ mode: 'json' });
  }

  /**
   * #250: typed rows without JSON materialisation. Uses the view-doc cursor
   * so each field is pulled by name with its native type. Callers must
   * know which fields to read (pass `fields`), which is the usual case for
   * benchmark/UI consumers that only need a few columns.
   */
  async getViewRows(fields: string[]): Promise<Array<Record<string, unknown>>> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    const rows: Array<Record<string, unknown>> = [];
    try {
      native.cursorWalkView(this.client.engineHandle(), handle, (id: string, view: unknown) => {
        const row: Record<string, unknown> = { id };
        for (const field of fields) {
          const has = native.viewHasField(view, field);
          if (!has) continue;
          // Type probe via the typed getters; string falls back to getJson-like
          // path only if no scalar getter has the field.
          const i = native.viewGetInt(view, field);
          if (i !== null && i !== undefined) { row[field] = i; continue; }
          const f = native.viewGetFloat(view, field);
          if (f !== null && f !== undefined) { row[field] = f; continue; }
          const b = native.viewGetBool(view, field);
          if (b !== null && b !== undefined) { row[field] = b; continue; }
          const str = native.viewGetStr(view, field);
          if (str !== null && str !== undefined) row[field] = str;
        }
        rows.push(row);
        return true;
      });
      return rows;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /** Query plan JSON without executing the scan (F7). */
  async explain(): Promise<Record<string, unknown> | null> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      const json = native.queryExplain(this.client.engineHandle(), handle);
      return json ? (JSON.parse(json) as Record<string, unknown>) : null;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /**
   * Raw page: no decode, no JSON. Walk it with count/resolve, page with
   * startAfterRaw, free when done. Scan-many/touch-few is the shape this
   * pays for; resolving every row costs the same as get().
   */
  async getRaw(): Promise<RawQuerySnapshot> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      const rs = native.queryExecuteRaw(this.client.engineHandle(), handle);
      if (!rs) throw new Error(`queryExecuteRaw failed: ${native.lastError()}`);
      return new RawQuerySnapshot(this.client, this.collection, rs);
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  async delete(): Promise<number> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      const n = native.queryDelete(this.client.engineHandle(), handle);
      if (n < 0) throw new Error(`queryDelete failed: ${native.lastError()}`);
      return n;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /** Hard mass delete: no tombstone, no restore record. */
  async deleteHard(): Promise<number> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      const n = native.queryDeleteHard(this.client.engineHandle(), handle);
      if (n < 0) throw new Error(`queryDeleteHard failed: ${native.lastError()}`);
      return n;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /** Local-only mass delete: matched docs never leave this device. */
  async deleteLocal(): Promise<number> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      const n = native.queryDeleteLocal(this.client.engineHandle(), handle);
      if (n < 0) throw new Error(`queryDeleteLocal failed: ${native.lastError()}`);
      return n;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  async patch(data: HakoDocData): Promise<number> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    const patchDoc = toNativeDoc(native, data);
    try {
      const n = native.queryPatch(this.client.engineHandle(), handle, patchDoc);
      if (n < 0) throw new Error(`queryPatch failed: ${native.lastError()}`);
      return n;
    } finally {
      native.docFree(patchDoc);
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /**
   * #250: run several aggregation ops in ONE FFI round trip. Ops are
   * `{ count: true }` or `{ sum|avg|min|max: "<field>" }`.
   * Returns the raw engine map (keys like `count`, `sum_score`).
   */
  async aggregate(ops: Array<{ count?: boolean; sum?: string; avg?: string; min?: string; max?: string }>): Promise<Record<string, number>> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      for (const op of ops) {
        if (op.count) ensureOk(native.queryAggregateCount(handle), native, 'queryAggregateCount');
        if (op.sum) ensureOk(native.queryAggregateSum(handle, op.sum), native, 'queryAggregateSum');
        if (op.avg) ensureOk(native.queryAggregateAvg(handle, op.avg), native, 'queryAggregateAvg');
        if (op.min) ensureOk(native.queryAggregateMin(handle, op.min), native, 'queryAggregateMin');
        if (op.max) ensureOk(native.queryAggregateMax(handle, op.max), native, 'queryAggregateMax');
      }
      const json = native.queryExecuteAggregation(this.client.engineHandle(), handle);
      return json ? (JSON.parse(json) as Record<string, number>) : {};
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  async count(): Promise<number> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      ensureOk(native.queryAggregateCount(handle), native, 'queryAggregateCount');
      const json = native.queryExecuteAggregation(this.client.engineHandle(), handle);
      return json ? (JSON.parse(json).count || 0) : 0;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  async sum(field: string): Promise<number> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      ensureOk(native.queryAggregateSum(handle, field), native, 'queryAggregateSum');
      const json = native.queryExecuteAggregation(this.client.engineHandle(), handle);
      return json ? (JSON.parse(json)[`sum_${field}`] || 0) : 0;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  async avg(field: string): Promise<number> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      ensureOk(native.queryAggregateAvg(handle, field), native, 'queryAggregateAvg');
      const json = native.queryExecuteAggregation(this.client.engineHandle(), handle);
      return json ? (JSON.parse(json)[`avg_${field}`] || 0) : 0;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /** `null` when no matching document has a numeric `field`. */
  async min(field: string): Promise<number | null> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      ensureOk(native.queryAggregateMin(handle, field), native, 'queryAggregateMin');
      const json = native.queryExecuteAggregation(this.client.engineHandle(), handle);
      return json ? (JSON.parse(json)[`min_${field}`] ?? null) : null;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  /** `null` when no matching document has a numeric `field`. */
  async max(field: string): Promise<number | null> {
    const native = this.client.nativeBindings();
    const handle = this.prepareNativeQuery();
    try {
      ensureOk(native.queryAggregateMax(handle, field), native, 'queryAggregateMax');
      const json = native.queryExecuteAggregation(this.client.engineHandle(), handle);
      return json ? (JSON.parse(json)[`max_${field}`] ?? null) : null;
    } finally {
      this.client.releaseQuery(this.collection, handle);
    }
  }

  onSnapshot(callback: (snapshot: HakoDocData[]) => void): Unsubscribe {
    const native = this.client.nativeBindings();
    const internalWatcher: WatchCallback = async () => {
      const data = await this.get();
      callback(data);
    };
    const watchHandle = native.engineWatch(this.client.engineHandle(), this.collection, internalWatcher);
    this.get().then(callback);
    return async () => { native.watchFree(watchHandle); };
  }
}

export class WriteBatch {
  private readonly native: NativeBindings;
  private readonly handle: unknown;
  private committed = false;

  constructor(private readonly client: HakoClient) {
    this.native = client.nativeBindings();
    this.handle = this.native.batchNew();
    if (!this.handle) throw new Error(`batchNew failed: ${this.native.lastError()}`);
  }

  set(docRef: DocumentReference, data: HakoDocData): WriteBatch {
    this.ensureActive();
    const doc = toNativeDoc(this.native, data);
    try {
      ensureOk(this.native.batchSet(this.handle, docRef._collection, docRef._id, doc), this.native, 'batchSet');
      return this;
    } finally {
      this.native.docFree(doc);
    }
  }

  /** #250: one FFI call per document via hk_batch_set_json. */
  setJSON(docRef: DocumentReference, data: HakoDocData): WriteBatch {
    this.ensureActive();
    const json = JSON.stringify(data);
    ensureOk(this.native.batchSetJSON(this.handle, docRef._collection, docRef._id, json), this.native, 'batchSetJSON');
    return this;
  }

  /** #691: merge the fields into the document at the commit. */
  patch(docRef: DocumentReference, data: HakoDocData): WriteBatch {
    this.ensureActive();
    ensureOk(this.native.batchPatch(this.handle, docRef._collection, docRef._id, JSON.stringify(data)), this.native, 'batchPatch');
    return this;
  }

  delete(docRef: DocumentReference): WriteBatch {
    this.ensureActive();
    ensureOk(this.native.batchDelete(this.handle, docRef._collection, docRef._id), this.native, 'batchDelete');
    return this;
  }

  /** Batch delete with an explicit mode: 0/soft = restoreable, force = legacy
   * tombstone-only. batchDelete() keeps legacy/force for frozen contracts. */
  deleteEx(docRef: DocumentReference, force: boolean): WriteBatch {
    this.ensureActive();
    ensureOk(this.native.batchDeleteEx(this.handle, docRef._collection, docRef._id, force), this.native, 'batchDeleteEx');
    return this;
  }

  async commit(): Promise<void> {
    this.ensureActive();
    ensureOk(this.native.batchCommit(this.client.engineHandle(), this.handle), this.native, 'batchCommit');
    this.native.batchFree(this.handle);
    this.committed = true;
  }

  dispose(): void {
    if (this.committed) return;
    this.native.batchFree(this.handle);
    this.committed = true;
  }

  private ensureActive(): void {
    if (this.committed) throw new Error('WriteBatch is already committed/disposed');
  }
}
