// WebGL2 setup with the refusal path. A refusal means the layer never appears; the page is unchanged.
import type { AmbientRefusal } from './a11y';

export interface GLSetup {
  gl: WebGL2RenderingContext;
  parallel: boolean; // KHR_parallel_shader_compile present
}

const SOFTWARE = /swiftshader|llvmpipe|warp|basic render|software/i;

export function acquireGL(canvas: HTMLCanvasElement): GLSetup | AmbientRefusal {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true,
    });
  } catch {
    gl = null;
  }
  if (!gl) return 'no-webgl2';
  let renderer = '';
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    renderer = String(
      dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    );
  } catch {
    renderer = '';
  }
  if (SOFTWARE.test(renderer)) return 'software-renderer';
  const parallel = !!gl.getExtension('KHR_parallel_shader_compile');
  return { gl, parallel };
}

export interface ProgramJob {
  program: WebGLProgram;
  vs: WebGLShader;
  fs: WebGLShader;
}

export function startProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): ProgramJob | null {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.shaderSource(vs, vsSrc);
  gl.shaderSource(fs, fsSrc);
  gl.compileShader(vs);
  gl.compileShader(fs);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  return { program, vs, fs };
}

/** Polls parallel compilation; resolves with the linked programs or a refusal reason. */
export function awaitPrograms(
  gl: WebGL2RenderingContext,
  jobs: ProgramJob[],
  parallel: boolean,
  timeoutMs: number,
  onLog?: (msg: string) => void,
): Promise<true | AmbientRefusal> {
  const ext = parallel ? gl.getExtension('KHR_parallel_shader_compile') : null;
  const started = performance.now();
  return new Promise((resolve) => {
    const tick = () => {
      if (gl.isContextLost()) return resolve('shader-link-failed');
      if (ext) {
        const pending = jobs.some(
          (j) => !gl.getProgramParameter(j.program, ext.COMPLETION_STATUS_KHR),
        );
        if (pending) {
          if (performance.now() - started > timeoutMs) return resolve('shader-link-timeout');
          setTimeout(tick, 50);
          return;
        }
      }
      for (const j of jobs) {
        if (!gl.getProgramParameter(j.program, gl.LINK_STATUS)) {
          onLog?.(
            (gl.getProgramInfoLog(j.program) || '') +
              '\n' +
              (gl.getShaderInfoLog(j.vs) || '') +
              '\n' +
              (gl.getShaderInfoLog(j.fs) || ''),
          );
          return resolve('shader-link-failed');
        }
      }
      resolve(true);
    };
    tick();
  });
}

export function makeTexture(
  gl: WebGL2RenderingContext,
  filter: number,
): WebGLTexture {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
