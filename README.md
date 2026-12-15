# Teatro Shalom — Cifras da Cantata de Natal

Site estático (HTML, CSS e JavaScript puro) com as cifras e o roteiro da cantata *Natal no Egito*.
Funciona no celular, tablet e computador, e fica disponível offline depois do primeiro acesso.

## Estrutura

| Arquivo | Para que serve |
|---|---|
| `index.html` | Tela, estilos e interface (abas, tom, fonte, tema, rolagem) |
| `cifra.js` | Motor: classifica as linhas e transpõe os acordes |
| `sw.js` | Modo offline (guarda os arquivos no aparelho) |
| `cifras/musicas.json` | Ordem das músicas, títulos e correções (tom, bpm, avisos) |
| `cifras/NN-*.txt` | Cifras em texto puro: acordes na linha de cima, letra na de baixo |
| `cifras/roteiro.txt` | Cenas, resumos, deixas e onde entra cada música (regras no topo do arquivo) |

## Como atualizar

- **Corrigir uma cifra:** edite o `.txt` da música. Deixe ao menos um espaço entre os acordes.
- **Adicionar música:** crie o `.txt` (cabeçalho: título, `versão:`, `Tom: X – bpm: N`, compasso) e inclua no `musicas.json`.
  Inclua também o arquivo na lista `ARQUIVOS` do `sw.js` para ele funcionar offline.
- **Mudar o roteiro:** edite `cifras/roteiro.txt`.

Depois de salvar no GitHub, o site atualiza em cerca de 1 minuto. No aparelho, a versão nova aparece
a partir da segunda vez que a página é aberta (a primeira abre a cópia guardada para o modo offline).

## Testar no computador

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```
