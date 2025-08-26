const { parentPort } = require('worker_threads');
const vm = require('vm');

// Listen for script execution requests
parentPort.on('message', ({ scriptCode, context, timeoutMs }) => {
  try {
    // Create a new VM context with limited globals
    const sandbox = {
      context,
      handleRequest: null,
      console: {
        log: (msg) => {
          parentPort.postMessage({ type: 'log', data: String(msg) });
        },
        error: (msg) => {
          parentPort.postMessage({ type: 'log', data: `[error] ${String(msg)}` });
        },
        warn: (msg) => {
          parentPort.postMessage({ type: 'log', data: `[warn] ${String(msg)}` });
        },
        info: (msg) => {
          parentPort.postMessage({ type: 'log', data: `[info] ${String(msg)}` });
        }
      },
      // Add safe global functions
      setTimeout,
      setInterval,
      clearTimeout,
      clearInterval,
      Promise,
      Date,
      Math,
      JSON,
      Object,
      Array,
      String,
      Number,
      Boolean,
      RegExp,
      Error,
      Map,
      Set,
      Buffer
    };

    // Create VM context
    const vmContext = vm.createContext(sandbox);

    // Prepare the script
    const wrappedScript = `
      (function() {
        ${scriptCode};
        
        if (typeof handleRequest === 'function') {
          return handleRequest(context);
        } else {
          throw new Error('handleRequest function not defined in script');
        }
      })()
    `;

    // Execute the script with timeout
    const script = new vm.Script(wrappedScript);
    const result = script.runInContext(vmContext, { 
      timeout: timeoutMs,
      displayErrors: true
    });

    // Send result back to parent
    parentPort.postMessage({ 
      type: 'result', 
      data: result 
    });

  } catch (error) {
    // Send error back to parent
    parentPort.postMessage({ 
      type: 'error', 
      error: {
        message: error.message,
        stack: error.stack,
        code: error.code || 'SCRIPT_ERROR'
      }
    });
  }
});