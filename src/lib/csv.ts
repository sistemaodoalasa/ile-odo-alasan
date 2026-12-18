/** Lê um arquivo de planilha salvo como CSV. Aceita UTF-8 e o padrão do Excel no Windows. */
export async function lerArquivo(f: File): Promise<string> {
  const buf = await f.arrayBuffer()
  let txt = new TextDecoder('utf-8').decode(buf)
  if (txt.includes('\uFFFD')) txt = new TextDecoder('windows-1252').decode(buf)
  return txt.replace(/^\uFEFF/, '')
}

/** Separa linhas e colunas. Detecta ; ou , e respeita aspas. */
export function parseCSV(txt: string): string[][] {
  const primeira = txt.split(/\r?\n/, 1)[0] ?? ''
  const sep = (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ';' : ','
  const linhas: string[][] = []
  let linha: string[] = []
  let cel = ''
  let aspas = false
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i]
    if (aspas) {
      if (ch === '"') {
        if (txt[i + 1] === '"') {
          cel += '"'
          i++
        } else aspas = false
      } else cel += ch
    } else if (ch === '"') aspas = true
    else if (ch === sep) {
      linha.push(cel)
      cel = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && txt[i + 1] === '\n') i++
      linha.push(cel)
      linhas.push(linha)
      linha = []
      cel = ''
    } else cel += ch
  }
  if (cel || linha.length) {
    linha.push(cel)
    linhas.push(linha)
  }
  return linhas.filter((l) => l.some((c) => c.trim()))
}

/** Gera CSV com ; (abre direto no Excel em português) e BOM para acentos. */
export function gerarCSV(linhas: string[][]): string {
  const esc = (s: string) => (/[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  return '\uFEFF' + linhas.map((l) => l.map(esc).join(';')).join('\r\n')
}

export function baixar(nome: string, conteudo: string, tipo = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
