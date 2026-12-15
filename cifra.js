// Motor das cifras: lê o texto "acorde em cima da letra", classifica as linhas
// e transpõe os acordes mantendo o alinhamento com a letra.
(function (raiz) {
  const SUSTENIDOS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const BEMOIS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  // Tons maiores escritos com bemóis (F, Bb, Eb, Ab, Db)
  const TONS_BEMOL = new Set([5, 10, 3, 8, 1]);

  // Raiz + sufixo (m, 7, 7M, 7+, sus, dim, º, add9, (5b)...) + baixo opcional
  const NOTA = '[A-G](?:#|b|♯|♭)?';
  const ACORDE = new RegExp('^(' + NOTA + ')([0-9mMajindugsº°ø+\\-#b♭♯()]*(?:/[0-9][0-9b#♭♯+\\-]*)*)(?:/(' + NOTA + '))?$');
  const ANOTACAO = /^[(\[]|[)\]]$|^\d+x?$|^x\d*$|^\.+$|^[|–\-]$/i;

  function semitom(nota) {
    let n = BASE[nota[0]];
    for (const c of nota.slice(1)) {
      if (c === '#' || c === '♯') n++;
      if (c === 'b' || c === '♭') n--;
    }
    return (n + 12) % 12;
  }

  function ehAcorde(tok) { return ACORDE.test(tok); }

  function tipoToken(tok) {
    if (ehAcorde(tok)) return 'acorde';
    if (ANOTACAO.test(tok)) return 'nota';
    return 'palavra';
  }

  // Linha de acordes: tem ao menos um acorde e quase nenhuma palavra comum
  function ehLinhaDeAcordes(linha) {
    const toks = linha.trim().split(/\s+/).filter(Boolean);
    if (!toks.length) return false;
    let a = 0, p = 0;
    for (const t of toks) {
      const k = tipoToken(t);
      if (k === 'acorde') a++; else if (k === 'palavra') p++;
    }
    return a > 0 && a / (a + p) > 0.6;
  }

  // Tom: "Em" -> {raiz: 4, menor: true}
  function lerTom(tom) {
    const m = /^([A-G](?:#|b|♯|♭)?)(m?)/.exec(tom || '');
    if (!m) return null;
    return { raiz: semitom(m[1]), menor: m[2] === 'm' };
  }

  function usaBemois(tom) {
    if (!tom) return false;
    const maior = tom.menor ? (tom.raiz + 3) % 12 : tom.raiz;
    return TONS_BEMOL.has(maior);
  }

  function nomeNota(n, bemol) { return (bemol ? BEMOIS : SUSTENIDOS)[((n % 12) + 12) % 12]; }

  function transporAcorde(tok, passos, bemol) {
    const m = ACORDE.exec(tok);
    if (!m || passos === 0) return tok;
    const sufixo = m[2].replace(/♭/g, 'b').replace(/♯/g, '#');
    let s = nomeNota(semitom(m[1]) + passos, bemol) + sufixo;
    if (m[3]) s += '/' + nomeNota(semitom(m[3]) + passos, bemol);
    return s;
  }

  function nomeTom(tomTexto, passos) {
    const t = lerTom(tomTexto);
    if (!t) return tomTexto || '';
    if (!passos) return tomTexto;
    const novo = { raiz: (t.raiz + passos + 120) % 12, menor: t.menor };
    return nomeNota(novo.raiz, usaBemois(novo)) + (t.menor ? 'm' : '');
  }

  // Transpõe uma linha de acordes, mantendo cada acorde na coluna original
  // (empurra para a direita só quando o acorde novo fica mais comprido)
  function transporLinha(linha, passos, bemol) {
    const partes = [];
    let saida = '';
    const re = /\S+/g;
    let m;
    while ((m = re.exec(linha))) {
      const orig = m[0];
      const tipo = tipoToken(orig);
      const novo = tipo === 'acorde' ? transporAcorde(orig, passos, bemol) : orig;
      let ini = m.index;
      if (saida.length && ini <= saida.length) ini = saida.length + 1;
      const espaco = ' '.repeat(ini - saida.length);
      saida += espaco + novo;
      partes.push({ espaco, texto: novo, tipo });
    }
    return partes;
  }

  // Cabeçalho do documento: título, versão, "Tom: X – bpm: N", compasso
  function lerCabecalho(texto) {
    const linhas = texto.replace(/\r/g, '').split('\n');
    const meta = { tom: null, bpm: null, compasso: null };
    let i = 0;
    const limite = Math.min(linhas.length, 10);
    let corpoIni = 0;
    for (i = 0; i < limite; i++) {
      const l = linhas[i].trim();
      const tom = /Tom:\s*([A-G](?:#|b|♯|♭)?m?)/i.exec(l);
      const bpm = /bpm:\s*(\d+)/i.exec(l);
      if (tom) meta.tom = tom[1];
      if (bpm) meta.bpm = +bpm[1];
      if (/^\d+\/\d+$/.test(l)) meta.compasso = l;
      if (i === 0 || /^vers[aã]o:/i.test(l) || tom || bpm || /^\d+\/\d+$/.test(l)) corpoIni = i + 1;
    }
    return { meta, corpo: linhas.slice(corpoIni).join('\n').replace(/^\s*\n/, '') };
  }

  const PERSONAGEM = /^([A-ZÁÉÍÓÚÂÊÔÃÕÇ]{3,})\s*[-–]\s*(.+)$/;
  const ROTULO = /^([^:]{1,28}):\s*(.+)$/;

  // Classifica cada linha do corpo
  function analisar(corpo) {
    const linhas = corpo.split('\n').map((l) => {
      const t = l.trim();
      if (!t) return { tipo: 'vazia' };
      const rot = ROTULO.exec(t);
      if (rot && ehLinhaDeAcordes(rot[2])) return { tipo: 'acordes', rotulo: rot[1], texto: rot[2] };
      if (ehLinhaDeAcordes(l)) return { tipo: 'acordes', texto: l.replace(/\s+$/, '') };
      const p = PERSONAGEM.exec(t);
      if (p) return { tipo: 'fala', quem: p[1], texto: p[2] };
      if (/^\(.*\)$/.test(t)) return { tipo: 'obs', texto: t };
      if (t.length <= 30 && (/:$/.test(t) || (t === t.toUpperCase() && /[A-ZÃÇ]{4,}/.test(t) && !/[!?,.]/.test(t))))
        return { tipo: 'secao', texto: t.replace(/:$/, '') };
      return { tipo: 'letra', texto: l.replace(/\s+$/, '') };
    });
    // Fala que continua nas linhas seguintes (sem acordes) vira um bloco só
    const saida = [];
    for (const l of linhas) {
      const ant = saida[saida.length - 1];
      if (ant && ant.tipo === 'fala' && l.tipo === 'letra') ant.texto += ' ' + l.texto.trim();
      else saida.push(l);
    }
    return saida;
  }

  const api = { analisar, lerCabecalho, transporLinha, transporAcorde, nomeTom, lerTom, usaBemois, ehLinhaDeAcordes };
  if (typeof module !== 'undefined') module.exports = api; else raiz.Cifra = api;
})(this);
