import { LAYERS, LINKS, SPECS } from '../data.js'

// A tiny shell for the page: quotes, pipes, > and >>, $VARS and exit codes.
const fs = {
  about: 'Abdessamad Bouabbadi\nFull-stack developer, 1337 School (42 Network)\nAvailable now for a 4 to 6 month internship, remote',
  specs: SPECS.map(([k, v]) => `${k}: ${v}`).join('\n'),
  stack: LAYERS.map((l) => `${l.name}: ${l.tools}`).join('\n'),
  contact: `${LINKS.email}\n${LINKS.github}\n${LINKS.linkedin}`,
  projects: { moqaf: LINKS.moqaf, webserv: LINKS.webserv, minishell: LINKS.minishell, inception: LINKS.inception, cub3d: LINKS.cub3d },
}
const env = { USER: 'visitor', HOME: '/', SCHOOL: '1337' }
let code = 0

const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined)
const find = (p) => p.split('/').filter((s) => s && s !== '.').reduce((n, s) => (n && typeof n === 'object' ? own(n, s) : undefined), fs)

function tokens(src) {
  const out = []
  let cur = null, q = null
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (q ? ch === q : ch === '"' || ch === "'") { q = q ? null : ch; cur ??= ''; continue }
    if (ch === '$' && q !== "'") {
      const m = /^(\?|[A-Za-z_]\w*)/.exec(src.slice(i + 1))
      if (m) { cur = (cur ?? '') + (m[0] === '?' ? code : own(env, m[0]) ?? ''); i += m[0].length; continue }
    }
    if (!q && (ch === ' ' || ch === '|' || ch === '>')) {
      if (cur !== null) out.push({ w: cur }); cur = null
      if (ch === '|') out.push({ op: '|' })
      if (ch === '>') { const two = src[i + 1] === '>'; out.push({ op: two ? '>>' : '>' }); if (two) i++ }
      continue
    }
    cur = (cur ?? '') + ch
  }
  if (q) throw 'syntax error: unclosed quote'
  if (cur !== null) out.push({ w: cur })
  return out
}

const read = (args, input, name) => {
  if (!args.length) return input
  return args.map((p) => {
    const n = find(p)
    if (n === undefined) throw `${name}: ${p}: No such file or directory`
    if (typeof n === 'object') throw `${name}: ${p}: Is a directory`
    return n
  }).join('\n')
}
const lines = (s) => (s ? s.split('\n') : [])

const cmds = {
  help: () => 'ls  cat  echo  grep  wc  sort  pwd  env  export  clear\nPipes, quotes, > and >> work. Try: cat specs | grep Docker',
  pwd: () => '/',
  env: () => Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n'),
  echo: (a) => a.join(' '),
  sort: (a, i) => lines(read(a, i, 'sort')).sort().join('\n'),
  cat: (a, i) => read(a, i, 'cat'),
  ls: (a) => {
    const n = a[0] ? find(a[0]) : fs
    if (n === undefined) throw `ls: ${a[0]}: No such file or directory`
    return typeof n === 'string' ? a[0] : Object.keys(n).join('\n')
  },
  export: (a) => { a.forEach((v) => { const k = v.indexOf('='); if (k > 0) env[v.slice(0, k)] = v.slice(k + 1) }); return '' },
  wc: (a, i) => {
    const flag = a.find((x) => x[0] === '-'), s = read(a.filter((x) => x[0] !== '-'), i, 'wc')
    const n = { l: lines(s).length, w: s.split(/\s+/).filter(Boolean).length, c: s ? s.length + 1 : 0 }
    return String(flag ? n[flag[1]] ?? 0 : `${n.l} ${n.w} ${n.c}`)
  },
  grep: (a, i) => {
    const ci = a[0] === '-i', [pat, ...files] = ci ? a.slice(1) : a
    if (pat === undefined) throw 'usage: grep [-i] pattern [file]'
    const f = (s) => (ci ? s.toLowerCase() : s)
    const hit = lines(read(files, i, 'grep')).filter((l) => f(l).includes(f(pat)))
    if (!hit.length) throw ''
    return hit.join('\n')
  },
}

export function run(src) {
  try {
    const t = tokens(src.trim())
    if (!t.length) return { out: '' }
    if (t.length === 1 && t[0].w === 'clear') return { clear: true }
    const parts = [[]]
    t.forEach((x) => (x.op === '|' ? parts.push([]) : parts.at(-1).push(x)))
    let io = '', err = ''
    for (const part of parts) {
      const args = []
      let file = null
      for (let i = 0; i < part.length; i++) {
        if (part[i].op) {
          const to = part[++i]?.w
          if (!to) throw 'syntax error near unexpected token `newline\''
          file = { to, add: part[i - 1].op === '>>' }
        } else args.push(part[i].w)
      }
      if (!args.length) throw "syntax error near unexpected token `|'"
      const [name, ...rest] = args
      try {
        if (name === 'exit') throw 'exit: you are always welcome to stay'
        const fn = own(cmds, name)
        if (!fn) { code = 127; throw { cnf: `minishell: ${name}: command not found` } }
        io = fn(rest, io); code = 0
      } catch (e) {
        if (!e.cnf && typeof e !== 'string') throw e
        if (!e.cnf) code = 1
        err += (err && '\n') + (e.cnf ?? e); io = ''
      }
      if (file) {
        if (file.to.includes('/') || typeof own(fs, file.to) === 'object') throw `minishell: ${file.to}: Permission denied`
        fs[file.to] = file.add && fs[file.to] ? fs[file.to] + '\n' + io : io
        io = ''
      }
    }
    return { out: [err, io].filter(Boolean).join('\n') }
  } catch (e) {
    code = 2
    return { out: typeof e === 'string' ? e : 'minishell: something went wrong' }
  }
}
