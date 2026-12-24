import { runCustomCode } from './stepper.js';
self.onmessage = ({data}) => {
  try {
    if (data.code.length > 24000 || data.inputText.length > 4000) throw new Error('Source or test input exceeds the editor limit.');
    const { steps, ast } = runCustomCode(data);
    self.postMessage({ steps, ast, error:null });
  } catch(e) {
    self.postMessage({steps:[],ast:null,error:{kind:e.kind||e.name||'Error',line:e.line||null,message:e.message||String(e)}});
  }
};
