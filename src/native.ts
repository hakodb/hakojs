/* eslint-disable @typescript-eslint/no-explicit-any */

type Handle = any;

/**
 * matches HK_OnSnapshotCallback in hako.h
 */
export type WatchCallback = (collection: string, path: string, kind: number) => void;

export interface NativeBindings {
  engineOpen(path: string): Handle;
  engineIsIndexesReady(engine: Handle): boolean;
  engineOpenWithConfig(path: string, config: Handle): Handle;
  engineFree(engine: Handle): void;
  engineBackup(engine: Handle, path: string): number; // Added
  engineCompact(engine: Handle): number;
  engineGetStats(engine: Handle): string | null;
  engineGetAuditLog(engine: Handle): string | null;
  engineSnapshotIndices(engine: Handle): number;
  engineListIndexes(engine: Handle, collection: string | null): string | null;

  // Configuration Builder
  configNew(): Handle;
  configFree(config: Handle): void;
  configSetDurability(config: Handle, mode: number): void;
  configSetEncryptionKey(config: Handle, key: string | null): void;
  configSetEncryptedCollections(config: Handle, collectionsJson: string | null): number;
  configSetAuditLog(config: Handle, enabled: boolean, path: string | null): void;
  configSetQueryWorkers(config: Handle, count: number): void;
  configSetMemoryLimits(config: Handle, mmap: number, maxInlined: number): void;
  configSetStorageTuning(
    config: Handle, 
    pageSize: number, 
    threshold: number, 
    groupCommit: number
  ): void;
  configSetBlobThreshold(config: Handle, thresholdBytes: number): void;
  configSetCompression(config: Handle, enabled: boolean, level: number): void;
  configSetBackgroundMaintenance(config: Handle, enabled: boolean): void;

  // Real-time Watch
  engineWatch(engine: Handle, collection: string, callback: WatchCallback): Handle;
  watchFree(watch: Handle): void;

  // Document Builder
  docNew(): Handle;
  docFree(doc: Handle): void;
  docInsertStr(doc: Handle, key: string, value: string): number;
  docInsertInt(doc: Handle, key: string, value: number | bigint): number;
  docInsertFloat(doc: Handle, key: string, value: number): number;
  docInsertBool(doc: Handle, key: string, value: boolean): number;
  docInsertNull(doc: Handle, key: string): number;
  docInsertBin(doc: Handle, key: string, bytes: Uint8Array): number;
  docInsertTimestamp(doc: Handle, key: string, micros: bigint): number; // Added
  docInsertServerTimestamp(doc: Handle, key: string): number; // Added
  docInsertReference(doc: Handle, key: string, targetCollection: string, targetId: string): number;
  docToJson(doc: Handle): string | null;

  // Engine CRUD
  engineInsert(engine: Handle, collection: string, docId: string, doc: Handle): number;
  engineGet(engine: Handle, collection: string, docId: string): Handle;
  engineDelete(engine: Handle, collection: string, docId: string): number;
  engineDeleteLocal(engine: Handle, collection: string, docId: string): number;
  engineDeleteEx(engine: Handle, collection: string, docId: string, force: boolean): number;
  engineRestore(engine: Handle, collection: string, docId: string): number;
  engineRestoreAvailable(engine: Handle, collection: string | null): string | null;
  engineDeleteQueue(engine: Handle, collection: string | null): string | null;
  engineSweepNow(engine: Handle): number;
  engineSetCollectionLocal(engine: Handle, collection: string, local: number): number;
  engineReplicateKey(engine: Handle, collection: string, docId: string): number;
  engineReplicateCollection(engine: Handle, collection: string): number;
  engineVacuumCollection(engine: Handle, collection: string): number;
  engineRelocateDocs(engine: Handle, src: string, dst: string, idsJson: string): string | null;
  engineLoadCollection(engine: Handle, collection: string): number;
  engineUnloadCollection(engine: Handle, collection: string): number;
  engineUnloadedCollections(engine: Handle): string | null;
  enginePatch(engine: Handle, collection: string, docId: string, updates: Handle): number;
  /**
   * #689: the upsert by conflict target - write the document, or update the
   * one that holds the conflict target's value. The JSON outcome: the
   * document's id and the branch (`inserted`).
   */
  upsert(engine: Handle, collection: string, conflictField: string, docId: string, fields: Handle): string | null;
  /**
   * #690: the batch upsert - many rows, one conflict resolution, one
   * batch. The rows' JSON: `[{"id":"...","fields":{...}}, ...]`. The JSON
   * outcome: one `{"id": "...", "inserted": true}` per row, in the rows'
   * order.
   */
  upsertBatch(engine: Handle, collection: string, conflictField: string, rowsJson: string): string | null;
  engineInsertSubDoc(engine: Handle, col: string, id: string, subCol: string, subId: string, doc: Handle): number;
  engineGetByRef(engine: Handle, doc: Handle, fieldKey: string): Handle;
  engineCreateIndex(engine: Handle, collection: string, fieldsJson: string): number;
  /** One-pass declaration; returns a JSON array of composite ids or null. */
  engineCreateIndexes(engine: Handle, collection: string, fieldsJson: string, compositesJson: string): string | null;

  // Atomic Batch
  batchNew(): Handle;
  batchFree(batch: Handle): void;
  batchSet(batch: Handle, collection: string, docId: string, doc: Handle): number;
  /** #691: the batch's patch op - the fields merge at the commit. */
  batchPatch(batch: Handle, collection: string, docId: string, updatesJson: string): number;
  batchDelete(batch: Handle, collection: string, docId: string): number;
  batchDeleteEx(batch: Handle, collection: string, docId: string, force: boolean): number;
  batchCommit(engine: Handle, batch: Handle): number;

  // Serializable Transactions
  transactionBegin(engine: Handle): Handle;
  transactionGet(engine: Handle, tx: Handle, collection: string, docId: string): Handle;
  transactionSet(tx: Handle, collection: string, docId: string, doc: Handle): number;
  /** #691: join a batch to the transaction (the batch is consumed). */
  transactionWriteBatch(engine: Handle, tx: Handle, batch: Handle): number;
  transactionCommit(engine: Handle, tx: Handle): number;
  transactionFree(tx: Handle): void;

  // HQL (core >=0.26.3): the command language. The rows come back as a
  // JSON array; the session holds the transaction across the calls.
  hqlExecute(engine: Handle, hql: string, paramsJson: string | null): string | null;
  hqlBegin(engine: Handle): Handle;
  hqlExecuteIn(session: Handle, hql: string, paramsJson: string | null): string | null;
  hqlCommit(session: Handle): number;
  hqlRollback(session: Handle): number;
  hqlFree(session: Handle): void;
  /** 0 = none, 1 = parse, 2 = plan, 3 = runtime. */
  hqlErrorKind(): number;

  // Query API
  queryNew(collection: string): Handle;
  queryFree(query: Handle): void;
  queryWhereEqStr(query: Handle, field: string, value: string): number;
  queryWhereEqBool(query: Handle, field: string, value: boolean): number;
  queryWhereEqInt(query: Handle, field: string, value: number | bigint): number;
  queryWhereNeStr(query: Handle, field: string, value: string): number;
  queryWhereNeInt(query: Handle, field: string, value: number | bigint): number;
  queryWhereGtStr(query: Handle, field: string, value: string): number;
  queryWhereGtInt(query: Handle, field: string, value: number | bigint): number;
  queryWhereGteStr(query: Handle, field: string, value: string): number;
  queryWhereGteInt(query: Handle, field: string, value: number | bigint): number;
  queryWhereLtStr(query: Handle, field: string, value: string): number;
  queryWhereLtInt(query: Handle, field: string, value: number | bigint): number;
  queryWhereLteStr(query: Handle, field: string, value: string): number;
  queryWhereLteInt(query: Handle, field: string, value: number | bigint): number;
  queryOrderBy(query: Handle, field: string, ascending: boolean): number;
  queryLimit(query: Handle, limit: number): number;
  queryOffset(query: Handle, offset: number): number;
  querySelectField(query: Handle, field: string): number;
  /** #675: the de-dup keys - one row per distinct value. */
  queryDistinct(query: Handle, field: string): number;
  /** @deprecated Use queryExecuteEx(engine, query, null). */
  queryExecute(engine: Handle, query: Handle): string | null;
  /** Canonical executor: pass null for no cancel, or an HK_Cancel* handle. */
  queryExecuteEx(engine: Handle, query: Handle, cancel: Handle | null): string | null;
  /** #250: reset a handle in place for reuse (no alloc/free). */
  queryReset(query: Handle, collection: string): number;
  /** @deprecated Use queryExecuteEx(engine, query, cancel). */
  queryExecuteWithCancel(engine: Handle, query: Handle, cancel: Handle): string | null;
  cancelNew(): Handle;
  cancel(cancel: Handle): void;
  cancelFree(cancel: Handle): void;
  queryDelete(engine: Handle, query: Handle): number;
  queryDeleteLocal(engine: Handle, query: Handle): number;
  queryPatch(engine: Handle, query: Handle, patchDoc: Handle): number;
  queryExecuteToHandles(engine: Handle, query: Handle): Handle;
  resultSetCount(results: Handle): number;
  resultSetGetDoc(results: Handle, index: number): Handle;
  resultSetFree(results: Handle): void;
  resultSetToJson(results: Handle): string | null;
  // Raw result sets (v0.8.3): pinned bytes, not decoded docs. Rows are
  // resolved selectively via rawDocToDoc (decode only what you touch);
  // page with queryStartAfterRaw (no decode at all). rawDocBytes/Id need
  // backend memory reads — use resolve-then-read instead (see client.ts).
  queryExecuteRaw(engine: Handle, query: Handle): Handle;
  rawResultCount(results: Handle): number;
  rawResultGet(results: Handle, index: number): Handle;
  rawResultFree(results: Handle): void;
  rawDocToDoc(engine: Handle, rawDoc: Handle, collection: string): Handle;
  queryStartAfterRaw(query: Handle, anchorRawDoc: Handle): number;
  // Borrowed views (v0.8.11): lazy typed pulls, no owned construction.
  // Numeric/bool getters cross by value (no memory reads); strings and
  // walks stay on resolve/raw paths (documented in client.ts).
  viewGet(engine: Handle, collection: string, docId: string): Handle;
  viewFree(view: Handle): void;
  viewFieldCount(view: Handle): number;
  viewHasField(view: Handle, key: string): boolean;
  viewGetInt(view: Handle, key: string): number | bigint | null;
  viewGetFloat(view: Handle, key: string): number | null;
  viewGetBool(view: Handle, key: string): boolean | null;
  viewToDoc(view: Handle, docId: string): Handle;
  queryDeferBlobs(query: Handle, defer: boolean): number;
  docResolveBlobs(engine: Handle, collection: string, doc: Handle): number;
  engineInsertTake(engine: Handle, collection: string, docId: string, doc: Handle): number;
  configSetWalReserveBytes(c: Handle, bytes: number | bigint): void;

  // Full-Text Search Queries (Added)
  queryWhereMatch(query: Handle, field: string, value: string): number;
  queryWhereMatchPrefix(query: Handle, field: string, value: string): number;
  queryWhereContains(query: Handle, field: string, value: string): number;
  queryWhereStartsWith(query: Handle, field: string, value: string): number;
  queryWhereOrStr(query: Handle, field: string, value: string): number;
  queryWhereOrInt(query: Handle, field: string, value: number | bigint): number;

  // Aggregation API
  queryAggregateCount(query: Handle): number;
  queryAggregateSum(query: Handle, field: string): number;
  queryAggregateAvg(query: Handle, field: string): number;
  queryAggregateMin(query: Handle, field: string): number;
  queryAggregateMax(query: Handle, field: string): number;
  queryExecuteAggregation(engine: Handle, query: Handle): string | null;

  engineListCollections(engine: Handle): string | null;

  // Net Sync
  netSyncerNew(engine: Handle, name: string, roomKey: string): Handle;
  netSyncerStart(syncer: Handle, port: number): number;
  netSyncerSetDiscovery(syncer: Handle, mode: number): number;
  netSyncerStatus(syncer: Handle): string | null;
  netSyncerFree(syncer: Handle): void;

  // Cloud Sync (bi-directional WebSocket replication)
  cloudSyncNew(engine: Handle, mode: number, clientId: string | null, roomName: string | null, roomKey: string | null, authToken: string | null): Handle;
  cloudSyncServerNew(engine: Handle, serverId: string | null, authToken: string | null, roomName: string | null, roomKey: string | null): Handle;
  cloudSyncClientNew(engine: Handle, clientId: string | null, roomName: string | null, roomKey: string | null, authToken: string | null): Handle;
  cloudSyncStart(cloudSync: Handle, address: string): number;
  cloudSyncStatus(cloudSync: Handle): string | null;
  cloudSyncStop(cloudSync: Handle): void;
  cloudSyncFree(cloudSync: Handle): void;

  // v0.5.9
  createFtsIndex(engine: Handle, collection: string, field: string): number;
  createSimpleIndex(engine: Handle, collection: string, field: string): number;

  // Vector KNN (core >=0.13.3): one-shot search returns owned JSON
  // [{id, score, doc}] (null = hard error, e.g. dim mismatch — read
  // lastError); unindexed field returns "[]".
  createVectorIndex(engine: Handle, collection: string, field: string, dim: number, metric: number): number;
  engineFindNear(engine: Handle, collection: string, field: string, vec: Float32Array, k: number): string | null;

  // Graph traversal (core >=0.14.0): one-shot BFS returns owned JSON
  // [{collection, id, depth, doc}] (null = hard error, e.g. incoming
  // into untracked — read lastError); missing anchor returns "[]".
  // direction 0/1/2 = outgoing/incoming/both; edge null = any ref field.
  createTraverseIndex(engine: Handle, collection: string): number;
  engineFindPaths(engine: Handle, collection: string, id: string, direction: number, edge: string | null, maxDepth: number, k: number): string | null;
  // Phase B (core >=0.15.0): edge registration + weighted Dijkstra
  // (same hit shape, cost-ordered; cost rides each hit).
  createEdgeIndex(engine: Handle, collection: string): number;
  engineShortestPaths(engine: Handle, collection: string, id: string, direction: number, edge: string | null, via: string | null, weight: string | null, maxDepth: number, k: number): string | null;

  // v0.19.6 parity: index drops, full graph/traverse API, JSON writes.
  dropSimpleIndex(engine: Handle, collection: string, field: string): number;
  dropVectorIndex(engine: Handle, collection: string, field: string): number;
  dropCompositeIndex(engine: Handle, collection: string, id: number): number;
  dropEdgeIndex(engine: Handle, collection: string): number;
  dropFtsIndex(engine: Handle, collection: string, field: string): number;
  dropTraverseIndex(engine: Handle, collection: string): number;
  dropIndexes(engine: Handle, collection: string): number;
  createVectorIndexV2(engine: Handle, collection: string, field: string, dim: number, metric: number, m: number, efConstruction: number, efSearch: number, binaryStage1: number): number;
  findPathsFull(engine: Handle, collection: string, id: string, direction: number, edge: string | null, via: string | null, maxDepth: number, k: number, includePath: boolean, includeVia: boolean, nodeField: string | null, nodeJSON: string | null, typeField: string | null, typeJSON: string | null, matchField: string | null, matchJSON: string | null): string | null;
  findPathsCount(engine: Handle, collection: string, id: string, direction: number, edge: string | null, maxDepth: number, k: number): bigint;
  simplePathsFull(engine: Handle, collection: string, id: string, direction: number, edge: string | null, via: string | null, weight: string | null, maxDepth: number, k: number, includePath: boolean, includeVia: boolean, nodeField: string | null, nodeJSON: string | null, typeField: string | null, typeJSON: string | null, matchField: string | null, matchJSON: string | null): string | null;
  exportGraph(engine: Handle, collection: string, direction: number, edge: string | null, via: string | null, nodeField: string | null, nodeJSON: string | null): string | null;
  graphAnalysis(engine: Handle, collection: string, op: string, direction: number, edge: string | null, via: string | null, nodeField: string | null, nodeJSON: string | null): string | null;
  graphPagerank(engine: Handle, collection: string, seeds: string | null, direction: number, edge: string | null, via: string | null, nodeField: string | null, nodeJSON: string | null, damping: number, top: number): string | null;
  subgraph(engine: Handle, collection: string, seedId: string, maxDepth: number, direction: number, edge: string | null, via: string | null, nodeField: string | null, nodeJSON: string | null, nodeCap: number): string | null;
  hybridSearch(engine: Handle, collection: string, textField: string, textQuery: string, vecField: string, vec: Float32Array, k: number, rrfK: number): string | null;
  // v0.21.0 parity (#217 wave): exclusive open, idempotent boot schema,
  // filtered hybrid/KNN, subgraph projection.
  engineOpenExclusive(path: string): Handle;
  engineEnsureIndexes(engine: Handle, schemaJson: string): number;
  engineResetCollection(engine: Handle, collection: string): number;
  queryDeleteHard(engine: Handle, query: Handle): number;
  hybridSearchFiltered(engine: Handle, collection: string, textField: string, textQuery: string, vecField: string, vec: Float32Array, k: number, rrfK: number, filtersJson: string | null): string | null;
  findNearScoredFiltered(engine: Handle, collection: string, vecField: string, vec: Float32Array, k: number, maxDistance: number, filtersJson: string | null): string | null;
  subgraphProjected(engine: Handle, collection: string, seedId: string, maxDepth: number, direction: number, edge: string | null, via: string | null, nodeField: string | null, nodeJSON: string | null, nodeCap: number, fieldsJson: string | null): string | null;
  insertJSON(engine: Handle, collection: string, id: string, json: string): number;
  batchSetJSON(batch: Handle, collection: string, id: string, json: string): number;

  // Array API
  arrayNew(): Handle;
  arrayFree(array: Handle): void;
  arrayAppendStr(array: Handle, value: string): number;
  arrayAppendInt(array: Handle, value: number | bigint): number;
  arrayAppendDoc(array: Handle, doc: Handle): number;

  // Nested structures
  docInsertDoc(parent: Handle, key: string, child: Handle): number;
  docInsertArray(parent: Handle, key: string, array: Handle): number;
  
  // Query extensions
  queryWhereIn(query: Handle, field: string, array: Handle): number;
  queryWhereNotIn(query: Handle, field: string, array: Handle): number;
  queryWhereArrayContainsAny(query: Handle, field: string, array: Handle): number;
  queryWhereArrayContainsStr(query: Handle, field: string, value: string): number;
  queryWhereArrayContainsInt(query: Handle, field: string, value: number | bigint): number;
  queryStartAfter(query: Handle, anchorDoc: Handle): number;
  queryStartAt(query: Handle, anchorDoc: Handle): number;
  queryEndAt(query: Handle, anchorDoc: Handle): number;
  queryEndBefore(query: Handle, anchorDoc: Handle): number;

