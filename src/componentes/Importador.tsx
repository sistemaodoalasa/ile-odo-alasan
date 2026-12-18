import { useState, type ChangeEvent } from 'react'
import { converter, normalizar, type Campo, type Valores } from '../lib/campos'
import { baixar, gerarCSV, lerArquivo, parseCSV } from '../lib/csv'
import Folha from './Folha'
import { Botao, Card } from './ui'

type Props = {
  titulo: string
  entidade: string // ex.: "filhos" — usado no nome do modelo e nos textos
  campos: Campo[]
  onImportar: (linhas: Valores[]) => Promise<void>
  onFechar: () => void
}

type Resultado = { validas: Valores[]; puladas: string[]; avisos: string[]; ignoradas: string[]; usadas: Campo[] }

/** Importa uma planilha (CSV) usando a mesma lista de campos do formulário. */
export default function Importador({ titulo, entidade, campos, onImportar, onFechar }: Props) {
  const importaveis = campos.filter((c) => c.k && !c.k.startsWith('_'))
  const [res, setRes] = useState<Resultado | null>(null)
  const [erro, setErro] = useState('')
  const [estado, setEstado] = useState<'escolher' | 'importando' | 'pronto'>('escolher')

  function baixarModelo() {
    const cab = importaveis.map((c) => c.rotulo)
    const ex = importaveis.map((c) => c.exemplo ?? '')
    baixar(`modelo-${entidade}.csv`, gerarCSV([cab, ex]))
  }

  async function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setErro('')
    const linhas = parseCSV(await lerArquivo(f))
    if (linhas.length < 2) return setErro('A planilha está vazia ou só tem o cabeçalho.')

    const [cab, ...dados] = linhas
    const mapa: (Campo | null)[] = cab.map((h) => {
      const n = normalizar(h)
      return importaveis.find((c) => [c.rotulo, c.k, ...(c.apelidos ?? [])].some((x) => normalizar(x) === n)) ?? null
    })
    const ignoradas = cab.filter((_, i) => !mapa[i] && cab[i].trim())
    const usadas = mapa.filter((c): c is Campo => !!c)
    const faltam = importaveis.filter((c) => c.obrigatorio && !usadas.includes(c))
    if (faltam.length) return setErro(`Falta a coluna: ${faltam.map((c) => c.rotulo).join(', ')}. Use o modelo.`)

    const validas: Valores[] = []
    const puladas: string[] = []
    const avisos: string[] = []
    dados.forEach((linha, i) => {
      const n = i + 2 // linha 1 é o cabeçalho
      const v: Valores = {}
      let pula = ''
      mapa.forEach((c, j) => {
        if (!c) return
        const [valor, problema] = converter(c, linha[j] ?? '')
        v[c.k] = valor
        if (problema) {
          if (c.obrigatorio) pula = problema
          else avisos.push(`Linha ${n}: ${problema} (ficou em branco)`)
        }
      })
      if (pula) puladas.push(`Linha ${n}: ${pula}`)
      else validas.push(v)
    })
    setRes({ validas, puladas, avisos, ignoradas, usadas })
  }

  async function importar() {
    if (!res) return
    setEstado('importando')
    try {
      await onImportar(res.validas)
      setEstado('pronto')
    } catch (err) {
      setErro('A importação falhou. ' + (err instanceof Error ? err.message : ''))
      setEstado('escolher')
    }
  }

  const colunasPrevia = res?.usadas.slice(0, 3) ?? []

  return (
    <Folha titulo={titulo} onFechar={onFechar}>
      {estado === 'pronto' ? (
        <>
          <p>
            Pronto: {res?.validas.length} {entidade} importados.
          </p>
          <Botao onClick={onFechar}>Fechar</Botao>
        </>
      ) : (
        <>
          <ol className="mt-0 pl-5 text-[15px]">
            <li>Baixe o modelo e preencha uma linha por item. Só a coluna marcada com * é obrigatória.</li>
            <li>
              Salve como CSV. No Excel: <b>Salvar como → CSV UTF-8</b>. No Google Planilhas: <b>Arquivo → Fazer download → CSV</b>.
            </li>
            <li>Escolha o arquivo abaixo, confira e importe.</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <Botao variante="leve" onClick={baixarModelo}>Baixar modelo</Botao>
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-[10px] bg-marrom px-4 text-[15px] font-bold text-[#fff6ef]">
              Escolher arquivo
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={aoEscolher} />
            </label>
          </div>

          {erro && <p className="text-sm text-erro">{erro}</p>}

          {res && (
            <>
              <Card>
                <div className="font-bold">{res.validas.length} prontos para importar</div>
                {res.puladas.length > 0 && <div className="text-erro">{res.puladas.length} serão pulados</div>}
                {res.ignoradas.length > 0 && <div className="text-sm text-suave">Colunas ignoradas: {res.ignoradas.join(', ')}</div>}
              </Card>

              {res.validas.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr>{colunasPrevia.map((c) => <th key={c.k} className="border-b border-borda py-1 pr-3 text-left">{c.rotulo}</th>)}</tr>
                    </thead>
                    <tbody>
                      {res.validas.slice(0, 5).map((v, i) => (
                        <tr key={i}>
                          {colunasPrevia.map((c) => (
                            <td key={c.k} className="border-b border-borda py-1 pr-3">
                              {Array.isArray(v[c.k]) ? (v[c.k] as string[]).join(', ') : String(v[c.k] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {res.validas.length > 5 && <p className="text-sm text-suave">… e mais {res.validas.length - 5}.</p>}
                </div>
              )}

              {[...res.puladas, ...res.avisos].length > 0 && (
                <details className="my-2 text-sm">
                  <summary className="cursor-pointer text-suave">Ver problemas ({res.puladas.length + res.avisos.length})</summary>
                  <ul className="pl-5">
                    {[...res.puladas, ...res.avisos].slice(0, 30).map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </details>
              )}

              <Botao onClick={importar} disabled={!res.validas.length || estado === 'importando'} className="mt-2">
                {estado === 'importando' ? 'Importando…' : `Importar ${res.validas.length} ${entidade}`}
              </Botao>
            </>
          )}
        </>
      )}
    </Folha>
  )
}
