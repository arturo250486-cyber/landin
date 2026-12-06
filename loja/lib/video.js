// Confere, no navegador, se o vídeo vai abrir em qualquer celular.
// O WhatsApp salva vídeos em MP4 com H.264, que abre em todo lugar. Vídeo da câmera do iPhone
// costuma vir em HEVC (H.265), que não abre em muitos Androids e no Chrome do computador.

export const MAX_FOTOS = 2;
export const TIPOS_VIDEO = '.mp4,.mov,.m4v,.3gp,video/mp4,video/quicktime,video/3gpp,video/x-m4v';
export const EXTENSOES_VIDEO = ['mp4', 'mov', 'm4v', '3gp'];

const VIDEO_OK = ['avc1', 'avc3']; // H.264
const VIDEO_HEVC = ['hvc1', 'hev1', 'dvh1', 'dvhe'];
const VIDEO_ANTIGO = ['s263', 'h263', 'mp4v'];
const TODOS = [...VIDEO_OK, ...VIDEO_HEVC, ...VIDEO_ANTIGO];

// Procura a caixa "stsd" do MP4/MOV/3GP e lê o código do formato do vídeo (ex.: avc1).
async function codecDoVideo(arquivo) {
  const PEDACO = 8 * 1024 * 1024;
  for (let inicio = 0; inicio < arquivo.size; inicio += PEDACO - 32) {
    const bytes = new Uint8Array(await arquivo.slice(inicio, inicio + PEDACO).arrayBuffer());
    for (let i = 0; i + 20 < bytes.length; i++) {
      if (bytes[i] !== 0x73 || bytes[i + 1] !== 0x74 || bytes[i + 2] !== 0x73 || bytes[i + 3] !== 0x64) continue; // "stsd"
      const cc = String.fromCharCode(bytes[i + 16], bytes[i + 17], bytes[i + 18], bytes[i + 19]);
      if (TODOS.includes(cc)) return cc;
    }
  }
  return null;
}

// Devolve { ok, mensagem }.
export async function conferirVideo(arquivo) {
  const ext = (arquivo.name.split('.').pop() || '').toLowerCase();
  if (!EXTENSOES_VIDEO.includes(ext) && !/^video\/(mp4|quicktime|3gpp|x-m4v)$/.test(arquivo.type)) {
    return { ok: false, mensagem: 'Use vídeo em MP4, MOV ou 3GP (os formatos do WhatsApp e da câmera do celular).' };
  }
  if (arquivo.size > 200 * 1024 * 1024) {
    return { ok: false, mensagem: 'O vídeo passa de 200 MB. Mande pelo WhatsApp e salve de lá: ele fica bem menor.' };
  }
  const codec = await codecDoVideo(arquivo);
  if (codec && VIDEO_HEVC.includes(codec)) {
    return {
      ok: false,
      mensagem:
        'Este vídeo está em HEVC (padrão da câmera do iPhone) e não abre em muitos celulares. Mande o vídeo pelo WhatsApp (pode ser para você mesmo), salve o vídeo que chegou e envie esse aqui. Para os próximos: no iPhone, Ajustes > Câmera > Formatos > "Mais Compatível".',
    };
  }
  if (codec && VIDEO_ANTIGO.includes(codec)) {
    return { ok: false, mensagem: 'Este vídeo está num formato antigo que muitos celulares não abrem. Mande pelo WhatsApp, salve o vídeo que chegou e envie esse aqui.' };
  }
  return { ok: true };
}
