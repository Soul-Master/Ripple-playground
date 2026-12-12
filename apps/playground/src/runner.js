// TypeScript parses the script, so multiline expressions, comments, functions
// and nested blocks are preserved. Only top-level values become result sets.
export function compileQuery(ts, client, input, offset = 0) {
  const source = ts.createSourceFile('query.ts', input, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const loc = pos => source.getLineAndCharacterOfPosition(pos).line + 1 + offset
  const fail = (pos, message) => {
    throw Object.assign(new Error(message), {line: loc(pos)})
  }
  const syntax = source.parseDiagnostics[0]
  if (syntax) fail(syntax.start, ts.flattenDiagnosticMessageText(syntax.messageText, '\n'))
  let script = '', cursor = 0
  for (const stmt of source.statements) {
    const start = stmt.getStart(source)
    const line = loc(start)
    if (ts.isImportDeclaration(stmt) || ts.isExportDeclaration(stmt) || ts.isImportEqualsDeclaration(stmt)) {
      fail(start, 'Use the built-in Ripple client. Module imports and exports are unavailable.')
    }
    script += input.slice(cursor, start)
    if ((ts.isExpressionStatement(stmt) || ts.isReturnStatement(stmt)) && stmt.expression) {
      const expr = stmt.expression
      const label = ts.isAwaitExpression(expr) ? expr.expression : expr
      const method = ts.isCallExpression(label) ? label.expression.getText(source).split('.').at(-1) + '()' : ''
      script += ';await __r_collect(' + line + ',' + JSON.stringify(method.slice(0,50)) +
        ',async () => (' + expr.getText(source) + '\n));'
      if (ts.isReturnStatement(stmt)) script += 'return;'
    } else {
      script += ';__r_line = ' + line + ';\n' + stmt.getText(source) + '\n;'
    }
    cursor = stmt.end
  }
  // Compile the single-file client into a private exports object in the worker.
  const lib = ts.transpileModule(client, {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS}
  })
  const result = ts.transpileModule('\nasync function __r_batch(__r_collect: Function) {\n' + script + '\n}', {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None},
    fileName: 'batch.ts', reportDiagnostics: true
  })
  const error = result.diagnostics.find(d=>d.category===ts.DiagnosticCategory.Error)
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText,'\n'))
  return `const Ripple = (() => {
    const exports = {}
    ${lib.outputText}
    return exports
  })()\n${result.outputText}`
}

// Executed in a fresh, disposable worker inside the sandbox.
function executeBatch() {
  const clock = performance.now()
  const send = self.postMessage.bind(self)
  const message = e => e instanceof Error ? e.message : String(e)
  let count = 0, failed = 0
  const collect = async (line, method, read) => {
    __r_line = line
    const start = performance.now()
    try {
      const value = await read()
      if (value === undefined) return
      const json = JSON.stringify(value)
      if (json === undefined) throw Error('Expected a JSON value')
      if (json.length > 2000000) throw Error('Result exceeds 2 MB. Narrow the query.')
      send({kind:'set', index:++count, line, method, json, ms:Math.round(performance.now()-start)})
    } catch(e) {
      failed++
      send({kind:'set', index:++count, line, method, error:message(e), ms:Math.round(performance.now()-start)})
    }
  }
  __r_batch(collect).catch(e=>{
    failed++
    send({kind:'set', index:++count, line:__r_line, error:message(e)})
  }).finally(()=>send({kind:'done', count, failed, ms:Math.round(performance.now()-clock)}))
}
export function workerSource(compiled) {
  return '"use strict";let __r_line=1;\n' + compiled + '\n;(' + executeBatch + ')()'
}

function launchWorker(code) {
  let worker
  const send = data => parent.postMessage(data, '*')
  try {
    const url = URL.createObjectURL(new Blob([code], {type:'text/javascript'}))
    worker = new Worker(url)
    worker.onmessage = event => send(event.data)
    worker.onerror = event => send({kind:'failure', error:event.message || 'Query worker failed'})
  } catch (e) { send({kind:'failure', error:e.message}) }
}
export function runIsolated(compiled, receive) {
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.title = 'Isolated TypeScript runner'
  frame.setAttribute('sandbox', 'allow-scripts')
  const code = workerSource(compiled)
  frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; connect-src 'none'">
    <script>(${launchWorker})(${JSON.stringify(code).replaceAll('<','\\u003c')})<\/script>`
  const handler = event => {
    if (event.source === frame.contentWindow && event.data?.kind) receive(event.data)
  }
  window.addEventListener('message', handler)
  document.body.append(frame)
  const timeout = setTimeout(()=>receive({kind:'failure',error:'Execution stopped after 15 seconds.'}),15000)
  return () => {
    clearTimeout(timeout)
    window.removeEventListener('message',handler)
    frame.remove()
  }
}