  // Unix-only hk_socket_sync_* is deliberately absent: Windows builds omit
  // the symbol, so binding it unconditionally would break koffi on Windows.

  // F8: per-collection schemas over the C ABI.
  engineSetSchema(engine: Handle, collection: string, schemaJson: string): number;
  engineGetSchema(engine: Handle, collection: string): string | null;
  engineClearSchema(engine: Handle, collection: string): number;
  engineListSchemas(engine: Handle): string | null;

  // F5: versioned reads, transaction patch/get_many, retry classification.
  engineGetVersioned(engine: Handle, collection: string, docId: string): { doc: Handle; version: bigint };
  transactionGetMany(engine: Handle, tx: Handle, collection: string, idsJson: string): string | null;
  transactionPatch(engine: Handle, tx: Handle, collection: string, docId: string, updatesJson: string): number;
  errorLastKind(): number;
  errorIsRetryable(): boolean;

  // F7/F3: explain + array/graph predicates.
  queryExplain(engine: Handle, query: Handle): string | null;
  queryWhereArrayAllEq(query: Handle, field: string, valueJson: string): number;
  queryWhereElemMatch(query: Handle, field: string, filtersJson: string): number;
  queryWhereNear(query: Handle, field: string, vec: Float32Array): number;
  queryWhereTraverse(query: Handle, startCol: string, startId: string, direction: number, edge: string | null, maxDepth: number): number;

  // F4: aggregation pipeline (raw handle; typed builder is separate work).
  pipelineNew(collection: string): Handle;
  pipelineFree(pipeline: Handle): void;
  pipelineMatch(pipeline: Handle, query: Handle): number;
  pipelineProject(pipeline: Handle, fieldsJson: string): number;
  pipelineSort(pipeline: Handle, field: string, ascending: boolean): number;
  pipelineLimit(pipeline: Handle, limit: number): number;
  pipelineOffset(pipeline: Handle, offset: number): number;
  pipelineUnwind(pipeline: Handle, field: string): number;
  pipelineGroup(pipeline: Handle, key: string, accumsJson: string): number;
  pipelineExecute(engine: Handle, pipeline: Handle): string | null;
  pipelineExecuteToHandles(engine: Handle, pipeline: Handle): Handle;

  // Config additions (0.12-0.16 core knobs).
  configSetGroupCommitIntervalMs(config: Handle, ms: number | bigint): void;
  configSetCommitTriggerMode(config: Handle, mode: number): void;
  engineSetCommitTriggerMode(engine: Handle, mode: number): void;
  engineEffectiveConfig(engine: Handle): string | null;
  configSetPageCacheCapacity(config: Handle, capacity: number): void;
  configSetSyncExcluded(config: Handle, collectionsJson: string): number;
  configSetLazyCollections(config: Handle, collectionsJson: string): number;
  configSetReplicationCollections(config: Handle, collectionsJson: string): number;

  // Quiescence / diagnostics / logging.
  engineAwaitQuiescent(engine: Handle, timeoutMs: number | bigint): boolean;
  engineQuiescenceStatus(engine: Handle): string | null;
  debugWriteStats(): string | null;
  logEnableStderr(): void;
  logDisableStderr(): void;

  // Lazy cursor walks: callbacks copy immediately; returning false stops.
  cursorWalk(engine: Handle, query: Handle, callback: (id: string, bytes: Uint8Array) => boolean): number;
  cursorWalkView(engine: Handle, query: Handle, callback: (id: string, view: Handle) => boolean): number;

  // Borrowed raw/view reads: copied before return (lifetime is the result set/view).
  rawDocBytes(rawDoc: Handle): Uint8Array | null;
  rawDocId(rawDoc: Handle): string | null;
  viewGetStr(view: Handle, key: string): string | null;
  viewGetBytes(view: Handle, key: string): Uint8Array | null;

  // P2 (core 0.18): JSON read paths + dotted-path view pulls. JSON strings
  // are owned (free happens in the binding); view pulls copy before return.
  engineGetJson(engine: Handle, collection: string, docId: string): string | null;
  queryExecuteJson(engine: Handle, query: Handle): string | null;
  viewToJson(view: Handle): string | null;
  cursorWalkJson(engine: Handle, query: Handle, callback: (id: string, json: Uint8Array) => boolean): number;
  viewGetPathInt(view: Handle, path: string): number | bigint | null;
  viewGetPathFloat(view: Handle, path: string): number | null;
  viewGetPathBool(view: Handle, path: string): boolean | null;
  viewGetPathStr(view: Handle, path: string): string | null;
  viewGetPathBytes(view: Handle, path: string): Uint8Array | null;

  lastError(): string;
}

function isBunRuntime(): boolean {
  return typeof (globalThis as any).Bun !== 'undefined';
}

function defaultLibraryPath(): string {
  const libName = process.platform === 'win32' ? 'hakodb.dll' :
                  process.platform === 'darwin' ? 'libhakodb.dylib' : 'libhakodb.so';
  // Explicit path wins (loadNativeBindings(path)); otherwise the binary
  // shipped under ./native/ (populated by sync-native.* from a core
  // checkout or release asset). HAKODB_LIB_PATH overrides both.
  const override = typeof process !== 'undefined' ? process.env.HAKODB_LIB_PATH : undefined;
  if (override) return override;
  return `./native/${libName}`;
}

function resolveLibraryPath(explicitPath?: string): string {
  return explicitPath ?? defaultLibraryPath();
}

