/* Junta el sonido del micrófono en bloques de ~85 ms */
registerProcessor('nuvia-micro',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(sampleRate>30000?4096:1536);this.n=0}
  process(e){const c=e[0][0];if(c)for(let i=0;i<c.length;i++){this.b[this.n++]=c[i];if(this.n===this.b.length){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(sampleRate>30000?4096:1536);this.n=0}}return true}});