async function createBunBindings(libPath: string): Promise<NativeBindings> {
  const ffi = await import('bun:ffi');
  const { dlopen, FFIType, CString, JSCallback, toArrayBuffer } = ffi as any;

  // Watch trampolines must outlive their native watch: the engine invokes
  // them from its watch thread, and a GC'd JSCallback would leave that
  // thread calling freed memory (issue #21). Closed in watchFree after
  // the native join.
  const watchTrampolines = new Map<unknown, { close(): void }>();

  const symbols = dlopen(libPath, {
    hk_engine_open: { args: [FFIType.cstring], returns: FFIType.ptr },
    hk_engine_is_indexes_ready: { args: [FFIType.ptr], returns: FFIType.bool },
    hk_engine_open_with_config: { args: [FFIType.cstring, FFIType.ptr], returns: FFIType.ptr },
    hk_engine_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_engine_backup: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_compact: { args: [FFIType.ptr], returns: FFIType.i32 },
    hk_engine_get_stats: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_engine_get_audit_log: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_engine_snapshot_indices: { args: [FFIType.ptr], returns: FFIType.i32 },
    hk_engine_list_indexes: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.ptr },

    hk_config_new: { args: [], returns: FFIType.ptr },
    hk_config_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_config_set_durability: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.void },
    hk_config_set_encryption_key: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.void },
    hk_config_set_encrypted_collections: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_config_set_audit_log: { args: [FFIType.ptr, FFIType.bool, FFIType.cstring], returns: FFIType.void },
    hk_config_set_query_workers: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.void },
    hk_config_set_memory_limits: { args: [FFIType.ptr, FFIType.usize, FFIType.usize], returns: FFIType.void },
    hk_config_set_storage_tuning: { args: [FFIType.ptr, FFIType.usize, FFIType.usize, FFIType.usize], returns: FFIType.void },
    hk_config_set_blob_threshold: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.void },
    hk_config_set_compression: { args: [FFIType.ptr, FFIType.bool, FFIType.i32], returns: FFIType.void },
    hk_config_set_background_maintenance: { args: [FFIType.ptr, FFIType.bool], returns: FFIType.void },

    hk_engine_watch: { args: [FFIType.ptr, FFIType.cstring, FFIType.function, FFIType.ptr], returns: FFIType.ptr },
    hk_watch_free: { args: [FFIType.ptr], returns: FFIType.void },

    hk_doc_new: { args: [], returns: FFIType.ptr },
    hk_doc_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_doc_insert_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_doc_insert_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_doc_insert_float: { args: [FFIType.ptr, FFIType.cstring, FFIType.f64], returns: FFIType.i32 },
    hk_doc_insert_bool: { args: [FFIType.ptr, FFIType.cstring, FFIType.bool], returns: FFIType.i32 },
    hk_doc_insert_null: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_doc_insert_bin: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr, FFIType.usize], returns: FFIType.i32 },
    hk_doc_insert_timestamp: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_doc_insert_server_timestamp: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_doc_to_json: { args: [FFIType.ptr], returns: FFIType.ptr },

    hk_engine_insert: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_engine_get: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_delete: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_delete_local: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_delete_ext: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.i32], returns: FFIType.i32 },
    hk_engine_restore: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_restore_available: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_delete_queue: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_sweep_now: { args: [FFIType.ptr], returns: FFIType.i32 },
    hk_net_syncer_new: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_net_syncer_start: { args: [FFIType.ptr, FFIType.u16], returns: FFIType.i32 },
    hk_net_syncer_set_discovery: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
    hk_net_syncer_status: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_net_syncer_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_engine_set_collection_local: { args: [FFIType.ptr, FFIType.cstring, FFIType.i32], returns: FFIType.i32 },
    hk_engine_replicate_key: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_replicate_collection: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_vacuum_collection: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_relocate_docs: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_load_collection: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_unload_collection: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_unloaded_collections: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_engine_patch: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_upsert: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.ptr },
    hk_upsert_batch: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_insert_subdoc: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_engine_get_by_ref: { args: [FFIType.ptr, FFIType.ptr, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_create_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.u32 },
    hk_engine_create_indexes: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_create_vector_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.u32], returns: FFIType.i32 },
    hk_engine_find_near: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr, FFIType.usize, FFIType.usize], returns: FFIType.ptr },
    hk_engine_create_traverse_index: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_find_paths: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.usize, FFIType.usize], returns: FFIType.ptr },
    hk_engine_create_edge_index: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_shortest_paths: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.usize, FFIType.usize], returns: FFIType.ptr },

    hk_batch_new: { args: [], returns: FFIType.ptr },

    // v0.19.6 parity
    hk_engine_drop_simple_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_drop_vector_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_drop_composite_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.u32], returns: FFIType.i32 },
    hk_engine_drop_edge_index: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_drop_fts_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_drop_traverse_index: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_create_vector_index_v2: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.u32, FFIType.usize, FFIType.usize, FFIType.usize, FFIType.u32], returns: FFIType.i32 },
    hk_engine_graph_pagerank: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.f64, FFIType.usize], returns: FFIType.ptr },
    hk_engine_subgraph: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.usize], returns: FFIType.ptr },
    hk_engine_hybrid_search: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.ptr, FFIType.usize, FFIType.usize, FFIType.usize], returns: FFIType.ptr },
    // v0.21.0 parity (#217 wave)
    hk_engine_open_exclusive: { args: [FFIType.cstring], returns: FFIType.ptr },
    hk_engine_ensure_indexes: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_drop_indexes: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_reset_collection: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_delete_hard: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_engine_hybrid_search_filtered: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.ptr, FFIType.usize, FFIType.usize, FFIType.usize, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_find_near_scored_filtered: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr, FFIType.usize, FFIType.usize, FFIType.f64, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_subgraph_json_projected: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.usize, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_find_paths_v4: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.usize, FFIType.usize, FFIType.u32, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_find_paths_count: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.usize, FFIType.usize], returns: FFIType.i64 },
    hk_engine_find_simple_paths_v3: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.usize, FFIType.usize, FFIType.u32, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_export_graph: { args: [FFIType.ptr, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_graph_analysis: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_insert_json: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_batch_set_json: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_batch_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_batch_set: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_batch_patch: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_batch_delete: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_batch_delete_ext: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.i32], returns: FFIType.i32 },
    hk_batch_commit: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },

    hk_transaction_begin: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_transaction_get: { args: [FFIType.ptr, FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_transaction_set: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_transaction_write_batch: { args: [FFIType.ptr, FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_transaction_commit: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_transaction_free: { args: [FFIType.ptr], returns: FFIType.void },

    // HQL (core >=0.26.3): the command language.
    hk_hql_execute: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_hql_begin: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_hql_execute_in: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_hql_commit: { args: [FFIType.ptr], returns: FFIType.i32 },
    hk_hql_rollback: { args: [FFIType.ptr], returns: FFIType.i32 },
    hk_hql_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_hql_error_kind: { args: [], returns: FFIType.i32 },

    hk_query_new: { args: [FFIType.cstring], returns: FFIType.ptr },
    hk_query_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_query_where_eq_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_eq_bool: { args: [FFIType.ptr, FFIType.cstring, FFIType.bool], returns: FFIType.i32 },
    hk_query_where_eq_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_query_where_ne_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_ne_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_query_where_gt_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_gt_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_query_where_gte_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_gte_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_query_where_lt_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_lt_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_query_where_lte_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_lte_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },
    hk_query_where_match: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_match_prefix: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_contains: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_starts_with: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_order_by: { args: [FFIType.ptr, FFIType.cstring, FFIType.bool], returns: FFIType.i32 },
    hk_query_limit: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.i32 },
    hk_query_offset: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.i32 },
    hk_query_select_field: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_distinct: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_execute: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_query_execute_ex: { args: [FFIType.ptr, FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_query_reset: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_execute_with_cancel: { args: [FFIType.ptr, FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_cancel_new: { args: [], returns: FFIType.ptr },
    hk_cancel: { args: [FFIType.ptr], returns: FFIType.void },
    hk_cancel_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_query_delete: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_query_delete_local: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_query_patch: { args: [FFIType.ptr, FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_query_execute_to_handles: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_result_set_count: { args: [FFIType.ptr], returns: FFIType.usize },
    hk_result_set_get_doc: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.ptr },
    hk_result_set_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_result_set_to_json: { args: [FFIType.ptr], returns: FFIType.ptr },
    // Raw result sets (v0.8.3). All crossings are handles/strings/ints —
    // no (ptr,len) memory reads needed (anchor + resolve by handle).
    hk_query_execute_raw: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_rawresult_count: { args: [FFIType.ptr], returns: FFIType.usize },
    hk_rawresult_get: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.ptr },
    hk_rawresult_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_query_start_after_raw: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_rawdoc_to_doc: { args: [FFIType.ptr, FFIType.ptr, FFIType.cstring], returns: FFIType.ptr },
    hk_query_defer_blobs: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
    hk_doc_resolve_blobs: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_engine_insert_take: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_config_set_wal_reserve_bytes: { args: [FFIType.ptr, FFIType.u64], returns: FFIType.void },

    hk_query_aggregate_count: { args: [FFIType.ptr], returns: FFIType.i32 },
    hk_query_aggregate_sum: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_aggregate_avg: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_aggregate_min: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_aggregate_max: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_query_execute_aggregation: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_query_where_or_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_or_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.i64], returns: FFIType.i32 },

    // v0.5.9
    // Indexing
    hk_engine_create_fts_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_create_simple_index: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },

    // Array API
    hk_array_new: { args: [], returns: FFIType.ptr },
    hk_array_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_array_append_str: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_array_append_int: { args: [FFIType.ptr, FFIType.i64], returns: FFIType.i32 },
    hk_array_append_doc: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },

    // Nested structures
    hk_doc_insert_doc: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_doc_insert_array: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },

    // Query extensions
    hk_query_where_in: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_query_where_not_in: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_query_where_array_contains_any: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.i32 },
    hk_query_where_array_contains: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_start_after: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_query_start_at: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_query_end_at: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_query_end_before: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },

    hk_doc_insert_reference: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },

    hk_cloud_sync_new: { args: [FFIType.ptr, FFIType.i32, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_cloud_sync_server_new: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_cloud_sync_client_new: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_cloud_sync_start: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_cloud_sync_status: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_cloud_sync_stop: { args: [FFIType.ptr], returns: FFIType.void },
    hk_cloud_sync_free: { args: [FFIType.ptr], returns: FFIType.void },

    // 0.16.5 parity: F8 schemas, F5 versioned/tx, F7 explain, F3 predicates,
    // F4 pipelines, config knobs, quiescence, lazy walks and borrowed reads.
    hk_config_set_group_commit_interval_ms: { args: [FFIType.ptr, FFIType.u64], returns: FFIType.void },
    hk_config_set_commit_trigger_mode: { args: [FFIType.ptr, FFIType.u32], returns: FFIType.void },
    hk_engine_set_commit_trigger_mode: { args: [FFIType.ptr, FFIType.u32], returns: FFIType.void },
    hk_engine_effective_config: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_config_set_page_cache_capacity: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.void },
    hk_config_set_sync_excluded: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_config_set_lazy_collections: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_config_set_replication_collections: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_await_quiescent: { args: [FFIType.ptr, FFIType.u64], returns: FFIType.bool },
    hk_engine_quiescence_status: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_engine_get_versioned: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.ptr], returns: FFIType.ptr },
    hk_engine_set_schema: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_get_schema: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_clear_schema: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_engine_list_schemas: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_query_explain: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_query_where_array_all_eq: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_elem_match: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_query_where_near: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr, FFIType.usize], returns: FFIType.i32 },
    hk_query_where_traverse: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.u32, FFIType.cstring, FFIType.usize], returns: FFIType.i32 },
    hk_pipeline_new: { args: [FFIType.cstring], returns: FFIType.ptr },
    hk_pipeline_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_pipeline_match: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.i32 },
    hk_pipeline_project: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_pipeline_sort: { args: [FFIType.ptr, FFIType.cstring, FFIType.bool], returns: FFIType.i32 },
    hk_pipeline_limit: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.i32 },
    hk_pipeline_offset: { args: [FFIType.ptr, FFIType.usize], returns: FFIType.i32 },
    hk_pipeline_unwind: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_pipeline_group: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_pipeline_execute: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_pipeline_execute_to_handles: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_transaction_get_many: { args: [FFIType.ptr, FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_transaction_patch: { args: [FFIType.ptr, FFIType.ptr, FFIType.cstring, FFIType.cstring, FFIType.cstring], returns: FFIType.i32 },
    hk_error_last_kind: { args: [], returns: FFIType.i32 },
    hk_error_is_retryable: { args: [], returns: FFIType.bool },
    hk_debug_write_stats: { args: [], returns: FFIType.ptr },
    hk_log_enable_stderr: { args: [], returns: FFIType.void },
    hk_log_disable_stderr: { args: [], returns: FFIType.void },
    hk_cursor_walk: { args: [FFIType.ptr, FFIType.ptr, FFIType.function, FFIType.ptr], returns: FFIType.i64 },
    hk_cursor_walk_view: { args: [FFIType.ptr, FFIType.ptr, FFIType.function, FFIType.ptr], returns: FFIType.i64 },
    hk_rawdoc_bytes: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_rawdoc_id: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_view_free: { args: [FFIType.ptr], returns: FFIType.void },
    hk_view_get: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_view_get_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.bool },
    hk_view_get_float: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.bool },
    hk_view_get_bool: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_view_field_count: { args: [FFIType.ptr], returns: FFIType.u32 },
    hk_view_has_field: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.bool },
    hk_view_get_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.ptr },
    hk_view_get_bytes: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.ptr },
    hk_view_to_doc: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.ptr },
    hk_engine_list_collections: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_engine_get_json: { args: [FFIType.ptr, FFIType.cstring, FFIType.cstring], returns: FFIType.ptr },
    hk_query_execute_json: { args: [FFIType.ptr, FFIType.ptr], returns: FFIType.ptr },
    hk_cursor_walk_json: { args: [FFIType.ptr, FFIType.ptr, FFIType.function, FFIType.ptr], returns: FFIType.i64 },
    hk_view_to_json: { args: [FFIType.ptr], returns: FFIType.ptr },
    hk_view_get_path_int: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.bool },
    hk_view_get_path_float: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.bool },
    hk_view_get_path_bool: { args: [FFIType.ptr, FFIType.cstring], returns: FFIType.i32 },
    hk_view_get_path_str: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.ptr },
    hk_view_get_path_bytes: { args: [FFIType.ptr, FFIType.cstring, FFIType.ptr], returns: FFIType.ptr },

    // ================= ERRORS =================
    hk_last_error: { args: [], returns: FFIType.ptr },
    hk_string_free: { args: [FFIType.ptr], returns: FFIType.void }

  }).symbols;

  const toC = (s: string | null) => s ? Buffer.from(s + '\0') : null;
  // ponytail: typed-array pointer for FFI out-params (i64/double reads).
  // Guarded: only view getters use it, and they throw a clear error on
  // ancient runtimes instead of a cryptic TypeError.
  const bunPtr = (ffi as any).ptr;
  const ptrOf = (arr: BigInt64Array | Float64Array): any => {
    if (!bunPtr) throw new Error('bun:ffi ptr() unavailable — upgrade Bun');
    return bunPtr(arr);
  };
  const ptrToStringAndFree = (ptr: any): string | null => {
    if (!ptr) return null;
    const text = new CString(ptr).toString();
    symbols.hk_string_free(ptr);
    return text;
  };

  return {
    engineOpen: (path) => symbols.hk_engine_open(toC(path)),
    // v0.21.0 parity (#217 wave)
    engineOpenExclusive: (path) => symbols.hk_engine_open_exclusive(toC(path)),
    engineEnsureIndexes: (engine, schemaJson) => symbols.hk_engine_ensure_indexes(engine, toC(schemaJson)),
    engineResetCollection: (engine, collection) => symbols.hk_engine_reset_collection(engine, toC(collection)),
    queryDeleteHard: (engine, query) => symbols.hk_query_delete_hard(engine, query),
    hybridSearchFiltered: (engine, collection, textField, textQuery, vecField, vec, k, rrfK, filtersJson) => ptrToStringAndFree(symbols.hk_engine_hybrid_search_filtered(engine, toC(collection), toC(textField), toC(textQuery), toC(vecField), vec, vec.length, k, rrfK, filtersJson === null ? null : toC(filtersJson))),
    findNearScoredFiltered: (engine, collection, vecField, vec, k, maxDistance, filtersJson) => ptrToStringAndFree(symbols.hk_engine_find_near_scored_filtered(engine, toC(collection), toC(vecField), vec, vec.length, k, maxDistance, filtersJson === null ? null : toC(filtersJson))),
    subgraphProjected: (engine, collection, seedId, maxDepth, direction, edge, via, nodeField, nodeJSON, nodeCap, fieldsJson) => ptrToStringAndFree(symbols.hk_engine_subgraph_json_projected(engine, toC(collection), toC(seedId), maxDepth, direction, edge === null ? null : toC(edge), via === null ? null : toC(via), nodeField === null ? null : toC(nodeField), nodeJSON === null ? null : toC(nodeJSON), nodeCap, fieldsJson === null ? null : toC(fieldsJson))),
    engineIsIndexesReady: (engine) => symbols.hk_engine_is_indexes_ready(engine),
    engineOpenWithConfig: (path, config) => symbols.hk_engine_open_with_config(toC(path), config),
    engineFree: (engine) => symbols.hk_engine_free(engine),
    engineBackup: (e, p) => symbols.hk_engine_backup(e, toC(p)),
    engineCompact: (e) => symbols.hk_engine_compact(e),
    engineGetStats: (e) => ptrToStringAndFree(symbols.hk_engine_get_stats(e)),
    engineGetAuditLog: (e) => ptrToStringAndFree(symbols.hk_engine_get_audit_log(e)),
    engineSnapshotIndices: (e) => symbols.hk_engine_snapshot_indices(e),
    engineListIndexes: (e, c) => ptrToStringAndFree(symbols.hk_engine_list_indexes(e, toC(c))),

    configNew: () => symbols.hk_config_new(),
    configFree: (c) => symbols.hk_config_free(c),
    configSetDurability: (c, m) => symbols.hk_config_set_durability(c, m),
    configSetEncryptionKey: (c, k) => symbols.hk_config_set_encryption_key(c, toC(k)),
    configSetEncryptedCollections: (c, json) => symbols.hk_config_set_encrypted_collections(c, toC(json)),
    configSetAuditLog: (c, e, p) => symbols.hk_config_set_audit_log(c, e, toC(p)),
    configSetQueryWorkers: (c, count) => symbols.hk_config_set_query_workers(c, count),
    configSetMemoryLimits: (c, m, mi) => symbols.hk_config_set_memory_limits(c, m, mi),
    configSetStorageTuning: (c, ps, th, gc) => symbols.hk_config_set_storage_tuning(c, ps, th, gc),
    configSetBlobThreshold: (c, t) => symbols.hk_config_set_blob_threshold(c, t),
    configSetCompression: (c, e, l) => symbols.hk_config_set_compression(c, e, l),
    configSetBackgroundMaintenance: (c, e) => symbols.hk_config_set_background_maintenance(c, e),

    engineWatch: (engine, collection, callback) => {
      // The engine calls the snapshot callback from its native watch
      // thread — bun requires a threadsafe trampoline for that (marshaled
      // onto the JS thread; issue #21).
      const cb = new JSCallback((c: any, p: any, kind: number) => {
        callback(new CString(c).toString(), new CString(p).toString(), kind);
      }, { args: [FFIType.ptr, FFIType.ptr, FFIType.i32], returns: FFIType.void, threadsafe: true });
      const watch = symbols.hk_engine_watch(engine, toC(collection), cb, null);
      watchTrampolines.set(watch, cb);
      return watch;
    },
    watchFree: (watch) => {
      // hk_watch_free joins the watch thread — no invocation can follow,
      // so the trampoline is dead and can be closed + dropped.
      symbols.hk_watch_free(watch);
      const cb = watchTrampolines.get(watch);
      if (cb) {
        cb.close();
        watchTrampolines.delete(watch);
      }
    },

    docNew: () => symbols.hk_doc_new(),
    docFree: (doc) => symbols.hk_doc_free(doc),
    docInsertStr: (doc, key, value) => symbols.hk_doc_insert_str(doc, toC(key), toC(value)),
    docInsertInt: (doc, key, value) => symbols.hk_doc_insert_int(doc, toC(key), BigInt(value)),
    docInsertFloat: (doc, key, value) => symbols.hk_doc_insert_float(doc, toC(key), value),
    docInsertBool: (doc, key, value) => symbols.hk_doc_insert_bool(doc, toC(key), value),
    docInsertNull: (doc, key) => symbols.hk_doc_insert_null(doc, toC(key)),
    docInsertBin: (doc, key, bytes) => symbols.hk_doc_insert_bin(doc, toC(key), bytes, bytes.byteLength),
    docInsertTimestamp: (doc, key, micros) => symbols.hk_doc_insert_timestamp(doc, toC(key), micros),
    docInsertServerTimestamp: (doc, key) => symbols.hk_doc_insert_server_timestamp(doc, toC(key)),
    docInsertReference: (doc, key, tc, tid) => symbols.hk_doc_insert_reference(doc, toC(key), toC(tc), toC(tid)),
    docToJson: (doc) => ptrToStringAndFree(symbols.hk_doc_to_json(doc)),

    engineInsert: (engine, collection, docId, doc) => symbols.hk_engine_insert(engine, toC(collection), toC(docId), doc),
    engineGet: (engine, collection, docId) => symbols.hk_engine_get(engine, toC(collection), toC(docId)),
    engineDelete: (engine, collection, docId) => symbols.hk_engine_delete(engine, toC(collection), toC(docId)),
    engineDeleteLocal: (engine, collection, docId) => symbols.hk_engine_delete_local(engine, toC(collection), toC(docId)),
    engineDeleteEx: (engine, collection, docId, force) => symbols.hk_engine_delete_ext(engine, toC(collection), toC(docId), force ? 1 : 0),
    engineRestore: (engine, collection, docId) => symbols.hk_engine_restore(engine, toC(collection), toC(docId)),
    engineRestoreAvailable: (engine, collection) => ptrToStringAndFree(symbols.hk_engine_restore_available(engine, (collection ? toC(collection) : null) as unknown as string)),
    engineDeleteQueue: (engine, collection) => ptrToStringAndFree(symbols.hk_engine_delete_queue(engine, (collection ? toC(collection) : null) as unknown as string)),
    engineSweepNow: (engine) => symbols.hk_engine_sweep_now(engine),
    engineSetCollectionLocal: (engine, collection, local) => symbols.hk_engine_set_collection_local(engine, toC(collection), local),
    engineReplicateKey: (engine, collection, docId) => symbols.hk_engine_replicate_key(engine, toC(collection), toC(docId)),
    engineReplicateCollection: (engine, collection) => symbols.hk_engine_replicate_collection(engine, toC(collection)),
    engineVacuumCollection: (engine, collection) => symbols.hk_engine_vacuum_collection(engine, toC(collection)),
    engineRelocateDocs: (engine, src, dst, idsJson) => ptrToStringAndFree(symbols.hk_engine_relocate_docs(engine, toC(src), toC(dst), toC(idsJson))),
    engineLoadCollection: (engine, collection) => symbols.hk_engine_load_collection(engine, toC(collection)),
    engineUnloadCollection: (engine, collection) => symbols.hk_engine_unload_collection(engine, toC(collection)),
    engineUnloadedCollections: (engine) => ptrToStringAndFree(symbols.hk_engine_unloaded_collections(engine)),
    enginePatch: (engine, collection, docId, updates) => symbols.hk_engine_patch(engine, toC(collection), toC(docId), updates),
    upsert: (engine, collection, conflictField, docId, fields) => ptrToStringAndFree(symbols.hk_upsert(engine, toC(collection), toC(conflictField), toC(docId), fields)),
    upsertBatch: (engine, collection, conflictField, rowsJson) => ptrToStringAndFree(symbols.hk_upsert_batch(engine, toC(collection), toC(conflictField), toC(rowsJson))),
    engineInsertSubDoc: (engine, col, id, subCol, subId, doc) => symbols.hk_engine_insert_subdoc(engine, toC(col), toC(id), toC(subCol), toC(subId), doc),
    engineGetByRef: (engine, doc, fieldKey) => symbols.hk_engine_get_by_ref(engine, doc, toC(fieldKey)),
    engineCreateIndex: (engine, collection, fieldsJson) => symbols.hk_engine_create_index(engine, toC(collection), toC(fieldsJson)),
    engineCreateIndexes: (engine, collection, fieldsJson, compositesJson) => ptrToStringAndFree(symbols.hk_engine_create_indexes(engine, toC(collection), toC(fieldsJson), toC(compositesJson))),

    batchNew: () => symbols.hk_batch_new(),
    batchFree: (batch) => symbols.hk_batch_free(batch),
    batchSet: (batch, collection, docId, doc) => symbols.hk_batch_set(batch, toC(collection), toC(docId), doc),
    batchPatch: (batch, collection, docId, updatesJson) => symbols.hk_batch_patch(batch, toC(collection), toC(docId), toC(updatesJson)),
    batchDelete: (batch, collection, docId) => symbols.hk_batch_delete(batch, toC(collection), toC(docId)),
    batchDeleteEx: (batch, collection, docId, force) => symbols.hk_batch_delete_ext(batch, toC(collection), toC(docId), force ? 1 : 0),
    batchCommit: (engine, batch) => symbols.hk_batch_commit(engine, batch),

    transactionBegin: (engine) => symbols.hk_transaction_begin(engine),
    transactionGet: (engine, tx, collection, docId) => symbols.hk_transaction_get(engine, tx, toC(collection), toC(docId)),
    transactionSet: (tx, collection, docId, doc) => symbols.hk_transaction_set(tx, toC(collection), toC(docId), doc),
    transactionWriteBatch: (engine, tx, batch) => symbols.hk_transaction_write_batch(engine, tx, batch),
    transactionCommit: (engine, tx) => symbols.hk_transaction_commit(engine, tx),
    transactionFree: (tx) => symbols.hk_transaction_free(tx),

    hqlExecute: (engine, hql, paramsJson) => ptrToStringAndFree(symbols.hk_hql_execute(engine, toC(hql), paramsJson === null ? null : toC(paramsJson))),
    hqlBegin: (engine) => symbols.hk_hql_begin(engine),
    hqlExecuteIn: (session, hql, paramsJson) => ptrToStringAndFree(symbols.hk_hql_execute_in(session, toC(hql), paramsJson === null ? null : toC(paramsJson))),
    hqlCommit: (session) => symbols.hk_hql_commit(session),
    hqlRollback: (session) => symbols.hk_hql_rollback(session),
    hqlFree: (session) => symbols.hk_hql_free(session),
    hqlErrorKind: () => symbols.hk_hql_error_kind(),

    queryNew: (collection) => symbols.hk_query_new(toC(collection)),
    queryFree: (query) => symbols.hk_query_free(query),
    queryWhereEqStr: (query, field, value) => symbols.hk_query_where_eq_str(query, toC(field), toC(value)),
    queryWhereEqBool: (query, field, value) => symbols.hk_query_where_eq_bool(query, toC(field), value),
    queryWhereEqInt: (query, field, value) => symbols.hk_query_where_eq_int(query, toC(field), BigInt(value)),
    queryWhereNeStr: (query, field, value) => symbols.hk_query_where_ne_str(query, toC(field), toC(value)),
    queryWhereNeInt: (query, field, value) => symbols.hk_query_where_ne_int(query, toC(field), BigInt(value)),
    queryWhereGtStr: (query, field, value) => symbols.hk_query_where_gt_str(query, toC(field), toC(value)),
    queryWhereGtInt: (query, field, value) => symbols.hk_query_where_gt_int(query, toC(field), BigInt(value)),
    queryWhereGteStr: (query, field, value) => symbols.hk_query_where_gte_str(query, toC(field), toC(value)),
    queryWhereGteInt: (query, field, value) => symbols.hk_query_where_gte_int(query, toC(field), BigInt(value)),
    queryWhereLtStr: (query, field, value) => symbols.hk_query_where_lt_str(query, toC(field), toC(value)),
    queryWhereLtInt: (query, field, value) => symbols.hk_query_where_lt_int(query, toC(field), BigInt(value)),
    queryWhereLteStr: (query, field, value) => symbols.hk_query_where_lte_str(query, toC(field), toC(value)),
    queryWhereLteInt: (query, field, value) => symbols.hk_query_where_lte_int(query, toC(field), BigInt(value)),
    queryWhereMatch: (query, field, value) => symbols.hk_query_where_match(query, toC(field), toC(value)),
    queryWhereMatchPrefix: (query, field, value) => symbols.hk_query_where_match_prefix(query, toC(field), toC(value)),
    queryWhereContains: (query, field, value) => symbols.hk_query_where_contains(query, toC(field), toC(value)),
    queryWhereStartsWith: (query, field, value) => symbols.hk_query_where_starts_with(query, toC(field), toC(value)),
    queryWhereOrStr: (query, field, value) => symbols.hk_query_where_or_str(query, toC(field), toC(value)),
    queryWhereOrInt: (query, field, value) => symbols.hk_query_where_or_int(query, toC(field), BigInt(value)),
    queryOrderBy: (query, field, asc) => symbols.hk_query_order_by(query, toC(field), asc),
    queryLimit: (query, limit) => symbols.hk_query_limit(query, limit),
    queryOffset: (query, offset) => symbols.hk_query_offset(query, offset),
    querySelectField: (query, field) => symbols.hk_query_select_field(query, toC(field)),
    queryDistinct: (query, field) => symbols.hk_query_distinct(query, toC(field)),
    queryExecute: (engine, query) => ptrToStringAndFree(symbols.hk_query_execute(engine, query)),
    queryExecuteEx: (engine, query, cancel) => ptrToStringAndFree(symbols.hk_query_execute_ex(engine, query, cancel)),
    queryReset: (query, collection) => symbols.hk_query_reset(query, toC(collection)),
    queryExecuteWithCancel: (engine, query, cancel) => ptrToStringAndFree(symbols.hk_query_execute_with_cancel(engine, query, cancel)),
    cancelNew: () => symbols.hk_cancel_new(),
    cancel: (cancel) => symbols.hk_cancel(cancel),
    cancelFree: (cancel) => symbols.hk_cancel_free(cancel),
    queryDelete: (engine, query) => symbols.hk_query_delete(engine, query),
    queryDeleteLocal: (engine, query) => symbols.hk_query_delete_local(engine, query),
    queryPatch: (engine, query, patchDoc) => symbols.hk_query_patch(engine, query, patchDoc),
    queryExecuteToHandles: (engine, query) => symbols.hk_query_execute_to_handles(engine, query),
    resultSetCount: (results) => symbols.hk_result_set_count(results),
    resultSetGetDoc: (results, index) => symbols.hk_result_set_get_doc(results, index),
    resultSetFree: (results) => symbols.hk_result_set_free(results),
    resultSetToJson: (results) => ptrToStringAndFree(symbols.hk_result_set_to_json(results)),
    queryExecuteRaw: (engine, query) => symbols.hk_query_execute_raw(engine, query),
    rawResultCount: (results) => symbols.hk_rawresult_count(results),
    rawResultGet: (results, index) => symbols.hk_rawresult_get(results, index),
    rawResultFree: (results) => symbols.hk_rawresult_free(results),
    queryStartAfterRaw: (query, anchorRawDoc) => symbols.hk_query_start_after_raw(query, anchorRawDoc),
    rawDocToDoc: (engine, rawDoc, collection) => symbols.hk_rawdoc_to_doc(engine, rawDoc, toC(collection)),
    viewGet: (engine, collection, docId) => symbols.hk_view_get(engine, toC(collection), toC(docId)),
    viewFree: (view) => symbols.hk_view_free(view),
    viewFieldCount: (view) => symbols.hk_view_field_count(view),
    viewHasField: (view, key) => symbols.hk_view_has_field(view, toC(key)),
    viewGetInt: (view, key) => {
      const out = new BigInt64Array(1);
      return symbols.hk_view_get_int(view, toC(key), ptrOf(out)) ? out[0] : null;
    },
    viewGetFloat: (view, key) => {
      const out = new Float64Array(1);
      return symbols.hk_view_get_float(view, toC(key), ptrOf(out)) ? out[0] : null;
    },
    viewGetBool: (view, key) => {
      const r = symbols.hk_view_get_bool(view, toC(key));
      return r < 0 ? null : r !== 0;
    },
    viewToDoc: (view, docId) => symbols.hk_view_to_doc(view, toC(docId)),
    queryDeferBlobs: (query, defer) => symbols.hk_query_defer_blobs(query, defer ? 1 : 0),
    docResolveBlobs: (engine, collection, doc) => symbols.hk_doc_resolve_blobs(engine, toC(collection), doc),
    engineInsertTake: (engine, collection, docId, doc) => symbols.hk_engine_insert_take(engine, toC(collection), toC(docId), doc),
    configSetWalReserveBytes: (c, bytes) => symbols.hk_config_set_wal_reserve_bytes(c, bytes),

    queryAggregateCount: (q) => symbols.hk_query_aggregate_count(q),
    queryAggregateSum: (q, f) => symbols.hk_query_aggregate_sum(q, toC(f)),
    queryAggregateAvg: (q, f) => symbols.hk_query_aggregate_avg(q, toC(f)),
    queryAggregateMin: (q, f) => symbols.hk_query_aggregate_min(q, toC(f)),
    queryAggregateMax: (q, f) => symbols.hk_query_aggregate_max(q, toC(f)),
    queryExecuteAggregation: (e, q) => ptrToStringAndFree(symbols.hk_query_execute_aggregation(e, q)),
    engineListCollections: (engine) => ptrToStringAndFree(symbols.hk_engine_list_collections(engine)),
    netSyncerNew: (engine, name, roomKey) => symbols.hk_net_syncer_new(engine, toC(name), toC(roomKey)),
    netSyncerStart: (syncer, port) => symbols.hk_net_syncer_start(syncer, port),
    netSyncerSetDiscovery: (syncer, mode) => symbols.hk_net_syncer_set_discovery(syncer, mode),
    netSyncerStatus: (syncer) => ptrToStringAndFree(symbols.hk_net_syncer_status(syncer)),
    netSyncerFree: (syncer) => symbols.hk_net_syncer_free(syncer),

    cloudSyncNew: (engine, mode, clientId, roomName, roomKey, authToken) => symbols.hk_cloud_sync_new(engine, mode, toC(clientId), toC(roomName), toC(roomKey), toC(authToken)),
    cloudSyncServerNew: (engine, serverId, authToken, roomName, roomKey) => symbols.hk_cloud_sync_server_new(engine, toC(serverId), toC(authToken), toC(roomName), toC(roomKey)),
    cloudSyncClientNew: (engine, clientId, roomName, roomKey, authToken) => symbols.hk_cloud_sync_client_new(engine, toC(clientId), toC(roomName), toC(roomKey), toC(authToken)),
    cloudSyncStart: (cs, address) => symbols.hk_cloud_sync_start(cs, toC(address)),
    cloudSyncStatus: (cs) => ptrToStringAndFree(symbols.hk_cloud_sync_status(cs)),
    cloudSyncStop: (cs) => symbols.hk_cloud_sync_stop(cs),
    cloudSyncFree: (cs) => symbols.hk_cloud_sync_free(cs),

    // ================= v0.5.9 =================

    // Indexing
    createFtsIndex: (engine, collection, field) => symbols.hk_engine_create_fts_index(engine, toC(collection), toC(field)),
    createSimpleIndex: (engine, collection, field) => symbols.hk_engine_create_simple_index(engine, toC(collection), toC(field)),
    createVectorIndex: (engine, collection, field, dim, metric) => symbols.hk_engine_create_vector_index(engine, toC(collection), toC(field), dim, metric),
    // Float32Array crosses as its LE-f32 bytes (bun:ffi takes the typed
    // array as ptr, like docInsertBin takes bytes).
    engineFindNear: (engine, collection, field, vec, k) => ptrToStringAndFree(symbols.hk_engine_find_near(engine, toC(collection), toC(field), vec, vec.length, k)),
    createTraverseIndex: (engine, collection) => symbols.hk_engine_create_traverse_index(engine, toC(collection)),
    // Null edge crosses as NULL (any ref field); bun:ffi takes null for ptr/cstring.
    engineFindPaths: (engine, collection, id, direction, edge, maxDepth, k) => ptrToStringAndFree(symbols.hk_engine_find_paths(engine, toC(collection), toC(id), direction, edge === null ? null : toC(edge), maxDepth, k)),
    createEdgeIndex: (engine, collection) => symbols.hk_engine_create_edge_index(engine, toC(collection)),
    engineShortestPaths: (engine, collection, id, direction, edge, via, weight, maxDepth, k) => ptrToStringAndFree(symbols.hk_engine_shortest_paths(engine, toC(collection), toC(id), direction, edge === null ? null : toC(edge), via === null ? null : toC(via), weight === null ? null : toC(weight), maxDepth, k)),

    // v0.19.6 parity
    dropSimpleIndex: (engine, collection, field) => symbols.hk_engine_drop_simple_index(engine, toC(collection), toC(field)),
    dropVectorIndex: (engine, collection, field) => symbols.hk_engine_drop_vector_index(engine, toC(collection), toC(field)),
    dropCompositeIndex: (engine, collection, id) => symbols.hk_engine_drop_composite_index(engine, toC(collection), id),
    dropEdgeIndex: (engine, collection) => symbols.hk_engine_drop_edge_index(engine, toC(collection)),
    dropFtsIndex: (engine, collection, field) => symbols.hk_engine_drop_fts_index(engine, toC(collection), toC(field)),
    dropTraverseIndex: (engine, collection) => symbols.hk_engine_drop_traverse_index(engine, toC(collection)),
    dropIndexes: (engine, collection) => symbols.hk_engine_drop_indexes(engine, toC(collection)),
    createVectorIndexV2: (engine, collection, field, dim, metric, m, efConstruction, efSearch, binaryStage1) => symbols.hk_engine_create_vector_index_v2(engine, toC(collection), toC(field), dim, metric, m, efConstruction, efSearch, binaryStage1),
    findPathsFull: (engine, collection, id, direction, edge, via, maxDepth, k, includePath, includeVia, nodeField, nodeJSON, typeField, typeJSON, matchField, matchJSON) => ptrToStringAndFree(symbols.hk_engine_find_paths_v4(engine, toC(collection), toC(id), direction, edge === null ? null : toC(edge), via === null ? null : toC(via), maxDepth, k, includePath ? 1 : 0, includeVia ? 1 : 0, nodeField === null ? null : toC(nodeField), nodeJSON === null ? null : toC(nodeJSON), typeField === null ? null : toC(typeField), typeJSON === null ? null : toC(typeJSON), matchField === null ? null : toC(matchField), matchJSON === null ? null : toC(matchJSON))),
    findPathsCount: (engine, collection, id, direction, edge, maxDepth, k) => symbols.hk_engine_find_paths_count(engine, toC(collection), toC(id), direction, edge === null ? null : toC(edge), maxDepth, k),
    simplePathsFull: (engine, collection, id, direction, edge, via, weight, maxDepth, k, includePath, includeVia, nodeField, nodeJSON, typeField, typeJSON, matchField, matchJSON) => ptrToStringAndFree(symbols.hk_engine_find_simple_paths_v3(engine, toC(collection), toC(id), direction, edge === null ? null : toC(edge), via === null ? null : toC(via), weight === null ? null : toC(weight), maxDepth, k, includePath ? 1 : 0, includeVia ? 1 : 0, nodeField === null ? null : toC(nodeField), nodeJSON === null ? null : toC(nodeJSON), typeField === null ? null : toC(typeField), typeJSON === null ? null : toC(typeJSON), matchField === null ? null : toC(matchField), matchJSON === null ? null : toC(matchJSON))),
    exportGraph: (engine, collection, direction, edge, via, nodeField, nodeJSON) => ptrToStringAndFree(symbols.hk_engine_export_graph(engine, toC(collection), direction, edge === null ? null : toC(edge), via === null ? null : toC(via), nodeField === null ? null : toC(nodeField), nodeJSON === null ? null : toC(nodeJSON))),
    graphAnalysis: (engine, collection, op, direction, edge, via, nodeField, nodeJSON) => ptrToStringAndFree(symbols.hk_engine_graph_analysis(engine, toC(collection), toC(op), direction, edge === null ? null : toC(edge), via === null ? null : toC(via), nodeField === null ? null : toC(nodeField), nodeJSON === null ? null : toC(nodeJSON))),
    graphPagerank: (engine, collection, seeds, direction, edge, via, nodeField, nodeJSON, damping, top) => ptrToStringAndFree(symbols.hk_engine_graph_pagerank(engine, toC(collection), seeds === null ? null : toC(seeds), direction, edge === null ? null : toC(edge), via === null ? null : toC(via), nodeField === null ? null : toC(nodeField), nodeJSON === null ? null : toC(nodeJSON), damping, top)),
    subgraph: (engine, collection, seedId, maxDepth, direction, edge, via, nodeField, nodeJSON, nodeCap) => ptrToStringAndFree(symbols.hk_engine_subgraph(engine, toC(collection), toC(seedId), maxDepth, direction, edge === null ? null : toC(edge), via === null ? null : toC(via), nodeField === null ? null : toC(nodeField), nodeJSON === null ? null : toC(nodeJSON), nodeCap)),
    hybridSearch: (engine, collection, textField, textQuery, vecField, vec, k, rrfK) => ptrToStringAndFree(symbols.hk_engine_hybrid_search(engine, toC(collection), toC(textField), toC(textQuery), toC(vecField), vec, vec.length, k, rrfK)),
    insertJSON: (engine, collection, id, json) => symbols.hk_engine_insert_json(engine, toC(collection), toC(id), toC(json)),
    batchSetJSON: (batch, collection, id, json) => symbols.hk_batch_set_json(batch, toC(collection), toC(id), toC(json)),

    // Array API
    arrayNew: () => symbols.hk_array_new(),
    arrayFree: (arr) => symbols.hk_array_free(arr),
    arrayAppendStr: (arr, value) => symbols.hk_array_append_str(arr, toC(value)),
    arrayAppendInt: (arr, value) => symbols.hk_array_append_int(arr, BigInt(value)),
    arrayAppendDoc: (arr, doc) => symbols.hk_array_append_doc(arr, doc),

    // Nested
    docInsertDoc: (parent, key, child) => symbols.hk_doc_insert_doc(parent, toC(key), child),
    docInsertArray: (parent, key, arr) => symbols.hk_doc_insert_array(parent, toC(key), arr),

    // Query extensions
    queryWhereIn: (query, field, arr) => symbols.hk_query_where_in(query, toC(field), arr),
    queryWhereNotIn: (query, field, arr) => symbols.hk_query_where_not_in(query, toC(field), arr),
    queryWhereArrayContainsAny: (query, field, arr) => symbols.hk_query_where_array_contains_any(query, toC(field), arr),
    queryWhereArrayContainsStr: (query, field, value) => symbols.hk_query_where_array_contains(query, toC(field), toC(String(value))),
    queryWhereArrayContainsInt: (query, field, value) => symbols.hk_query_where_array_contains(query, toC(field), toC(String(value))),
    queryStartAfter: (query, anchorDoc) => symbols.hk_query_start_after(query, anchorDoc),
    queryStartAt: (query, anchorDoc) => symbols.hk_query_start_at(query, anchorDoc),
    queryEndAt: (query, anchorDoc) => symbols.hk_query_end_at(query, anchorDoc),
    queryEndBefore: (query, anchorDoc) => symbols.hk_query_end_before(query, anchorDoc),

    // 0.16.5 parity.
    engineSetSchema: (e, c, json) => symbols.hk_engine_set_schema(e, toC(c), toC(json)),
    engineGetSchema: (e, c) => ptrToStringAndFree(symbols.hk_engine_get_schema(e, toC(c))),
    engineClearSchema: (e, c) => symbols.hk_engine_clear_schema(e, toC(c)),
    engineListSchemas: (e) => ptrToStringAndFree(symbols.hk_engine_list_schemas(e)),
    engineGetVersioned: (e, c, id) => {
      const out = new BigInt64Array(1);
      const doc = symbols.hk_engine_get_versioned(e, toC(c), toC(id), ptrOf(out));
      return { doc, version: out[0] };
    },
    engineAwaitQuiescent: (e, ms) => symbols.hk_engine_await_quiescent(e, BigInt(ms)),
    engineQuiescenceStatus: (e) => ptrToStringAndFree(symbols.hk_engine_quiescence_status(e)),
    transactionGetMany: (e, tx, c, idsJson) => ptrToStringAndFree(symbols.hk_transaction_get_many(e, tx, toC(c), toC(idsJson))),
    transactionPatch: (e, tx, c, id, updatesJson) => symbols.hk_transaction_patch(e, tx, toC(c), toC(id), toC(updatesJson)),
    errorLastKind: () => symbols.hk_error_last_kind(),
    errorIsRetryable: () => symbols.hk_error_is_retryable(),
    debugWriteStats: () => ptrToStringAndFree(symbols.hk_debug_write_stats()),
    logEnableStderr: () => symbols.hk_log_enable_stderr(),
    logDisableStderr: () => symbols.hk_log_disable_stderr(),
    queryExplain: (e, q) => ptrToStringAndFree(symbols.hk_query_explain(e, q)),
    queryWhereArrayAllEq: (q, f, json) => symbols.hk_query_where_array_all_eq(q, toC(f), toC(json)),
    queryWhereElemMatch: (q, f, json) => symbols.hk_query_where_elem_match(q, toC(f), toC(json)),
    queryWhereNear: (q, f, vec) => symbols.hk_query_where_near(q, toC(f), vec, vec.length),
    queryWhereTraverse: (q, sc, sid, dir, edge, depth) => symbols.hk_query_where_traverse(q, toC(sc), toC(sid), dir, edge === null ? null : toC(edge), depth),
    pipelineNew: (c) => symbols.hk_pipeline_new(toC(c)),
    pipelineFree: (p) => symbols.hk_pipeline_free(p),
    pipelineMatch: (p, q) => symbols.hk_pipeline_match(p, q),
    pipelineProject: (p, json) => symbols.hk_pipeline_project(p, toC(json)),
    pipelineSort: (p, f, asc) => symbols.hk_pipeline_sort(p, toC(f), asc),
    pipelineLimit: (p, n) => symbols.hk_pipeline_limit(p, n),
    pipelineOffset: (p, n) => symbols.hk_pipeline_offset(p, n),
    pipelineUnwind: (p, f) => symbols.hk_pipeline_unwind(p, toC(f)),
    pipelineGroup: (p, k, json) => symbols.hk_pipeline_group(p, toC(k), toC(json)),
    pipelineExecute: (e, p) => ptrToStringAndFree(symbols.hk_pipeline_execute(e, p)),
    pipelineExecuteToHandles: (e, p) => symbols.hk_pipeline_execute_to_handles(e, p),
    configSetGroupCommitIntervalMs: (c, ms) => symbols.hk_config_set_group_commit_interval_ms(c, BigInt(ms)),
    configSetCommitTriggerMode: (c, mode) => symbols.hk_config_set_commit_trigger_mode(c, mode),
    engineSetCommitTriggerMode: (e, mode) => symbols.hk_engine_set_commit_trigger_mode(e, mode),
    engineEffectiveConfig: (e) => ptrToStringAndFree(symbols.hk_engine_effective_config(e)),
    configSetPageCacheCapacity: (c, n) => symbols.hk_config_set_page_cache_capacity(c, n),
    configSetSyncExcluded: (c, json) => symbols.hk_config_set_sync_excluded(c, toC(json)),
    configSetLazyCollections: (c, json) => symbols.hk_config_set_lazy_collections(c, toC(json)),
    configSetReplicationCollections: (c, json) => symbols.hk_config_set_replication_collections(c, toC(json)),
    cursorWalk: (e, q, callback) => {
      const cb = new JSCallback((idPtr: any, idLen: number, bytesPtr: any, bytesLen: number) => {
        const id = new TextDecoder().decode(new Uint8Array(toArrayBuffer(idPtr, 0, Number(idLen))).slice());
        const bytes = new Uint8Array(toArrayBuffer(bytesPtr, 0, Number(bytesLen))).slice();
        return callback(id, bytes);
      }, { args: [FFIType.ptr, FFIType.usize, FFIType.ptr, FFIType.usize, FFIType.ptr], returns: FFIType.bool });
      return Number(symbols.hk_cursor_walk(e, q, cb, null));
    },
    cursorWalkView: (e, q, callback) => {
      const cb = new JSCallback((idPtr: any, idLen: number, view: any) => {
        const id = new TextDecoder().decode(new Uint8Array(toArrayBuffer(idPtr, 0, Number(idLen))).slice());
        return callback(id, view);
      }, { args: [FFIType.ptr, FFIType.usize, FFIType.ptr, FFIType.ptr], returns: FFIType.bool });
      return Number(symbols.hk_cursor_walk_view(e, q, cb, null));
    },
    rawDocBytes: (raw) => {
      const len = new BigInt64Array(1);
      const ptr = symbols.hk_rawdoc_bytes(raw, ptrOf(len));
      return ptr ? new Uint8Array(toArrayBuffer(ptr, 0, Number(len[0]))).slice() : null;
    },
    rawDocId: (raw) => {
      const len = new BigInt64Array(1);
      const ptr = symbols.hk_rawdoc_id(raw, ptrOf(len));
      return ptr ? new TextDecoder().decode(new Uint8Array(toArrayBuffer(ptr, 0, Number(len[0]))).slice()) : null;
    },
    viewGetStr: (view, key) => {
      const len = new BigInt64Array(1);
      const ptr = symbols.hk_view_get_str(view, toC(key), ptrOf(len));
      return ptr ? new TextDecoder().decode(new Uint8Array(toArrayBuffer(ptr, 0, Number(len[0]))).slice()) : null;
    },
    viewGetBytes: (view, key) => {
      const len = new BigInt64Array(1);
      const ptr = symbols.hk_view_get_bytes(view, toC(key), ptrOf(len));
      return ptr ? new Uint8Array(toArrayBuffer(ptr, 0, Number(len[0]))).slice() : null;
    },

    // P2 (core 0.18): JSON read paths + dotted-path pulls.
    engineGetJson: (e, c, id) => ptrToStringAndFree(symbols.hk_engine_get_json(e, toC(c), toC(id))),
    queryExecuteJson: (e, q) => ptrToStringAndFree(symbols.hk_query_execute_json(e, q)),
    viewToJson: (view) => ptrToStringAndFree(symbols.hk_view_to_json(view)),
    cursorWalkJson: (e, q, callback) => {
      const cb = new JSCallback((idPtr: any, idLen: number, jsonPtr: any, jsonLen: number) => {
        const id = new TextDecoder().decode(new Uint8Array(toArrayBuffer(idPtr, 0, Number(idLen))).slice());
        const json = new Uint8Array(toArrayBuffer(jsonPtr, 0, Number(jsonLen))).slice();
        return callback(id, json);
      }, { args: [FFIType.ptr, FFIType.usize, FFIType.ptr, FFIType.usize, FFIType.ptr], returns: FFIType.bool });
      return Number(symbols.hk_cursor_walk_json(e, q, cb, null));
    },
    viewGetPathInt: (view, path) => {
      const out = new BigInt64Array(1);
      return symbols.hk_view_get_path_int(view, toC(path), ptrOf(out)) ? out[0] : null;
    },
    viewGetPathFloat: (view, path) => {
      const out = new Float64Array(1);
      return symbols.hk_view_get_path_float(view, toC(path), ptrOf(out)) ? out[0] : null;
    },
    viewGetPathBool: (view, path) => {
      const r = symbols.hk_view_get_path_bool(view, toC(path));
      return r < 0 ? null : r !== 0;
    },
    viewGetPathStr: (view, path) => {
      const len = new BigInt64Array(1);
      const ptr = symbols.hk_view_get_path_str(view, toC(path), ptrOf(len));
      return ptr ? new TextDecoder().decode(new Uint8Array(toArrayBuffer(ptr, 0, Number(len[0]))).slice()) : null;
    },
    viewGetPathBytes: (view, path) => {
      const len = new BigInt64Array(1);
      const ptr = symbols.hk_view_get_path_bytes(view, toC(path), ptrOf(len));
      return ptr ? new Uint8Array(toArrayBuffer(ptr, 0, Number(len[0]))).slice() : null;
    },

    lastError: () => {
      const ptr = symbols.hk_last_error();
      return ptr ? new CString(ptr).toString() : 'unknown ffi error';
    }
  };
}

async function createNodeBindings(libPath: string): Promise<NativeBindings> {
  const koffiModule = await import('koffi');
  const koffi: any = (koffiModule as any).default ?? koffiModule;
  const lib = koffi.load(libPath);

  // ponytail: koffi needs opaque struct declarations up front — without
  // these EVERY struct-typed decl throws at bindings creation, i.e. the
  // node backend was dead on arrival (bun resolves pointers structurally
  // and never noticed). Declared once here for all present and future fns.
  for (const t of ['HK_Array', 'HK_Batch', 'HK_Cancel', 'HK_CloudSync', 'HK_Config', 'HK_Doc', 'HK_Engine', 'HK_HqlSession', 'HK_NetSyncer', 'HK_Pipeline', 'HK_Query', 'HK_RawDoc', 'HK_RawResultSet', 'HK_ResultSet', 'HK_Transaction', 'HK_ViewDoc', 'HK_Watch']) koffi.opaque(t);

  // ponytail: owned C strings (Rust-allocated) must come back through a
  // DISPOSABLE type wired to hk_string_free — never bare char* (koffi
  // auto-decodes to a JS string and the native buffer leaks) and never
  // default koffi.free (wrong allocator: Rust memory freed by C free is
  // UB). Declared before the table; the closure runs post-init.
  const flStringFreeRaw = lib.func('void hk_string_free(void* value)');
  const HeapStr = koffi.disposable('HeapStr', 'str', (ptr: any) => { flStringFreeRaw(ptr); });

  // Canonical callback signature (matches HK_OnSnapshotCallback in
  // hako.h). Kept as documentation; register() below takes the
  // typedef NAME as a string, not this proto object.
  const OnSnapshotCB = koffi.proto('void HK_OnSnapshotCallback(const char *collection, const char *path, int32_t kind, void *user_data)');
  // ids are length-delimited (not NUL-terminated): take them as raw bytes.
  const WalkCB = koffi.proto('bool HkWalkCallback(const uint8_t *id, size_t id_len, const uint8_t *bytes, size_t bytes_len, void *userdata)');
  const ViewWalkCB = koffi.proto('bool HkViewWalkCallback(const uint8_t *id, size_t id_len, const HK_ViewDoc *view, void *userdata)');

  const fn = {
    hk_engine_open: lib.func('HK_Engine* hk_engine_open(const char* path)'),
    hk_engine_is_indexes_ready: lib.func('bool hk_engine_is_indexes_ready(HK_Engine* engine)'),
    hk_engine_open_with_config: lib.func('HK_Engine* hk_engine_open_with_config(const char* path, HK_Config* config)'),
    hk_engine_free: lib.func('void hk_engine_free(HK_Engine* engine)'),
    hk_engine_backup: lib.func('int hk_engine_backup(HK_Engine* engine, const char* path)'),
    hk_engine_compact: lib.func('int hk_engine_compact(HK_Engine* engine)'),
    // ponytail: owned-string returns are HeapStr (auto-freed via
    // hk_string_free by the disposable — never bare char*, which leaks,
    // and never default koffi.free (wrong allocator for Rust memory).
    // hk_last_error stays char* (TLS, never freed).
    hk_engine_get_stats: lib.func('HeapStr hk_engine_get_stats(HK_Engine* engine)'),
    hk_engine_get_audit_log: lib.func('HeapStr hk_engine_get_audit_log(HK_Engine* engine)'),
    hk_engine_snapshot_indices: lib.func('int hk_engine_snapshot_indices(HK_Engine* engine)'),
    hk_engine_list_indexes: lib.func('HeapStr hk_engine_list_indexes(HK_Engine* engine, const char* collection)'),

    hk_config_new: lib.func('HK_Config* hk_config_new()'),
    hk_config_free: lib.func('void hk_config_free(HK_Config* config)'),
    hk_config_set_durability: lib.func('void hk_config_set_durability(HK_Config* config, int32_t mode)'),
    hk_config_set_encryption_key: lib.func('void hk_config_set_encryption_key(HK_Config* config, const char* key)'),
    hk_config_set_encrypted_collections: lib.func('int hk_config_set_encrypted_collections(HK_Config* config, const char* collections_json)'),
    hk_config_set_audit_log: lib.func('void hk_config_set_audit_log(HK_Config* config, bool enabled, const char* path)'),
    hk_config_set_query_workers: lib.func('void hk_config_set_query_workers(HK_Config* config, size_t count)'),
    hk_config_set_memory_limits: lib.func('void hk_config_set_memory_limits(HK_Config* config, size_t mmap_size, size_t max_inlined_bytes)'),
    hk_config_set_storage_tuning: lib.func('void hk_config_set_storage_tuning(HK_Config* config, size_t page_size, size_t compaction_threshold, size_t group_commit_max_ops)'),
    hk_config_set_blob_threshold: lib.func('void hk_config_set_blob_threshold(HK_Config* config, size_t threshold_bytes)'),
    hk_config_set_compression: lib.func('void hk_config_set_compression(HK_Config* config, bool enabled, int32_t level)'),
    hk_config_set_background_maintenance: lib.func('void hk_config_set_background_maintenance(HK_Config* config, bool enabled)'),

    hk_engine_watch: lib.func('HK_Watch* hk_engine_watch(HK_Engine* engine, const char* collection, HK_OnSnapshotCallback* callback, void* user_data)'),
    hk_watch_free: lib.func('void hk_watch_free(HK_Watch* watch)'),

    hk_doc_new: lib.func('HK_Doc* hk_doc_new()'),
    hk_doc_free: lib.func('void hk_doc_free(HK_Doc* doc)'),
    hk_doc_insert_str: lib.func('int hk_doc_insert_str(HK_Doc* doc, const char* key, const char* value)'),
    hk_doc_insert_int: lib.func('int hk_doc_insert_int(HK_Doc* doc, const char* key, int64_t value)'),
    hk_doc_insert_float: lib.func('int hk_doc_insert_float(HK_Doc* doc, const char* key, double value)'),
    hk_doc_insert_bool: lib.func('int hk_doc_insert_bool(HK_Doc* doc, const char* key, bool value)'),
    hk_doc_insert_null: lib.func('int hk_doc_insert_null(HK_Doc* doc, const char* key)'),
    hk_doc_insert_bin: lib.func('int hk_doc_insert_bin(HK_Doc* doc, const char* key, const uint8_t* data, size_t len)'),
    hk_doc_insert_timestamp: lib.func('int hk_doc_insert_timestamp(HK_Doc* doc, const char* key, int64_t micros)'),
    hk_doc_insert_server_timestamp: lib.func('int hk_doc_insert_server_timestamp(HK_Doc* doc, const char* key)'),
    hk_doc_to_json: lib.func('HeapStr hk_doc_to_json(const HK_Doc* doc)'),

    hk_engine_insert: lib.func('int hk_engine_insert(HK_Engine* engine, const char* collection, const char* doc_id, const HK_Doc* doc)'),
    hk_engine_get: lib.func('HK_Doc* hk_engine_get(HK_Engine* engine, const char* collection, const char* doc_id)'),
    hk_engine_delete: lib.func('int hk_engine_delete(HK_Engine* engine, const char* collection, const char* doc_id)'),
    hk_engine_delete_local: lib.func('int hk_engine_delete_local(HK_Engine* engine, const char* collection, const char* doc_id)'),
    hk_engine_delete_ext: lib.func('int hk_engine_delete_ext(HK_Engine* engine, const char* collection, const char* doc_id, int32_t mode)'),
    hk_engine_restore: lib.func('int hk_engine_restore(HK_Engine* engine, const char* collection, const char* doc_id)'),
    hk_engine_restore_available: lib.func('HeapStr hk_engine_restore_available(HK_Engine* engine, const char* collection)'),
    hk_engine_delete_queue: lib.func('HeapStr hk_engine_delete_queue(HK_Engine* engine, const char* collection)'),
    hk_engine_sweep_now: lib.func('int hk_engine_sweep_now(HK_Engine* engine)'),
    hk_engine_set_collection_local: lib.func('int hk_engine_set_collection_local(HK_Engine* engine, const char* collection, int local)'),
    hk_engine_replicate_key: lib.func('int hk_engine_replicate_key(HK_Engine* engine, const char* collection, const char* doc_id)'),
    hk_engine_replicate_collection: lib.func('int hk_engine_replicate_collection(HK_Engine* engine, const char* collection)'),
    hk_engine_vacuum_collection: lib.func('int hk_engine_vacuum_collection(HK_Engine* engine, const char* collection)'),
    hk_engine_relocate_docs: lib.func('HeapStr hk_engine_relocate_docs(HK_Engine* engine, const char* src, const char* dst, const char* ids_json)'),
    hk_engine_load_collection: lib.func('int hk_engine_load_collection(HK_Engine* engine, const char* collection)'),
    hk_engine_unload_collection: lib.func('int hk_engine_unload_collection(HK_Engine* engine, const char* collection)'),
    hk_engine_unloaded_collections: lib.func('HeapStr hk_engine_unloaded_collections(HK_Engine* engine)'),
    hk_engine_patch: lib.func('int hk_engine_patch(HK_Engine* engine, const char* collection, const char* doc_id, const HK_Doc* updates)'),
    hk_upsert: lib.func('HeapStr hk_upsert(HK_Engine* engine, const char* collection, const char* conflict_field, const char* doc_id, const HK_Doc* fields)'),
    hk_upsert_batch: lib.func('HeapStr hk_upsert_batch(HK_Engine* engine, const char* collection, const char* conflict_field, const char* rows_json)'),
    hk_engine_insert_subdoc: lib.func('int hk_engine_insert_subdoc(HK_Engine* engine, const char* col, const char* id, const char* sub_col, const char* sub_id, const HK_Doc* doc)'),
    hk_engine_get_by_ref: lib.func('HK_Doc* hk_engine_get_by_ref(HK_Engine* engine, const HK_Doc* doc, const char* field_key)'),
    hk_engine_create_index: lib.func('uint32_t hk_engine_create_index(HK_Engine* engine, const char* collection, const char* fields_json)'),
    hk_engine_create_indexes: lib.func('HeapStr hk_engine_create_indexes(HK_Engine* engine, const char* collection, const char* fields_json, const char* composites_json)'),
    hk_engine_create_vector_index: lib.func('int hk_engine_create_vector_index(HK_Engine* engine, const char* collection, const char* field, uint32_t dim, uint32_t metric)'),
    hk_engine_find_near: lib.func('HeapStr hk_engine_find_near(HK_Engine* engine, const char* collection, const char* field, const float* vec, size_t len, size_t k)'),
    hk_engine_create_traverse_index: lib.func('int hk_engine_create_traverse_index(HK_Engine* engine, const char* collection)'),
    hk_engine_find_paths: lib.func('HeapStr hk_engine_find_paths(HK_Engine* engine, const char* collection, const char* doc_id, uint32_t direction, const char* edge, size_t max_depth, size_t k)'),
    hk_engine_create_edge_index: lib.func('int hk_engine_create_edge_index(HK_Engine* engine, const char* collection)'),
    hk_engine_shortest_paths: lib.func('HeapStr hk_engine_shortest_paths(HK_Engine* engine, const char* collection, const char* doc_id, uint32_t direction, const char* edge, const char* via, const char* weight, size_t max_depth, size_t k)'),

    // v0.19.6 parity
    hk_engine_drop_simple_index: lib.func('int hk_engine_drop_simple_index(HK_Engine* engine, const char* collection, const char* field)'),
    hk_engine_drop_vector_index: lib.func('int hk_engine_drop_vector_index(HK_Engine* engine, const char* collection, const char* field)'),
    hk_engine_drop_composite_index: lib.func('int hk_engine_drop_composite_index(HK_Engine* engine, const char* collection, uint32_t id)'),
    hk_engine_drop_edge_index: lib.func('int hk_engine_drop_edge_index(HK_Engine* engine, const char* collection)'),
    hk_engine_drop_fts_index: lib.func('int hk_engine_drop_fts_index(HK_Engine* engine, const char* collection, const char* field)'),
    hk_engine_drop_traverse_index: lib.func('int hk_engine_drop_traverse_index(HK_Engine* engine, const char* collection)'),
    hk_engine_create_vector_index_v2: lib.func('int hk_engine_create_vector_index_v2(HK_Engine* engine, const char* collection, const char* field, uint32_t dim, uint32_t metric, size_t m, size_t ef_construction, size_t ef_search, uint32_t binary_stage1)'),
    hk_engine_graph_pagerank: lib.func('HeapStr hk_engine_graph_pagerank(HK_Engine* engine, const char* collection, const char* seeds_json, uint32_t direction, const char* edge, const char* via, const char* filter_field, const char* filter_json, double damping, size_t top)'),
    hk_engine_subgraph: lib.func('HeapStr hk_engine_subgraph(HK_Engine* engine, const char* collection, const char* seed_id, uint32_t max_depth, uint32_t direction, const char* edge, const char* via, const char* filter_field, const char* filter_json, size_t node_cap)'),
    hk_engine_hybrid_search: lib.func('HeapStr hk_engine_hybrid_search(HK_Engine* engine, const char* collection, const char* text_field, const char* text_query, const char* vec_field, const float* vec, size_t vec_len, size_t k, size_t rrf_k)'),
    // v0.21.0 parity (#217 wave)
    hk_engine_open_exclusive: lib.func('HK_Engine* hk_engine_open_exclusive(const char* path)'),
    hk_engine_ensure_indexes: lib.func('int hk_engine_ensure_indexes(HK_Engine* engine, const char* schema_json)'),
    hk_engine_drop_indexes: lib.func('int hk_engine_drop_indexes(HK_Engine* engine, const char* collection)'),
    hk_engine_reset_collection: lib.func('int hk_engine_reset_collection(HK_Engine* engine, const char* collection)'),
    hk_query_delete_hard: lib.func('int hk_query_delete_hard(HK_Engine* engine, const HK_Query* query)'),
    hk_engine_hybrid_search_filtered: lib.func('HeapStr hk_engine_hybrid_search_filtered(HK_Engine* engine, const char* collection, const char* text_field, const char* text_query, const char* vec_field, const float* vec, size_t vec_len, size_t k, size_t rrf_k, const char* filters_json)'),
    hk_engine_find_near_scored_filtered: lib.func('HeapStr hk_engine_find_near_scored_filtered(HK_Engine* engine, const char* collection, const char* field, const float* vec, size_t vec_len, size_t k, double max_distance, const char* filters_json)'),
    hk_engine_subgraph_json_projected: lib.func('HeapStr hk_engine_subgraph_json_projected(HK_Engine* engine, const char* collection, const char* seed_id, uint32_t max_depth, uint32_t direction, const char* edge, const char* via, const char* filter_field, const char* filter_json, size_t node_cap, const char* fields_json)'),
    hk_engine_find_paths_v4: lib.func('HeapStr hk_engine_find_paths_v4(HK_Engine* engine, const char* collection, const char* doc_id, uint32_t direction, const char* edge, const char* via, size_t max_depth, size_t k, uint32_t include_path, uint32_t include_via, const char* filter_field, const char* filter_json, const char* type_field, const char* type_json, const char* match_field, const char* match_json)'),
    hk_engine_find_paths_count: lib.func('int64_t hk_engine_find_paths_count(HK_Engine* engine, const char* collection, const char* doc_id, uint32_t direction, const char* edge_field, size_t max_depth, size_t k)'),
    hk_engine_find_simple_paths_v3: lib.func('HeapStr hk_engine_find_simple_paths_v3(HK_Engine* engine, const char* collection, const char* doc_id, uint32_t direction, const char* edge, const char* via, const char* weight, size_t max_depth, size_t k, uint32_t include_path, uint32_t include_via, const char* filter_field, const char* filter_json, const char* type_field, const char* type_json, const char* match_field, const char* match_json)'),
    hk_engine_export_graph: lib.func('HeapStr hk_engine_export_graph(HK_Engine* engine, const char* collection, uint32_t direction, const char* edge, const char* via, const char* filter_field, const char* filter_json)'),
    hk_engine_graph_analysis: lib.func('HeapStr hk_engine_graph_analysis(HK_Engine* engine, const char* collection, const char* op, uint32_t direction, const char* edge, const char* via, const char* filter_field, const char* filter_json)'),
    hk_engine_insert_json: lib.func('int hk_engine_insert_json(HK_Engine* engine, const char* collection, const char* doc_id, const char* json)'),
    hk_batch_set_json: lib.func('int hk_batch_set_json(HK_Batch* batch, const char* collection, const char* doc_id, const char* json)'),

    hk_batch_new: lib.func('HK_Batch* hk_batch_new()'),
    hk_batch_free: lib.func('void hk_batch_free(HK_Batch* batch)'),
    hk_batch_set: lib.func('int hk_batch_set(HK_Batch* batch, const char* collection, const char* doc_id, const HK_Doc* doc)'),
    hk_batch_patch: lib.func('int hk_batch_patch(HK_Batch* batch, const char* collection, const char* doc_id, const char* updates_json)'),
    hk_batch_delete: lib.func('int hk_batch_delete(HK_Batch* batch, const char* collection, const char* doc_id)'),
    hk_batch_delete_ext: lib.func('int hk_batch_delete_ext(HK_Batch* batch, const char* collection, const char* doc_id, int32_t mode)'),
    hk_batch_commit: lib.func('int hk_batch_commit(HK_Engine* engine, HK_Batch* batch)'),

    hk_transaction_begin: lib.func('HK_Transaction* hk_transaction_begin(HK_Engine* engine)'),
    hk_transaction_get: lib.func('HK_Doc* hk_transaction_get(HK_Engine* engine, HK_Transaction* tx, const char* collection, const char* doc_id)'),
    hk_transaction_set: lib.func('int hk_transaction_set(HK_Transaction* tx, const char* collection, const char* doc_id, const HK_Doc* doc)'),
    hk_transaction_write_batch: lib.func('int hk_transaction_write_batch(HK_Engine* engine, HK_Transaction* tx, HK_Batch* batch)'),
    hk_transaction_commit: lib.func('int hk_transaction_commit(HK_Engine* engine, HK_Transaction* tx)'),
    hk_transaction_free: lib.func('void hk_transaction_free(HK_Transaction* tx)'),

    // HQL (core >=0.26.3): the command language. The rows are an owned
    // JSON string (HeapStr - freed by the disposable, never a bare char*).
    hk_hql_execute: lib.func('HeapStr hk_hql_execute(HK_Engine* engine, const char* hql, const char* params_json)'),
    hk_hql_begin: lib.func('HK_HqlSession* hk_hql_begin(HK_Engine* engine)'),
    hk_hql_execute_in: lib.func('HeapStr hk_hql_execute_in(HK_HqlSession* session, const char* hql, const char* params_json)'),
    hk_hql_commit: lib.func('int hk_hql_commit(HK_HqlSession* session)'),
    hk_hql_rollback: lib.func('int hk_hql_rollback(HK_HqlSession* session)'),
    hk_hql_free: lib.func('void hk_hql_free(HK_HqlSession* session)'),
    hk_hql_error_kind: lib.func('int hk_hql_error_kind()'),

    hk_query_new: lib.func('HK_Query* hk_query_new(const char* collection)'),
    hk_query_free: lib.func('void hk_query_free(HK_Query* query)'),
    hk_query_where_eq_str: lib.func('int hk_query_where_eq_str(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_eq_bool: lib.func('int hk_query_where_eq_bool(HK_Query* query, const char* field, bool value)'),
    hk_query_where_eq_int: lib.func('int hk_query_where_eq_int(HK_Query* query, const char* field, int64_t value)'),
    hk_query_where_ne_str: lib.func('int hk_query_where_ne_str(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_ne_int: lib.func('int hk_query_where_ne_int(HK_Query* query, const char* field, int64_t value)'),
    hk_query_where_gt_str: lib.func('int hk_query_where_gt_str(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_gt_int: lib.func('int hk_query_where_gt_int(HK_Query* query, const char* field, int64_t value)'),
    hk_query_where_gte_str: lib.func('int hk_query_where_gte_str(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_gte_int: lib.func('int hk_query_where_gte_int(HK_Query* query, const char* field, int64_t value)'),
    hk_query_where_lt_str: lib.func('int hk_query_where_lt_str(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_lt_int: lib.func('int hk_query_where_lt_int(HK_Query* query, const char* field, int64_t value)'),
    hk_query_where_lte_str: lib.func('int hk_query_where_lte_str(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_lte_int: lib.func('int hk_query_where_lte_int(HK_Query* query, const char* field, int64_t value)'),
    hk_query_where_match: lib.func('int hk_query_where_match(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_match_prefix: lib.func('int hk_query_where_match_prefix(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_contains: lib.func('int hk_query_where_contains(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_starts_with: lib.func('int hk_query_where_starts_with(HK_Query* query, const char* field, const char* value)'),
    hk_query_order_by: lib.func('int hk_query_order_by(HK_Query* query, const char* field, bool ascending)'),
    hk_query_limit: lib.func('int hk_query_limit(HK_Query* query, size_t limit)'),
    hk_query_offset: lib.func('int hk_query_offset(HK_Query* query, size_t offset)'),
    hk_query_select_field: lib.func('int hk_query_select_field(HK_Query* query, const char* field)'),
    hk_query_distinct: lib.func('int hk_query_distinct(HK_Query* query, const char* field)'),
    hk_query_execute: lib.func('HeapStr hk_query_execute(HK_Engine* engine, const HK_Query* query)'),
    hk_query_execute_ex: lib.func('HeapStr hk_query_execute_ex(HK_Engine* engine, const HK_Query* query, HK_Cancel* cancel)'),
    hk_query_reset: lib.func('int hk_query_reset(HK_Query* query, const char* collection)'),
    hk_query_execute_with_cancel: lib.func('HeapStr hk_query_execute_with_cancel(HK_Engine* engine, const HK_Query* query, HK_Cancel* cancel)'),
    hk_cancel_new: lib.func('HK_Cancel* hk_cancel_new()'),
    hk_cancel: lib.func('void hk_cancel(HK_Cancel* cancel)'),
    hk_cancel_free: lib.func('void hk_cancel_free(HK_Cancel* cancel)'),
    hk_query_delete: lib.func('int hk_query_delete(HK_Engine* engine, HK_Query* query)'),
    hk_query_delete_local: lib.func('int hk_query_delete_local(HK_Engine* engine, HK_Query* query)'),
    hk_query_patch: lib.func('int hk_query_patch(HK_Engine* engine, HK_Query* query, const HK_Doc* patch_doc)'),
    hk_query_execute_to_handles: lib.func('HK_ResultSet* hk_query_execute_to_handles(HK_Engine* engine, const HK_Query* query)'),
    hk_result_set_count: lib.func('size_t hk_result_set_count(HK_ResultSet* results)'),
    hk_result_set_get_doc: lib.func('HK_Doc* hk_result_set_get_doc(HK_ResultSet* results, size_t index)'),
    hk_result_set_free: lib.func('void hk_result_set_free(HK_ResultSet* results)'),
    hk_result_set_to_json: lib.func('HeapStr hk_result_set_to_json(HK_ResultSet* results)'),
    hk_query_execute_raw: lib.func('HK_RawResultSet* hk_query_execute_raw(HK_Engine* engine, const HK_Query* query)'),
    hk_rawresult_count: lib.func('size_t hk_rawresult_count(HK_RawResultSet* results)'),
    hk_rawresult_get: lib.func('HK_RawDoc* hk_rawresult_get(HK_RawResultSet* results, size_t index)'),
    hk_rawresult_free: lib.func('void hk_rawresult_free(HK_RawResultSet* results)'),
    hk_query_start_after_raw: lib.func('int hk_query_start_after_raw(HK_Query* query, const HK_RawDoc* anchor_doc)'),
    hk_rawdoc_to_doc: lib.func('HK_Doc* hk_rawdoc_to_doc(HK_Engine* engine, const HK_RawDoc* raw_doc, const char* collection)'),
    hk_view_get: lib.func('HK_ViewDoc* hk_view_get(HK_Engine* engine, const char* collection, const char* doc_id)'),
    hk_view_free: lib.func('void hk_view_free(HK_ViewDoc* view)'),
    hk_view_field_count: lib.func('size_t hk_view_field_count(const HK_ViewDoc* view)'),
    hk_view_has_field: lib.func('bool hk_view_has_field(const HK_ViewDoc* view, const char* key)'),
    hk_view_get_int: lib.func('bool hk_view_get_int(const HK_ViewDoc* view, const char* key, _Out_ int64_t *out)'),
    hk_view_get_float: lib.func('bool hk_view_get_float(const HK_ViewDoc* view, const char* key, _Out_ double *out)'),
    hk_view_get_bool: lib.func('int hk_view_get_bool(const HK_ViewDoc* view, const char* key)'),
    hk_view_to_doc: lib.func('HK_Doc* hk_view_to_doc(const HK_ViewDoc* view, const char* doc_id)'),
    hk_query_defer_blobs: lib.func('int hk_query_defer_blobs(HK_Query* query, int defer)'),
    hk_doc_resolve_blobs: lib.func('int hk_doc_resolve_blobs(HK_Engine* engine, const char* collection, HK_Doc* doc)'),
    hk_engine_insert_take: lib.func('int hk_engine_insert_take(HK_Engine* engine, const char* collection, const char* doc_id, HK_Doc* doc)'),
    hk_config_set_wal_reserve_bytes: lib.func('void hk_config_set_wal_reserve_bytes(HK_Config* config, uint64_t bytes)'),

    hk_query_aggregate_count: lib.func('int hk_query_aggregate_count(HK_Query* query)'),
    hk_query_aggregate_sum: lib.func('int hk_query_aggregate_sum(HK_Query* query, const char* field)'),
    hk_query_aggregate_avg: lib.func('int hk_query_aggregate_avg(HK_Query* query, const char* field)'),
    hk_query_aggregate_min: lib.func('int hk_query_aggregate_min(HK_Query* query, const char* field)'),
    hk_query_aggregate_max: lib.func('int hk_query_aggregate_max(HK_Query* query, const char* field)'),
    hk_query_execute_aggregation: lib.func('HeapStr hk_query_execute_aggregation(HK_Engine* engine, const HK_Query* query)'),
    hk_query_where_or_str: lib.func('int hk_query_where_or_str(HK_Query* query, const char* field, const char* value)'),
    hk_query_where_or_int: lib.func('int hk_query_where_or_int(HK_Query* query, const char* field, int64_t value)'),

    hk_engine_list_collections: lib.func('HeapStr hk_engine_list_collections(HK_Engine* engine)'),
    hk_net_syncer_new: lib.func('HK_NetSyncer* hk_net_syncer_new(HK_Engine* engine, const char* name, const char* room_key)'),
    hk_net_syncer_start: lib.func('int hk_net_syncer_start(HK_NetSyncer* syncer, uint16_t port)'),
    hk_net_syncer_set_discovery: lib.func('int hk_net_syncer_set_discovery(HK_NetSyncer* syncer, int mode)'),
    hk_net_syncer_status: lib.func('HeapStr hk_net_syncer_status(HK_NetSyncer* syncer)'),
    hk_net_syncer_free: lib.func('void hk_net_syncer_free(HK_NetSyncer* syncer)'),

    // v0.5.9
    // Indexing
    hk_engine_create_fts_index: lib.func('int hk_engine_create_fts_index(HK_Engine* engine, const char* collection, const char* field)'),
    hk_engine_create_simple_index: lib.func('int hk_engine_create_simple_index(HK_Engine* engine, const char* collection, const char* field)'),

    // Array API
    hk_array_new: lib.func('HK_Array* hk_array_new()'),
    hk_array_free: lib.func('void hk_array_free(HK_Array* arr)'),
    hk_array_append_str: lib.func('int hk_array_append_str(HK_Array* arr, const char* value)'),
    hk_array_append_int: lib.func('int hk_array_append_int(HK_Array* arr, int64_t value)'),
    hk_array_append_doc: lib.func('int hk_array_append_doc(HK_Array* arr, const HK_Doc* doc)'),

    // Nested
    hk_doc_insert_doc: lib.func('int hk_doc_insert_doc(HK_Doc* parent, const char* key, HK_Doc* child)'),
    hk_doc_insert_array: lib.func('int hk_doc_insert_array(HK_Doc* parent, const char* key, HK_Array* arr)'),

    // Query extensions
    hk_query_where_in: lib.func('int hk_query_where_in(HK_Query* query, const char* field, HK_Array* arr)'),
    hk_query_where_not_in: lib.func('int hk_query_where_not_in(HK_Query* query, const char* field, HK_Array* arr)'),
    hk_query_where_array_contains_any: lib.func('int hk_query_where_array_contains_any(HK_Query* query, const char* field, HK_Array* arr)'),
    hk_query_where_array_contains: lib.func('int hk_query_where_array_contains(HK_Query* query, const char* field, const char* value)'),
    hk_query_start_after: lib.func('int hk_query_start_after(HK_Query* query, HK_Doc* anchor)'),
    hk_query_start_at: lib.func('int hk_query_start_at(HK_Query* query, const HK_Doc* anchor)'),
    hk_query_end_at: lib.func('int hk_query_end_at(HK_Query* query, const HK_Doc* anchor)'),
    hk_query_end_before: lib.func('int hk_query_end_before(HK_Query* query, const HK_Doc* anchor)'),

    hk_doc_insert_reference: lib.func('int hk_doc_insert_reference(HK_Doc* doc, const char* key, const char* target_collection, const char* target_id)'),

    hk_cloud_sync_new: lib.func('HK_CloudSync* hk_cloud_sync_new(HK_Engine* engine, int32_t mode, const char* client_id, const char* room_name, const char* room_key, const char* auth_token)'),
    hk_cloud_sync_server_new: lib.func('HK_CloudSync* hk_cloud_sync_server_new(HK_Engine* engine, const char* server_id, const char* auth_token, const char* room_name, const char* room_key)'),
    hk_cloud_sync_client_new: lib.func('HK_CloudSync* hk_cloud_sync_client_new(HK_Engine* engine, const char* client_id, const char* room_name, const char* room_key, const char* auth_token)'),
    hk_cloud_sync_start: lib.func('int hk_cloud_sync_start(HK_CloudSync* cloud_sync, const char* address)'),
    hk_cloud_sync_status: lib.func('HeapStr hk_cloud_sync_status(HK_CloudSync* cloud_sync)'),
    hk_cloud_sync_stop: lib.func('void hk_cloud_sync_stop(HK_CloudSync* cloud_sync)'),
    hk_cloud_sync_free: lib.func('void hk_cloud_sync_free(HK_CloudSync* cloud_sync)'),

    // 0.16.5 parity: F8 schemas, F5 versioned/tx, F7 explain, F3 predicates,
    // F4 pipelines, config knobs, quiescence, lazy walks and borrowed reads.
    hk_config_set_group_commit_interval_ms: lib.func('void hk_config_set_group_commit_interval_ms(HK_Config* config, uint64_t ms)'),
    hk_config_set_commit_trigger_mode: lib.func('void hk_config_set_commit_trigger_mode(HK_Config* config, uint32_t mode)'),
    hk_engine_set_commit_trigger_mode: lib.func('void hk_engine_set_commit_trigger_mode(HK_Engine* engine, uint32_t mode)'),
    hk_engine_effective_config: lib.func('HeapStr hk_engine_effective_config(HK_Engine* engine)'),
    hk_config_set_page_cache_capacity: lib.func('void hk_config_set_page_cache_capacity(HK_Config* config, size_t capacity)'),
    hk_config_set_sync_excluded: lib.func('int hk_config_set_sync_excluded(HK_Config* config, const char* collections_json)'),
    hk_config_set_lazy_collections: lib.func('int hk_config_set_lazy_collections(HK_Config* config, const char* collections_json)'),
    hk_config_set_replication_collections: lib.func('int hk_config_set_replication_collections(HK_Config* config, const char* collections_json)'),
    hk_engine_await_quiescent: lib.func('bool hk_engine_await_quiescent(HK_Engine* engine, uint64_t timeout_ms)'),
    hk_engine_quiescence_status: lib.func('HeapStr hk_engine_quiescence_status(HK_Engine* engine)'),
    hk_engine_get_versioned: lib.func('HK_Doc* hk_engine_get_versioned(HK_Engine* engine, const char* collection, const char* doc_id, _Out_ uint64_t *out_version)'),
    hk_engine_set_schema: lib.func('int hk_engine_set_schema(HK_Engine* engine, const char* collection, const char* schema_json)'),
    hk_engine_get_schema: lib.func('HeapStr hk_engine_get_schema(HK_Engine* engine, const char* collection)'),
    hk_engine_clear_schema: lib.func('int hk_engine_clear_schema(HK_Engine* engine, const char* collection)'),
    hk_engine_list_schemas: lib.func('HeapStr hk_engine_list_schemas(HK_Engine* engine)'),
    hk_query_explain: lib.func('HeapStr hk_query_explain(HK_Engine* engine, const HK_Query* query)'),
    hk_query_where_array_all_eq: lib.func('int hk_query_where_array_all_eq(HK_Query* query, const char* field, const char* value_json)'),
    hk_query_where_elem_match: lib.func('int hk_query_where_elem_match(HK_Query* query, const char* field, const char* filters_json)'),
    hk_query_where_near: lib.func('int hk_query_where_near(HK_Query* query, const char* field, const float* vec, size_t len)'),
    hk_query_where_traverse: lib.func('int hk_query_where_traverse(HK_Query* query, const char* start_col, const char* start_id, uint32_t direction, const char* edge_field, size_t max_depth)'),
    hk_pipeline_new: lib.func('HK_Pipeline* hk_pipeline_new(const char* collection)'),
    hk_pipeline_free: lib.func('void hk_pipeline_free(HK_Pipeline* pipeline)'),
    hk_pipeline_match: lib.func('int hk_pipeline_match(HK_Pipeline* pipeline, const HK_Query* query)'),
    hk_pipeline_project: lib.func('int hk_pipeline_project(HK_Pipeline* pipeline, const char* fields_json)'),
    hk_pipeline_sort: lib.func('int hk_pipeline_sort(HK_Pipeline* pipeline, const char* field, bool ascending)'),
    hk_pipeline_limit: lib.func('int hk_pipeline_limit(HK_Pipeline* pipeline, size_t limit)'),
    hk_pipeline_offset: lib.func('int hk_pipeline_offset(HK_Pipeline* pipeline, size_t offset)'),
    hk_pipeline_unwind: lib.func('int hk_pipeline_unwind(HK_Pipeline* pipeline, const char* field)'),
    hk_pipeline_group: lib.func('int hk_pipeline_group(HK_Pipeline* pipeline, const char* key, const char* accums_json)'),
    hk_pipeline_execute: lib.func('HeapStr hk_pipeline_execute(HK_Engine* engine, const HK_Pipeline* pipeline)'),
    hk_pipeline_execute_to_handles: lib.func('HK_ResultSet* hk_pipeline_execute_to_handles(HK_Engine* engine, const HK_Pipeline* pipeline)'),
    hk_transaction_get_many: lib.func('HeapStr hk_transaction_get_many(HK_Engine* engine, HK_Transaction* tx, const char* collection, const char* ids_json)'),
    hk_transaction_patch: lib.func('int hk_transaction_patch(HK_Engine* engine, HK_Transaction* tx, const char* collection, const char* doc_id, const char* updates_json)'),
    hk_error_last_kind: lib.func('int hk_error_last_kind()'),
    hk_error_is_retryable: lib.func('bool hk_error_is_retryable()'),
    hk_debug_write_stats: lib.func('HeapStr hk_debug_write_stats()'),
    hk_log_enable_stderr: lib.func('void hk_log_enable_stderr()'),
    hk_log_disable_stderr: lib.func('void hk_log_disable_stderr()'),
    hk_cursor_walk: lib.func('int64_t hk_cursor_walk(HK_Engine* engine, const HK_Query* query, HkWalkCallback* callback, void* userdata)'),
    hk_cursor_walk_view: lib.func('int64_t hk_cursor_walk_view(HK_Engine* engine, const HK_Query* query, HkViewWalkCallback* callback, void* userdata)'),
    hk_rawdoc_bytes: lib.func('const uint8_t* hk_rawdoc_bytes(const HK_RawDoc* doc, _Out_ uintptr_t *len_out)'),
    // Return as uint8_t* so koffi hands back a pointer; the id is
    // length-delimited, not NUL-terminated.
    hk_rawdoc_id: lib.func('const uint8_t* hk_rawdoc_id(const HK_RawDoc* doc, _Out_ uintptr_t *len_out)'),
    hk_view_get_str: lib.func('const uint8_t* hk_view_get_str(const HK_ViewDoc* view, const char* key, _Out_ uintptr_t *len_out)'),
    hk_view_get_bytes: lib.func('const uint8_t* hk_view_get_bytes(const HK_ViewDoc* view, const char* key, _Out_ uintptr_t *len_out)'),
    hk_engine_get_json: lib.func('HeapStr hk_engine_get_json(HK_Engine* engine, const char* collection, const char* doc_id)'),
    hk_query_execute_json: lib.func('HeapStr hk_query_execute_json(HK_Engine* engine, const HK_Query* query)'),
    hk_cursor_walk_json: lib.func('int64_t hk_cursor_walk_json(HK_Engine* engine, const HK_Query* query, HkWalkCallback* callback, void* userdata)'),
    hk_view_to_json: lib.func('HeapStr hk_view_to_json(const HK_ViewDoc* view)'),
    hk_view_get_path_int: lib.func('bool hk_view_get_path_int(const HK_ViewDoc* view, const char* path, _Out_ int64_t *out)'),
    hk_view_get_path_float: lib.func('bool hk_view_get_path_float(const HK_ViewDoc* view, const char* path, _Out_ double *out)'),
    hk_view_get_path_bool: lib.func('int hk_view_get_path_bool(const HK_ViewDoc* view, const char* path)'),
    hk_view_get_path_str: lib.func('const uint8_t* hk_view_get_path_str(const HK_ViewDoc* view, const char* path, _Out_ uintptr_t *len_out)'),
    hk_view_get_path_bytes: lib.func('const uint8_t* hk_view_get_path_bytes(const HK_ViewDoc* view, const char* path, _Out_ uintptr_t *len_out)'),

    hk_last_error: lib.func('const char* hk_last_error()'),
    hk_string_free: lib.func('void hk_string_free(void* value)')
  };

  // ponytail: HeapStr returns arrive as JS strings, ALREADY freed via
  // hk_string_free by the disposable — no decode, no manual free (both
  // crash or leak: decode on externals segfaults, freeing a copy leaks).
  const ptrToStringAndFree = (s: any): string | null => {
    if (!s) return null;
    return s as string;
  };

  return {
    engineOpen: (path) => fn.hk_engine_open(path),
    // v0.21.0 parity (#217 wave) — koffi takes null for char* directly
    engineOpenExclusive: (path) => fn.hk_engine_open_exclusive(path),
    engineEnsureIndexes: (engine, schemaJson) => fn.hk_engine_ensure_indexes(engine, schemaJson),
    engineResetCollection: (engine, collection) => fn.hk_engine_reset_collection(engine, collection),
    queryDeleteHard: (engine, query) => fn.hk_query_delete_hard(engine, query),
    hybridSearchFiltered: (engine, collection, textField, textQuery, vecField, vec, k, rrfK, filtersJson) => fn.hk_engine_hybrid_search_filtered(engine, collection, textField, textQuery, vecField, Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength), vec.length, k, rrfK, filtersJson),
    findNearScoredFiltered: (engine, collection, vecField, vec, k, maxDistance, filtersJson) => fn.hk_engine_find_near_scored_filtered(engine, collection, vecField, Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength), vec.length, k, maxDistance, filtersJson),
    subgraphProjected: (engine, collection, seedId, maxDepth, direction, edge, via, nodeField, nodeJSON, nodeCap, fieldsJson) => fn.hk_engine_subgraph_json_projected(engine, collection, seedId, maxDepth, direction, edge, via, nodeField, nodeJSON, nodeCap, fieldsJson),
    engineIsIndexesReady: (engine) => fn.hk_engine_is_indexes_ready(engine),
    engineOpenWithConfig: (path, config) => fn.hk_engine_open_with_config(path, config),
    engineFree: (engine) => fn.hk_engine_free(engine),
    engineBackup: (e, p) => fn.hk_engine_backup(e, p),
    engineCompact: (e) => fn.hk_engine_compact(e),
    engineGetStats: (e) => ptrToStringAndFree(fn.hk_engine_get_stats(e)),
    engineGetAuditLog: (e) => ptrToStringAndFree(fn.hk_engine_get_audit_log(e)),
    engineSnapshotIndices: (e) => fn.hk_engine_snapshot_indices(e),
    engineListIndexes: (e, c) => ptrToStringAndFree(fn.hk_engine_list_indexes(e, c ?? null)),

    configNew: () => fn.hk_config_new(),
    configFree: (c) => fn.hk_config_free(c),
    configSetDurability: (c, m) => fn.hk_config_set_durability(c, m),
    configSetEncryptionKey: (c, k) => fn.hk_config_set_encryption_key(c, k),
    configSetEncryptedCollections: (c, json) => fn.hk_config_set_encrypted_collections(c, json),
    configSetAuditLog: (c, e, p) => fn.hk_config_set_audit_log(c, e, p),
    configSetQueryWorkers: (c, count) => fn.hk_config_set_query_workers(c, count),
    configSetMemoryLimits: (c, m, mi) => fn.hk_config_set_memory_limits(c, m, mi),
    configSetStorageTuning: (c, ps, th, gc) => fn.hk_config_set_storage_tuning(c, ps, th, gc),
    configSetBlobThreshold: (c, t) => fn.hk_config_set_blob_threshold(c, t),
    configSetCompression: (c, e, l) => fn.hk_config_set_compression(c, e, l),
    configSetBackgroundMaintenance: (c, e) => fn.hk_config_set_background_maintenance(c, e),

    engineWatch: (engine, collection, callback) => {
      const wrapper = (c: string, p: string, kind: number, _user: any) => callback(c, p, kind);
      // ponytail: koffi.register takes the typedef NAME as a string here —
      // passing the proto object itself throws "Unexpected ... type".
      return fn.hk_engine_watch(engine, collection, koffi.register(wrapper, 'HK_OnSnapshotCallback *'), null);
    },
    watchFree: (watch) => fn.hk_watch_free(watch),

    docNew: () => fn.hk_doc_new(),
    docFree: (doc) => fn.hk_doc_free(doc),
    docInsertStr: (doc, key, value) => fn.hk_doc_insert_str(doc, key, value),
    docInsertInt: (doc, key, value) => fn.hk_doc_insert_int(doc, key, value),
    docInsertFloat: (doc, key, value) => fn.hk_doc_insert_float(doc, key, value),
    docInsertBool: (doc, key, value) => fn.hk_doc_insert_bool(doc, key, value),
    docInsertNull: (doc, key) => fn.hk_doc_insert_null(doc, key),
    docInsertBin: (doc, key, bytes) => fn.hk_doc_insert_bin(doc, key, Buffer.from(bytes), bytes.byteLength),
    docInsertTimestamp: (doc, key, micros) => fn.hk_doc_insert_timestamp(doc, key, micros),
    docInsertServerTimestamp: (doc, key) => fn.hk_doc_insert_server_timestamp(doc, key),
    docInsertReference: (doc, key, tc, tid) => fn.hk_doc_insert_reference(doc, key, tc, tid),
    docToJson: (doc) => ptrToStringAndFree(fn.hk_doc_to_json(doc)),

    engineInsert: (engine, collection, docId, doc) => fn.hk_engine_insert(engine, collection, docId, doc),
    engineGet: (engine, collection, docId) => fn.hk_engine_get(engine, collection, docId),
    engineDelete: (engine, collection, docId) => fn.hk_engine_delete(engine, collection, docId),
    engineDeleteLocal: (engine, collection, docId) => fn.hk_engine_delete_local(engine, collection, docId),
    engineDeleteEx: (engine, collection, docId, force) => fn.hk_engine_delete_ext(engine, collection, docId, force ? 1 : 0),
    engineRestore: (engine, collection, docId) => fn.hk_engine_restore(engine, collection, docId),
    engineRestoreAvailable: (engine, collection) => ptrToStringAndFree(fn.hk_engine_restore_available(engine, collection as unknown as string)),
    engineDeleteQueue: (engine, collection) => ptrToStringAndFree(fn.hk_engine_delete_queue(engine, collection as unknown as string)),
    engineSweepNow: (engine) => fn.hk_engine_sweep_now(engine),
    engineSetCollectionLocal: (engine, collection, local) => fn.hk_engine_set_collection_local(engine, collection, local),
    engineReplicateKey: (engine, collection, docId) => fn.hk_engine_replicate_key(engine, collection, docId),
    engineReplicateCollection: (engine, collection) => fn.hk_engine_replicate_collection(engine, collection),
    engineVacuumCollection: (engine, collection) => fn.hk_engine_vacuum_collection(engine, collection),
    engineRelocateDocs: (engine, src, dst, idsJson) => ptrToStringAndFree(fn.hk_engine_relocate_docs(engine, src, dst, idsJson)),
    engineLoadCollection: (engine, collection) => fn.hk_engine_load_collection(engine, collection),
    engineUnloadCollection: (engine, collection) => fn.hk_engine_unload_collection(engine, collection),
    engineUnloadedCollections: (engine) => ptrToStringAndFree(fn.hk_engine_unloaded_collections(engine)),
    enginePatch: (engine, collection, docId, updates) => fn.hk_engine_patch(engine, collection, docId, updates),
    upsert: (engine, collection, conflictField, docId, fields) => ptrToStringAndFree(fn.hk_upsert(engine, collection, conflictField, docId, fields)),
    upsertBatch: (engine, collection, conflictField, rowsJson) => ptrToStringAndFree(fn.hk_upsert_batch(engine, collection, conflictField, rowsJson)),
    engineInsertSubDoc: (engine, col, id, subCol, subId, doc) => fn.hk_engine_insert_subdoc(engine, col, id, subCol, subId, doc),
    engineGetByRef: (engine, doc, fieldKey) => fn.hk_engine_get_by_ref(engine, doc, fieldKey),
    engineCreateIndex: (engine, collection, fieldsJson) => fn.hk_engine_create_index(engine, collection, fieldsJson),
    engineCreateIndexes: (engine, collection, fieldsJson, compositesJson) => ptrToStringAndFree(fn.hk_engine_create_indexes(engine, collection, fieldsJson, compositesJson)),

    batchNew: () => fn.hk_batch_new(),
    batchFree: (batch) => fn.hk_batch_free(batch),
    batchSet: (batch, collection, docId, doc) => fn.hk_batch_set(batch, collection, docId, doc),
    batchPatch: (batch, collection, docId, updatesJson) => fn.hk_batch_patch(batch, collection, docId, updatesJson),
    batchDelete: (batch, collection, docId) => fn.hk_batch_delete(batch, collection, docId),
    batchDeleteEx: (batch, collection, docId, force) => fn.hk_batch_delete_ext(batch, collection, docId, force ? 1 : 0),
    batchCommit: (engine, batch) => fn.hk_batch_commit(engine, batch),

    transactionBegin: (engine) => fn.hk_transaction_begin(engine),
    transactionGet: (engine, tx, collection, docId) => fn.hk_transaction_get(engine, tx, collection, docId),
    transactionSet: (tx, collection, docId, doc) => fn.hk_transaction_set(tx, collection, docId, doc),
    transactionWriteBatch: (engine, tx, batch) => fn.hk_transaction_write_batch(engine, tx, batch),
    transactionCommit: (engine, tx) => fn.hk_transaction_commit(engine, tx),
    transactionFree: (tx) => fn.hk_transaction_free(tx),

    hqlExecute: (engine, hql, paramsJson) => fn.hk_hql_execute(engine, hql, paramsJson),
    hqlBegin: (engine) => fn.hk_hql_begin(engine),
    hqlExecuteIn: (session, hql, paramsJson) => fn.hk_hql_execute_in(session, hql, paramsJson),
    hqlCommit: (session) => fn.hk_hql_commit(session),
    hqlRollback: (session) => fn.hk_hql_rollback(session),
    hqlFree: (session) => fn.hk_hql_free(session),
    hqlErrorKind: () => fn.hk_hql_error_kind(),

    queryNew: (collection) => fn.hk_query_new(collection),
    queryFree: (query) => fn.hk_query_free(query),
    queryWhereEqStr: (query, field, value) => fn.hk_query_where_eq_str(query, field, value),
    queryWhereEqBool: (query, field, value) => fn.hk_query_where_eq_bool(query, field, value),
    queryWhereEqInt: (query, field, value) => fn.hk_query_where_eq_int(query, field, value),
    queryWhereNeStr: (query, field, value) => fn.hk_query_where_ne_str(query, field, value),
    queryWhereNeInt: (query, field, value) => fn.hk_query_where_ne_int(query, field, value),
    queryWhereGtStr: (query, field, value) => fn.hk_query_where_gt_str(query, field, value),
    queryWhereGtInt: (query, field, value) => fn.hk_query_where_gt_int(query, field, value),
    queryWhereGteStr: (query, field, value) => fn.hk_query_where_gte_str(query, field, value),
    queryWhereGteInt: (query, field, value) => fn.hk_query_where_gte_int(query, field, value),
    queryWhereLtStr: (query, field, value) => fn.hk_query_where_lt_str(query, field, value),
    queryWhereLtInt: (query, field, value) => fn.hk_query_where_lt_int(query, field, value),
    queryWhereLteStr: (query, field, value) => fn.hk_query_where_lte_str(query, field, value),
    queryWhereLteInt: (query, field, value) => fn.hk_query_where_lte_int(query, field, value),
    queryWhereMatch: (query, field, value) => fn.hk_query_where_match(query, field, value),
    queryWhereMatchPrefix: (query, field, value) => fn.hk_query_where_match_prefix(query, field, value),
    queryWhereContains: (query, field, value) => fn.hk_query_where_contains(query, field, value),
    queryWhereStartsWith: (query, field, value) => fn.hk_query_where_starts_with(query, field, value),
    queryWhereOrStr: (query, field, value) => fn.hk_query_where_or_str(query, field, value),
    queryWhereOrInt: (query, field, value) => fn.hk_query_where_or_int(query, field, value),
    queryOrderBy: (query, field, asc) => fn.hk_query_order_by(query, field, asc),
    queryLimit: (query, limit) => fn.hk_query_limit(query, limit),
    queryOffset: (query, offset) => fn.hk_query_offset(query, offset),
    querySelectField: (query, field) => fn.hk_query_select_field(query, field),
    queryDistinct: (query, field) => fn.hk_query_distinct(query, field),
    queryExecute: (engine, query) => ptrToStringAndFree(fn.hk_query_execute(engine, query)),
    queryExecuteEx: (engine, query, cancel) => ptrToStringAndFree(fn.hk_query_execute_ex(engine, query, cancel)),
    queryReset: (query, collection) => fn.hk_query_reset(query, collection),
    queryExecuteWithCancel: (engine, query, cancel) => ptrToStringAndFree(fn.hk_query_execute_with_cancel(engine, query, cancel)),
    cancelNew: () => fn.hk_cancel_new(),
    cancel: (cancel) => fn.hk_cancel(cancel),
    cancelFree: (cancel) => fn.hk_cancel_free(cancel),
    queryDelete: (engine, query) => fn.hk_query_delete(engine, query),
    queryDeleteLocal: (engine, query) => fn.hk_query_delete_local(engine, query),
    queryPatch: (engine, query, patchDoc) => fn.hk_query_patch(engine, query, patchDoc),
    queryExecuteToHandles: (engine, query) => fn.hk_query_execute_to_handles(engine, query),
    resultSetCount: (results) => fn.hk_result_set_count(results),
    resultSetGetDoc: (results, index) => fn.hk_result_set_get_doc(results, index),
    resultSetFree: (results) => fn.hk_result_set_free(results),
    resultSetToJson: (results) => ptrToStringAndFree(fn.hk_result_set_to_json(results)),
    queryExecuteRaw: (engine, query) => fn.hk_query_execute_raw(engine, query),
    rawResultCount: (results) => fn.hk_rawresult_count(results),
    rawResultGet: (results, index) => fn.hk_rawresult_get(results, index),
    rawResultFree: (results) => fn.hk_rawresult_free(results),
    queryStartAfterRaw: (query, anchorRawDoc) => fn.hk_query_start_after_raw(query, anchorRawDoc),
    rawDocToDoc: (engine, rawDoc, collection) => fn.hk_rawdoc_to_doc(engine, rawDoc, collection),
    viewGet: (engine, collection, docId) => fn.hk_view_get(engine, collection, docId),
    viewFree: (view) => fn.hk_view_free(view),
    viewFieldCount: (view) => fn.hk_view_field_count(view),
    viewHasField: (view, key) => fn.hk_view_has_field(view, key),
    viewGetInt: (view, key) => {
      const out: bigint[] = [0n];
      return fn.hk_view_get_int(view, key, out) ? out[0] : null;
    },
    viewGetFloat: (view, key) => {
      const out: number[] = [0];
      return fn.hk_view_get_float(view, key, out) ? out[0] : null;
    },
    viewGetBool: (view, key) => {
      const r: number = fn.hk_view_get_bool(view, key);
      return r < 0 ? null : r !== 0;
    },
    viewToDoc: (view, docId) => fn.hk_view_to_doc(view, docId),
    queryDeferBlobs: (query, defer) => fn.hk_query_defer_blobs(query, defer ? 1 : 0),
    docResolveBlobs: (engine, collection, doc) => fn.hk_doc_resolve_blobs(engine, collection, doc),
    engineInsertTake: (engine, collection, docId, doc) => fn.hk_engine_insert_take(engine, collection, docId, doc),
    configSetWalReserveBytes: (c, bytes) => fn.hk_config_set_wal_reserve_bytes(c, bytes),

    queryAggregateCount: (q) => fn.hk_query_aggregate_count(q),
    queryAggregateSum: (q, f) => fn.hk_query_aggregate_sum(q, f),
    queryAggregateAvg: (q, f) => fn.hk_query_aggregate_avg(q, f),
    queryAggregateMin: (q, f) => fn.hk_query_aggregate_min(q, f),
    queryAggregateMax: (q, f) => fn.hk_query_aggregate_max(q, f),
    queryExecuteAggregation: (e, q) => ptrToStringAndFree(fn.hk_query_execute_aggregation(e, q)),
    engineListCollections: (engine) => ptrToStringAndFree(fn.hk_engine_list_collections(engine)),
    netSyncerNew: (engine, name, roomKey) => fn.hk_net_syncer_new(engine, name, roomKey),
    netSyncerStart: (syncer, port) => fn.hk_net_syncer_start(syncer, port),
    netSyncerSetDiscovery: (syncer, mode) => fn.hk_net_syncer_set_discovery(syncer, mode),
    netSyncerStatus: (syncer) => ptrToStringAndFree(fn.hk_net_syncer_status(syncer)),
    netSyncerFree: (syncer) => fn.hk_net_syncer_free(syncer),

    cloudSyncNew: (engine, mode, clientId, roomName, roomKey, authToken) => fn.hk_cloud_sync_new(engine, mode, clientId, roomName, roomKey, authToken),
    cloudSyncServerNew: (engine, serverId, authToken, roomName, roomKey) => fn.hk_cloud_sync_server_new(engine, serverId, authToken, roomName, roomKey),
    cloudSyncClientNew: (engine, clientId, roomName, roomKey, authToken) => fn.hk_cloud_sync_client_new(engine, clientId, roomName, roomKey, authToken),
    cloudSyncStart: (cs, address) => fn.hk_cloud_sync_start(cs, address),
    cloudSyncStatus: (cs) => ptrToStringAndFree(fn.hk_cloud_sync_status(cs)),
    cloudSyncStop: (cs) => fn.hk_cloud_sync_stop(cs),
    cloudSyncFree: (cs) => fn.hk_cloud_sync_free(cs),

    // ================= v0.5.9 =================

    // Indexing
    createFtsIndex: (engine, collection, field) => fn.hk_engine_create_fts_index(engine, collection, field),
    createSimpleIndex: (engine, collection, field) => fn.hk_engine_create_simple_index(engine, collection, field),
    createVectorIndex: (engine, collection, field, dim, metric) => fn.hk_engine_create_vector_index(engine, collection, field, dim, metric),
    // LE-f32 bytes via Buffer over the Float32Array (koffi takes Buffer
    // for float*, same as docInsertBin takes Buffer for uint8_t*).
    engineFindNear: (engine, collection, field, vec, k) => fn.hk_engine_find_near(engine, collection, field, Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength), vec.length, k),
    createTraverseIndex: (engine, collection) => fn.hk_engine_create_traverse_index(engine, collection),
    // Null edge crosses as NULL (koffi takes null for char*).
    engineFindPaths: (engine, collection, id, direction, edge, maxDepth, k) => fn.hk_engine_find_paths(engine, collection, id, direction, edge, maxDepth, k),
    createEdgeIndex: (engine, collection) => fn.hk_engine_create_edge_index(engine, collection),
    engineShortestPaths: (engine, collection, id, direction, edge, via, weight, maxDepth, k) => fn.hk_engine_shortest_paths(engine, collection, id, direction, edge, via, weight, maxDepth, k),

    // v0.19.6 parity (koffi takes null for char* directly)
    dropSimpleIndex: (engine, collection, field) => fn.hk_engine_drop_simple_index(engine, collection, field),
    dropVectorIndex: (engine, collection, field) => fn.hk_engine_drop_vector_index(engine, collection, field),
    dropCompositeIndex: (engine, collection, id) => fn.hk_engine_drop_composite_index(engine, collection, id),
    dropEdgeIndex: (engine, collection) => fn.hk_engine_drop_edge_index(engine, collection),
    dropFtsIndex: (engine, collection, field) => fn.hk_engine_drop_fts_index(engine, collection, field),
    dropTraverseIndex: (engine, collection) => fn.hk_engine_drop_traverse_index(engine, collection),
    dropIndexes: (engine, collection) => fn.hk_engine_drop_indexes(engine, collection),
    createVectorIndexV2: (engine, collection, field, dim, metric, m, efConstruction, efSearch, binaryStage1) => fn.hk_engine_create_vector_index_v2(engine, collection, field, dim, metric, m, efConstruction, efSearch, binaryStage1),
    findPathsFull: (engine, collection, id, direction, edge, via, maxDepth, k, includePath, includeVia, nodeField, nodeJSON, typeField, typeJSON, matchField, matchJSON) => fn.hk_engine_find_paths_v4(engine, collection, id, direction, edge, via, maxDepth, k, includePath ? 1 : 0, includeVia ? 1 : 0, nodeField, nodeJSON, typeField, typeJSON, matchField, matchJSON),
    findPathsCount: (engine, collection, id, direction, edge, maxDepth, k) => fn.hk_engine_find_paths_count(engine, collection, id, direction, edge, maxDepth, k),
    simplePathsFull: (engine, collection, id, direction, edge, via, weight, maxDepth, k, includePath, includeVia, nodeField, nodeJSON, typeField, typeJSON, matchField, matchJSON) => fn.hk_engine_find_simple_paths_v3(engine, collection, id, direction, edge, via, weight, maxDepth, k, includePath ? 1 : 0, includeVia ? 1 : 0, nodeField, nodeJSON, typeField, typeJSON, matchField, matchJSON),
    exportGraph: (engine, collection, direction, edge, via, nodeField, nodeJSON) => fn.hk_engine_export_graph(engine, collection, direction, edge, via, nodeField, nodeJSON),
    graphAnalysis: (engine, collection, op, direction, edge, via, nodeField, nodeJSON) => fn.hk_engine_graph_analysis(engine, collection, op, direction, edge, via, nodeField, nodeJSON),
    graphPagerank: (engine, collection, seeds, direction, edge, via, nodeField, nodeJSON, damping, top) => fn.hk_engine_graph_pagerank(engine, collection, seeds, direction, edge, via, nodeField, nodeJSON, damping, top),
    subgraph: (engine, collection, seedId, maxDepth, direction, edge, via, nodeField, nodeJSON, nodeCap) => fn.hk_engine_subgraph(engine, collection, seedId, maxDepth, direction, edge, via, nodeField, nodeJSON, nodeCap),
    hybridSearch: (engine, collection, textField, textQuery, vecField, vec, k, rrfK) => fn.hk_engine_hybrid_search(engine, collection, textField, textQuery, vecField, vec, k, rrfK),
    insertJSON: (engine, collection, id, json) => fn.hk_engine_insert_json(engine, collection, id, json),
    batchSetJSON: (batch, collection, id, json) => fn.hk_batch_set_json(batch, collection, id, json),

    // Array API
    arrayNew: () => fn.hk_array_new(),
    arrayFree: (arr) => fn.hk_array_free(arr),
    arrayAppendStr: (arr, value) => fn.hk_array_append_str(arr, value),
    arrayAppendInt: (arr, value) => fn.hk_array_append_int(arr, value),
    arrayAppendDoc: (arr, doc) => fn.hk_array_append_doc(arr, doc),

    // Nested
    docInsertDoc: (parent, key, child) => fn.hk_doc_insert_doc(parent, key, child),
    docInsertArray: (parent, key, arr) => fn.hk_doc_insert_array(parent, key, arr),

    // Query extensions
    queryWhereIn: (query, field, arr) => fn.hk_query_where_in(query, field, arr),
    queryWhereNotIn: (query, field, arr) => fn.hk_query_where_not_in(query, field, arr),
    queryWhereArrayContainsAny: (query, field, arr) => fn.hk_query_where_array_contains_any(query, field, arr),
    queryWhereArrayContainsStr: (query, field, value) => fn.hk_query_where_array_contains(query, field, String(value)),
    queryWhereArrayContainsInt: (query, field, value) => fn.hk_query_where_array_contains(query, field, String(value)),
    queryStartAfter: (query, anchorDoc) => fn.hk_query_start_after(query, anchorDoc),
    queryStartAt: (query, anchorDoc) => fn.hk_query_start_at(query, anchorDoc),
    queryEndAt: (query, anchorDoc) => fn.hk_query_end_at(query, anchorDoc),
    queryEndBefore: (query, anchorDoc) => fn.hk_query_end_before(query, anchorDoc),

    // 0.16.5 parity.
    engineSetSchema: (e, c, json) => fn.hk_engine_set_schema(e, c, json),
    engineGetSchema: (e, c) => ptrToStringAndFree(fn.hk_engine_get_schema(e, c)),
    engineClearSchema: (e, c) => fn.hk_engine_clear_schema(e, c),
    engineListSchemas: (e) => ptrToStringAndFree(fn.hk_engine_list_schemas(e)),
    engineGetVersioned: (e, c, id) => {
      const out: bigint[] = [0n];
      const doc = fn.hk_engine_get_versioned(e, c, id, out);
      return { doc, version: out[0] };
    },
    engineAwaitQuiescent: (e, ms) => fn.hk_engine_await_quiescent(e, ms),
    engineQuiescenceStatus: (e) => ptrToStringAndFree(fn.hk_engine_quiescence_status(e)),
    transactionGetMany: (e, tx, c, idsJson) => ptrToStringAndFree(fn.hk_transaction_get_many(e, tx, c, idsJson)),
    transactionPatch: (e, tx, c, id, updatesJson) => fn.hk_transaction_patch(e, tx, c, id, updatesJson),
    errorLastKind: () => fn.hk_error_last_kind(),
    errorIsRetryable: () => fn.hk_error_is_retryable(),
    debugWriteStats: () => ptrToStringAndFree(fn.hk_debug_write_stats()),
    logEnableStderr: () => fn.hk_log_enable_stderr(),
    logDisableStderr: () => fn.hk_log_disable_stderr(),
    queryExplain: (e, q) => ptrToStringAndFree(fn.hk_query_explain(e, q)),
    queryWhereArrayAllEq: (q, f, json) => fn.hk_query_where_array_all_eq(q, f, json),
    queryWhereElemMatch: (q, f, json) => fn.hk_query_where_elem_match(q, f, json),
    queryWhereNear: (q, f, vec) => fn.hk_query_where_near(q, f, Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength), vec.length),
    queryWhereTraverse: (q, sc, sid, dir, edge, depth) => fn.hk_query_where_traverse(q, sc, sid, dir, edge, depth),
    pipelineNew: (c) => fn.hk_pipeline_new(c),
    pipelineFree: (p) => fn.hk_pipeline_free(p),
    pipelineMatch: (p, q) => fn.hk_pipeline_match(p, q),
    pipelineProject: (p, json) => fn.hk_pipeline_project(p, json),
    pipelineSort: (p, f, asc) => fn.hk_pipeline_sort(p, f, asc),
    pipelineLimit: (p, n) => fn.hk_pipeline_limit(p, n),
    pipelineOffset: (p, n) => fn.hk_pipeline_offset(p, n),
    pipelineUnwind: (p, f) => fn.hk_pipeline_unwind(p, f),
    pipelineGroup: (p, k, json) => fn.hk_pipeline_group(p, k, json),
    pipelineExecute: (e, p) => ptrToStringAndFree(fn.hk_pipeline_execute(e, p)),
    pipelineExecuteToHandles: (e, p) => fn.hk_pipeline_execute_to_handles(e, p),
    configSetGroupCommitIntervalMs: (c, ms) => fn.hk_config_set_group_commit_interval_ms(c, ms),
    configSetCommitTriggerMode: (c, mode) => fn.hk_config_set_commit_trigger_mode(c, mode),
    engineSetCommitTriggerMode: (e, mode) => fn.hk_engine_set_commit_trigger_mode(e, mode),
    engineEffectiveConfig: (e) => ptrToStringAndFree(fn.hk_engine_effective_config(e)),
    configSetPageCacheCapacity: (c, n) => fn.hk_config_set_page_cache_capacity(c, n),
    configSetSyncExcluded: (c, json) => fn.hk_config_set_sync_excluded(c, json),
    configSetLazyCollections: (c, json) => fn.hk_config_set_lazy_collections(c, json),
    configSetReplicationCollections: (c, json) => fn.hk_config_set_replication_collections(c, json),
    cursorWalk: (e, q, callback) => {
      const wrapper = (id: any, idLen: number, bytes: any, bytesLen: number) => {
        const rowId = new TextDecoder().decode(Uint8Array.from(koffi.decode(id, 'uint8_t', Number(idLen))));
        const rowBytes = Uint8Array.from(koffi.decode(bytes, 'uint8_t', Number(bytesLen)));
        return callback(rowId, rowBytes);
      };
      return Number(fn.hk_cursor_walk(e, q, koffi.register(wrapper, 'HkWalkCallback *'), null));
    },
    cursorWalkView: (e, q, callback) => {
      const wrapper = (id: any, idLen: number, view: any) => {
        const rowId = new TextDecoder().decode(Uint8Array.from(koffi.decode(id, 'uint8_t', Number(idLen))));
        return callback(rowId, view);
      };
      return Number(fn.hk_cursor_walk_view(e, q, koffi.register(wrapper, 'HkViewWalkCallback *'), null));
    },
    rawDocBytes: (raw) => {
      const len: number[] = [0];
      const ptr = fn.hk_rawdoc_bytes(raw, len);
      return ptr ? Uint8Array.from(koffi.decode(ptr, 'uint8_t', Number(len[0]))) : null;
    },
    rawDocId: (raw) => {
      const len: number[] = [0];
      const ptr = fn.hk_rawdoc_id(raw, len);
      return ptr ? new TextDecoder().decode(Uint8Array.from(koffi.decode(ptr, 'uint8_t', Number(len[0])))) : null;
    },
    viewGetStr: (view, key) => {
      const len: number[] = [0];
      const ptr = fn.hk_view_get_str(view, key, len);
      return ptr ? new TextDecoder().decode(Uint8Array.from(koffi.decode(ptr, 'uint8_t', Number(len[0])))) : null;
    },
    viewGetBytes: (view, key) => {
      const len: number[] = [0];
      const ptr = fn.hk_view_get_bytes(view, key, len);
      return ptr ? Uint8Array.from(koffi.decode(ptr, 'uint8_t', Number(len[0]))) : null;
    },

    // P2 (core 0.18): JSON read paths + dotted-path pulls.
    engineGetJson: (e, c, id) => ptrToStringAndFree(fn.hk_engine_get_json(e, c, id)),
    queryExecuteJson: (e, q) => ptrToStringAndFree(fn.hk_query_execute_json(e, q)),
    viewToJson: (view) => ptrToStringAndFree(fn.hk_view_to_json(view)),
    cursorWalkJson: (e, q, callback) => {
      const wrapper = (id: any, idLen: number, json: any, jsonLen: number) => {
        const rowId = new TextDecoder().decode(Uint8Array.from(koffi.decode(id, 'uint8_t', Number(idLen))));
        const rowJson = Uint8Array.from(koffi.decode(json, 'uint8_t', Number(jsonLen)));
        return callback(rowId, rowJson);
      };
      return Number(fn.hk_cursor_walk_json(e, q, koffi.register(wrapper, 'HkWalkCallback *'), null));
    },
    viewGetPathInt: (view, path) => {
      const out: bigint[] = [0n];
      return fn.hk_view_get_path_int(view, path, out) ? out[0] : null;
    },
    viewGetPathFloat: (view, path) => {
      const out: number[] = [0];
      return fn.hk_view_get_path_float(view, path, out) ? out[0] : null;
    },
    viewGetPathBool: (view, path) => {
      const r: number = fn.hk_view_get_path_bool(view, path);
      return r < 0 ? null : r !== 0;
    },
    viewGetPathStr: (view, path) => {
      const len: number[] = [0];
      const ptr = fn.hk_view_get_path_str(view, path, len);
      return ptr ? new TextDecoder().decode(Uint8Array.from(koffi.decode(ptr, 'uint8_t', Number(len[0])))) : null;
    },
    viewGetPathBytes: (view, path) => {
      const len: number[] = [0];
      const ptr = fn.hk_view_get_path_bytes(view, path, len);
      return ptr ? Uint8Array.from(koffi.decode(ptr, 'uint8_t', Number(len[0]))) : null;
    },

    lastError: () => (fn.hk_last_error() as string) || 'unknown ffi error'
  };
}

export async function loadNativeBindings(explicitPath?: string): Promise<NativeBindings> {
  const libPath = resolveLibraryPath(explicitPath);
  // return isBunRuntime() ? createBunBindings(libPath) : createNodeBindings(libPath);

  // 1. Check for Bun
  if (typeof (globalThis as any).Bun !== 'undefined') {
    return createBunBindings(libPath);
  }

  // 2. Check for Node.js (via process)
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    return createNodeBindings(libPath);
  }

  throw new Error("HakoDB Native Bindings are only supported in Node.js or Bun environments. For browsers, use the Tauri Gateway.");
}
